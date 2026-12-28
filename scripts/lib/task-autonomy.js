'use strict';

// Task autonomy (git-autonomy R8, 2026-11-16): the pure half of the task record, the policy
// resolution and the two mechanical checks — auto commit and goal publish. No I/O here;
// `scripts/review-state.js` reads git and the state directory and hands the facts in, so every
// decision below is a function of facts a test can construct. Contract:
// skills/smart-commit/references/task-contract.md and
// skills/push-ci/references/authorization-contract.md § Task autonomy.
//
// A record is a fact store, never a credential: what authorizes a commit or a push is the policy
// the user adopted plus their own task or goal, read at the behaviour layer. Nothing a hook, a tool
// result or this file writes can stand in for either.

const POLICY_ID = 'task-autonomy-v1';
const NEW_DEFAULTS = { auto_commit: 'on', goal_publish: 'draft' };
const LEGACY = { auto_commit: 'off', goal_publish: 'off' };

// Delivery endpoints (git-autonomy R9): how far a task goes on its own, narrowest first. `verify`
// leaves the checked change in the work tree, `commit` commits it locally, `draft-pr` also pushes,
// opens or updates one Draft PR and reads its CI. Chosen by the user for one task or for the
// repository; independent of whether a goal is being tracked.
const DELIVERY_POLICY_ID = 'task-autonomy-v2';
const ENDPOINTS = ['verify', 'commit', 'draft-pr'];
const rank = (e) => ENDPOINTS.indexOf(e);
const narrower = (a, b) => (rank(a) <= rank(b) ? a : b);

// The whole smart-commit exclusion list (skills/smart-commit/SKILL.md Step 3), matched on the path:
// a candidate that would be excluded makes the commit a subset of the verified tree.
const SENSITIVE = [
  /(^|\/)\.env/, /\.pem$/, /\.key$/, /\.p12$/, /(^|\/)id_rsa/, /(^|\/)\.aws\/credentials$/,
  /\.secret$/, /(^|\/)credentials\.json$/, /(^|\/)\.npmrc$/, /(^|\/)token\.txt$/,
  /(^|\/)(node_modules|dist|\.cache)\//,
];
const isSensitive = (p) => SENSITIVE.some((re) => re.test(p));

// `git status --porcelain=v2 -z --untracked-files=all`: ordinary (1), rename/copy (2, whose origin
// path is the next NUL field), unmerged (u) and untracked (?) entries. `staged` is the index column,
// `unstaged` the work-tree column.
function parseStatus(text) {
  const out = [];
  const f = String(text || '').split('\0');
  for (let i = 0; i < f.length; i++) {
    const rec = f[i];
    if (!rec) continue;
    const t = rec[0];
    if (t === '?') out.push({ path: rec.slice(2), kind: 'untracked', staged: false, unstaged: true, deleted: false });
    else if (t === '1') {
      const parts = rec.split(' ');
      const xy = parts[1];
      out.push({ path: parts.slice(8).join(' '), kind: 'changed', staged: xy[0] !== '.', unstaged: xy[1] !== '.', deleted: xy[1] === 'D' || (xy[0] === 'D' && xy[1] === '.') });
    } else if (t === '2') {
      const parts = rec.split(' ');
      const xy = parts[1];
      out.push({ path: parts.slice(9).join(' '), kind: 'renamed', staged: xy[0] !== '.', unstaged: xy[1] !== '.', deleted: false, orig: f[++i] });
    } else if (t === 'u') {
      out.push({ path: rec.split(' ').slice(10).join(' '), kind: 'unmerged', staged: true, unstaged: true, deleted: false });
    }
  }
  return out;
}

// Refnames this flow creates or targets: `git check-ref-format --branch` rules, narrowed to the
// characters a branch name in this workflow uses, and never option-shaped.
const BRANCH_RE = /^(?!.*\.\.)(?!.*\/\/)(?!.*@\{)(?!.*\.lock(?:\/|$))[A-Za-z0-9][A-Za-z0-9._/-]{0,199}$/;
const PROJECT_RE = /^[A-Z][A-Z0-9_]{1,19}$/;
const validBranch = (b) => typeof b === 'string' && BRANCH_RE.test(b) && !/[./]$/.test(b);

// Which policy is in force, and where it came from. Precedence: an explicit override `off` · the
// user's own recorded decision (kept outside the repository, per user; a granting override value
// counts only once that decision is `adopted`) · legacy. Legacy is the
// conservative reading of everything else — plugin-only use, a clone of a repository someone else
// set up: nothing in the repository is one user's consent for another, so the absence of the user's
// own decision never widens anything. A fresh `/codex-setup init` records the installing user's
// decision through the same channel. `adoption: pending` tells the model to ask once; a recorded
// decision, either way, is never asked about again.
//   override.<key> = { state: 'absent' | 'unknown' | 'value', value }
//   choice         = { endpoint, dest, base, time } — the user's recorded delivery choice for the
//                    repository. It replaces the older adopted / declined answer, whose meaning is
//                    fixed: `adopted` was consent to local commits and to publishing under a goal,
//                    never to publishing an ordinary task, so it reads as the `commit` endpoint
//   limits         = { commit: time, verify: time } — when the user said "never push here" / "never
//                    commit here": each a ceiling over every task choice made before it, in every
//                    worktree; it grants nothing
function resolvePolicy({ override = {}, decision = null, choice = null, decidedAt = null, limits = null } = {}) {
  let source;
  let base;
  let endpoint = 'verify';
  if (choice) {
    source = 'delivery';
    endpoint = choice.endpoint;
    base = { auto_commit: rank(endpoint) >= 1 ? 'on' : 'off', goal_publish: endpoint === 'draft-pr' ? 'draft' : 'off' };
  } else if (decision === 'adopted') {
    endpoint = 'commit';
    source = 'adopted';
    base = NEW_DEFAULTS;
  } else if (decision === 'declined') { source = 'declined'; base = LEGACY; }
  else { source = 'legacy'; base = LEGACY; }
  // A setting in the (tracked) override file can only NARROW: `off` wins for everyone, while a
  // granting value takes effect only for a user who adopted the mode — the file is shared, and a
  // teammate's `on` is not this user's consent.
  const pick = (k, allowed) => {
    const o = override[k];
    if (o && o.state === 'value' && o.value === 'off') return { value: 'off', from: 'override' };
    if (o && o.state === 'value' && allowed.includes(o.value)) {
      return base[k] !== 'off' ? { value: o.value, from: 'override' } : { value: 'off', from: 'override-needs-adoption' };
    }
    // An override that exists but cannot be read, or holds a value this does not recognise, narrows:
    // these two settings only ever grant.
    if (o && o.state === 'unknown') return { value: 'off', from: 'override-unreadable' };
    if (o && o.state === 'value') return { value: 'off', from: 'override-invalid' };
    return { value: base[k], from: source };
  };
  const ac = pick('auto_commit', ['on', 'off']);
  const gp = pick('goal_publish', ['draft', 'off']);
  const free = (k, ok) => (override[k] && override[k].state === 'value' && ok(override[k].value) ? override[k].value : null);
  // Only two explicit `off` values settle the question for a user who has not answered it.
  const settled = !decision && !choice && ac.value === 'off' && gp.value === 'off' && ac.from === 'override' && gp.from === 'override';
  // The shared file caps every unattended delivery, a task's own choice included: no automatic commit
  // means no commit endpoint, and no unattended publishing means no Draft PR endpoint.
  const closed = (r) => r.from.startsWith('override') && r.from !== 'override-needs-adoption' && r.value === 'off';
  const cap = closed(ac) ? 'verify' : closed(gp) ? 'commit' : 'draft-pr';
  return {
    policy: POLICY_ID,
    delivery: narrower(endpoint, cap),
    cap,
    chosen: choice ? choice.endpoint : null,
    grant: choice ? { dest: choice.dest || null, base: choice.base || null, shown: choice.shown || null } : null,
    decided_at: decidedAt,
    limits,
    auto_commit: ac.value,
    goal_publish: gp.value,
    base_branch: free('base_branch', validBranch) || 'main',
    jira_project: free('jira_project', (v) => PROJECT_RE.test(v)),
    source,
    sources: { auto_commit: ac.from, goal_publish: gp.from },
    adoption: choice ? 'chosen' : settled ? 'override' : decision || 'pending',
  };
}

// How far THIS task goes. The task's own instruction beats the repository's choice in both
// directions, with two limits: the shared file's cap, and a repository choice made later that is
// narrower — withdrawing for the repository also reaches the tasks already running.
//   grant  the destination and base a `draft-pr` choice was made for (null = made before that existed)
function effectiveDelivery(task, policy) {
  const repo = policy.delivery || (policy.auto_commit === 'on' ? 'commit' : 'verify');
  const own = task && task.delivery;
  const limit = tighter(task && task.limit, repoLimit(own, policy));
  if (!own || rank(own.endpoint) < 0) return limited({ endpoint: repo, from: 'repo', grant: policy.grant || null }, limit);
  const later = policy.decided_at && !(Date.parse(policy.decided_at) < Date.parse(own.time));
  let endpoint = narrower(own.endpoint, policy.cap || 'draft-pr');
  let from = 'task';
  if (later && rank(repo) < rank(endpoint)) { endpoint = repo; from = 'repo'; }
  return limited({ endpoint, from, grant: { dest: own.dest || null, base: own.base || null } }, limit);
}
// The repository's tightest ceiling that this task's own choice does not postdate. Each ceiling keeps
// its own time, so "never push here" said today does not renew an older "never commit here".
function repoLimit(own, policy) {
  const limits = policy.limits || {};
  const endpoint = ENDPOINTS.find((e) => limits[e] && !(own && Date.parse(limits[e]) < Date.parse(own.time)));
  return endpoint ? { endpoint } : null;
}
const tighter = (a, b) => (a && b ? (rank(b.endpoint) < rank(a.endpoint) ? b : a) : a || b);
// "Do not push" is a ceiling, never a choice: it lowers what would have happened and grants nothing.
function limited(d, limit) {
  return limit && rank(limit.endpoint) >= 0 && rank(limit.endpoint) < rank(d.endpoint) ? { ...d, endpoint: limit.endpoint, from: 'limit' } : d;
}
// The user's own words, for this task or for the repository, stop short of `need`: that outranks a
// goal's credential too. The shared file is not their words, so its cap is left out here.
function held(task, policy, need) {
  const active = task && task.status === 'active' ? task : null;
  const limit = tighter(active && active.limit, repoLimit(active && active.delivery, policy));
  if (limit && rank(limit.endpoint) < rank(need)) return true;
  const own = active && active.delivery ? active.delivery.endpoint : null;
  if (!own && !policy.chosen) return false;
  const said = effectiveDelivery(active, { delivery: policy.chosen || own, decided_at: policy.chosen ? policy.decided_at : null });
  return rank(said.endpoint) < rank(need);
}

// The recorded `draft-pr` choice a publish would rest on, or null. Its destination and base bind both
// credentials, also where the shared file or a limit has since lowered how far the task goes.
function publishGrant(task, policy) {
  const own = task && task.delivery;
  if (own) return own.endpoint === 'draft-pr' ? own : null;
  return policy.chosen === 'draft-pr' ? policy.grant : null;
}

function newTaskId(now = Date.now(), rand = Math.random) {
  return `T${now.toString(36)}${Math.floor(rand() * 36 ** 4).toString(36).padStart(4, '0')}`;
}

const tipOf = (task) => (task ? task.head_chain[task.head_chain.length - 1] : null);

function branchReasons(task, branch, protectedStatus, head) {
  const reasons = [];
  if (!branch) reasons.push('detached');
  else if (protectedStatus !== 1) reasons.push(protectedStatus === 0 ? 'protected' : 'protected-unknown');
  if (task && branch && task.branch && task.branch !== branch) reasons.push('branch-mismatch');
  if (task && head !== tipOf(task)) reasons.push('head-moved');
  return reasons;
}

// The auto-commit predicate. Facts:
//   task            the active record (null when none)
//   policy          resolvePolicy()
//   branch          current branch, or null when detached; protectedStatus 0 · 1 · 2
//   head            current HEAD OID
//   entries         parseStatus() of the work tree now
//   gatesPassed     every plane the dirty content requires is passed at `digest`
//   digest          the combined digest now (null = undigestable)
// The candidate is the WHOLE dirty set: v1 never commits a subset, because a subset's tree is not
// the tree the gates verified. Ownership is the task's own declaration (`task own`), checked against
// what git reports; a path nobody declared — another agent's file, a stray artefact — stops it.
//   batch           { descends, commitsPlanned } when a grouped commit is under way: HEAD left the
//                   task's tip; descends says whether the tip is still its ancestor, commitsPlanned
//                   whether every commit since sets only planned paths to their checked content. With the batch's check open
//                   (`task.last_check`), HEAD may move only by the batch's own groups: the effective
//                   tree must still digest to what that check recorded and every remaining dirty path
//                   must be one of its candidates — anything else is `batch-broken`, never `head-moved`
//                   silently accepted
function commitCheck({ task, policy, branch, protectedStatus, head, entries, gatesPassed, digest, batch = null }) {
  const reasons = [];
  if (!task || task.status !== 'active') reasons.push('no-task');
  if (rank(effectiveDelivery(task, policy).endpoint) < rank('commit')) reasons.push('policy-off');
  let br = branchReasons(task, branch, protectedStatus, head);
  if (task && task.last_check && br.includes('head-moved')) {
    const planned = new Set(task.last_check.candidate || []);
    const intact = Boolean(batch && batch.descends && batch.commitsPlanned) && digest !== null && digest === task.last_check.digest
      && entries.every((e) => planned.has(e.path));
    br = br.filter((r) => r !== 'head-moved');
    if (!intact) br.push('batch-broken');
  }
  reasons.push(...br);
  if (task && !task.baseline.clean) reasons.push('baseline-dirty');
  const candidate = entries.map((e) => e.path);
  if (!candidate.length) reasons.push('nothing-to-do');
  if (entries.some((e) => e.kind === 'unmerged')) reasons.push('unmerged');
  if (entries.some((e) => e.staged)) reasons.push('staged');
  const owned = new Set(task ? task.owned : []);
  const unowned = entries.filter((e) => !owned.has(e.path) || (e.orig && !owned.has(e.orig))).map((e) => e.path);
  if (unowned.length) reasons.push('unowned');
  const sensitive = candidate.filter(isSensitive);
  if (sensitive.length) reasons.push('sensitive');
  if (digest === null) reasons.push('undigestable');
  else if (!gatesPassed) reasons.push('gates-open');
  return { ok: reasons.length === 0, reasons, candidate, unowned, sensitive };
}

// The publish predicate — the mechanical half, shared by both credentials. `credential: 'goal'`:
// whether a goal the USER set is active is read at the behaviour layer and nowhere else.
// `credential: 'task'`: the task's delivery endpoint is `draft-pr`, and the destination and base are
// the ones that choice was made for. Facts as commitCheck, plus:
//   destDigest      digest of the push destination now (null = cannot tell)
//   ahead           commits the push would publish (null = cannot tell)
//   aheadOids       their OIDs; every one must be a commit this task made and verified — a reused
//                   branch can carry earlier local commits nobody reviewed, and those never ride along
//   aheadGates      every plane the ahead content requires is passed at `digest`
function publishCheck({ task, policy, branch, protectedStatus, head, entries, ahead, aheadOids = [], aheadGates, digest, credential = 'goal', destDigest = null }) {
  const reasons = [];
  if (!task || task.status !== 'active') reasons.push('no-task');
  const d = effectiveDelivery(task, policy);
  if (credential === 'task' ? d.endpoint !== 'draft-pr' : policy.goal_publish !== 'draft') reasons.push('policy-off');
  if (credential === 'goal' && held(task, policy, 'draft-pr')) reasons.push('held');
  const grant = publishGrant(task, policy) || (credential === 'task' && d.endpoint === 'draft-pr' ? {} : null);
  if (grant) {
    if (!grant.dest || grant.dest !== destDigest) reasons.push('destination-changed');
    if (!grant.base || !task || !task.base || task.base.name !== grant.base) reasons.push('base-changed');
  }
  reasons.push(...branchReasons(task, branch, protectedStatus, head));
  if (task && task.unverified) reasons.push('unverified-commit');
  if (entries.length) reasons.push('dirty');
  if (ahead === null) reasons.push('ahead-unknown');
  else if (ahead === 0) reasons.push('nothing-to-publish');
  else {
    const mine = new Set(task ? task.commits : []);
    if (aheadOids.length !== ahead || aheadOids.some((o) => !mine.has(o))) reasons.push('foreign-commits');
  }
  if (digest === null) reasons.push('undigestable');
  else if (!aheadGates) reasons.push('gates-open');
  return { ok: reasons.length === 0, reasons };
}

// Where the task stands against its endpoint, from evidence only. `missing` is ordered, so its first
// entry is the next step after a restart; a step whose evidence is absent, for another commit or
// anything but a pass is missing — never assumed done.
//   head         the task branch's commit now
//   openGates    planes still owed on the work tree
//   dirty        uncommitted paths the task did not start with, declared or not
function deliveryStatus({ task, endpoint, head, openGates = [], dirty = [] }) {
  const missing = [];
  if (openGates.length) missing.push('gates');
  const p = task.publish || {};
  const moved = head !== tipOf(task);
  if (rank(endpoint) >= rank('commit')) {
    if (dirty.length) missing.push('commit');
    // HEAD left the last commit this task verified. With a commit check still open, that is a commit
    // interrupted before `task committed`, which is the next step; without one, nobody accounts for it.
    if (moved) missing.push(task.last_check ? 'committed' : 'head-moved');
    if (task.unverified) missing.push('verified-commit');
  }
  const changed = task.owned.length > 0 || task.commits.length > 0 || dirty.length > 0 || moved;
  if (endpoint === 'draft-pr' && changed) {
    if (!head || p.pushed !== head) missing.push('push');
    if (!p.pr || p['pr-for'] !== head) missing.push('pr'); // reused, but updated and read back for each pushed commit
    if (p.ci !== 'pass' || !head || p['ci-for'] !== head) missing.push('ci');
  }
  return { endpoint, reached: missing.length === 0, missing, next: missing[0] || null };
}

// Review-loop history for one change. A slot's `rounds` counts failures since the last pass and is
// lost sight of on a pass; this replays every noted round, so the totals and the stall streak survive
// a compaction, a new session or a rotated reviewer thread. A round is comparable only when its
// open findings were recorded: an uncomparable round holds the streak where it was.
const STALL_AT = 3;
function loopStats(rounds) {
  const s = { rounds: 0, failed: 0, since_pass: 0, stall_streak: 0, stalls: 0, open: null };
  for (const r of rounds) {
    s.rounds += 1;
    if (r.verdict === 'pass' && r.noted === false) continue;   // a review said so; nobody has established it
    if (r.verdict === 'pass') { s.since_pass = 0; s.stall_streak = 0; s.open = null; continue; }
    s.failed += 1;
    s.since_pass += 1;
    if (!Array.isArray(r.open)) continue;
    if (s.open && s.open.length && r.open.length) {
      const now = new Set(r.open);
      if (s.open.some((k) => !now.has(k))) s.stall_streak = 0;
      else if (++s.stall_streak === STALL_AT) s.stalls += 1;
    } else s.stall_streak = 0;
    s.open = r.open;
  }
  return s;
}

module.exports = {
  DELIVERY_POLICY_ID, ENDPOINTS, effectiveDelivery, held, publishGrant, deliveryStatus, loopStats,
  POLICY_ID, NEW_DEFAULTS, LEGACY, BRANCH_RE, PROJECT_RE,
  narrower, isSensitive, parseStatus, resolvePolicy, validBranch, newTaskId, commitCheck, publishCheck,
};
