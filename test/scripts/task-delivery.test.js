'use strict';
// Delivery endpoints for ordinary tasks (git-autonomy R9): what the user chose, what narrows it, and
// whether the evidence says it was reached — plus the review-loop history that survives a compaction.
// Every repository is a synthetic fixture with an isolated HOME and a local bare remote. GitHub is
// SIMULATED by a JSON file: nothing here reaches a network, and no `gh` behaviour is proven.
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, mkdirSync, copyFileSync, chmodSync, existsSync, writeFileSync, rmSync, readFileSync, readdirSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { tmpdir } = require('node:os');
const { spawn, spawnSync, execFileSync } = require('node:child_process');
const TA = require('../../scripts/lib/task-autonomy.js');
const { classify } = require('../../scripts/ci-readback.js');

const SCRIPT = resolve(__dirname, '../../scripts/review-state.js');
const tempDirs = [];
after(() => { for (const d of tempDirs) rmSync(d, { recursive: true, force: true }); });
const tmp = (p) => { const d = mkdtempSync(join(tmpdir(), p)); tempDirs.push(d); return d; };
const git = (repo, ...a) => execFileSync('git', ['-C', repo, '-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...a], { stdio: ['ignore', 'pipe', 'pipe'] }).toString('utf8').trim();

function makeRepo() {
  const remote = tmp('td-remote-');
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', remote]);
  const repo = tmp('td-repo-');
  git(repo, 'init', '-q', '-b', 'main');
  writeFileSync(join(repo, 'a.js'), 'const a = 1;\n');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'init');
  git(repo, 'remote', 'add', 'origin', remote);
  git(repo, 'push', '-q', 'origin', 'main');
  return { repo, remote, home: tmp('td-home-') };
}
const run = (f, ...args) => spawnSync('node', [SCRIPT, ...args], { cwd: f.repo, encoding: 'utf8', env: { ...process.env, HOME: f.home, GIT_CONFIG_NOSYSTEM: '1' } });
const json = (f, ...args) => { const r = run(f, ...args); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout); };
const passAll = (f) => { for (const p of ['code_review', 'precommit']) assert.equal(run(f, 'note', p, 'pass').status, 0); };
const start = (f, branch = 'fix/bug') => {
  json(f, 'task', 'start', '--intent', 'fix this bug');
  assert.equal(json(f, 'task', 'branch', branch).ok, true);
};
const edit = (f, text) => { writeFileSync(join(f.repo, 'a.js'), text); json(f, 'task', 'own', 'a.js'); };
function commit(f, msg = 'fix: bug') {
  const c = json(f, 'task', 'commit-check');
  assert.deepEqual(c.reasons, []);
  git(f.repo, 'add', '--', 'a.js');
  git(f.repo, 'commit', '-q', '-m', msg);
  assert.equal(json(f, 'task', 'committed').ok, true);
  return git(f.repo, 'rev-parse', 'HEAD');
}
const policyFile = (f, body) => {
  const state = join(f.home, '.cache', 'sd0x-dev-flow', 'state');
  const dir = readdirSync(state).find((d) => d.startsWith('repo-'));
  if (body === undefined) return JSON.parse(readFileSync(join(state, dir, 'policy.json'), 'utf8'));
  writeFileSync(join(state, dir, 'policy.json'), body);
};

test('no choice recorded → the task ends checked in the work tree, with no commit or push', () => {
  const f = makeRepo();
  start(f);
  edit(f, 'const a = 2;\n');
  assert.match(run(f, 'task', 'end', 'completed').stderr, /still missing for verify: gates/, 'unreviewed work is never completed');
  passAll(f);
  assert.deepEqual(json(f, 'task', 'status'), { endpoint: 'verify', reached: true, missing: [], next: null });
  assert.ok(json(f, 'task', 'commit-check').reasons.includes('policy-off'));
  assert.equal(json(f, 'goal-commit', '--format=json').ok, true, 'a goal the user set commits as before');
  assert.equal(run(f, 'task', 'end', 'completed').status, 0);
});

test('an older adoption or repository text → never publishes an ordinary task, and only narrows a choice', () => {
  const f = makeRepo();
  assert.equal(run(f, 'policy-decide', 'adopted').status, 0);
  start(f);
  edit(f, 'const a = 2;\n');
  passAll(f);
  commit(f);
  assert.ok(json(f, 'task', 'publish-check').reasons.includes('policy-off'));
  assert.equal(json(f, 'goal-publish', '--format=json').ok, true, 'the goal credential keeps its 5.5 meaning');

  const value = (v) => ({ state: 'value', value: v });
  const time = '2026-12-27T00:00:00.000Z';
  const task = { status: 'active', delivery: { endpoint: 'draft-pr', time } };
  const choice = { endpoint: 'draft-pr', dest: 'd', base: 'main' };
  for (const [override, want] of [
    [{ auto_commit: value('off') }, 'verify'],
    [{ goal_publish: { state: 'unknown' } }, 'commit'],
    [{}, 'draft-pr'],
  ]) {
    const p = TA.resolvePolicy({ choice, decidedAt: '2026-12-26T00:00:00.000Z', override });
    assert.deepEqual([p.delivery, TA.effectiveDelivery(task, p).endpoint], [want, want], JSON.stringify(override));
  }
  const granting = { goal_publish: value('draft'), auto_commit: value('on') };
  assert.equal(TA.resolvePolicy({ override: granting }).delivery, 'verify');
  assert.equal(TA.resolvePolicy({ override: granting, choice: { endpoint: 'commit' } }).goal_publish, 'off');
});

test('delivery set → one destination, no credential in the record; a damaged record reads as no choice', () => {
  const f = makeRepo();
  git(f.repo, 'remote', 'set-url', 'origin', 'https://user:s3cr3t@example.com/o/r.git?token=abc');
  assert.equal(json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo').destination, 'https://example.com/o/r.git');
  assert.doesNotMatch(JSON.stringify(policyFile(f)), /s3cr3t|abc/);
  policyFile(f, '{"policy":"task-autonomy-v2","endpoint":"mer');
  assert.equal(json(f, 'delivery').delivery, 'verify');
  git(f.repo, 'config', '--add', 'remote.origin.pushurl', f.remote);
  git(f.repo, 'config', '--add', 'remote.origin.pushurl', '/elsewhere');
  assert.notEqual(run(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo').status, 0);
});

test('the user narrows, withdraws or changes task → the next check refuses, a goal\'s included', () => {
  const f = makeRepo();
  start(f);
  edit(f, 'const a = 2;\n');
  passAll(f);
  assert.equal(json(f, 'delivery', 'limit', 'commit').delivery, 'verify', '"do not push" gives no commit');
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo');
  assert.equal(json(f, 'delivery').delivery, 'commit', 'a later repository choice does not lift it');
  json(f, 'delivery', 'limit', 'verify');
  assert.equal(json(f, 'delivery', 'limit', 'commit').delivery, 'verify', 'the narrower word stays');
  assert.ok(json(f, 'task', 'commit-check').reasons.includes('policy-off'));
  assert.equal(json(f, 'goal-commit', '--format=json').reason, 'held');
  json(f, 'delivery', 'set', 'commit', '--scope', 'task'); // the user's newer word
  commit(f);
  assert.ok(json(f, 'task', 'publish-check').reasons.includes('policy-off'));
  assert.ok(json(f, 'goal-publish', '--format=json').reasons.includes('held'));
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'task');
  assert.equal(json(f, 'task', 'publish-check').ok, true);
  json(f, 'delivery', 'set', 'verify', '--scope', 'repo'); // withdrawn for the repository, mid-task
  assert.ok(json(f, 'task', 'publish-check').reasons.includes('policy-off'));
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'task');
  json(f, 'task', 'start', '--intent', 'another task', '--supersede');
  assert.equal(json(f, 'delivery').delivery, 'verify', 'a choice for one task never reaches the next');
  json(f, 'delivery', 'set', 'commit', '--scope', 'repo');
  json(f, 'task', 'start', '--intent', 'a later task', '--supersede');
  assert.equal(json(f, 'delivery').delivery, 'commit', 'a repository choice does');
  json(f, 'delivery', 'set', 'verify', '--scope', 'repo');
  assert.equal(json(f, 'delivery').delivery, 'verify', 'until it is withdrawn');
});

test('"never push here" → takes back every earlier grant, hidden or in another worktree, and gives none', () => {
  const f = makeRepo();
  const wt = join(tmp('td-wt-'), 'w');
  git(f.repo, 'worktree', 'add', '-q', '-b', 'fix/other', wt);
  const other = { ...f, repo: wt };
  start(other);
  json(other, 'delivery', 'set', 'draft-pr', '--scope', 'task');
  json(f, 'delivery', 'limit', 'commit', '--scope', 'repo');
  assert.equal(json(f, 'delivery').delivery, 'verify', 'grants no commit');
  assert.equal(json(other, 'delivery').delivery, 'commit', 'reaches the task running elsewhere');
  assert.equal(run(f, 'policy-decide', 'adopted', '--if-pending').status, 0);
  assert.equal(json(f, 'policy', '--format=json').goal_publish, 'off', 'an installer does not answer over it');

  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo');
  const rules = join(f.repo, 'rules');
  mkdirSync(rules);
  writeFileSync(join(rules, 'git-workflow-project.md'), '## Auto Commit\n\noff\n'); // hides the choice
  json(f, 'delivery', 'limit', 'commit', '--scope', 'repo');
  rmSync(rules, { recursive: true });
  assert.equal(json(f, 'delivery').delivery, 'commit', 'the push does not come back with the setting gone');
  assert.equal(json(f, 'policy', '--format=json').goal_publish, 'off', 'the recorded grant itself is lowered');

  // Each ceiling keeps its own time: today's "never push" does not renew an older "never commit".
  json(f, 'delivery', 'limit', 'verify', '--scope', 'repo');
  json(other, 'delivery', 'set', 'commit', '--scope', 'task');
  json(f, 'delivery', 'limit', 'commit', '--scope', 'repo');
  assert.equal(json(other, 'delivery').delivery, 'commit');
  json(f, 'delivery', 'limit', 'verify', '--scope', 'repo');
  assert.equal(json(other, 'delivery').delivery, 'verify', 'said again, it does reach the task');
});

test('publish-check → the destination and base are the ones the choice was made for, a goal\'s too', () => {
  const f = makeRepo();
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo');
  start(f);
  edit(f, 'const a = 2;\n');
  passAll(f);
  commit(f);
  const other = tmp('td-other-');
  execFileSync('git', ['clone', '-q', '--bare', f.remote, other]);
  git(f.repo, 'config', 'remote.origin.pushurl', other);
  assert.deepEqual(json(f, 'task', 'publish-check').reasons, ['destination-changed']);
  assert.equal(json(f, 'delivery').grant.matches, false, 'a step after the push can see it too');
  mkdirSync(join(f.repo, 'rules')); // the shared file lowering the endpoint does not free a goal from it
  writeFileSync(join(f.repo, 'rules', 'git-workflow-project.md'), '## Auto Commit\n\noff\n');
  assert.ok(json(f, 'goal-publish', '--format=json').reasons.includes('destination-changed'));
  rmSync(join(f.repo, 'rules'), { recursive: true });
  git(f.repo, 'config', '--unset', 'remote.origin.pushurl');
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo', '--base', 'develop');
  assert.deepEqual(json(f, 'task', 'publish-check').reasons, ['base-changed']);
});

test('a dirty start or an undeclared file → stays in the tree, and the task does not read as done', () => {
  const f = makeRepo();
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo');
  writeFileSync(join(f.repo, 'theirs.js'), 'x\n');
  json(f, 'task', 'start', '--intent', 'fix this bug');
  edit(f, 'const a = 2;\n');
  passAll(f);
  const c = json(f, 'task', 'commit-check');
  assert.deepEqual([c.ok, c.reasons.includes('baseline-dirty'), c.unowned], [false, true, ['theirs.js']]);
  git(f.repo, 'checkout', '-q', '--', 'a.js');
  assert.ok(!json(f, 'task', 'status').missing.includes('commit'), 'what was there before is not this task\'s to commit');
  writeFileSync(join(f.repo, 'stray.js'), 'y\n');
  assert.ok(json(f, 'task', 'status').missing.includes('commit'));
});

test('the user answers after the task ended → the same task goes on, re-checked', () => {
  const f = makeRepo();
  start(f);
  edit(f, 'const a = 2;\n');
  passAll(f);
  assert.equal(run(f, 'task', 'end', 'completed').status, 0);
  json(f, 'task', 'resume');
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'task');
  commit(f);
  assert.equal(run(f, 'task', 'end', 'partial').status, 0);
  git(f.repo, 'commit', '-q', '--allow-empty', '-m', 'in between');
  json(f, 'task', 'resume');
  assert.equal(json(f, 'task', 'status').next, 'head-moved');
  assert.ok(json(f, 'task', 'publish-check').reasons.includes('head-moved'));
  assert.equal(run(f, 'task', 'end', 'cancelled').status, 0);
  assert.notEqual(run(f, 'task', 'resume').status, 0, 'a stopped task stays stopped');
});

// The whole ordinary-task sequence with a simulated GitHub: the first CI run fails, the fix goes
// round the gates again, and only two agreeing reads of the new commit end the task.
test('simulated delivery → CI failure, fix, stale evidence, restart and completion', () => {
  const f = makeRepo();
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo');
  start(f);
  const hub = { prs: [], creates: 0 };
  const base = git(f.repo, 'rev-parse', 'refs/remotes/origin/main');
  const readCi = (head, conclusion) => {
    const facts = {
      pushed: head, pr: { number: 7, state: 'OPEN', isDraft: true, headRefOid: head, baseRefOid: base }, base, base_for: head,
      runs: [{ databaseId: 1, workflowDatabaseId: 1, headSha: head, event: 'pull_request', status: 'completed', conclusion }], required: [], required_names: [],
    };
    const first = classify(facts, { now: Date.parse('2026-12-27T00:00:00Z') });
    return [first.verdict, classify({ ...facts, confirm: first.next_confirm }, { now: Date.parse('2026-12-27T00:02:00Z') }).verdict];
  };
  const publish = () => {
    const c = json(f, 'task', 'publish-check');
    assert.deepEqual(c.reasons, []);
    git(f.repo, 'push', '-q', 'origin', `${c.head}:refs/heads/fix/bug`);
    json(f, 'task', 'record', '--pushed', c.head, '--delivery', 'pushed');
    assert.equal(json(f, 'task', 'status').next, 'pr', 'stopped after a push: the PR is brought up to it before its CI is read');
    if (!hub.prs.some((p) => p.head === 'fix/bug')) { hub.prs.push({ head: 'fix/bug' }); hub.creates += 1; }
    json(f, 'task', 'record', '--pr', '7', '--delivery', 'pr-open');
    return c.head;
  };

  edit(f, 'const a = 2;\n');
  passAll(f);
  assert.deepEqual(json(f, 'task', 'commit-check').reasons, []);
  git(f.repo, 'commit', '-q', '-am', 'fix: bug');
  assert.equal(json(f, 'task', 'status').next, 'committed', 'stopped before the commit was verified');
  assert.equal(json(f, 'task', 'committed').ok, true);
  assert.equal(json(f, 'task', 'status').next, 'push');
  const h1 = publish();
  assert.ok(json(f, 'task', 'publish-check').reasons.includes('nothing-to-publish'), 'a restart reads back and never pushes twice');
  assert.deepEqual(readCi(h1, 'failure'), ['fail', 'fail']);
  json(f, 'task', 'record', '--ci', 'fail');
  assert.deepEqual(json(f, 'task', 'status').missing, ['ci']);
  assert.notEqual(run(f, 'task', 'record', '--delivery', 'ci-pass').status, 0, 'a failed read cannot be recorded as passing');

  edit(f, 'const a = 3;\n');
  assert.ok(json(f, 'task', 'commit-check').reasons.includes('gates-open'), 'the fix goes through the gates again');
  passAll(f);
  commit(f, 'fix: ci');
  assert.deepEqual(json(f, 'task', 'status').missing, ['push', 'pr', 'ci']);
  const h2 = publish();
  assert.equal(hub.creates, 1, 'the same PR is updated');
  assert.equal(json(f, 'task', 'show').task.publish.ci, undefined, 'the old read does not carry to the new commit');
  const beside = () => json(f, 'check', '--format=json').delivery;
  assert.deepEqual(beside(), { head: h2, task: 'active', ci: null, endpoint: 'draft-pr', reached: false, missing: ['ci'] });
  assert.deepEqual(readCi(h2, 'success'), ['pending', 'pass']);
  for (const v of ['pending', 'unknown', 'none', 'stale', 'skipped']) {
    json(f, 'task', 'record', '--ci', v);
    assert.equal(json(f, 'task', 'status').next, 'ci', v);
  }
  assert.match(run(f, 'task', 'end', 'completed').stderr, /still missing for draft-pr: ci/);
  json(f, 'task', 'record', '--ci', 'pass', '--delivery', 'ci-pass');
  assert.equal(json(f, 'task', 'status').reached, true);
  assert.deepEqual([beside().reached, beside().ci], [true, 'pass']);
  git(f.repo, 'checkout', '-q', '--detach', h1);
  assert.deepEqual(beside(), { head: h1, task: 'other-branch', ci: null }, 'neither the task nor its CI speaks for another checkout');
  git(f.repo, 'checkout', '-q', 'fix/bug');
  edit(f, 'const a = 4;\n');
  assert.deepEqual(json(f, 'task', 'status').missing, ['gates', 'commit'], 'an edit after CI reopens the task');
  git(f.repo, 'checkout', '-q', '--', 'a.js');
  assert.equal(run(f, 'task', 'end', 'completed').status, 0);
  assert.deepEqual(beside(), { head: h2, task: 'none', ci: null }, 'a finished task gives neither a judgement nor CI');
});

test('the delivery beside the gates claims nothing without a named branch, a change and a checked commit', () => {
  const f = makeRepo();
  const beside = () => { const { head, ...rest } = json(f, 'check', '--format=json').delivery; return rest; };
  const recordCi = () => json(f, 'task', 'record', '--pushed', git(f.repo, 'rev-parse', 'HEAD').trim(), '--ci', 'pass');
  const branch = git(f.repo, 'symbolic-ref', '--short', 'HEAD').trim();
  // Started detached: the record names no branch, whichever one is checked out at the same commit.
  git(f.repo, 'checkout', '-q', '--detach');
  json(f, 'task', 'start', '--intent', 'a');
  recordCi();
  assert.deepEqual(beside(), { task: 'no-branch', ci: null });
  git(f.repo, 'checkout', '-q', branch);
  assert.deepEqual(beside(), { task: 'no-branch', ci: null });
  run(f, 'task', 'end', 'cancelled');
  // Nothing changed yet, then a commit nobody checked: `task status` is satisfied, this reader is not told so.
  json(f, 'task', 'start', '--intent', 'b');
  assert.deepEqual(beside(), { task: 'active', ci: null, endpoint: 'verify', reached: false, missing: ['change'] });
  edit(f, 'const a = 9;\n');
  assert.deepEqual(beside().missing, ['gates']);
  git(f.repo, 'commit', '-qam', 'by hand');
  assert.equal(json(f, 'task', 'status').reached, true);
  assert.deepEqual(beside().missing, ['verified-commit']);
  const passThree = () => { for (const p of ['code_review', 'doc_review', 'precommit']) run(f, 'note', p, 'pass'); };
  edit(f, 'const a = 10;\n');
  passThree();
  assert.deepEqual(beside().missing, ['verified-commit'], 'gates passed on a later edit do not speak for the commit');
  git(f.repo, 'checkout', '-q', '--', 'a.js');
  // The gates passed at exactly this content: the commit is accounted for, and its CI belongs to it.
  passThree();
  recordCi();
  assert.deepEqual(beside(), { task: 'active', ci: 'pass', endpoint: 'verify', reached: true, missing: [] });
  git(f.repo, 'checkout', '-q', '-b', 'same-commit');
  assert.deepEqual(beside(), { task: 'other-branch', ci: null }, 'another branch at the same commit');
});

// --- review-loop history ------------------------------------------------------------------------

test('loop → totals and stalls outlive a pass, and a failed adjustment stays refused', () => {
  const f = makeRepo();
  start(f);
  edit(f, 'const a = 2;\n');
  const fail = (...keys) => assert.equal(run(f, 'note', 'code_review', 'fail', ...keys.flatMap((k) => ['--open', k])).status, 0);
  const code = () => { const c = json(f, 'loop').planes.code_review; return [c.rounds, c.stall_streak, c.stalls]; };
  fail('a.js|null check', 'a.js|race');
  fail('a.js|race'); // one closed
  assert.deepEqual(code(), [2, 0, 0]);
  fail('a.js|race');
  fail('a.js|race', 'a.js|new one'); // nothing closed, one added
  fail(); // not comparable: the streak holds
  assert.deepEqual(code(), [5, 2, 0]);
  fail('a.js|race', 'a.js|new one');
  assert.match(run(f, 'check', '--format=fact').stdout, /loop=code_review:rounds6\/stall3\/stalls1/, 'what a compacted session reads back');

  const adjust = (outcome) => run(f, 'loop', 'adjust', '--diagnosis', 'ATTENTION_DIFFUSION', '--tried', 'smaller batches', '--outcome', outcome);
  assert.equal(adjust('failed').status, 0);
  for (const again of ['pending', 'worked']) assert.match(adjust(again).stderr, /already failed on this change/);

  assert.equal(run(f, 'note', 'code_review', 'pass').status, 0);
  edit(f, 'const a = 3;\n');
  fail('a.js|late');
  assert.deepEqual(code(), [8, 0, 1], 'a pass ends the streak, not the totals');
  json(f, 'task', 'start', '--intent', 'next', '--supersede');
  assert.deepEqual(code(), [0, 0, 0], 'a new change starts clean');
});

test('loop new → separates requests that keep no task, and leaves a running task and its history alone', () => {
  const f = makeRepo();
  const fail = () => assert.equal(run(f, 'note', 'code_review', 'fail', '--open', 'a.js|race').status, 0);
  const rounds = () => json(f, 'loop').planes.code_review.rounds;
  writeFileSync(join(f.repo, 'a.js'), 'const a = 2;\n');
  json(f, 'loop', 'new');
  fail();
  fail();
  assert.equal(rounds(), 2);
  assert.equal(json(f, 'loop', 'new').planes.code_review.rounds, 0, 'the first request does not count against the second');
  fail();
  assert.equal(rounds(), 1);
  assert.equal(json(f, 'task', 'show').task, null, 'no task record is made');

  const tried = ['loop', 'adjust', '--diagnosis', 'ATTENTION_DIFFUSION', '--tried', 'smaller batches', '--outcome'];
  assert.equal(run(f, ...tried, 'failed').status, 0);
  json(f, 'task', 'start', '--intent', 'the second request, now limited', '--same-request');
  assert.equal(rounds(), 1, 'a record opened midway keeps the rounds');
  assert.match(run(f, ...tried, 'pending').stderr, /already failed on this change/);
  assert.equal(run(f, 'task', 'end', 'partial').status, 0);

  json(f, 'task', 'start', '--intent', 'a delivery');
  fail();
  const before = json(f, 'task', 'show').task;
  const busy = json(f, 'loop', 'new');
  assert.deepEqual([busy.ok, busy.reason, busy.task.intent], [false, 'active-task', 'a delivery']);
  assert.deepEqual(json(f, 'task', 'show').task, before);
  assert.equal(rounds(), 1);

  assert.equal(run(f, ...tried, 'failed').status, 0);
  assert.equal(run(f, 'task', 'end', 'partial').status, 0);
  json(f, 'loop', 'new');
  fail();
  fail();
  json(f, 'task', 'resume');
  assert.equal(rounds(), 1, 'another request reviewed in between does not reset a resumed task');
  assert.match(run(f, ...tried, 'pending').stderr, /already failed on this change/);
  fail();
  json(f, 'task', 'resume');
  assert.equal(rounds(), 2, 'resuming a running task keeps its newer rounds');
});

// The real transport adapter with a fake `codex` behind it: only the report text is made up.
const ADAPTER = resolve(__dirname, '../../scripts/codex-exec.js');
function dispatch(f, target, report, { thread, mode, prompt = 'review', wait } = {}) {
  if (!f.bin) {
    f.bin = tmp('td-bin-');
    copyFileSync(resolve(__dirname, '../fixtures/codex-exec/fake-codex.js'), join(f.bin, 'codex'));
    chmodSync(join(f.bin, 'codex'), 0o755);
  }
  const { dir, promptFile, reportFile } = JSON.parse(execFileSync('node', [ADAPTER, '--protocol', '1', 'alloc'], { encoding: 'utf8' }));
  tempDirs.push(dir);
  writeFileSync(promptFile, prompt);
  const args = [SCRIPT, 'round', target, ADAPTER, '--protocol', '1', thread ? 'resume' : 'start', ...(thread ? ['--thread-id', thread] : []), '--class', 'review', '--prompt-file', promptFile, '--report-file', reportFile];
  const env = { ...process.env, HOME: f.home, GIT_CONFIG_NOSYSTEM: '1', PATH: `${f.bin}:${process.env.PATH}`, FAKE_CODEX_REPORT: report, ...(mode ? { FAKE_CODEX_MODE: mode } : {}), ...(wait ? { FAKE_CODEX_WAIT: wait } : {}) };
  return new Promise((done) => {
    const c = spawn('node', args, { cwd: f.repo, env, stdio: ['ignore', 'pipe', 'pipe'] });
    const r = { stdout: '', stderr: '' };
    for (const k of ['stdout', 'stderr']) c[k].setEncoding('utf8').on('data', (d) => { r[k] += d; });
    c.on('close', (status) => done({ ...r, status, report: reportFile }));
  });
}
const [READY, BLOCKED, MERGEABLE, REVISE] = ['✅ Ready', '⛔ Blocked', '✅ Mergeable', '⛔ Needs revision'].map((v) => `## Gate\n\n${v}\n`);
const THREAD = 'bbbbbbbb-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const history = (f, plane = 'code_review') => { const p = json(f, 'loop').planes[plane]; return [p.rounds, p.failed, p.since_pass]; };

test('round → every finished review counts without a note, a note joins its round, and only the note opens the gate', async () => {
  const f = makeRepo();
  const write = (n) => writeFileSync(join(f.repo, 'a.js'), `const a = ${n};\n`);
  write(2);
  const first = await dispatch(f, 'code_review:new', BLOCKED);
  assert.equal(first.status, 0, first.stderr);
  assert.equal(JSON.parse(first.stdout).protocol, 1, 'stdout stays the one control record');
  write(3);
  await dispatch(f, 'code_review', BLOCKED, { thread: THREAD });
  write(4);
  await dispatch(f, 'code_review', READY); // a rotated thread
  assert.deepEqual(history(f), [3, 2, 2], 'a pass nobody noted ends no run of failures');
  assert.equal(json(f, 'check', '--format=json').code_review.passed, false, 'a recorded pass is history, not the gate');
  // Written late, in order: each finds its own round, and the next one is a round again.
  for (const keys of [['a.js|race', 'a.js|leak'], ['a.js|race']]) assert.equal(run(f, 'note', 'code_review', 'fail', ...keys.flatMap((k) => ['--open', k])).status, 0);
  assert.deepEqual([json(f, 'loop').planes.code_review.open, json(f, 'loop').planes.code_review.stall_streak], [['a.js|race'], 0]);
  assert.equal(run(f, 'note', 'code_review', 'pass').status, 0);
  assert.deepEqual(history(f), [3, 2, 0]);
  assert.equal(json(f, 'check', '--format=json').code_review.passed, true);
  assert.equal(run(f, 'note', 'code_review', 'fail', '--open', 'a.js|race').status, 0); // a fallback reviewer: no dispatch behind it
  assert.deepEqual(history(f), [4, 3, 1]);
});

test('round → an unfinished, unclear or superseded review records nothing, and its exit code is the review\'s', async () => {
  const f = makeRepo();
  writeFileSync(join(f.repo, 'a.js'), 'const a = 2;\n');
  assert.equal((await dispatch(f, 'code_review:new', READY, { mode: 'exit3' })).status, 1);
  for (const unclear of ['no verdict\n', '✅ Ready\n⛔ Blocked\n', MERGEABLE]) {
    const r = await dispatch(f, 'code_review', unclear);
    assert.equal(r.status, 0);
    assert.match(r.stderr, /\[REVIEW_ROUND\] plane=code_review not recorded: unclear verdict/);
    assert.match(run(f, 'note', 'code_review', 'pass').stderr, /unfinished or gave no clear verdict, so nothing was noted/);
  }
  assert.equal((await dispatch(f, 'precommit', READY)).status, 2);
  assert.deepEqual(history(f), [0, 0, 0]);

  const gate = join(f.home, 'gate');
  const running = dispatch(f, 'code_review', READY, { wait: gate });
  while (!existsSync(`${gate}.ready`)) await new Promise((r) => setTimeout(r, 20));
  assert.equal(run(f, 'note', 'code_review', 'pass').status, 1, 'still running');
  git(f.repo, 'commit', '-q', '--allow-empty', '-m', 'another change');
  writeFileSync(gate, '');
  assert.match((await running).stderr, /not recorded: another change or request is current/);
  assert.deepEqual(history(f), [0, 0, 0]);
});

test('round :new → separates requests, never a running task, and side-by-side batches lose nothing', async () => {
  const f = makeRepo();
  writeFileSync(join(f.repo, 'a.js'), 'const a = 2;\n');
  writeFileSync(join(f.repo, 'a.md'), '# a\n');
  await dispatch(f, 'code_review:new', BLOCKED);
  await dispatch(f, 'doc_review', MERGEABLE);
  assert.deepEqual([history(f), history(f, 'doc_review')], [[1, 1, 1], [1, 0, 0]], 'one request, both planes');
  assert.equal(run(f, 'note', 'doc_review', 'pass').status, 0);

  const other = 'cccccccc-bbbb-4ccc-8ddd-eeeeeeeeeeee';
  await Promise.all([dispatch(f, 'doc_review', REVISE, { thread: THREAD }), dispatch(f, 'doc_review', MERGEABLE, { thread: other })]);
  assert.deepEqual(history(f, 'doc_review'), [2, 1, 1], 'two batches of one plan are one round, blocked if either is');
  assert.equal(run(f, 'loop', 'adjust', '--diagnosis', 'TIER_MISMATCH', '--tried', 'x', '--outcome', 'failed').status, 0);

  // The next request, whichever plane it opens first: both planes and the adjustments start over, and a review still
  // out for the old request is not counted in the new one.
  const gate = join(f.home, 'gate');
  const late = dispatch(f, 'doc_review', REVISE, { wait: gate });
  while (!existsSync(`${gate}.ready`)) await new Promise((r) => setTimeout(r, 20));
  await dispatch(f, 'code_review:new', READY);
  writeFileSync(gate, '');
  assert.match((await late).stderr, /another change or request is current/);
  assert.deepEqual([history(f), history(f, 'doc_review'), json(f, 'loop').adjustments], [[1, 0, 0], [0, 0, 0], []]);

  // A request that opens with several document batches, whichever starts or ends first.
  assert.equal((await dispatch(f, 'doc_review:new=p1', REVISE)).status, 2, 'a name of its own choosing could be used twice');
  const plan = 'doc_review:new=/tmp/codex-exec-Ab12Cd';   // already cleaned up
  const batches = await Promise.all([dispatch(f, plan, REVISE), dispatch(f, plan, MERGEABLE, { mode: 'other_id' })]);
  assert.deepEqual([history(f), history(f, 'doc_review')], [[0, 0, 0], [1, 1, 1]]);
  await dispatch(f, 'doc_review:new', MERGEABLE, { mode: 'other_id' });
  assert.deepEqual(history(f, 'doc_review'), [1, 0, 0], 'the next request on the same unnoted content is still another one');
  assert.match(run(f, 'note', 'doc_review', 'pass', '--report', batches[1].report).stderr, /no finished review of the current request/);
  run(f, 'note', 'doc_review', 'fail', '--report', batches[1].report, '--open', 'a.md|the old request');
  assert.deepEqual(history(f, 'doc_review'), [1, 0, 0], 'nor does a late fail reach the new request');

  // Batches of different content that finish out of order: a pass needs the last one filed to be current as well.
  const held = join(f.home, 'held');
  const older = dispatch(f, 'doc_review', MERGEABLE, { wait: held });
  while (!existsSync(`${held}.ready`)) await new Promise((r) => setTimeout(r, 20));
  writeFileSync(join(f.repo, 'a.md'), '# b\n');
  await dispatch(f, 'doc_review', MERGEABLE, { mode: 'other_id' });
  writeFileSync(held, '');
  const outdated = (await older).report;
  assert.match(run(f, 'note', 'doc_review', 'pass', '--report', outdated).stderr, /not the latest review/);
  assert.match(run(f, 'note', 'doc_review', 'pass').stderr, /changed since/);

  // One batch still running, then ended without a verdict: the other one's pass is not the plan's.
  const refused = (r) => assert.match(run(f, 'note', 'doc_review', 'pass', '--report', r.report).stderr, /unfinished or gave no clear verdict/);
  const slow = join(f.home, 'slow');
  const first = dispatch(f, 'doc_review', 'no verdict', { wait: slow, prompt: 'batch 1' });
  while (!existsSync(`${slow}.ready`)) await new Promise((r) => setTimeout(r, 20));
  refused(await dispatch(f, 'doc_review', MERGEABLE, { mode: 'other_id', prompt: 'batch 2' }));
  writeFileSync(slow, '');
  await first;
  writeFileSync(join(f.repo, 'a.md'), '# edited meanwhile\n');
  refused(await dispatch(f, 'doc_review', MERGEABLE, { mode: 'other_id', prompt: 'batch 2' }));
  const again = await dispatch(f, 'doc_review', MERGEABLE, { prompt: 'batch 1' });
  assert.equal(run(f, 'note', 'doc_review', 'pass', '--report', again.report).status, 0);
  writeFileSync(join(f.repo, 'a.md'), '# c\n');
  assert.equal((await dispatch(f, 'doc_review', MERGEABLE, { mode: 'exit3' })).status, 1);
  assert.match(run(f, 'note', 'doc_review', 'pass', '--report', again.report).stderr, /changed since/, 'codex_fail revives no older pass');

  // A resume that never went out (exit 2) leaves nothing behind that the corrected one cannot clear.
  const wrong = spawnSync('node', [SCRIPT, 'round', 'doc_review', ADAPTER, '--protocol', '1', 'resume', '--thread-id', THREAD, '--class', 'review', '--prompt-file', join(f.home, 'gone'), '--report-file', join(f.home, 'gone.md')], { cwd: f.repo, encoding: 'utf8', env: { ...process.env, HOME: f.home, GIT_CONFIG_NOSYSTEM: '1' } });
  assert.equal(wrong.status, 2, wrong.stderr);
  const corrected = await dispatch(f, 'doc_review', MERGEABLE, { thread: THREAD, prompt: 'corrected' });
  assert.equal(run(f, 'note', 'doc_review', 'pass', '--report', corrected.report).status, 0);

  // Two code reviews of the same content: the one sent last decides, whichever ends last.
  const held2 = join(f.home, 'held2');
  const sentFirst = dispatch(f, 'code_review', READY, { wait: held2 });
  while (!existsSync(`${held2}.ready`)) await new Promise((r) => setTimeout(r, 20));
  await dispatch(f, 'code_review', BLOCKED);
  writeFileSync(held2, '');
  assert.match(run(f, 'note', 'code_review', 'pass', '--report', (await sentFirst).report).stderr, /not the latest review of this request/);
  const held3 = join(f.home, 'held3');
  const lateFail = dispatch(f, 'code_review', BLOCKED, { wait: held3 });
  while (!existsSync(`${held3}.ready`)) await new Promise((r) => setTimeout(r, 20));
  await dispatch(f, 'code_review', READY);
  run(f, 'note', 'code_review', 'pass');
  writeFileSync(held3, '');
  run(f, 'note', 'code_review', 'fail', '--report', (await lateFail).report, '--open', 'a.js|older');
  assert.equal(history(f)[2], 0, 'an older failure that ends late starts no new run of failures');
  assert.equal(json(f, 'check', '--format=json').code_review.passed, true, 'nor does its note undo the newer pass');

  json(f, 'task', 'start', '--intent', 'a delivery');
  await dispatch(f, 'code_review:new', BLOCKED);
  assert.match((await dispatch(f, 'code_review:new', BLOCKED)).stderr, /history kept: task "a delivery" is still running/);
  await dispatch(f, 'code_review', BLOCKED);
  assert.deepEqual(history(f), [3, 3, 3]);
  assert.match(run(f, 'check', '--format=fact').stdout, /procedure_hint=\S*loop-diagnostics\S* .*loop=code_review:rounds3/, 'three failed rounds are signalled with no note at all');
});

test('round → a pass stays with the content that was reviewed, and the noted verdict replaces the declared one', async () => {
  const f = makeRepo();
  const write = (n) => writeFileSync(join(f.repo, 'a.js'), `const a = ${n};\n`);
  const passed = () => json(f, 'check', '--format=json').code_review.passed;
  write(2);
  await dispatch(f, 'code_review:new', READY);
  write(3);
  const refused = () => { for (let i = 0; i < 2; i++) assert.match(run(f, 'note', 'code_review', 'pass').stderr, /changed since, or could not be read, so nothing was noted/); };
  refused();
  assert.equal(passed(), false, 'edited after the dispatch: noting it, even twice, passes nothing');
  await dispatch(f, 'code_review', READY, { thread: THREAD });
  run(f, 'note', 'code_review', 'fail', '--open', 'a.js|declared ready, still owed');
  assert.deepEqual(history(f), [2, 1, 1]);
  await dispatch(f, 'code_review', BLOCKED, { thread: THREAD });
  write(2);
  refused();
  assert.deepEqual([history(f), passed()], [[3, 2, 2], false], 'declared blocked, edited, then derived ready: still that content only');
  write(3);
  run(f, 'note', 'code_review', 'pass');
  run(f, 'note', 'code_review', 'pass');
  assert.deepEqual([history(f), passed()], [[3, 1, 0], true], 'the same pass noted twice is one round');
  write(5);
  refused();
  assert.deepEqual([history(f), passed()], [[3, 1, 0], false], 'a pass already noted is not noted again for newer content');
  write(3);
  assert.deepEqual([history(f), passed()], [[3, 1, 0], true]);

  // A new review of the very same content withdraws that pass, and an unclear one gives none back.
  await dispatch(f, 'code_review', 'no verdict');
  assert.equal(passed(), false);

  // codex_fail, then a fallback reviewer on newer content: its note is its own round and passes.
  await dispatch(f, 'code_review', READY);
  write(4);
  assert.equal((await dispatch(f, 'code_review', READY, { mode: 'exit3' })).status, 1);
  run(f, 'note', 'code_review', 'pass');
  assert.deepEqual([history(f), passed()], [[5, 1, 0], true]);
  // On the same content too: Codex blocked it, the fallback passed it. Two reviews, one of them failed.
  await dispatch(f, 'code_review', BLOCKED, { thread: THREAD });
  await dispatch(f, 'code_review', READY, { thread: THREAD, mode: 'exit3' });
  run(f, 'note', 'code_review', 'pass');
  assert.deepEqual(history(f), [7, 2, 0]);

  // A blocked review nobody noted, then one declared ready that still blocks: the report says which is which.
  const skipped = await dispatch(f, 'code_review', BLOCKED, { thread: THREAD });
  write(6);
  refused();
  const derived = await dispatch(f, 'code_review', READY, { thread: THREAD });
  run(f, 'note', 'code_review', 'fail', '--report', derived.report, '--open', 'a.js|still owed');
  assert.deepEqual(history(f), [9, 4, 2]);
  assert.match(run(f, 'note', 'code_review', 'pass', '--report', skipped.report).stderr, /not the latest review of this request/);

  // Codex passed it, codex_fail came next, the fallback reviewer blocked it: the older pass no longer counts.
  const older = await dispatch(f, 'code_review', READY, { thread: THREAD });
  await dispatch(f, 'code_review', READY, { thread: THREAD, mode: 'exit3' });
  run(f, 'note', 'code_review', 'fail', '--open', 'a.js|found by the fallback reviewer');
  assert.match(run(f, 'note', 'code_review', 'pass', '--report', older.report).stderr, /not the latest review of this request/);
  assert.deepEqual([history(f)[2], passed()], [3, false]);
});

test('the history lock → reclaimed from a dead owner once, never entered while a live one holds it', async () => {
  const f = makeRepo();
  writeFileSync(join(f.repo, 'a.js'), 'const a = 2;\n');
  run(f, 'note', 'code_review', 'fail');
  const lock = join(execFileSync('find', [f.home, '-name', 'loop.json'], { encoding: 'utf8' }).trim(), '..', 'loop.lock');
  const dead = spawnSync('node', ['-e', '']).pid;
  writeFileSync(lock, `${dead}-00ff`);
  const env = { ...process.env, HOME: f.home, GIT_CONFIG_NOSYSTEM: '1' };
  const noted = Array.from({ length: 6 }, () => new Promise((done) => {
    spawn('node', [SCRIPT, 'note', 'code_review', 'fail'], { cwd: f.repo, env, stdio: 'ignore' }).on('close', done);
  }));
  assert.deepEqual(await Promise.all(noted), [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(history(f), [7, 7, 7]);
  writeFileSync(lock, `${process.pid}-00ff`);
  assert.match(run(f, 'note', 'code_review', 'fail').stderr, /not in the history: the review history is busy/);
  assert.deepEqual(history(f), [7, 7, 7]);

  // A request that starts while a note waits for the lock is not given that note's verdict.
  rmSync(lock);
  const { report } = await dispatch(f, 'code_review', READY);
  const file = join(lock, '..', 'loop.json');
  const before = readFileSync(file, 'utf8');
  writeFileSync(lock, `${process.pid}-00ff`);
  const late = new Promise((done) => {
    const c = spawn('node', [SCRIPT, 'note', 'code_review', 'pass', '--report', report], { cwd: f.repo, env, stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    c.stderr.on('data', (d) => { err += d; });
    c.on('close', (status) => done({ status, err }));
  });
  const waiting = () => readdirSync(join(lock, '..')).some((n) => /^loop\.lock\.\d+-/.test(n));
  while (!waiting()) await new Promise((r) => setTimeout(r, 10));
  writeFileSync(file, JSON.stringify({ ...JSON.parse(before), request: 'next', rounds: [], last: {} }));
  rmSync(lock);
  assert.match((await late).err, /no finished review of the current request/);
  assert.deepEqual([history(f), json(f, 'check', '--format=json').code_review.verdict], [[0, 0, 0], 'fail']);
  writeFileSync(file, before);
  writeFileSync(lock, `${process.pid}-00ff`);
  assert.match(run(f, 'note', 'code_review', 'pass', '--report', report).stderr, /nothing was noted: the review history is busy/);

  // A dispatch that could not be bound to its content still counts, and gives no pass.
  const gate = join(f.home, 'gate');
  const unbound = dispatch(f, 'code_review', READY, { wait: gate });
  while (!existsSync(`${gate}.ready`)) await new Promise((r) => setTimeout(r, 50));
  rmSync(lock);
  writeFileSync(gate, '');
  assert.match((await unbound).stderr, /not bound to its content[^]*recorded verdict=pass/);
  assert.equal(run(f, 'note', 'code_review', 'pass').status, 1);
  assert.deepEqual([history(f), json(f, 'check', '--format=json').code_review.passed], [[9, 7, 7], false]);

  // Nor is it filed under a request that started in the meantime.
  writeFileSync(lock, `${process.pid}-00ff`);
  const gate2 = join(f.home, 'gate2');
  const stray = dispatch(f, 'code_review', BLOCKED, { wait: gate2 });
  while (!existsSync(`${gate2}.ready`)) await new Promise((r) => setTimeout(r, 50));
  rmSync(lock);
  run(f, 'loop', 'new');
  writeFileSync(gate2, '');
  assert.match((await stray).stderr, /not recorded: another change or request is current/);
  assert.deepEqual(history(f), [0, 0, 0]);
});
