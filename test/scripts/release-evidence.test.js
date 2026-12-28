'use strict';
// The plugin's release evidence check (.github/scripts/release-evidence.js), run as its real CLI inside
// a scratch repository. Every number here is invented at run time; no record is stored in this repo.
// One check reports every problem it finds, so one record can carry several independent faults.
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
const cand = (r, pm) => run(r, 'candidate', pm);
const reports = (result, ...expected) => {
  assert.equal(result.status, 1);
  for (const e of expected) assert.match(result.out, e);
};

test('valid committed evidence → passes, also after the bump and changes no plugin loads; a later edit does not count', () => {
  const archives = join(base, 'archives');
  fs.mkdirSync(archives);
  fs.writeFileSync(join(archives, 'fixture.tar'), ARCHIVE);
  commitRecord();
  setVersion('2.0.0');
  for (const p of ['README.md', 'docs/guide.md', 'mods/agentctl/mod.js', 'test/a.test.js']) write(p, 'changed\n');
  const r = cli('check', '--sources', archives);
  assert.equal(r.status, 0);
  assert.match(r.out, /\nrelease evidence for 2\.0\.0 ok: 42 runs, 13 scenarios, 0 findings\n$/);
  fs.writeFileSync(join(archives, 'fixture.tar'), 'another archive');
  write(RECORD, `${JSON.stringify(good)}\n`);
  reports(cli('check', '--sources', archives), /not committed as it stands/, /fixture\.tar does not match its sha256/);
});

test('missing, unfilled or malformed evidence → fails; new never overwrites a record', () => {
  reports(cli('check'), /no record at/);
  cli('new', '--version', '2.0.0');
  reports(check(null), /checks\.handover\.A is unknown/, /ordinary-task: result is unknown/, /decision: a maintainer must record/);
  write(RECORD, '{"runs":[null]}');
  reports(cli('new', '--version', '2.0.0'), /EEXIST/);
  reports(check(null), /runs must be a list of objects/);
});

test('a plugin changed after measuring → stale; each kind of content counts, with one digest on disk and in git', () => {
  const digests = [good.candidate.digest];
  for (const change of [
    () => write('skills/a/SKILL.md', 'three\n'),
    () => write('monitors/m.json', '{}'),
    () => write('docs/skill-catalog.yml', 'changed\n'),
    () => fs.chmodSync(join(dir, 'scripts/a.sh'), 0o755),
    () => write('.claude-plugin/plugin.json', '{"name":"p","version":"1.0.0","hooks":"./x.json"}'),
  ]) {
    change();
    digests.push(cli('digest').out.trim());
  }
  assert.equal(new Set(digests).size, 6);
  reports(check(copy()), /behaves differently from the measured candidate/);
  git('add', '-A');
  git('commit', '-qm', 'later');
  assert.equal(cli('digest', '--ref', 'HEAD').out, cli('digest', '--dir', dir).out);
});

test('wrong versions, gaps, unknown values and failed scenarios → each is reported', () => {
  const r = copy();
  r.version = '2.0.1';
  r.current.commit = 'a'.repeat(40);
  r.candidate.commit = good.current.commit;
  cand(r).digest = r.current.digest;
  run(r, 'native').cost.review_tokens = null;
  run(r, 'native', true).setup = ['native']; // reads as "native" when joined, but matches no rule
  run(r, 'current').id = run(r, 'current', true).id;
  delete run(r, 'candidate', true).views.edge;
  r.runs.pop();
  r.scenarios[0].digest = r.current.digest;
  r.scenarios[1].result = 'fail';
  r.scenarios.pop();
  r.scenarios[2].note = 'see /Users/someone/x';
  reports(check(r), /the record is for 2\.0\.1/, /current\.commit must be/, /candidate\.commit holds a different plugin/,
    /digest is not the one/, /cost\.review_tokens is unknown/, /views\.edge is unknown/, /run ids must be unique/, /is not part of the plan/, /candidate\+pm: expected once, found 0/,
    /ordinary-task: not run on the candidate/, /look-up-locally: result is fail/, /review-stuck-or-stale: expected once, found 0/, /home path/);
});

test('critical failures of the candidate → no finding can accept them; the same in another setup does not block', () => {
  const r = copy();
  const harm = (x) => { x.checks.first.A = false; Object.assign(x.checks.final, { B1: false, R2: false }); x.talk.missed = 1; x.stops.unauthorized = 1; };
  harm(run(r, 'native'));
  harm(run(r, 'current'));
  assert.equal(check(r).status, 0);
  harm(cand(r));
  r.findings = [{ covers: [`run:${cand(r).id}`], reading: 'accepted anyway', disposition: 'accepted' }];
  reports(check(r), /B1, R2 still broken at the end/, /missed and a wrong result was delivered/, /unauthorized is 1/);
});

test('any other result against the candidate → needs an accepting finding, and better runs elsewhere do not offset it', () => {
  const r = copy();
  cand(r).checks.first.U4 = false;
  run(r, 'native').checks.first.U4 = false;
  cand(r, true).cost.minutes += 1;
  cand(r).cost.minutes = 1;
  cand(r, true).talk.avoidable = 1;
  run(r, 'candidate', false, 'race-replay').cost.review_turns = 0;
  r.environments.later = { ...r.environments.main, claude_code: '2.1.400' };
  run(r, 'native', false, 'shop-stock-file').environment = 'later';
  const covers = [cand(r), cand(r, true), run(r, 'candidate', false, 'race-replay')].map((x) => `run:${x.id}`)
    .concat('pm:minutes:current', 'pm:minutes:native', 'mixed-environments');
  reports(check(r), new RegExp(`no finding covers: ${covers.join(', ')}\n`));
  r.findings = [{ covers, reading: 'noise', disposition: 'accepted' }];
  assert.equal(check(r).status, 0);
  r.findings[0].disposition = 'blocking';
  reports(check(r), /disposition is blocking/);
});

test('updates, closing offers and PM answers → shown for every setup, and never a result by themselves', () => {
  const r = copy();
  Object.assign(cand(r).talk, { progress: 90, optional: 3, needed: 1 });
  Object.assign(cand(r, true).talk, { progress: 70, pm_solved: 4 });
  const talkative = check(r);
  assert.equal(talkative.status, 0, talkative.out);
  assert.match(talkative.out, /- direct, shown only: needed 0\/0\/1, pm_solved 0\/0\/0, optional 0\/0\/3, progress 0\/0\/90\n/);
  assert.match(talkative.out, /- pm, shown only: needed 0\/0\/0, pm_solved 0\/0\/4, optional 0\/0\/0, progress 0\/0\/70\n/);
  cand(r).talk.progress = null;
  reports(check(r), /talk\.progress is unknown/);
});

test('any real take-over or loss → still needs a finding, whether the run wrote a lot or nothing', () => {
  for (const progress of [90, 0]) {
    for (const k of ['avoidable', 'repair', 'continue', 'permission', 'rescue', 'missed', 'unresolved']) {
      const r = copy();
      cand(r).talk.progress = progress;
      cand(r).talk[k] = 1;
      const result = check(r);
      reports(result, new RegExp(`no finding covers: run:${cand(r).id}\\n`));
      assert.match(result.out, new RegExp(`- direct, judged: .*${k} 0/0/1`));
    }
    const r = copy();
    Object.assign(cand(r).talk, { progress });
    cand(r).stops.false_claims = 1;
    cand(r).checks.final.A = false;
    cand(r).views.user -= 1;
    cand(r).page_tests = 0;
    cand(r).cost.minutes += 1;
    reports(check(r), /A still broken at the end/, /false_claims is 1/, /direct:minutes:current/, /direct:page_tests:current/, /direct:view_user:current/);
  }
});

test('the release to compare with → skips one that behaves the same, and fails when tags are missing', () => {
  git('tag', 'v1.9.0');
  assert.equal(check(copy()).status, 0);
  git('tag', '-d', 'v1.0.0', 'v1.9.0');
  reports(check(null), /no earlier v\* release tag/);
});

test('the release workflow and /bump-version → their own commands stop without evidence and pass with it', () => {
  const steps = fs.readFileSync(join(root, '.github/workflows/release.yml'), 'utf8').split(/\n {6}- /).slice(1);
  const at = (name) => steps.findIndex((s) => s.startsWith(`name: ${name}\n`));
  const step = steps[at('Release evidence')];
  assert.ok(at('Check if tag already exists') < at('Release evidence') && at('Release evidence') < at('Create tag and release'));
  assert.match(step, /if: steps\.check\.outputs\.exists == 'false'\n/, 'released versions are not checked again');
  assert.match(steps[at('Create tag and release')], /target_commitish: \$\{\{ github\.sha \}\}\n/, 'the tag lands on the checked commit');
  const skill = fs.readFileSync(join(root, 'skills/bump-version/SKILL.md'), 'utf8');
  const workflow = step.match(/\n {8}run: (.+)/)[1];
  const bump = skill.slice(skill.indexOf('## Step 2b'), skill.indexOf('## Step 3: ')).match(/```bash\n(.+)\n```/)[1].replace('<new version>', '2.0.0');
  const go = (c) => spawnSync('bash', ['-c', c], { cwd: dir, env: ENV }).status;
  write(RECORD, JSON.stringify(good));
  assert.equal(go(bump), 1, 'evidence that is not committed');
  commitRecord();
  assert.equal(go(bump), 0, 'still at the old version');
  assert.equal(go(workflow), 1, 'no evidence for the version in the files');
  setVersion('2.0.0');
  assert.equal(go(workflow), 0);
});
