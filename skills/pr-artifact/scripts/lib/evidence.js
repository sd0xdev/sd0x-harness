'use strict';

// Evidence normalization. Every source — a node:test summary, /verify's summary.json,
// review-state's digest-bound verdicts, /watch-ci's JSON, scripts/ci-readback.js's output — is
// reduced to a small typed record. Only fields listed here survive; free text is cleaned and
// capped; local file paths (verify step logs) are read locally and never copied out.

const fs = require('fs');
const { OID, LIMITS } = require('./common');
const { cleanText } = require('./sanitize');

const VERDICTS = new Set(['pass', 'fail', 'pending', 'unknown', 'stale', 'none', 'timeout', 'skipped', 'not-run', 'not-provided', 'cancelled']);
const verdict = (v) => (VERDICTS.has(String(v)) ? String(v) : 'unknown');
// null, undefined and '' stay unknown — Number(null) is 0, and an absent count is not a zero count.
const int = (v) => (v === null || v === undefined || v === '' || typeof v === 'boolean' ? null : Number.isSafeInteger(Number(v)) && Number(v) >= 0 ? Number(v) : null);
const iso = (v) => (typeof v === 'string' && Number.isFinite(Date.parse(v)) ? new Date(Date.parse(v)).toISOString() : null);
const oid = (v) => (typeof v === 'string' && OID.test(v) ? v : null);
const atKind = (k) => (['ran', 'collected'].includes(k) ? k : 'recorded');
const list = (a, f) => (Array.isArray(a) ? a.slice(0, LIMITS.LIST_ITEMS_MAX).map(f).filter(Boolean) : []);

// node:test prints a summary in both reporters: TAP ("# pass 3") and spec ("ℹ pass 3").
function parseNodeTestSummary(text) {
  const out = {}; const seen = {}; const sums = { fail: 0, cancelled: 0 };
  const re = /^(?:#|ℹ)\s+(tests|suites|pass|fail|cancelled|skipped|todo|duration_ms)\s+([\d.]+)\s*$/gm;
  let m; let found = false;
  while ((m = re.exec(String(text || ''))) !== null) {
    out[m[1]] = Number(m[2]); seen[m[1]] = (seen[m[1]] || 0) + 1; found = true;
    if (m[1] in sums) sums[m[1]] += Number(m[2]);
  }
  if (!found) return null;
  // More than one summary in one log (several runs concatenated) is ambiguous: the totals are
  // unknown, but every failure or cancellation any of them reported is kept.
  if (['tests', 'pass', 'fail'].some((k) => seen[k] > 1)) {
    return { total: null, pass: null, fail: sums.fail || null, skipped: null, todo: null, cancelled: sums.cancelled || null, duration_ms: null, ambiguous: true };
  }
  return { total: int(out.tests), pass: int(out.pass), fail: int(out.fail), skipped: int(out.skipped), todo: int(out.todo), cancelled: int(out.cancelled), duration_ms: Number.isFinite(out.duration_ms) ? Math.round(out.duration_ms) : null };
}

function normTests(t) {
  if (!t || typeof t !== 'object') return null;
  const r = { total: int(t.total), pass: int(t.pass), fail: int(t.fail), skipped: int(t.skipped), todo: int(t.todo), cancelled: int(t.cancelled) };
  return Object.values(r).some((v) => v !== null) ? r : null;
}

// /verify writes summary.json with per-step logFile paths. The logs are read here, locally, only
// to extract node:test counts; the paths themselves are dropped.
function fromVerifySummary(summary, { readFile = (p) => fs.readFileSync(p, 'utf8') } = {}) {
  if (!summary || typeof summary !== 'object' || !Array.isArray(summary.steps)) return null;
  // Counts are summed over every test step (unit, integration, …), so a later passing suite never
  // hides an earlier failing one; if any test step's counts cannot be read, the totals are unknown.
  let tests = null; let incomplete = false; let knownFail = 0; let knownCancelled = 0;
  for (const s of summary.steps) {
    if (!s || !/test/i.test(String(s.name)) || s.status === 'skip') continue;
    let t = null;
    try { t = s.logFile ? parseNodeTestSummary(readFile(s.logFile)) : null; } catch { t = null; }
    // A suite counts only with its total, pass and fail all read — a missing fail count is not zero.
    if (t) { knownFail += t.fail || 0; knownCancelled += t.cancelled || 0; }
    // Each suite must add up on its own before it is summed, so two inconsistent suites can never
    // cancel out into a consistent total.
    const parts = t ? (t.pass || 0) + (t.fail || 0) + (t.cancelled || 0) + (t.skipped || 0) + (t.todo || 0) : -1;
    if (!t || t.total == null || t.pass == null || t.fail == null || parts !== t.total) { incomplete = true; continue; }
    tests = tests || {};
    for (const k of ['total', 'pass', 'fail', 'skipped', 'todo', 'cancelled']) if (t[k] != null) tests[k] = (tests[k] || 0) + t[k];
  }
  // Incomplete totals are unknown — but a failure any suite did report is kept, so it still fails.
  if (incomplete) tests = knownFail || knownCancelled ? { total: null, pass: null, fail: knownFail || null, skipped: null, todo: null, cancelled: knownCancelled || null } : null;
  return {
    verdict: summary.overallPass === true ? 'pass' : summary.overallPass === false ? 'fail' : 'unknown',
    mode: cleanText(summary.mode, { max: 20 }) || null,
    steps: list(summary.steps, (s) => ({ name: cleanText(s.name, { max: 60 }), status: s.status === 'skip' ? 'skipped' : s.code === 0 ? 'pass' : 'fail' })),
    tests,
    tests_incomplete: incomplete,
    tested_oid: oid(summary.headSha || summary.head || summary.sha),
    // verify-runner stamps the run itself (`generatedAt`, when it started) — a run time, not a collection time.
    ran_at: iso(summary.generatedAt),
  };
}

// review-state.js check --format=json → per-plane verdicts, honest about staleness: a verdict noted
// against another tree digest is `stale`, never `pass`. `noted: false` covers a missing, unreadable
// or invalid record, which cannot show the gate never ran: it is `not-provided`, never `not-run`.
function fromReviewState(check) {
  if (!check || typeof check !== 'object') return [];
  const out = [];
  for (const gate of ['code_review', 'doc_review', 'precommit']) {
    const s = check[gate];
    if (!s || typeof s !== 'object') continue;
    let v = 'not-provided';
    if (s.noted) v = s.passed ? 'pass' : (s.verdict === 'pass' && !s.digest_match) ? 'stale' : verdict(s.verdict);
    out.push({ gate, verdict: v, reviewer: gate === 'precommit' ? 'precommit-runner' : null, source: 'review-state' });
  }
  return out;
}

function runUrl(u) {
  return typeof u === 'string' && /^https:\/\/github\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+\/actions\/runs\/\d+(?:\/job\/\d+)?$/.test(u) ? u : null;
}

function normRun(r) {
  if (!r || typeof r !== 'object') return null;
  // A run id is a positive integer (a number, or a string of digits) — blank, zero or anything else is unusable.
  const rawId = r.id ?? r.databaseId;
  const id = (typeof rawId === 'number' || (typeof rawId === 'string' && /^\d+$/.test(rawId))) && Number.isSafeInteger(Number(rawId)) && Number(rawId) > 0 ? Number(rawId) : null;
  let state = r.state;
  if (!state) state = r.status && r.status !== 'completed' ? 'pending' : r.conclusion === 'success' ? 'pass' : ['skipped', 'neutral'].includes(r.conclusion) ? 'skipped' : r.conclusion ? 'fail' : 'unknown';
  // A run without a usable id still counts: its failure stays a failure, and a pass that cannot be
  // tied to a run is unknown rather than a pass.
  if (id === null && !['fail', 'pending'].includes(state)) state = 'unknown';
  // GitHub's own run times (`gh run view --json startedAt,updatedAt`), kept apart from the time the
  // evidence was collected so neither is ever shown as the other. `createdAt` is not a start: a
  // queued run has one and has not started.
  return { id, workflow: cleanText(r.workflow ?? r.workflowName ?? r.name, { max: 80 }), event: cleanText(r.event, { max: 30 }) || null, url: runUrl(r.url), state: ['pass', 'fail', 'pending', 'skipped', 'unknown'].includes(state) ? state : 'unknown', started_at: iso(r.started_at ?? r.startedAt), updated_at: iso(r.updated_at ?? r.updatedAt) };
}

const RANK = { fail: 6, cancelled: 6, timeout: 5, pending: 4, unknown: 3, stale: 3, 'not-run': 2, 'not-provided': 2, none: 2, skipped: 1, pass: 0 };
const worst = (a, b) => (!a ? b : !b ? a : (RANK[a] ?? 3) >= (RANK[b] ?? 3) ? a : b);

// /watch-ci JSON ({ sha, runs[] }) or ci-readback output ({ verdict, reasons, runs[] }).
// A bare array is `gh run list --json …` output. Runs whose `headSha` is another commit than the one
// the evidence names are dropped: they say nothing about this head.
function normCi(input, { source } = {}) {
  let c = input;
  if (Array.isArray(c)) {
    const shas = [...new Set(c.map((r) => r && r.headSha).filter(Boolean))];
    c = { runs: c, sha: shas.length === 1 ? shas[0] : null };
  }
  if (!c || typeof c !== 'object') return null;
  const want = oid(c.head ?? c.sha ?? c.pushed);
  const raw = Array.isArray(c.runs) ? c.runs.filter((r) => !(r && r.headSha && want && r.headSha !== want)) : [];
  // The verdict is computed over EVERY relevant run before the display list is capped, and a
  // supplied verdict is never better than what its own runs show.
  const all = raw.map(normRun).filter(Boolean);
  // Runs were supplied but none belongs to the claimed head: whatever the supplied verdict says,
  // nothing here shows CI ran on that commit.
  const unbound = Array.isArray(c.runs) && c.runs.length > 0 && raw.length === 0;
  const st = new Set(all.map((r) => r.state));
  let computed = !all.length ? null : st.has('fail') ? 'fail' : st.has('pending') ? 'pending' : st.has('unknown') ? 'unknown' : st.has('skipped') && st.size === 1 ? 'skipped' : 'pass';
  // Re-normalizing saved evidence sees only the capped display list: "all skipped" there says
  // nothing about the runs left out, so the full-set verdict carried in `verdict` stands.
  if (computed === 'skipped' && int(c.runs_total) > all.length) computed = null;
  if (unbound) computed = 'stale';
  const supplied = c.verdict ? verdict(c.verdict) : null;
  const v = worst(supplied, computed) || 'none';
  // Worst first (fail, pending, unknown, skipped, pass), so the display cap drops the mildest runs.
  const shown = all.map((r, i) => [r, i]).sort((a, b) => (RANK[b[0].state] ?? 3) - (RANK[a[0].state] ?? 3) || a[1] - b[1]).map(([r]) => r).slice(0, LIMITS.LIST_ITEMS_MAX);
  return {
    source: ['watch-ci', 'ci-readback'].includes(c.source || source) ? (c.source || source) : 'unknown',
    head: oid(c.head ?? c.sha ?? c.pushed),
    verdict: v,
    reasons: [...list(c.reasons, (r) => cleanText(r, { max: 60 })), ...(unbound ? ['no supplied run belongs to this head'] : [])],
    runs: shown,
    // Every run's event, kept apart from the capped display list so the scope label never loses one.
    events: [...new Set([...all.map((r) => r.event), ...(Array.isArray(c.events) ? c.events.map((e) => cleanText(e, { max: 30 })) : [])].filter(Boolean))].slice(0, 20),
    runs_total: Math.max(all.length, int(c.runs_total) || 0), // re-normalizing saved evidence keeps the count
    at: iso(c.at),
  };
}

function normReviews(e) {
  // `reviews_all` (kept in the local pending store) is the complete gate-keyed set; when present it
  // is the source, so a verdict the display cap dropped is never lost across collections.
  const full = Array.isArray(e.reviews_all);
  const all = (full ? e.reviews_all : Array.isArray(e.reviews) ? e.reviews : []).map((r) => (r && r.gate ? { gate: cleanText(r.gate, { max: 40 }), verdict: verdict(r.verdict), reviewer: cleanText(r.reviewer, { max: 60 }) || null, at: iso(r.at), at_kind: atKind(r.at_kind), source: cleanText(r.source, { max: 30 }) || null } : null)).filter(Boolean);
  // Worst first (fail before unknown before pass), so the cap drops the mildest verdicts; what it
  // drops is counted per verdict — never assumed to be passing.
  const ordered = all.map((r, i) => [r, i]).sort((a, b) => (RANK[b[0].verdict] ?? 3) - (RANK[a[0].verdict] ?? 3) || a[1] - b[1]).map(([r]) => r);
  const omitted = {};
  for (const r of ordered.slice(LIMITS.LIST_ITEMS_MAX)) omitted[r.verdict] = (omitted[r.verdict] || 0) + 1;
  // Verdicts a capped record dropped without their gate names (evidence from before the full set was
  // kept, or supplied that way): they can never be replaced by a later verdict for the same gate, so
  // they stay counted — and a non-passing one stays in the headline — until evidence is collected afresh.
  const unresolved = {};
  const src = full ? e.reviews_unresolved : e.reviews_unresolved || e.reviews_omitted;
  if (src && typeof src === 'object') {
    for (const [k, n] of Object.entries(src)) if (VERDICTS.has(k) && int(n)) unresolved[k] = (unresolved[k] || 0) + int(n);
  }
  for (const [k, n] of Object.entries(unresolved)) omitted[k] = (omitted[k] || 0) + n;
  return { reviews: ordered.slice(0, LIMITS.LIST_ITEMS_MAX), reviews_omitted: omitted, ...(Object.keys(unresolved).length ? { reviews_unresolved: unresolved } : {}), ...(full ? { reviews_all: all } : {}) };
}

function normalizeEvidence(raw) {
  const e = raw && typeof raw === 'object' ? raw : {};
  const local = e.local && typeof e.local === 'object' ? {
    tested_oid: oid(e.local.tested_oid),
    tree: ['clean', 'dirty', 'unknown'].includes(e.local.tree) ? e.local.tree : 'unknown',
    isolated: e.local.isolated === true,
    tests: normTests(e.local.tests),
    command: cleanText(e.local.command, { max: 80 }) || null,
    runner: cleanText(e.local.runner, { max: 40 }) || null,
    at: iso(e.local.at),
    at_kind: atKind(e.local.at_kind),
  } : null;
  const v = e.verify && typeof e.verify === 'object' ? {
    verdict: verdict(e.verify.verdict), mode: cleanText(e.verify.mode, { max: 20 }) || null,
    steps: list(e.verify.steps, (s) => ({ name: cleanText(s && s.name, { max: 60 }), status: verdict(s && s.status) })),
    at: iso(e.verify.at),
    at_kind: atKind(e.verify.at_kind),
    // The verify run's own scope, so a later local test run can never re-label it.
    tested_oid: oid(e.verify.tested_oid),
    tree: ['clean', 'dirty', 'unknown'].includes(e.verify.tree) ? e.verify.tree : 'unknown',
    isolated: e.verify.isolated === true,
    scoped: e.verify.scoped === true, // the scope fields above are the verify run's own
  } : null;
  return {
    version: 1,
    head: oid(e.head),
    // A supplied base that is not a full OID stays visibly wrong ('invalid') instead of turning into
    // "no base", which would silently drop the base binding.
    base: e.base === undefined || e.base === null ? null : oid(e.base) || 'invalid',
    local,
    verify: v,
    // Every review counts; non-passing ones are listed first so the display cap never hides one.
    ...normReviews(e),
    ci: e.ci ? normCi(e.ci) : null,
    extra: list(e.extra, (x) => (x && ['bug-fix', 'code-investigate', 'feature-verify'].includes(x.source) ? { source: x.source, claim: cleanText(x.claim, { max: 200 }), result: cleanText(x.result, { max: 200 }), ref: cleanText(x.ref, { max: 200 }) || null } : null)),
    limits: list(e.limits, (s) => cleanText(s, { max: 240 })),
    unknowns: list(e.unknowns, (s) => cleanText(s, { max: 240 })),
    task_requires_publish: e.task_requires_publish === true,
  };
}

module.exports = { parseNodeTestSummary, fromVerifySummary, fromReviewState, normCi, normRun, normalizeEvidence, verdict };
