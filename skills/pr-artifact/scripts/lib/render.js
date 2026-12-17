'use strict';

// Renderers for the three Markdown artifacts and the provenance marker they share.
// Every value that reaches a body has been typed by evidence.js or cleaned here; renderers never
// interpolate caller text into Markdown structure (tables use cell(), prose uses para()).

const { MARKER_PREFIX, sha256, short, ArtifactError, LIMITS } = require('./common');
const { cleanText, cell } = require('./sanitize');

const ICON = { pass: '✅ pass', fail: '❌ fail', pending: '⏳ pending', stale: '⚠️ stale', unknown: '❔ unknown', none: '— none', skipped: '⏭ skipped', timeout: '⏳ timeout', 'not-run': '— not run', 'not-provided': '— not provided', cancelled: '❌ cancelled' };
const icon = (v) => ICON[v] || ICON.unknown;
// Prose: no code fences (no snippet smuggling), no raw HTML.
const para = (v, max) => cleanText(v, { max }).replace(/```+/g, '').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ── Marker ────────────────────────────────────────────────────────────────
function withoutMarker(body) {
  const lines = String(body).split('\n');
  const i = lines.findIndex((l, idx) => idx < 3 && l.startsWith(MARKER_PREFIX));
  if (i === -1) return { content: String(body), marker: null };
  const marker = lines[i];
  lines.splice(i, 1);
  return { content: lines.join('\n'), marker };
}

function parseMarker(body) {
  const { content, marker } = withoutMarker(body || '');
  if (!marker) return null;
  const m = marker.match(/^<!-- sd0x-pr-artifact:v1 kind=([a-z-]+) pr=(\S+) head=([0-9a-f]+) base=([0-9a-f]+) content=([0-9a-f]{64}) media=([0-9a-f]{64}|none) -->$/);
  if (!m) return { valid: false };
  return { valid: true, kind: m[1], pr: m[2], head: m[3], base: m[4], content: m[5], media: m[6], intact: sha256(content) === m[5] };
}

// Insert the marker: first line for Markdown, right after <!DOCTYPE html> for HTML.
// `media` is the digest of the ordered attachment digests, or 'none'.
function seal(content, { kind, pr, head, base, html = false, media = 'none' }) {
  const digest = sha256(content);
  const marker = `${MARKER_PREFIX}kind=${kind} pr=${pr} head=${head} base=${base} content=${digest} media=${media} -->`;
  if (html) {
    const lines = content.split('\n');
    if (!/^<!DOCTYPE html>$/i.test(lines[0])) throw new ArtifactError('bad-html', 'HTML must start with <!DOCTYPE html>');
    lines.splice(1, 0, marker);
    return { body: lines.join('\n'), digest };
  }
  return { body: `${marker}\n${content}`, digest };
}

const footer = (kind) => `\n---\n<sub>sd0x-dev-flow /pr-artifact · ${kind} · Results are reported side by side and independently; this artifact changes no gate, check or review state, and it is not a GitHub review or approval.</sub>\n`;

// ── sd0x-verification ─────────────────────────────────────────────────────
function localScope(local, pr) {
  if (!local) return 'not provided';
  const snap = local.isolated ? ', isolated snapshot' : '';
  if (!local.tested_oid) return `local tree, commit unknown${snap}`;
  if (local.tested_oid !== pr.head) return `commit \`${short(local.tested_oid)}\` — **not the current PR head** (stale)`;
  if (local.tree === 'dirty') return `PR head \`${short(pr.head)}\` **plus uncommitted local changes** — not evidence for the PR head alone`;
  if (local.tree === 'clean') return `PR head \`${short(pr.head)}\`, clean tree${snap}`;
  return `PR head \`${short(pr.head)}\`, tree state unknown${snap}`;
}

// A pass needs complete, consistent counts: total, pass and fail known, and every test accounted
// for (node:test: tests = pass + fail + cancelled + skipped + todo). Anything less is unknown.
function localVerdict(local, pr) {
  if (!local || !local.tests) return 'unknown';
  const t = local.tests;
  const failed = (t.fail || 0) > 0 || (t.cancelled || 0) > 0;
  let v;
  if (failed) v = 'fail';
  else if (t.total === null || t.pass === null || t.fail === null || t.total === 0) return 'unknown';
  else if (t.pass + t.fail + (t.cancelled || 0) + (t.skipped || 0) + (t.todo || 0) !== t.total) return 'unknown';
  else v = 'pass';
  if (local.tested_oid !== pr.head || local.tree !== 'clean') return v === 'fail' ? 'fail' : 'stale';
  return v;
}

function ciView(ci, pr) {
  if (!ci) return { verdict: 'not-provided', scope: 'not provided', note: null };
  if (!ci.head) return { verdict: ci.verdict === 'pass' ? 'unknown' : ci.verdict, scope: 'commit unknown', note: 'CI evidence does not name the commit it ran for' };
  if (ci.head !== pr.head) return { verdict: ci.verdict === 'fail' ? 'fail' : 'stale', scope: `commit \`${short(ci.head)}\` — not the current PR head`, note: `CI evidence is for \`${short(ci.head)}\`; the PR head is now \`${short(pr.head)}\`` };
  const events = new Set([...(ci.events || []), ...ci.runs.map((r) => r.event)].filter(Boolean));
  const parts = [];
  if (events.has('pull_request')) parts.push('`pull_request`: head merged with the base of that moment');
  if (events.has('push')) parts.push('`push`: the head commit itself');
  if (!parts.length) parts.push('head `' + short(pr.head) + '`');
  return { verdict: ci.verdict, scope: parts.join('; '), note: ci.reasons.includes('base-moved') ? 'the base moved after the run started — merge result is stale' : null };
}

// What a time means. `ran` is when the run itself happened (supplied with the result); `collected`
// is when /pr-artifact gathered a result whose own run time was not supplied — never a run time;
// `recorded` is an older record that did not say which.
function when(at, kind) {
  if (!at) return 'unknown';
  if (kind === 'ran') return `ran ${at}`;
  // The time stays last in its cell: the outbound scan reads a timestamp followed by text as a log line.
  if (kind === 'collected') return `collected (run time not supplied) ${at}`;
  return `recorded ${at}`;
}

function ciWhen(ci) {
  if (!ci) return '—';
  const starts = ci.runs.map((r) => r.started_at).filter(Boolean).sort();
  const updates = ci.runs.map((r) => r.updated_at).filter(Boolean).sort();
  const runTimes = starts.length || updates.length
    ? `GitHub run${ci.runs.length > 1 ? 's' : ''}: ${starts.length ? `started ${starts[0]}` : 'start unknown'}${updates.length ? ` · last updated ${updates[updates.length - 1]}` : ''}`
    : 'run time not supplied';
  return ci.at ? `${runTimes}<br>collected ${ci.at}` : runTimes;
}

function testsCell(t) {
  if (!t) return 'not provided';
  const f = (k, label) => (t[k] === null || t[k] === undefined ? null : `${t[k]} ${label}`);
  return [f('total', 'total'), f('pass', 'pass'), f('fail', 'fail'), f('skipped', 'skipped'), f('todo', 'todo'), f('cancelled', 'cancelled')].filter(Boolean).join(' · ') || 'not provided';
}

function renderVerification({ ev, pr, target, repoInfo }) {
  const lv = localVerdict(ev.local, pr);
  const ci = ciView(ev.ci, pr);
  const reviews = ev.reviews || [];
  const revSummary = reviews.length ? reviews.map((r) => `${r.gate} ${icon(r.verdict)}`).join(' · ') : 'not provided';
  const L = [];
  // A failing verify or review is never left out of the headline next to a green CI.
  const bad = (v) => v && !['pass', 'not-run', 'not-provided', 'none'].includes(v);
  const omitted = ev.reviews_omitted || {};
  const omittedBad = Object.entries(omitted).filter(([k]) => bad(k)).reduce((n, [, c]) => n + c, 0);
  const omittedAll = Object.values(omitted).reduce((n, c) => n + c, 0);
  const alsoFailed = [
    ...(ev.verify && bad(ev.verify.verdict) ? [`verify ${icon(ev.verify.verdict)}`] : []),
    ...reviews.filter((r) => bad(r.verdict)).map((r) => `${r.gate} ${icon(r.verdict)}`),
    ...(omittedBad ? [`+${omittedBad} more non-passing review(s) not listed`] : []),
  ];
  // Absent evidence is "not provided", never "not run": the run may well have happened elsewhere.
  const lvShown = ev.local ? lv : 'not-provided';
  L.push(`# sd0x-verification — CI ${icon(ci.verdict)} · local tests ${icon(lvShown)}${alsoFailed.length ? ` · ${alsoFailed.join(' · ')}` : ''}`);
  L.push('');
  L.push(`**Version**: PR [${target.owner}/${target.repo}#${target.number}](https://github.com/${target.owner}/${target.repo}/pull/${target.number}) · head \`${pr.head}\` · base \`${pr.base}\` (\`${cell(pr.base_ref, { max: 100 })}\`)`);
  L.push('');
  L.push(`**Results**: CI ${icon(ci.verdict)} · local tests ${icon(lvShown)} · verify ${icon(ev.verify ? ev.verify.verdict : 'not-provided')} · review ${revSummary}`);
  L.push('');
  L.push('| Layer | Result | What it ran on | Source | When |');
  L.push('|---|---|---|---|---|');
  if (ev.local) L.push(`| Local tests | ${icon(lv)} — ${testsCell(ev.local.tests)} | ${localScope(ev.local, pr)} | ${cell(ev.local.command || 'unknown command')}${ev.local.runner ? ` (${cell(ev.local.runner)})` : ''} | ${when(ev.local.at, ev.local.at_kind)} |`);
  else L.push('| Local tests | — not provided | — | — | — |');
  // The verify verdict carries its own scope; older evidence without one falls back to the local run's.
  const verifyScope = ev.verify && (ev.verify.scoped || ev.verify.tested_oid || ev.verify.tree !== 'unknown') ? localScope(ev.verify, pr) : localScope(ev.local, pr);
  if (ev.verify) L.push(`| Verify | ${icon(ev.verify.verdict)}${ev.verify.steps.length ? ` — ${ev.verify.steps.map((s) => `${cell(s.name)} ${icon(s.status)}`).join(', ')}` : ''} | ${verifyScope} | /verify${ev.verify.mode ? ` (${cell(ev.verify.mode)})` : ''} | ${when(ev.verify.at, ev.verify.at_kind)} |`);
  else L.push('| Verify | — not provided | — | — | — |');
  for (const r of reviews) L.push(`| ${r.gate === 'precommit' ? 'Gate: precommit' : `Independent review: ${cell(r.gate)}`} | ${icon(r.verdict)} | ${r.verdict === 'stale' ? 'an earlier tree (edited since the verdict)' : 'local tree at review time'} | ${cell(r.reviewer || r.source || 'unknown')} | ${when(r.at, r.at_kind)} |`);
  if (!reviews.length) L.push('| Independent review | — not provided | — | — | — |');
  if (omittedAll) L.push(`| Independent review | +${omittedAll} more verdict(s) not listed: ${Object.entries(omitted).map(([k, c]) => `${c} ${k}`).join(', ')} | — | — | — |`);
  const runName = (r) => cell(r.workflow || (r.id === null ? 'run (no id)' : `run ${r.id}`));
  const runLinks = ev.ci && ev.ci.runs.length ? ev.ci.runs.map((r) => (r.url ? `[${runName(r)} ${icon(r.state)}](${r.url})` : `${runName(r)} ${icon(r.state)}`)).join('<br>') : 'no runs';
  const more = ev.ci && ev.ci.runs_total > ev.ci.runs.length ? `<br>+${ev.ci.runs_total - ev.ci.runs.length} more run(s) not listed (counted in the verdict)` : '';
  L.push(`| CI | ${icon(ci.verdict)} | ${ci.scope} | ${ev.ci ? `${cell(ev.ci.source)}: ${runLinks}${more}` : '—'} | ${ciWhen(ev.ci)} |`);
  L.push('');
  if (ev.extra && ev.extra.length) {
    L.push('## Supporting evidence');
    L.push('');
    L.push('| From | Claim | Result | Reference |');
    L.push('|---|---|---|---|');
    for (const x of ev.extra) L.push(`| /${x.source} | ${cell(x.claim)} | ${cell(x.result)} | ${cell(x.ref || '—')} |`);
    L.push('');
  }
  const limits = [...(ev.limits || [])];
  if (ci.note) limits.unshift(ci.note);
  if (pr.head_repo && pr.base_repo && pr.head_repo !== pr.base_repo) limits.push('Head is on a fork: CI for fork PRs may run with reduced permissions or need approval.');
  if (pr.base_ref && repoInfo && repoInfo.default_branch && pr.base_ref !== repoInfo.default_branch) limits.push(`Base is \`${cell(pr.base_ref)}\`, not the default branch — this is one layer of a stack; other layers have their own reports.`);
  L.push('## Limits');
  L.push('');
  L.push(limits.length ? limits.map((s) => `- ${para(s, 240)}`).join('\n') : '- None recorded.');
  L.push('');
  L.push('## Unknowns');
  L.push('');
  const unknowns = [...(ev.unknowns || [])];
  if (!ev.local) unknowns.push('No local test evidence was supplied to this report (not provided — it may have run elsewhere).');
  if (!ev.verify) unknowns.push('No /verify result was supplied to this report (not provided — it may have run elsewhere).');
  if (!ev.ci) unknowns.push('No CI evidence was supplied to this report (not provided).');
  L.push(unknowns.length ? unknowns.map((s) => `- ${para(s, 240)}`).join('\n') : '- None recorded.');
  L.push('');
  L.push('Not included by design: raw logs, local paths, credentials, private links, the working tree, recap Q&A and handoff notes.');
  L.push(footer('sd0x-verification'));
  return L.join('\n');
}

// ── sd0x-walkthrough ──────────────────────────────────────────────────────
const FORBIDDEN_FIELDS = ['qa', 'questions', 'anticipated_questions', 'handoff', 'snippets', 'snippet', 'transcript', 'recap', 'worktree', 'diff', 'raw', 'logs'];

function rejectForbidden(input) {
  for (const k of Object.keys(input || {})) {
    if (FORBIDDEN_FIELDS.includes(k.toLowerCase())) throw new ArtifactError('forbidden-field', `field "${k}" is never published (Q&A, handoff, deep snippets, raw logs and working-tree content stay local)`);
  }
}

function checkMermaid(src) {
  const s = String(src || '').trim();
  const lines = s.split('\n');
  if (lines.length > 40) throw new ArtifactError('bad-diagram', 'diagram is longer than 40 lines');
  if (!/^(?:flowchart|graph|sequenceDiagram|stateDiagram(?:-v2)?)\b/.test(lines[0])) throw new ArtifactError('bad-diagram', 'only flowchart, graph, sequenceDiagram or stateDiagram are allowed');
  if (/(?:^|\s)click\s|%%\{|https?:|<\s*script|javascript:|```/i.test(s)) throw new ArtifactError('bad-diagram', 'diagram may not contain click handlers, init directives, links or fences');
  return lines.map((l) => cleanText(l, { max: 200 })).join('\n');
}

function filesInDiff(files, prFiles) {
  const allowed = new Set(prFiles.flatMap((f) => [f.filename, f.previous_filename].filter(Boolean)));
  const bad = files.filter((f) => !allowed.has(f));
  if (bad.length) throw new ArtifactError('outside-pr-diff', `${bad.length} file(s) are not part of this PR's diff`, { files: bad.map((b) => cleanText(b, { max: 120 })) });
}

// A repository path as a URL path: each segment percent-encoded (so `#`, `?`, `%` stay in the
// name), parentheses too (they would end a Markdown link), joined with `/`.
function blobPath(p) {
  return String(p).split('/').map((seg) => encodeURIComponent(seg).replace(/\(/g, '%28').replace(/\)/g, '%29')).join('/');
}

// `evidence[].file` is the structured file reference and is always checked against the diff.
// `ref` is free text — a test command, a CI run, a version, a time. The file references in it are
// checked against the diff too, by one closed grammar that fails closed (what could be a path is):
//   1. Words: Markdown code-span backticks only delimit; a `"…"` / `'…'` argument is one word.
//      Quote marks and surrounding punctuation are dropped from each word.
//   2. A location suffix is set aside: `:12`, `:12:3`, `:12:3-13:4`, `:12,13`, `#L3`, `#L3C2-L4`;
//      a trailing `:` is punctuation.
//   3. Never a file (closed list): URLs, options (`--test`), issue references (`owner/repo#12`,
//      `#12`), versions (`v1.2.3`, `1.2.3-rc.1+build.7`), dates and times, digits-only words
//      (`12/16`, `15:59:08`) unless a `/` and a location both appear or it starts with `./` / `../`
//      (`123/456:12` and `./123` are paths), two
//      upper-case words joined by one `/` with no location (`CI/CD`, `I/O`, `BACKEND/CLI`), and —
//      in a longer ref — a word containing `*` or `?` with no location (`node --test test/*.test.js`).
//   4. Otherwise a word containing `/` is a path (`scripts/deploy`, `and/or` alike); a word without
//      `/` is a file with an extension and a location (`cache.js:12`), or — when it is the whole
//      ref — with either one (`README.md`, `Makefile:12`).
// A leading `./` is dropped; a path with spaces is recognized quoted, or when the PR diff holds the
// whole ref (`docs/old notes.md:4`). `file` stays the structured, exact reference.
const EXT = /\.[A-Za-z][A-Za-z0-9]*$/;
const LOC = /^(.+?)(#L\d+(?:C\d+)?(?:-L?\d+(?:C\d+)?)?|:\d+(?:[:,-]\d+)*):?$/;
const trimToken = (t) => t.replace(/"/g, '').replace(/^[(\[{<']+/, '').replace(/[')\]}>,;:]+$/, '').replace(/'(?=[:#])/g, '').replace(/\.$/, '');
const isUrl = (t) => /^[a-z][a-z0-9+.-]*:\/\//i.test(t);
const ISSUE_REF = /^(?:[\w.-]+\/[\w.-]+)?#\d+$/;
const VERSION = /^v?\d+(?:\.\d+)+(?:[-+][0-9A-Za-z.-]+)*$/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}(?::\d{2}){0,2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
const NUMERIC = /^[\d.,:-]+$/;
const ACRONYM_PAIR = /^[A-Z][A-Z0-9&]*\/[A-Z][A-Z0-9&]*$/;
const GLOB = /[*?]/;
const norm = (p) => p.replace(/^(?:\.\/)+/, '');
// Shell-style words; a quote opens an argument only at the start of a word, so `it's` stays text.
const words = (r) => r.replace(/`/g, ' ').match(/(?<!\S)"[^"]*"\S*|(?<!\S)'[^']*'\S*|\S+/g) || [];

function judge(word, single) {
  const t = trimToken(word);
  if (!t || t.startsWith('-') || isUrl(t) || ISSUE_REF.test(t) || VERSION.test(t) || DATE_TIME.test(t)) return null;
  const m = t.match(LOC);
  const base = m ? m[1] : t;
  const slash = base.includes('/');
  if (base.includes(':') || ISSUE_REF.test(base) || VERSION.test(base) || DATE_TIME.test(base)) return null;
  if (NUMERIC.test(base.replace(/\//g, '')) && !(m && slash) && !/^\.\.?\//.test(base)) return null;
  if (!m && ACRONYM_PAIR.test(base)) return null;
  if (!m && !single && GLOB.test(base)) return null;
  if (slash) return norm(base);
  if (m && EXT.test(base)) return base;
  if (single && (m || EXT.test(base))) return base;
  return null;
}

function evidenceFiles(ref, allowed = new Set()) {
  const r = String(ref || '').trim();
  if (!r) return [];
  const whole = r.match(LOC);
  if (allowed.has(norm(r))) return [norm(r)];
  if (whole && allowed.has(norm(whole[1]))) return [norm(whole[1])];
  const ws = words(r);
  return [...new Set(ws.map((w) => judge(w, ws.length === 1)).filter(Boolean))];
}

function renderWalkthrough({ input, pr, target, prFiles }) {
  rejectForbidden(input);
  // Every submitted file is checked against the diff before the display cap; the rest are counted.
  const allFiles = Array.isArray(input.files) ? input.files : [];
  filesInDiff(allFiles.map((f) => String(f && f.path)), prFiles);
  const allEvidence = Array.isArray(input.evidence) ? input.evidence : [];
  const inDiff = new Set((prFiles || []).flatMap((f) => [f.filename, f.previous_filename].filter(Boolean)));
  filesInDiff(allEvidence.flatMap((e) => [e && e.file ? String(e.file) : null, ...evidenceFiles(e && e.ref, inDiff)]).filter(Boolean), prFiles);
  const files = allFiles.slice(0, LIMITS.LIST_ITEMS_MAX);
  const L = [];
  L.push(`# sd0x-walkthrough — ${para(input.title || `PR #${target.number}`, 120)}`);
  L.push('');
  L.push(`**Scope**: exactly the diff of PR #${target.number} at head \`${pr.head}\` against base \`${pr.base}\`.`);
  L.push('');
  L.push('## Why it changed');
  L.push('');
  L.push(para(input.why || 'Not provided.', 1200));
  L.push('');
  L.push('## Before → after');
  L.push('');
  L.push(`- **Before**: ${para(input.before || 'Not provided.', 600)}`);
  L.push(`- **After**: ${para(input.after || 'Not provided.', 600)}`);
  L.push('');
  if (input.diagram && input.diagram.mermaid) {
    const text = para(input.diagram.text, 1200);
    if (!text) throw new ArtifactError('bad-diagram', 'a diagram needs a text fallback (diagram.text)');
    L.push('## How it flows');
    L.push('');
    L.push(`Text version (the diagram below may render as plain code): ${text}`);
    L.push('');
    L.push('```mermaid');
    L.push(checkMermaid(input.diagram.mermaid));
    L.push('```');
    L.push('');
  }
  L.push('## Where to read');
  L.push('');
  L.push('| File | Change | Why look |');
  L.push('|---|---|---|');
  // A path that exists only on the base side (a removed file, or a rename's old name) may be absent
  // from the current base tip as well (the diff is against the merge base), so it links to the PR's
  // own Files view; everything else to the file at the head.
  const baseOnly = new Set();
  for (const pf of prFiles || []) {
    if (pf && pf.status === 'removed' && pf.filename) baseOnly.add(pf.filename);
    if (pf && pf.previous_filename) baseOnly.add(pf.previous_filename);
  }
  const headPaths = new Set((prFiles || []).filter((pf) => pf && pf.status !== 'removed').map((pf) => pf.filename));
  for (const f of files) {
    const p = String(f.path);
    const href = baseOnly.has(p) && !headPaths.has(p)
      ? `https://github.com/${target.owner}/${target.repo}/pull/${target.number}/files`
      : `https://github.com/${target.owner}/${target.repo}/blob/${pr.head}/${blobPath(p)}`;
    L.push(`| [\`${cell(f.path, { max: 200 })}\`](${href}) | ${cell(f.change || '—')} | ${cell(f.note || '—')} |`);
  }
  if (!files.length) L.push('| — | — | — |');
  if (allFiles.length > files.length) L.push(`| +${allFiles.length - files.length} more file(s) not listed | — | — |`);
  L.push('');
  const ev = Array.isArray(input.evidence) ? input.evidence.slice(0, LIMITS.LIST_ITEMS_MAX) : [];
  const extra = Array.isArray(input.extra) ? input.extra.filter((x) => x && ['bug-fix', 'code-investigate', 'feature-verify'].includes(x.source)).slice(0, 20) : [];
  L.push('## Evidence you can check');
  L.push('');
  if (!ev.length && !extra.length) L.push('- None provided.');
  for (const e of ev) {
    const loc = e.file ? `\`${cell(e.file, { max: 200 })}${Number.isSafeInteger(Number(e.line)) && Number(e.line) > 0 ? `:${Number(e.line)}` : ''}\`` : null;
    L.push(`- ${para(e.claim, 240)} — ${[loc, e.ref ? para(e.ref, 200) : null].filter(Boolean).join(' · ') || 'no reference'}`);
  }
  for (const x of extra) L.push(`- /${x.source}: ${para(x.claim, 200)} → ${para(x.result, 200)}`);
  L.push(footer('sd0x-walkthrough'));
  return L.join('\n');
}

// ── sd0x-review ───────────────────────────────────────────────────────────
const SEV = ['P0', 'P1', 'P2', 'Nit'];
function renderReview({ input, pr, target, prFiles }) {
  rejectForbidden(input);
  const allFindings = Array.isArray(input.findings) ? input.findings : [];
  filesInDiff(allFindings.filter((f) => f && f.file).map((f) => String(f.file)), prFiles);
  const findings = allFindings.slice(0, LIMITS.LIST_ITEMS_MAX);
  const L = [];
  L.push(`# sd0x-review — ${para(input.verdict || 'verdict not provided', 60)}`);
  L.push('');
  L.push(`**Reviewed**: PR #${target.number} head \`${pr.head}\` · base \`${pr.base}\` · reviewer ${para(input.reviewer || 'unknown', 60)}${input.tier ? ` · tier ${para(input.tier, 20)}` : ''}${input.at ? ` · ${para(input.at, 40)}` : ''}`);
  L.push('');
  L.push('This is a redacted summary of a local review, shared on request. It is not a GitHub review, does not approve or request changes, and its findings are not review threads.');
  L.push('');
  if (input.summary) { L.push(para(input.summary, 1200)); L.push(''); }
  L.push('| Severity | File | Finding | Status |');
  L.push('|---|---|---|---|');
  for (const f of findings) {
    const sev = SEV.includes(f.severity) ? f.severity : '?';
    L.push(`| ${sev} | ${f.file ? `\`${cell(f.file, { max: 200 })}\`${Number.isSafeInteger(f.line) ? `:${f.line}` : ''}` : '—'} | ${cell(f.issue, { max: 300 })} | ${cell(['open', 'fixed', 'deferred', 'wontfix'].includes(f.status) ? f.status : 'open')} |`);
  }
  if (!findings.length) L.push('| — | — | No findings recorded | — |');
  if (allFindings.length > findings.length) L.push(`| — | — | +${allFindings.length - findings.length} more finding(s) not listed | — |`);
  L.push(footer('sd0x-review'));
  return L.join('\n');
}

module.exports = { renderVerification, renderWalkthrough, renderReview, seal, parseMarker, withoutMarker, icon, localVerdict, ciView, checkMermaid, rejectForbidden, evidenceFiles, when };
