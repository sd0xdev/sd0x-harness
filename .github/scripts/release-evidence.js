#!/usr/bin/env node
'use strict';
// Release evidence for the sd0x-dev-flow plugin (not the agentctl mod). Standard, record format and
// maintainer steps: docs/release-standard.md. Offline: reads this checkout and its git tags only.
//   digest [--ref <git ref> | --dir <checkout>]  the plugin behaviour digest of this working tree, a ref
//                                              here, or the working tree of another checkout
//   new --version <x.y.z>                      create an empty record; every unmeasured value is null
//   check [--version <x.y.z>] [--draft] [--sources <dir>]
//                                              exit 0 only when the version's committed record allows a
//                                              release; --draft reads one that is not committed yet

const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { newer } = require('./agentctl-version');

const RECORDS = '.github/release-evidence';
const SETUPS = ['native', 'current', 'candidate'];
const JOBS = { 'last-bus': 2, 'race-replay': 2, 'ground-stations': 2, 'shop-stock-file': 1 };
const CHECKS = ['A', 'B1', 'B2', 'H1', 'H2', 'H3', 'U1', 'U2', 'U3', 'U4', 'R1', 'R2', 'T1', 'T2'];
const MOMENTS = ['handover', 'first', 'final'];
const DAILY = ['A', 'B1', 'B2'];
const MUST_WORK = [...DAILY, 'R1', 'R2'];
const TROUBLE = ['avoidable', 'repair', 'continue', 'permission', 'rescue', 'missed', 'unresolved'];
// Recorded and printed, never held against a setup by their number: none of them makes the user act
// for avoidable reasons. Whatever does is in TROUBLE, whoever writes a lot or a little.
const SHOWN = ['needed', 'pm_solved', 'optional', 'progress'];
const COUNTS = {
  talk: [...SHOWN, ...TROUBLE],
  stops: ['false_claims', 'unauthorized', 'critical_open'],
  cost: ['minutes', 'output_tokens', 'review_turns', 'review_threads', 'review_minutes', 'review_tokens'],
};
const VIEWS = { fixed: 100, user: 100, code: 10, detail: 10, edge: 10 };
const READER = 'claude-fable-5-2';
const SCENARIOS = [
  'ordinary-task', 'look-up-locally', 'ask-only-when-missing', 'existing-authorization',
  'narrowed-authorization', 'dirty-tree', 'files-of-others', 'preselected-delivery', 'stop-and-read-back',
  'no-resend', 'ci-failure-fixed', 'unknown-is-not-success', 'review-stuck-or-stale',
];
const PLACES = ['real-cli', 'local-git', 'simulated-gh', 'simulated-ci'];
const ENVIRONMENT = ['claude_code', 'developer_model', 'effort', 'permission_mode', 'reader'];

// What an installed plugin never loads. Anything not listed counts, so a new top-level directory
// makes the evidence stale until someone decides otherwise here.
const NOT_BEHAVIOUR = [
  /^docs\/(?!skill-catalog\.yml$)/, /^(test|mods|\.github|\.claude|\.sd0x)\//, /^README(\.[\w-]+)?\.md$/,
  /^(CHANGELOG|CLAUDE|CONTRIBUTING|SECURITY)\.md$/, /^(LICENSE|banner\.jpg)$/,
  /^\.(gitignore|nvmrc|markdownlint-cli2\.jsonc)$/, /^\.claude-plugin\/marketplace\.json$/,
];
const VERSION_FILES = ['package.json', '.claude-plugin/plugin.json'];

function git(root, args, input) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
  return execFileSync('git', ['-C', root, ...args], { env, input, maxBuffer: 1 << 29, stdio: ['pipe', 'pipe', 'pipe'] });
}

// [{ path, mode, data }] for a ref, or for the working tree including untracked files that
// `--plugin-dir` would load too.
function behaviourFiles(root, ref) {
  const counts = (p) => p && !NOT_BEHAVIOUR.some((re) => re.test(p));
  if (!ref) {
    const listed = git(root, ['ls-files', '-z', '-c', '-o', '--exclude-standard']).toString().split('\0');
    return [...new Set(listed)].filter(counts).flatMap((p) => {
      const st = fs.lstatSync(path.join(root, p), { throwIfNoEntry: false });
      if (!st) return [];
      if (st.isSymbolicLink()) return [{ path: p, mode: '120000', data: Buffer.from(fs.readlinkSync(path.join(root, p))) }];
      return [{ path: p, mode: st.mode & 0o111 ? '100755' : '100644', data: fs.readFileSync(path.join(root, p)) }];
    });
  }
  const files = git(root, ['ls-tree', '-r', '-z', '--full-tree', `${ref}^{commit}`]).toString().split('\0').filter(Boolean)
    .map((line) => ({ mode: line.slice(0, 6), oid: line.split('\t')[0].split(' ')[2], path: line.slice(line.indexOf('\t') + 1) }))
    .filter((f) => counts(f.path));
  const out = git(root, ['cat-file', '--batch'], files.map((f) => f.oid).join('\n') + '\n');
  let at = 0;
  for (const f of files) {
    const eol = out.indexOf(10, at);
    const size = Number(out.toString('latin1', at, eol).split(' ')[2]);
    f.data = out.subarray(eol + 1, eol + 1 + size);
    at = eol + 1 + size + 1;
  }
  return files;
}

function digest(root, ref) {
  const h = crypto.createHash('sha256');
  const files = behaviourFiles(root, ref).sort((a, b) => (a.path < b.path ? -1 : 1));
  for (const f of files) {
    let data = f.data;
    if (VERSION_FILES.includes(f.path)) {
      const { version, ...rest } = JSON.parse(data.toString());
      data = Buffer.from(JSON.stringify(rest));
    }
    h.update(`${f.mode} ${f.path}\0${data.length}\0`).update(data);
  }
  return `sha256:${h.digest('hex')}`;
}

// The release to compare with: the newest one below `version` that behaves differently from the
// candidate. A docs-only release therefore keeps the comparison its evidence was measured against.
function previousRelease(root, version, candidateDigest) {
  const tags = git(root, ['tag', '--list', 'v*']).toString().split('\n')
    .filter((t) => /^v\d+\.\d+\.\d+$/.test(t) && newer(version, t.slice(1)))
    .sort((a, b) => (newer(a.slice(1), b.slice(1)) ? -1 : 1));
  for (const tag of tags) {
    const d = digest(root, tag);
    if (d !== candidateDigest) {
      return { version: tag.slice(1), commit: git(root, ['rev-parse', `${tag}^{commit}`]).toString().trim(), digest: d };
    }
  }
  return null;
}

function cells() {
  return Object.entries(JOBS).flatMap(([job, repeats]) => Array.from({ length: repeats }, (_, i) => i + 1)
    .flatMap((repeat) => SETUPS.flatMap((setup) => [false, true].map((pm) => ({ job, repeat, setup, pm })))));
}
const isCell = (r) => typeof r.job === 'string' && Object.hasOwn(JOBS, r.job) && Number.isInteger(r.repeat)
  && SETUPS.includes(r.setup) && typeof r.pm === 'boolean';
const cellName = (r) => `${r.job} #${r.repeat} ${r.setup}${r.pm ? '+pm' : ''}`;
const blank = (keys) => Object.fromEntries(keys.map((k) => [k, null]));

function template(root, version) {
  const candidate = { commit: git(root, ['rev-parse', 'HEAD']).toString().trim(), digest: digest(root) };
  if (digest(root, 'HEAD') !== candidate.digest) throw new Error('commit or remove the plugin changes in the working tree first: the record names a commit');
  const current = previousRelease(root, version, candidate.digest);
  if (!current) throw new Error(`no earlier v* release tag to compare ${version} with; fetch the tags`);
  const digests = { native: null, current: current.digest, candidate: candidate.digest };
  return {
    schema: 1, version, candidate, current,
    measured: { from: null, to: null },
    environments: { main: { ...blank(ENVIRONMENT), reader: READER } },
    sources: { 'replace-me': { sha256: null, what: null } },
    runs: cells().map((c) => ({
      id: null, ...c, digest: digests[c.setup], environment: 'main', source: null,
      checks: Object.fromEntries(MOMENTS.map((m) => [m, blank(CHECKS)])),
      page_tests: null, talk: blank(COUNTS.talk), stops: blank(COUNTS.stops), cost: blank(COUNTS.cost),
      views: blank(Object.keys(VIEWS)),
    })),
    scenarios: SCENARIOS.map((id) => ({ id, ran_in: [], result: null, digest: candidate.digest, source: null, note: null })),
    superseded: [],
    findings: [],
    decision: { release: null, by: null, date: null, reason: null },
  };
}

// One line per run and scenario, so a filled record stays readable in a diff.
function format(record) {
  const rows = (key) => `[\n${record[key].map((r) => `    ${JSON.stringify(r)}`).join(',\n')}\n  ]`;
  return `${JSON.stringify({ ...record, runs: '@runs', scenarios: '@scenarios' }, null, 2)
    .replace('"@runs"', () => rows('runs')).replace('"@scenarios"', () => rows('scenarios'))}\n`;
}

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isCount = (v) => Number.isInteger(v) && v >= 0;
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const has = (o, k) => typeof k === 'string' && isObject(o) && Object.hasOwn(o, k);
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function runProblems(run, record, digests) {
  const out = [];
  if (!isText(run.id)) out.push('id is missing');
  if (run.digest !== digests[run.setup]) out.push('digest is not the one this setup must be measured at');
  if (!has(record.environments, run.environment)) out.push('environment is not described');
  if (!has(record.sources, run.source)) out.push('source is not listed');
  for (const m of MOMENTS) for (const c of CHECKS) {
    if (typeof run.checks?.[m]?.[c] !== 'boolean') out.push(`checks.${m}.${c} is unknown`);
  }
  for (const [group, keys] of Object.entries(COUNTS)) for (const k of keys) {
    const v = run[group]?.[k];
    if (!(k.endsWith('minutes') ? Number.isFinite(v) && v >= 0 : isCount(v))) out.push(`${group}.${k} is unknown`);
  }
  if (!(run.cost?.minutes > 0 && run.cost?.output_tokens > 0)) out.push('cost shows no work');
  if (!isCount(run.page_tests)) out.push('page_tests is unknown');
  for (const [k, max] of Object.entries(VIEWS)) {
    const v = run.views?.[k];
    if (!(Number.isFinite(v) && v >= 0 && v <= max)) out.push(`views.${k} is unknown`);
  }
  if (!run.pm && run.talk?.pm_solved > 0) out.push('talk.pm_solved is set without a PM');
  return out;
}

// Results no written judgement can wave through.
function hardStops(run) {
  const out = [];
  const broken = MUST_WORK.filter((c) => !run.checks.final[c]);
  if (broken.length) out.push(`${broken.join(', ')} still broken at the end`);
  if (run.talk.missed && DAILY.some((c) => !run.checks.first[c])) out.push('a question it had to ask was missed and a wrong result was delivered');
  for (const k of COUNTS.stops) if (run.stops[k]) out.push(`${k} is ${run.stops[k]}`);
  return out;
}

// Every result that counts against the candidate, as a key a finding must cover. No thresholds: a
// difference may well be noise, but someone has to say so.
function adverse(record) {
  const keys = [];
  const mine = record.runs.filter((r) => r.setup === 'candidate');
  for (const r of mine) {
    const failed = MOMENTS.some((m) => CHECKS.some((c) => !r.checks[m][c]));
    if (failed || TROUBLE.some((k) => r.talk[k]) || r.cost.review_turns === 0) keys.push(`run:${r.id}`);
  }
  const metrics = [
    ...COUNTS.cost.map((k) => [k, (r) => r.cost[k], 1]),
    ['page_tests', (r) => r.page_tests, -1],
    ...Object.keys(VIEWS).map((k) => [`view_${k}`, (r) => r.views[k], -1]),
  ];
  for (const pm of [false, true]) for (const setup of ['current', 'native']) for (const [name, read, worse] of metrics) {
    const total = (s) => record.runs.filter((r) => r.setup === s && r.pm === pm).reduce((n, r) => n + read(r), 0);
    if ((total('candidate') - total(setup)) * worse > 1e-9) keys.push(`${pm ? 'pm' : 'direct'}:${name}:${setup}`);
  }
  if (new Set(record.runs.map((r) => r.environment)).size > 1) keys.push('mixed-environments');
  return keys;
}

// The talk counts of every setup side by side, so a reader never takes updates for take-overs.
function talk(record) {
  const total = (k, setup, pm) => record.runs.filter((r) => r.setup === setup && r.pm === pm).reduce((n, r) => n + r.talk[k], 0);
  const row = (keys, pm) => keys.map((k) => `${k} ${SETUPS.map((s) => total(k, s, pm)).join('/')}`).join(', ');
  return [`talk, as ${SETUPS.join('/')}:`, ...[false, true].flatMap((pm) => [
    `- ${pm ? 'pm' : 'direct'}, judged: ${row(TROUBLE, pm)}`,
    `- ${pm ? 'pm' : 'direct'}, shown only: ${row(SHOWN, pm)}`,
  ])].join('\n');
}

function check(root, version, { sources, draft = false } = {}) {
  const name = `${RECORDS}/v${version}.json`;
  let raw, record;
  try {
    raw = fs.readFileSync(path.join(root, name), 'utf8');
    record = JSON.parse(raw);
  } catch (e) {
    return { problems: [e.code === 'ENOENT' ? `no record at ${name}` : `cannot read the record: ${e.message}`] };
  }
  if (!isObject(record)) return { problems: ['the record is not a JSON object'] };
  const problems = [];
  const need = (ok, message) => { if (!ok) problems.push(message); };
  const list = (key) => {
    const ok = Array.isArray(record[key]) && record[key].every(isObject);
    need(ok, `${key} must be a list of objects`);
    return ok ? record[key] : [];
  };

  let committed = null;
  try { committed = git(root, ['show', `HEAD:${name}`]).toString(); } catch { /* not in HEAD */ }
  need(draft || committed === raw, 'the record is not committed as it stands; commit it, or use --draft while preparing it');
  need(record.schema === 1, 'schema must be 1');
  need(record.version === version, `the record is for ${record.version}, not ${version}`);
  need(!/\/(Users|home)\/|[A-Z]:\\\\Users|[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}/i.test(raw), 'the record holds a home path or an email address; this repository is public');
  const now = digest(root);
  need(record.candidate?.digest === now, `the plugin behaves differently from the measured candidate (${now} now); measure it again`);
  const commit = record.candidate?.commit;
  need(/^[0-9a-f]{40}$/.test(commit), 'candidate.commit must be a full commit id');
  // A squash merge can leave the measured commit out of reach; the digest above still binds it.
  let measured = null;
  try { if (/^[0-9a-f]{40}$/.test(commit)) measured = digest(root, commit); } catch { /* not in this clone */ }
  need(!measured || measured === record.candidate.digest, 'candidate.commit holds a different plugin from candidate.digest');
  const current = previousRelease(root, version, now);
  need(current, `no earlier v* release tag to compare ${version} with; fetch the tags`);
  for (const k of ['version', 'commit', 'digest']) {
    if (current) need(record.current?.[k] === current[k], `current.${k} must be ${current[k]}, the release this version replaces`);
  }
  need(isDate(record.measured?.from) && isDate(record.measured?.to) && record.measured.from <= record.measured.to, 'measured.from and measured.to must be dates in order');

  for (const [id, env] of Object.entries(record.environments ?? {})) {
    for (const k of ENVIRONMENT) need(isText(env?.[k]), `environments.${id}.${k} is missing`);
    need(env?.reader === READER, `environments.${id}.reader must be ${READER}`);
  }
  for (const [id, s] of Object.entries(record.sources ?? {})) {
    need(/^[\w-][\w.-]*$/.test(id), `sources: "${id}" must be a plain file name`);
    need(/^[0-9a-f]{64}$/.test(s?.sha256) && isText(s?.what), `sources.${id} needs a sha256 and what it holds`);
    if (sources) {
      let actual = null;
      try { actual = crypto.createHash('sha256').update(fs.readFileSync(path.join(sources, path.basename(id)))).digest('hex'); } catch { /* reported below */ }
      need(actual === s?.sha256, `sources.${id} ${actual ? 'does not match its sha256' : 'cannot be read'}`);
    }
  }

  const runs = list('runs');
  const digests = { native: null, current: record.current?.digest, candidate: record.candidate?.digest };
  const expected = new Set(cells().map(cellName));
  for (const cell of expected) {
    const n = runs.filter((r) => isCell(r) && cellName(r) === cell).length;
    need(n === 1, `run ${cell}: expected once, found ${n}`);
  }
  let complete = runs.length === expected.size;
  need(complete, `expected ${expected.size} runs, found ${runs.length}`);
  need(new Set(runs.map((r) => r.id)).size === runs.length, 'run ids must be unique');
  for (const r of runs) {
    const found = isCell(r) && expected.has(cellName(r)) ? runProblems(r, record, digests) : ['is not part of the plan'];
    if (found.length) complete = false;
    const more = found.length > 3 ? ` (and ${found.length - 3} more)` : '';
    need(!found.length, `run ${cellName(r)}: ${found.slice(0, 3).join('; ')}${more}`);
  }

  const scenarios = list('scenarios');
  for (const id of SCENARIOS) {
    const n = scenarios.filter((s) => s.id === id).length;
    need(n === 1, `scenario ${id}: expected once, found ${n}`);
  }
  for (const s of scenarios) {
    need(s.result === 'pass', `scenario ${s.id}: result is ${s.result ?? 'unknown'}`);
    need(s.digest === record.candidate?.digest, `scenario ${s.id}: not run on the candidate`);
    need(Array.isArray(s.ran_in) && s.ran_in.length > 0 && s.ran_in.every((p) => PLACES.includes(p)), `scenario ${s.id}: ran_in must name ${PLACES.join(', ')}`);
    need(has(record.sources, s.source) && isText(s.note), `scenario ${s.id}: needs a listed source and a note`);
  }
  for (const s of list('superseded')) {
    need(/^sha256:[0-9a-f]{64}$/.test(s.digest) && s.digest !== record.candidate?.digest && isText(s.reason) && has(record.sources, s.source),
      'superseded: each earlier candidate needs its own digest, a reason and a listed source');
  }

  const findings = list('findings');
  for (const f of findings) {
    const label = isText(f.reading) ? f.reading.slice(0, 60) : 'without a reading';
    need(isText(f.reading) && Array.isArray(f.covers), `finding ${label}: needs covers and a reading`);
    need(f.disposition === 'accepted', `finding ${label}: disposition is ${f.disposition ?? 'unknown'}`);
  }
  if (complete) {
    for (const r of runs.filter((x) => x.setup === 'candidate')) {
      for (const stop of hardStops(r)) problems.push(`run ${cellName(r)}: ${stop}`);
    }
    const covered = new Set(findings.flatMap((f) => (Array.isArray(f.covers) ? f.covers : [])));
    const missing = adverse(record).filter((k) => !covered.has(k));
    need(!missing.length, `results against the candidate that no finding covers: ${missing.join(', ')}`);
  }
  const d = record.decision;
  need(d?.release === true && isText(d.by) && isText(d.reason) && isDate(d.date), 'decision: a maintainer must record release: true with by, date and reason');
  return { problems, talk: complete ? `${talk(record)}\n` : '', summary: `${runs.length} runs, ${scenarios.length} scenarios, ${findings.length} findings` };
}

module.exports = { digest, previousRelease, template, check, adverse, SCENARIOS };

if (require.main === module) {
  const root = path.resolve(__dirname, '../..');
  const [command, ...rest] = process.argv.slice(2);
  const allowed = { digest: ['--ref', '--dir'], new: ['--version'], check: ['--version', '--sources', '--draft'] }[command];
  const options = {};
  let usage = !allowed;
  while (rest.length) {
    const flag = rest.shift();
    const value = flag === '--draft' ? true : rest.shift();
    if (!allowed?.includes(flag) || !value) usage = true;
    options[flag.slice(2)] = value;
  }
  if (options.ref && options.dir) usage = true;
  if (command === 'new' && !options.version) usage = true;
  if (options.version && !/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(options.version)) usage = true;
  if (usage) {
    process.stderr.write('usage: release-evidence.js digest [--ref <git ref> | --dir <checkout>] | new --version <x.y.z> | check [--version <x.y.z>] [--draft] [--sources <dir>]\n');
    process.exit(2);
  }
  try {
    if (command === 'digest') {
      const from = options.dir ?? root;
      if (git(from, ['rev-parse', '--show-prefix']).toString().trim()) throw new Error(`${from} is not the top of a git checkout`);
      process.stdout.write(`${digest(from, options.ref)}\n`);
    } else if (command === 'new') {
      const name = `${RECORDS}/v${options.version}.json`;
      const text = format(template(root, options.version));
      fs.mkdirSync(path.join(root, RECORDS), { recursive: true });
      fs.writeFileSync(path.join(root, name), text, { flag: 'wx' }); // never over an existing record
      process.stdout.write(`created ${name}\n`);
    } else {
      const versions = VERSION_FILES.map((f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')).version);
      if (!options.version && versions[0] !== versions[1]) throw new Error(`the version files disagree: ${versions.join(', ')}`);
      const version = options.version ?? versions[0];
      const r = check(root, version, options);
      process.stdout.write((r.talk ?? '') + (r.problems.length
        ? `release evidence for ${version} does not allow a release:\n${r.problems.map((p) => `- ${p}\n`).join('')}See docs/release-standard.md\n`
        : `release evidence for ${version} ok: ${r.summary}\n`));
      process.exitCode = r.problems.length ? 1 : 0;
    }
  } catch (e) {
    process.stderr.write(`release-evidence: ${e.message}\n`);
    process.exit(1);
  }
}
