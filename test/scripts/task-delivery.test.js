'use strict';
// Delivery endpoints for ordinary tasks (git-autonomy R9): what the user chose, what narrows it, and
// whether the evidence says it was reached — plus the review-loop history that survives a compaction.
// Every repository is a synthetic fixture with an isolated HOME and a local bare remote. GitHub is
// SIMULATED by a JSON file: nothing here reaches a network, and no `gh` behaviour is proven.
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, readdirSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { tmpdir } = require('node:os');
const { spawnSync, execFileSync } = require('node:child_process');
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
  assert.deepEqual(readCi(h2, 'success'), ['pending', 'pass']);
  for (const v of ['pending', 'unknown', 'none', 'stale', 'skipped']) {
    json(f, 'task', 'record', '--ci', v);
    assert.equal(json(f, 'task', 'status').next, 'ci', v);
  }
  assert.match(run(f, 'task', 'end', 'completed').stderr, /still missing for draft-pr: ci/);
  json(f, 'task', 'record', '--ci', 'pass', '--delivery', 'ci-pass');
  assert.equal(json(f, 'task', 'status').reached, true);
  edit(f, 'const a = 4;\n');
  assert.deepEqual(json(f, 'task', 'status').missing, ['gates', 'commit'], 'an edit after CI reopens the task');
  git(f.repo, 'checkout', '-q', '--', 'a.js');
  assert.equal(run(f, 'task', 'end', 'completed').status, 0);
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
