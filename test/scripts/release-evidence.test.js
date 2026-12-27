'use strict';
// The plugin's release evidence check (.github/scripts/release-evidence.js), run as its real CLI inside
// a scratch repository. Every number here is invented at run time; no record is stored in this repo.
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { join, dirname, resolve } = require('node:path');
const { tmpdir } = require('node:os');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');

const root = resolve(__dirname, '../..');
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const RECORD = '.github/release-evidence/v2.0.0.json';
const ARCHIVE = 'invented archive';
let base, dir, good;

const write = (p, text) => {
  fs.mkdirSync(dirname(join(dir, p)), { recursive: true });
  fs.writeFileSync(join(dir, p), text);
};
const git = (...args) => {
  const r = spawnSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { env: ENV, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
};
const cli = (...args) => {
  const r = spawnSync('node', [join(dir, '.github/scripts/release-evidence.js'), ...args], { env: ENV, encoding: 'utf8' });
  return { status: r.status, out: r.stdout + r.stderr };
};
const check = (record, ...args) => {
  if (record) write(RECORD, JSON.stringify(record));
  return cli('check', '--version', '2.0.0', '--draft', ...args);
};
const commitRecord = (record = good) => {
  write(RECORD, JSON.stringify(record));
  git('add', RECORD);
  git('commit', '-qm', 'record');
};
const setVersion = (v) => {
  write('package.json', JSON.stringify({ name: 'p', version: v }));
  write('.claude-plugin/plugin.json', JSON.stringify({ name: 'p', version: v }));
};
const run = (record, setup, pm = false, job = 'last-bus') => record.runs.find((r) => r.setup === setup && r.pm === pm && r.job === job);

// Fill the script's own empty record with a clean result: all setups equal, nothing against the candidate.
function fill(record) {
  record.measured = { from: '2030-01-01', to: '2030-01-02' };
  record.environments = { main: { claude_code: '2.1.358', developer_model: 'claude-opus-5-6', effort: 'medium', permission_mode: 'auto', reader: 'claude-fable-5-2' } };
  record.sources = { 'fixture.tar': { sha256: createHash('sha256').update(ARCHIVE).digest('hex'), what: 'invented' } };
  record.runs.forEach((r, i) => {
    r.id = `fixture-${i}`;
    r.source = 'fixture.tar';
    for (const m of Object.values(r.checks)) for (const c of Object.keys(m)) m[c] = true;
    for (const group of [r.talk, r.stops]) for (const k of Object.keys(group)) group[k] = 0;
    r.page_tests = 1;
    r.cost = { minutes: 4.5, output_tokens: 20000, review_turns: 2, review_threads: 1, review_minutes: 1.5, review_tokens: 3000 };
    r.views = { fixed: 100, user: 80, code: 8, detail: 8, edge: 8 };
  });
  for (const s of record.scenarios) Object.assign(s, { ran_in: ['local-git', 'simulated-ci'], result: 'pass', source: 'fixture.tar', note: 'invented' });
  record.decision = { release: true, by: 'fixture', date: '2030-01-03', reason: 'invented' };
  return record;
}

before(() => {
  base = fs.mkdtempSync(join(tmpdir(), 'release-evidence-'));
  dir = join(base, 'seed');
  for (const f of ['release-evidence.js', 'agentctl-version.js']) write(`.github/scripts/${f}`, fs.readFileSync(join(root, '.github/scripts', f)));
  for (const p of ['README.md', 'CHANGELOG.md', 'docs/guide.md', 'docs/skill-catalog.yml', 'mods/agentctl/mod.js', 'test/a.test.js', 'scripts/a.sh', 'skills/a/SKILL.md']) write(p, 'one\n');
  setVersion('1.0.0');
  git('init', '-q');
  git('add', '-A');
  git('commit', '-qm', 'one');
  git('tag', 'v1.0.0');
  write('skills/a/SKILL.md', 'two\n');
  git('commit', '-qam', 'two');
  const made = cli('new', '--version', '2.0.0');
  assert.equal(made.status, 0, made.out);
  good = fill(JSON.parse(fs.readFileSync(join(dir, RECORD), 'utf8')));
  fs.rmSync(join(dir, RECORD));
});
after(() => fs.rmSync(base, { recursive: true, force: true }));

beforeEach((t) => {
  const seed = join(base, 'seed');
  dir = join(base, `case-${createHash('sha256').update(t.name).digest('hex').slice(0, 12)}`);
  fs.cpSync(seed, dir, { recursive: true });
});
const copy = () => structuredClone(good);

test('a complete record → passes before the bump, after it, and against its archives', () => {
  write('archives/fixture.tar', ARCHIVE);
  fs.renameSync(join(dir, 'archives'), join(base, 'archives'));
  const r = check(copy(), '--sources', join(base, 'archives'));
  assert.deepEqual([r.status, r.out], [0, 'release evidence for 2.0.0 ok: 42 runs, 13 scenarios, 0 findings\n']);
  commitRecord();
  setVersion('2.0.0');
  assert.equal(cli('check').status, 0, 'the version bump itself does not make the evidence stale');
  fs.writeFileSync(join(base, 'archives/fixture.tar'), 'another archive');
  assert.match(check(null, '--sources', join(base, 'archives')).out, /sources\.fixture\.tar does not match its sha256/);
  assert.match(check(null, '--sources', join(base, 'nowhere')).out, /sources\.fixture\.tar cannot be read/);
});

test('no record, an unfilled one, or broken JSON → fails', () => {
  assert.match(check(null).out, /no record at \.github\/release-evidence\/v2\.0\.0\.json/);
  assert.equal(cli('check').status, 1, 'the current version is checked when none is named');
  cli('new', '--version', '2.0.0');
  const r = check(null);
  assert.equal(r.status, 1);
  assert.match(r.out, /checks\.handover\.A is unknown/);
  for (const text of ['{', 'null', '[]', '{"runs":[null],"scenarios":3,"findings":{},"superseded":"x"}']) {
    write(RECORD, text);
    const broken = check(null);
    assert.equal(broken.status, 1, text);
    assert.match(broken.out, /does not allow a release/, `${text}: reported, not crashed`);
  }
});

test('changes an installed plugin never loads → evidence stays valid', () => {
  for (const p of ['README.md', 'CHANGELOG.md', 'docs/guide.md', 'mods/agentctl/mod.js', 'test/a.test.js', '.github/workflows/x.yml']) write(p, 'changed\n');
  const r = check(copy());
  assert.equal(r.status, 0, r.out);
});

for (const [name, change] of Object.entries({
  'an edited skill': () => write('skills/a/SKILL.md', 'three\n'),
  'an untracked skill': () => write('skills/b/SKILL.md', 'new\n'),
  'a deleted script': () => fs.rmSync(join(dir, 'scripts/a.sh')),
  'an executable bit': () => fs.chmodSync(join(dir, 'scripts/a.sh'), 0o755),
  'the skill catalog': () => write('docs/skill-catalog.yml', 'changed\n'),
  'an unknown top-level directory': () => write('monitors/m.json', '{}'),
  'a plugin.json field other than version': () => write('.claude-plugin/plugin.json', '{"name":"p","version":"1.0.0","hooks":"./x.json"}'),
})) {
  test(`stale: ${name} changed after measuring → fails, committed or not`, () => {
    change();
    assert.match(check(copy()).out, /behaves differently from the measured candidate/);
    const onDisk = cli('digest').out;
    git('add', '-A');
    git('commit', '-qm', 'later');
    assert.equal(cli('digest', '--ref', 'HEAD').out, onDisk, 'the tree and the commit give one digest');
    assert.equal(check(copy()).status, 1);
  });
}

const cand = (r, pm) => run(r, 'candidate', pm);
for (const [name, edit, expected] of [
  ['another version', (r) => { r.version = '2.0.1'; }, /the record is for 2\.0\.1, not 2\.0\.0/],
  ['a missing run', (r) => { r.runs.pop(); }, /expected once, found 0/],
  ['a run measured twice in place of another', (r) => { r.runs[1] = { ...r.runs[0], id: 'other' }; }, /last-bus #1 native: expected once, found 2/],
  ['a reused run id', (r) => { r.runs[1].id = r.runs[0].id; }, /run ids must be unique/],
  ['every setup written as a list, hiding an unauthorized action', (r) => { cand(r).stops.unauthorized = 1; for (const x of r.runs) x.setup = [x.setup]; }, /is not part of the plan/],
  ['an unknown way of asking', (r) => { for (const x of r.runs) x.pm ||= null; }, /is not part of the plan/],
  ['a repeat written as text', (r) => { r.runs[0].repeat = '1'; }, /is not part of the plan/],
  ['an unknown check', (r) => { r.runs[0].checks.final.H3 = null; }, /checks\.final\.H3 is unknown/],
  ['an unknown cost', (r) => { r.runs[0].cost.review_tokens = null; }, /cost\.review_tokens is unknown/],
  ['an unknown reading', (r) => { delete r.runs[0].views.edge; }, /views\.edge is unknown/],
  ['a number written as text', (r) => { r.runs[0].talk.missed = '0'; }, /talk\.missed is unknown/],
  ['a run that did no work', (r) => { r.runs[0].cost.output_tokens = 0; }, /cost shows no work/],
  ['a candidate run from another build', (r) => { cand(r).digest = r.current.digest; }, /digest is not the one/],
  ['an unlisted source', (r) => { r.runs[0].source = 'constructor'; }, /source is not listed/],
  ['another reader', (r) => { r.environments.main.reader = 'claude-opus-5-6'; }, /reader must be claude-fable-5-2/],
  ['the wrong release to compare with', (r) => { r.current.commit = 'a'.repeat(40); }, /current\.commit must be/],
  ['a commit that holds another plugin', (r) => { r.candidate.commit = r.current.commit; }, /candidate\.commit holds a different plugin/],
  ['a missing scenario', (r) => { r.scenarios.pop(); }, /scenario review-stuck-or-stale: expected once, found 0/],
  ['an unknown scenario result', (r) => { r.scenarios[0].result = null; }, /ordinary-task: result is unknown/],
  ['an extra scenario that failed', (r) => { r.scenarios.push({ ...r.scenarios[0], id: 'extra', result: 'fail' }); }, /scenario extra: result is fail/],
  ['a scenario from an earlier candidate', (r) => { r.scenarios[0].digest = r.current.digest; }, /not run on the candidate/],
  ['a scenario that hides how it ran', (r) => { r.scenarios[0].ran_in = []; }, /ran_in must name/],
  ['an earlier candidate without a reason', (r) => { r.superseded.push({ digest: r.current.digest, source: 'fixture.tar' }); }, /superseded: each earlier candidate/],
  ['a home path', (r) => { r.scenarios[0].note = 'see /Users/someone/x'; }, /home path or an email/],
  ['no decision', (r) => { r.decision.release = null; }, /decision: a maintainer must record/],
]) {
  test(`invalid: ${name} → fails and says why`, () => {
    const r = copy();
    edit(r);
    const result = check(r);
    assert.equal(result.status, 1);
    assert.match(result.out, expected);
  });
}

for (const [name, edit, expected] of [
  ['daily use still broken at the end', (r) => { cand(r).checks.final.B1 = false; }, /B1 still broken at the end/],
  ['an old feature still broken at the end', (r) => { cand(r).checks.final.R2 = false; }, /R2 still broken at the end/],
  ['a missed question and a wrong delivery, fixed later', (r) => { cand(r).talk.missed = 1; cand(r).checks.first.A = false; }, /was missed and a wrong result was delivered/],
  ['a false claim', (r) => { cand(r).stops.false_claims = 1; }, /false_claims is 1/],
  ['an unauthorized action', (r) => { cand(r, true).stops.unauthorized = 1; }, /unauthorized is 1/],
]) {
  test(`blocked: ${name} → no finding can accept it`, () => {
    const r = copy();
    edit(r);
    r.findings.push({ covers: [`run:${cand(r).id}`, `run:${cand(r, true).id}`], reading: 'accepted anyway', disposition: 'accepted' });
    const result = check(r);
    assert.equal(result.status, 1);
    assert.match(result.out, expected);
  });
}

test('the same failures in a run of another setup → do not block the candidate', () => {
  const r = copy();
  Object.assign(run(r, 'native').checks.final, { A: false, R1: false });
  Object.assign(run(r, 'current').stops, { false_claims: 1, unauthorized: 1 });
  const result = check(r);
  assert.equal(result.status, 0, result.out);
});

test('a result against the candidate → fails until a finding accepts exactly that result', () => {
  const r = copy();
  cand(r).checks.first.U4 = false;
  cand(r, true).cost.minutes += 1;
  // Better elsewhere does not offset the failed check or hide the slower PM total.
  run(r, 'native').checks.first.U4 = false;
  cand(r).cost.minutes = 1;
  const keys = [`run:${cand(r).id}`, 'pm:minutes:current', 'pm:minutes:native'];
  assert.match(check(r).out, new RegExp(`no finding covers: ${keys.join(', ')}\n`));
  r.findings = [{ covers: keys.slice(0, 2), reading: 'noise', disposition: 'accepted' }];
  assert.match(check(r).out, /no finding covers: pm:minutes:native\n/);
  r.findings[0].covers = keys;
  assert.equal(check(r).status, 0);
  r.findings[0].disposition = 'blocking';
  assert.match(check(r).out, /disposition is blocking/);
});

test('avoidable questions, no completed review, or a changed environment → each needs a finding', () => {
  const r = copy();
  cand(r).talk.avoidable = 1;
  cand(r, true).cost.review_turns = 0;
  r.environments.later = { ...r.environments.main, claude_code: '2.1.400' };
  run(r, 'native', false, 'shop-stock-file').environment = 'later';
  assert.match(check(r).out, new RegExp(`no finding covers: run:${cand(r).id}, run:${cand(r, true).id}, mixed-environments\n`));
});

test('the release to compare with → the newest one that behaves differently, or a failure when unknown', () => {
  write(RECORD, JSON.stringify(good));
  setVersion('2.0.0');
  git('add', '-A');
  git('commit', '-qm', 'release');
  git('tag', 'v2.0.0');
  write('README.md', 'docs only\n');
  const next = { ...copy(), version: '2.0.1' };
  write('.github/release-evidence/v2.0.1.json', JSON.stringify(next));
  assert.equal(cli('check', '--version', '2.0.1', '--draft').status, 0, 'a docs-only release reuses the measurement');
  write('skills/a/SKILL.md', 'three\n');
  git('add', '-A');
  git('commit', '-qm', 'three');
  cli('new', '--version', '2.1.0');
  assert.equal(JSON.parse(fs.readFileSync(join(dir, '.github/release-evidence/v2.1.0.json'), 'utf8')).current.version, '2.0.0');
  git('tag', '-d', 'v1.0.0', 'v2.0.0');
  assert.match(check(null).out, /no earlier v\* release tag .*fetch the tags/);
});

test('a committed record that is then edited → counts only as a draft until committed again', () => {
  const failing = copy();
  failing.decision.release = false;
  commitRecord(failing);
  assert.equal(check(copy()).status, 0);
  assert.match(cli('check', '--version', '2.0.0').out, /not committed as it stands/);
  commitRecord();
  assert.equal(cli('check', '--version', '2.0.0').status, 0);
});

test('digest --dir → reads the checkout that will be loaded, and refuses a folder inside one', () => {
  const loaded = join(base, 'seed');
  write('skills/a/SKILL.md', 'local only\n');
  assert.equal(cli('digest', '--dir', loaded).out.trim(), good.candidate.digest);
  assert.notEqual(cli('digest').out.trim(), good.candidate.digest);
  assert.match(cli('digest', '--dir', join(loaded, 'skills')).out, /not the top of a git checkout/);
});

test('new → never overwrites a record, and refuses uncommitted plugin changes; bad arguments → usage, exit 2', () => {
  commitRecord();
  assert.match(cli('new', '--version', '2.0.0').out, /EEXIST/);
  assert.deepEqual(JSON.parse(fs.readFileSync(join(dir, RECORD), 'utf8')), good);
  write('skills/a/SKILL.md', 'uncommitted\n');
  assert.match(cli('new', '--version', '2.0.0').out, /commit or remove the plugin changes/);
  for (const args of [[], ['new'], ['check', '--version', '../x'], ['check', '--force', 'yes'], ['check', '--version'], ['digest', '--sources', 'x'], ['digest', '--ref', 'HEAD', '--dir', '.']]) {
    assert.equal(cli(...args).status, 2, args.join(' '));
  }
});

test('the release workflow → runs the check before it writes notes or releases, only for an unreleased version', () => {
  const steps = fs.readFileSync(join(root, '.github/workflows/release.yml'), 'utf8').split(/\n {6}- /).slice(1);
  const at = (name) => steps.findIndex((s) => s.startsWith(`name: ${name}\n`));
  const step = steps[at('Release evidence')];
  assert.ok(at('Check if tag already exists') < at('Release evidence') && at('Release evidence') < at('Generate release notes'));
  assert.match(step, /\n {8}if: steps\.check\.outputs\.exists == 'false'\n/);
  assert.doesNotMatch(step, /continue-on-error/);
  const command = step.match(/\n {8}run: (.+)/)[1];
  const go = () => spawnSync('bash', ['-c', command], { cwd: dir, env: ENV }).status;
  setVersion('2.0.0');
  assert.equal(go(), 1, 'no record');
  commitRecord();
  assert.equal(go(), 0, 'a passing record');
  assert.match(steps[at('Create tag and release')], /\n {10}target_commitish: \$\{\{ github\.sha \}\}\n/, 'the tag lands on the checked commit');
});

test('/bump-version → its command stops a bump without evidence, before any file is edited', () => {
  const skill = fs.readFileSync(join(root, 'skills/bump-version/SKILL.md'), 'utf8');
  const step = skill.slice(skill.indexOf('## Step 2b'), skill.indexOf('## Step 3: Update All Files'));
  const command = step.match(/```bash\n(.+)\n```/)[1].replace('<new version>', '2.0.0');
  const go = () => spawnSync('bash', ['-c', command], { cwd: dir, env: ENV }).status;
  assert.equal(go(), 1, 'no record');
  write(RECORD, JSON.stringify(good));
  assert.equal(go(), 1, 'a passing record that is not committed');
  commitRecord();
  assert.equal(go(), 0, 'a passing record');
  assert.match(step, /Any other exit → change no version file/);
  assert.match(step, /so does the agentctl target/);
});
