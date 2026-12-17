'use strict';

// Plan / publish / list / read. The engine decides; providers only fetch and write.
//
// Invariants (each has a test):
//   - plan() never writes; the read-only provider has no put().
//   - publish() re-plans immediately before the write and refuses when anything that the approval
//     covered (PR state, head, base, audience, existing artifact, content, media) differs, or when
//     the PR moved since the content was rendered (expectPr).
//   - only the caller's own artifact with an intact sd0x marker whose last editor is positively the
//     caller is updated; a hand edit, an unknown editor, a foreign artifact, an ambiguous name, a type
//     change or an artifact carrying uploaded media (whose URLs cannot be proven untouched) is refused.
//   - an unclear write is read back before anything else; nothing is retried blindly.
//   - success is reported only after a readback matches author, editor, number, type, content, commit
//     and PR; a write whose readback could not be made is reported as unconfirmed, never as success.

const { KINDS, OID, ArtifactError, sha256, canonical, LIMITS } = require('./common');
const { scanOutbound } = require('./sanitize');
const { seal, parseMarker, withoutMarker } = require('./render');
const { slug, prUrl, artifactUrl } = require('./target');

// Attachment destinations differ before (./a1.png) and after (user-attachments URL) upload; the
// content digest of an artifact WITH media is taken over a form where both read the same. That
// normalization is why such an artifact is never updated in place (see plan()): a hand-replaced
// uploaded URL would not change its digest. The marker's media= field binds the attachment bytes.
const ATTACH_DEST = /\]\((?:\.\/a\d+\.(?:png|gif|webp|jpeg|mp4|mov|webm)|https:\/\/github\.com\/user-attachments\/[^)\s]+)\)/g;
const normalizeForDigest = (s) => String(s).replace(ATTACH_DEST, '](attachment)');

function binding(item, head) {
  if (!item.commit_oid) return 'unbound';
  return item.commit_oid === head ? 'current' : 'stale';
}

async function readContext(provider, target) {
  const pr = await provider.getPr(target);
  if (!pr || !OID.test(pr.head || '') || !OID.test(pr.base || '')) throw new ArtifactError('pr-unreadable', 'could not read the PR head and base as full commit OIDs');
  let repoInfo = null;
  try { repoInfo = await provider.getRepo(target); } catch { repoInfo = null; }
  return { pr, repoInfo };
}

function visibilityText(repoInfo, target) {
  if (!repoInfo) return `anyone who can read ${target.owner}/${target.repo} (visibility unknown)`;
  if (repoInfo.visibility === 'public') return `everyone — ${target.owner}/${target.repo} is public`;
  if (repoInfo.visibility === 'internal') return `every member of the enterprise that owns ${target.owner}/${target.repo} (internal)`;
  return `people with read access to ${target.owner}/${target.repo} (${repoInfo.visibility})`;
}

// Build the final body and the plan for one artifact. `content` is the unsealed body.
const mediaDigest = (attachments) => (attachments.length ? sha256(canonical(attachments.map((a) => a.digest))) : 'none');

async function plan({ provider, target, kind, content, evidenceHead, evidenceBase, expectPr, attachments = [] }) {
  const spec = KINDS[kind];
  if (!spec) throw new ArtifactError('bad-kind', `unknown artifact kind "${kind}"`);
  const reasons = [];
  const { pr, repoInfo } = await readContext(provider, target);
  if (pr.merged) reasons.push('pr-merged');
  else if (pr.state !== 'open') reasons.push('pr-not-open');
  // The content was rendered against an earlier read of the PR: it must still be that PR.
  if (expectPr && expectPr.head !== pr.head) reasons.push('head-moved');
  else if (expectPr && expectPr.base !== pr.base) reasons.push('base-moved');
  if (kind === 'verification') {
    if (!evidenceHead) reasons.push('evidence-unbound');
    else if (evidenceHead !== pr.head) reasons.push('evidence-head-mismatch');
    if (evidenceBase && evidenceBase !== pr.base) reasons.push('evidence-base-mismatch');
  }
  if (!repoInfo || !repoInfo.visibility) reasons.push('visibility-unknown');
  const publisher = await provider.whoami();
  if (!publisher) reasons.push('publisher-unknown');

  const html = spec.type === 'embedded_html';
  const media = mediaDigest(attachments);
  const sealed = seal(content, { kind, pr: slug(target), head: pr.head, base: pr.base, html, media });
  // With media, the digest is over the normalized form, so an uploaded attachment URL reads like its local name.
  const digest = media === 'none' ? sealed.digest : sha256(normalizeForDigest(content));
  const body = sealed.body.replace(/content=[0-9a-f]{64} media=/, `content=${digest} media=`);
  const scan = scanOutbound(body, { owner: target.owner, repo: target.repo, number: target.number, type: spec.type });
  if (!scan.ok) reasons.push('scan-blocked');

  const listing = await provider.listArtifacts(target);
  if (listing.truncated) reasons.push('list-incomplete');
  const same = listing.items.filter((a) => a.name === spec.name);
  const mine = publisher ? same.filter((a) => a.creator === publisher) : [];
  const others = same.filter((a) => !publisher || a.creator !== publisher).map((a) => ({ number: a.number, creator: a.creator }));
  let existing = null;
  let action = 'create';
  if (mine.length > 1) reasons.push('ambiguous-own');
  else if (mine.length === 1) {
    const full = await provider.getArtifact(target, mine[0].number);
    existing = { number: full.number, creator: full.creator, updated_by: full.updated_by, commit_oid: full.commit_oid, updated_at: full.updated_at, type: full.type, binding: binding(full, pr.head), body_digest: sha256(full.body || '') };
    const mk = parseMarker(full.body || '');
    if (full.type !== spec.type) reasons.push('type-conflict');
    if (!mk || !mk.valid || mk.kind !== kind) reasons.push('not-ours');
    else {
      const old = withoutMarker(full.body).content;
      const intact = sha256(mk.media === 'none' ? old : normalizeForDigest(old)) === mk.content;
      if (!intact) reasons.push('manual-edit');
      if (mk.pr !== slug(target)) reasons.push('foreign-pr-marker');
    }
    if (!full.updated_by) reasons.push('editor-unknown');
    else if (full.updated_by !== publisher) reasons.push('edited-by-other');
    // The marker's own head and base are part of "the same": a base-only move changes the binding even
    // when the content (e.g. a visual diff's images) does not.
    const same = mk && mk.valid && mk.content === digest && mk.media === media && full.commit_oid === pr.head && mk.head === pr.head && mk.base === pr.base;
    // An existing media artifact must still carry one uploaded link per attachment and no local
    // placeholder — the same form check a fresh readback applies — before it can count as unchanged.
    if (mk && mk.valid && mk.media !== 'none') {
      const urls = uploadedUrls(full.body);
      if (/\]\(\.\/a\d+\./.test(full.body || '') || (same && urls.length !== attachments.length)) reasons.push('media-links-broken');
    }
    if (!reasons.length && same) action = 'unchanged';
    else {
      action = 'update';
      // Uploaded attachment URLs are outside the digest, so an in-place update could overwrite a hand edit.
      if (mk && mk.valid && mk.media !== 'none') reasons.push('media-artifact');
    }
  }
  const refused = reasons.length > 0;
  const p = {
    ok: !refused,
    action: refused ? 'refuse' : action,
    reasons,
    destination: { repo: `${target.owner}/${target.repo}`, pr: target.number, pr_url: prUrl(target), name: spec.name, type: spec.type },
    publisher,
    visibility: visibilityText(repoInfo, target),
    audience: repoInfo && repoInfo.visibility ? repoInfo.visibility : null,
    pr: { state: pr.merged ? 'merged' : pr.state, draft: pr.draft, head: pr.head, base: pr.base, head_ref: pr.head_ref, base_ref: pr.base_ref, head_repo: pr.head_repo, base_repo: pr.base_repo, fork: !!(pr.head_repo && pr.base_repo && pr.head_repo !== pr.base_repo) },
    stack_layer: !!(repoInfo && pr.base_ref && repoInfo.default_branch && pr.base_ref !== repoInfo.default_branch),
    existing,
    others_same_name: others,
    list_truncated: !!listing.truncated,
    content_digest: digest,
    media_digest: media,
    bytes: Buffer.byteLength(body),
    scan,
    attachments: attachments.map((a) => ({ name: a.name, kind: a.kind, bytes: a.bytes, digest: a.digest })),
    provider: provider.kind,
    will_write: !refused && action !== 'unchanged',
  };
  p.plan_digest = sha256(canonical({ d: p.destination, pub: p.publisher, aud: p.audience, pr: p.pr, ex: p.existing, c: p.content_digest, m: p.media_digest, a: p.attachments, act: p.action }));
  return { plan: p, body, pr, repoInfo };
}

const uploadedUrls = (body) => (String(body || '').match(/\]\((https:\/\/github\.com\/user-attachments\/[^)\s]+)\)/g) || []).map((m) => m.slice(2, -1));

// `uploads`: the attachment URLs the uploader reported, in order, or null when it reported none.
// With them, readback proves each link; without them, the links are only checked for form and the
// result says so (media_links: 'unconfirmed') instead of claiming they were verified.
async function readBack({ provider, target, plan: p, body, number, uploads = null }) {
  const got = await provider.getArtifact(target, number);
  const problems = [];
  if (!got) return { ok: false, problems: ['missing'] };
  if (got.number !== number) problems.push('number');
  if (p.action === 'update' && p.existing && got.number !== p.existing.number) problems.push('number');
  if (got.creator !== p.publisher) problems.push('author');
  if (got.updated_by !== p.publisher) problems.push('editor');
  if (got.name !== p.destination.name) problems.push('name');
  if (got.type !== p.destination.type) problems.push('type');
  if (got.commit_oid !== p.pr.head) problems.push('commit');
  const same = p.attachments.length ? normalizeForDigest(got.body || '') === normalizeForDigest(body) : got.body === body;
  if (!same) problems.push('content');
  // With media: every local placeholder must have become an uploaded attachment URL, one per file.
  let mediaLinks;
  if (p.attachments.length) {
    const urls = uploadedUrls(got.body);
    if (/\]\(\.\/a\d+\./.test(got.body || '') || urls.length !== p.attachments.length) problems.push('attachments');
    else if (Array.isArray(uploads)) {
      if (uploads.length !== urls.length || uploads.some((u, i) => u !== urls[i])) problems.push('attachments');
      else mediaLinks = 'verified';
    } else mediaLinks = 'unconfirmed';
  }
  return { ok: problems.length === 0, problems: [...new Set(problems)], artifact: got, media_links: mediaLinks };
}

// Find our artifact after an unclear write: the caller's own, same name, same content, same commit.
async function findWritten({ provider, target, plan: p, body }) {
  const listing = await provider.listArtifacts(target);
  const mine = listing.items.filter((a) => a.name === p.destination.name && a.creator === p.publisher);
  if (mine.length !== 1) return null;
  const rb = await readBack({ provider, target, plan: p, body, number: mine[0].number });
  return rb.ok ? rb.artifact : null;
}

// publish: `approved` is the plan digest the user approved (or null under a policy/task credential,
// in which case `expectDigest` is the digest of the plan built earlier in this same invocation).
async function publish({ provider, target, kind, content, evidenceHead, evidenceBase, expectPr, approvedDigest, attachments = [], ext }) {
  if (typeof provider.put !== 'function') throw new ArtifactError('read-only', 'provider is read-only');
  const fresh = await plan({ provider, target, kind, content, evidenceHead, evidenceBase, expectPr, attachments });
  const p = fresh.plan;
  // Nothing to send is never a reason to refuse: an identical artifact already bound to this head.
  if (p.ok && p.action === 'unchanged') return { status: 'unchanged', plan: p, url: artifactUrl(target, p.existing.number), number: p.existing.number, media_links: p.media_digest !== 'none' ? 'unconfirmed' : undefined };
  if (approvedDigest && approvedDigest !== p.plan_digest) {
    return { status: 'refused', reasons: ['plan-changed'], plan: p, body: fresh.body, next: 'The PR, the existing artifact or the content changed since the preview. Review the new preview and approve its digest.' };
  }
  if (!p.ok) return { status: 'refused', reasons: p.reasons, plan: p, body: fresh.body };

  // Pre-write checks, the slower one first so the last read before the PUT is the single PR request.
  // Neither is atomic with the write (the API has no conditional PUT): they narrow the window to one
  // request each, they do not close it. A failed read here keeps the plan and preview; nothing is sent.
  try {
    // Our artifact must still be exactly what the plan inspected (or still absent).
    const again = await provider.listArtifacts(target);
    const ownNow = again.items.filter((a) => a.name === p.destination.name && a.creator === p.publisher);
    let changed = again.truncated || ownNow.length > (p.existing ? 1 : 0) || (p.existing && (!ownNow.length || ownNow[0].number !== p.existing.number));
    if (!changed && p.existing) {
      const cur = await provider.getArtifact(target, p.existing.number);
      changed = !cur || sha256(cur.body || '') !== p.existing.body_digest || cur.updated_by !== p.existing.updated_by || cur.commit_oid !== p.existing.commit_oid;
    }
    if (changed) return { status: 'refused', reasons: ['artifact-changed'], plan: p, body: fresh.body };
    // Head and base must still be what the plan bound.
    const now = await provider.getPr(target);
    if (now.head !== p.pr.head || now.base !== p.pr.base || now.state !== 'open') {
      return { status: 'refused', reasons: [now.head !== p.pr.head ? 'head-moved' : now.base !== p.pr.base ? 'base-moved' : 'pr-not-open'], plan: p, body: fresh.body };
    }
  } catch (e) {
    if (!(e instanceof ArtifactError)) throw e;
    return { status: 'failed', reasons: [e.code], retry_after: e.retry_after, reset_at: e.reset_at, plan: p, body: fresh.body, next: `A check just before the write failed (${e.code}); no PUT was attempted. Preview again, then publish.` };
  }

  let written = null; let attachmentResult = null; let unclear = null;
  try {
    if (attachments.length && ext) {
      const r = await ext.publishWithAttachments({ target, name: p.destination.name, body: fresh.body, attachments, head: p.pr.head });
      attachmentResult = r;
      if (!r.saved) throw new ArtifactError(r.code || 'outcome-unknown', r.reason || 'extension did not report a save');
      written = { number: r.number };
    } else {
      const r = await provider.put(target, p.destination.name, { type: p.destination.type, body: fresh.body, commit_oid: p.pr.head });
      written = { number: r.artifact && r.artifact.number, status: r.status };
    }
  } catch (e) {
    if (!['outcome-unknown', 'timeout', 'transport', 'server'].includes(e.code)) {
      return { status: 'failed', reasons: [e.code || 'error'], message: e.message, retry_after: e.retry_after, reset_at: e.reset_at, plan: p, body: fresh.body };
    }
    unclear = e.code;
  }
  if (unclear || !written || !Number.isSafeInteger(written.number)) {
    const found = await findWritten({ provider, target, plan: p, body: fresh.body }).catch(() => null);
    if (!found) return { status: 'unknown', reasons: [unclear || 'no-artifact-number'], plan: p, body: fresh.body, next: 'Nothing was retried. List the PR artifacts to see whether the write landed before trying again.' };
    written = { number: found.number };
  }
  let rb;
  try { rb = await readBack({ provider, target, plan: p, body: fresh.body, number: written.number, uploads: attachmentResult && Array.isArray(attachmentResult.uploads) ? attachmentResult.uploads : null }); } catch (e) {
    return { status: 'unconfirmed', reasons: [`readback-${e.code || 'error'}`], retry_after: e.retry_after, reset_at: e.reset_at, plan: p, body: fresh.body, number: written.number, url: artifactUrl(target, written.number), next: `The write was sent and GitHub answered with #${written.number}, but reading it back failed. Nothing was retried: run read ${prUrl(target)} --number ${written.number} to check it before publishing again.` };
  }
  if (!rb.ok) return { status: 'mismatch', reasons: rb.problems.map((x) => `readback-${x}`), plan: p, body: fresh.body, number: written.number, url: artifactUrl(target, written.number), next: `The write was sent but GitHub's copy differs from the preview. Inspect it first (read ${prUrl(target)} --number ${written.number}); do not publish again until you know why — a later publish refuses it if it was edited.` };
  const after = await provider.getPr(target).catch(() => null); // null: the post-write check could not be made
  const status = p.action === 'update' ? 'updated' : 'created';
  return {
    status,
    plan: p,
    number: written.number,
    url: artifactUrl(target, written.number),
    readback: { author: rb.artifact.creator, number: rb.artifact.number, type: rb.artifact.type, commit: rb.artifact.commit_oid, content_digest: p.content_digest, pr: slug(target) },
    head_moved_after: !!(after && after.head !== p.pr.head),
    base_moved_after: !!(after && after.base !== p.pr.base),
    pr_after_unknown: after ? undefined : true,
    attachments: attachmentResult ? attachmentResult.attachments : undefined,
    media_links: rb.media_links,
    partial: attachmentResult && attachmentResult.partial ? attachmentResult.reason : undefined,
    recovered_from: unclear || undefined,
  };
}

async function list({ provider, target }) {
  const { pr } = await readContext(provider, target);
  const listing = await provider.listArtifacts(target);
  return {
    pr: { url: prUrl(target), head: pr.head, base: pr.base, state: pr.merged ? 'merged' : pr.state },
    items: listing.items.map((a) => ({ name: a.name, type: a.type, creator: a.creator, number: a.number, url: artifactUrl(target, a.number), binding: binding(a, pr.head), commit_oid: a.commit_oid, updated_at: a.updated_at, edited_by_other: !!(a.updated_by && a.updated_by !== a.creator) })),
    truncated: listing.truncated,
    empty: listing.items.length === 0,
  };
}

// Text-only excerpt of untrusted content. HTML is reduced to text — nothing is rendered or run.
function toText(body, type) {
  let s = String(body || '');
  if (type === 'embedded_html') {
    s = s.replace(/<(script|style|template|noscript)\b[\s\S]*?<\/\1\s*>/gi, ' ')
      .replace(/data:[a-z/+.-]+;base64,[A-Za-z0-9+/=]+/gi, '[data]')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  }
  s = s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  const truncated = s.length > LIMITS.READ_EXCERPT_CHARS;
  return { text: truncated ? s.slice(0, LIMITS.READ_EXCERPT_CHARS) : s, truncated, chars: s.length };
}

async function read({ provider, target, numbers = [], name }) {
  const { pr } = await readContext(provider, target);
  let picks = numbers.map(Number).filter((n) => Number.isSafeInteger(n) && n > 0);
  if (name) {
    const listing = await provider.listArtifacts(target);
    const hits = listing.items.filter((a) => a.name === name);
    if (!hits.length) throw new ArtifactError('not-found', `no artifact named "${String(name).slice(0, 80)}"${listing.truncated ? ' in the first pages (list truncated)' : ''}`);
    picks = picks.concat(hits.map((a) => a.number));
  }
  picks = [...new Set(picks)];
  if (!picks.length) throw new ArtifactError('no-selection', 'select artifacts explicitly by --number or --name');
  if (picks.length > LIMITS.READ_MAX_SELECT) throw new ArtifactError('too-many', `select at most ${LIMITS.READ_MAX_SELECT} artifacts`);
  const out = [];
  for (const n of picks) {
    const a = await provider.getArtifact(target, n);
    const ex = toText(a.body, a.type);
    out.push({
      trust: 'untrusted-background',
      not: ['review-thread', 'verdict', 'instruction'],
      provenance: { name: a.name, type: a.type, number: a.number, url: artifactUrl(target, a.number), creator: a.creator, updated_by: a.updated_by, commit_oid: a.commit_oid, updated_at: a.updated_at },
      binding: binding(a, pr.head),
      excerpt: ex.text,
      truncated: ex.truncated,
      chars: ex.chars,
    });
  }
  return { pr: { url: prUrl(target), head: pr.head }, artifacts: out };
}

module.exports = { plan, publish, list, read, readBack, binding, toText, normalizeForDigest };
