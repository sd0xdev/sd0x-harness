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

test('no choice recorded → the task reaches its end verified, with no commit, push or question owed', () => {
  const f = makeRepo();
  start(f);
  edit(f, 'const a = 2;\n');
  assert.deepEqual(json(f, 'task', 'status').missing, ['gates']);
  assert.match(run(f, 'task', 'end', 'completed').stderr, /still missing for verify: gates/, 'unreviewed work is never completed');
  passAll(f);
  assert.deepEqual(json(f, 'task', 'status'), { endpoint: 'verify', reached: true, missing: [], next: null });
  assert.ok(json(f, 'task', 'commit-check').reasons.includes('policy-off'));
  assert.ok(json(f, 'task', 'publish-check').reasons.includes('policy-off'));
  assert.equal(run(f, 'task', 'end', 'completed').status, 0);
});

test('an older adoption, a shared file and a goal grant → never publish an ordinary task', () => {
  const f = makeRepo();
  assert.equal(run(f, 'policy-decide', 'adopted').status, 0);
  start(f);
  edit(f, 'const a = 2;\n');
  passAll(f);
  commit(f);
  const p = json(f, 'task', 'publish-check');
  assert.deepEqual([p.ok, p.reasons.includes('policy-off')], [false, true], JSON.stringify(p));
  assert.equal(json(f, 'goal-publish', '--format=json').ok, true, 'the goal credential keeps its 5.5 meaning');
  assert.equal(json(f, 'delivery').delivery, 'commit');
  const draft = { goal_publish: { state: 'value', value: 'draft' }, auto_commit: { state: 'value', value: 'on' } };
  assert.equal(TA.resolvePolicy({ override: draft }).delivery, 'verify', 'repository text grants nothing');
  const local = TA.resolvePolicy({ override: draft, choice: { endpoint: 'commit' } });
  assert.deepEqual([local.delivery, local.goal_publish], ['commit', 'off'], 'nor does it widen a local-only choice');
});

test('a shared `off`, unreadable or unknown value → caps a repository choice and a task choice alike', () => {
  const time = '2026-12-27T00:00:00.000Z';
  const choice = { endpoint: 'draft-pr', dest: 'd', base: 'main' };
  const task = { status: 'active', delivery: { endpoint: 'draft-pr', time } };
  for (const [override, want] of [
    [{ auto_commit: { state: 'value', value: 'off' } }, 'verify'],
    [{ goal_publish: { state: 'value', value: 'off' } }, 'commit'],
    [{ goal_publish: { state: 'unknown' } }, 'commit'],
    [{ auto_commit: { state: 'value', value: 'maybe' } }, 'verify'],
    [{}, 'draft-pr'],
  ]) {
    const p = TA.resolvePolicy({ choice, decidedAt: '2026-12-26T00:00:00.000Z', override });
    assert.deepEqual([p.delivery, TA.effectiveDelivery(task, p).endpoint], [want, want], JSON.stringify(override));
  }
});

test('delivery set → needs a scope and a single destination; a damaged record reads as no choice', () => {
  const f = makeRepo();
  assert.match(run(f, 'delivery', 'set', 'draft-pr').stderr, /--scope <task\|repo> is required/);
  assert.notEqual(run(f, 'delivery', 'set', 'merge', '--scope', 'repo').status, 0);
  assert.match(run(f, 'delivery', 'set', 'draft-pr', '--scope', 'task').stderr, /no active task/);
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo');
  assert.equal(json(f, 'delivery').delivery, 'draft-pr');
  assert.match(run(f, 'policy-decide', '--if-pending', 'adopted').stdout, /\[POLICY_KEPT\] draft-pr/);
  policyFile(f, '{"policy":"task-autonomy-v2","endpoint":"mer');
  assert.equal(json(f, 'delivery').delivery, 'verify');
  git(f.repo, 'remote', 'set-url', 'origin', 'https://user:s3cr3t@example.com/o/r.git?token=abc');
  const shown = json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo');
  assert.equal(shown.destination, 'https://example.com/o/r.git');
  assert.doesNotMatch(JSON.stringify(policyFile(f)), /s3cr3t|abc/, 'no credential reaches the record');
  git(f.repo, 'config', '--add', 'remote.origin.pushurl', f.remote);
  git(f.repo, 'config', '--add', 'remote.origin.pushurl', '/elsewhere');
  assert.notEqual(run(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo').status, 0);
});

test('the user narrows, withdraws, stops or changes task → the next check refuses at once', () => {
  const f = makeRepo();
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo');
  start(f);
  edit(f, 'const a = 2;\n');
  passAll(f);
  json(f, 'delivery', 'set', 'verify', '--scope', 'task'); // "do not commit this one"
  assert.ok(json(f, 'task', 'commit-check').reasons.includes('policy-off'));
  assert.equal(json(f, 'goal-commit', '--format=json').reason, 'held', 'a goal does not outrank it');
  json(f, 'delivery', 'set', 'commit', '--scope', 'task'); // "commit, but do not push"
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
  assert.equal(run(f, 'task', 'end', 'cancelled').status, 0);
  assert.ok(json(f, 'task', 'publish-check').reasons.includes('no-task'));
});

test('"never commit here" said for the repository → holds a goal commit too; a shared `off` alone does not', () => {
  const f = makeRepo();
  start(f);
  edit(f, 'const a = 2;\n');
  passAll(f);
  assert.equal(json(f, 'goal-commit', '--format=json').ok, true, 'nothing said: Goal mode as before');
  json(f, 'delivery', 'set', 'verify', '--scope', 'repo');
  assert.equal(json(f, 'goal-commit', '--format=json').reason, 'held');
  json(f, 'delivery', 'set', 'commit', '--scope', 'task');
  assert.equal(json(f, 'goal-commit', '--format=json').ok, true, 'a later choice for this task is the newer word');
  const capped = TA.resolvePolicy({ override: { auto_commit: { state: 'value', value: 'off' } }, choice: { endpoint: 'commit' }, decidedAt: '2026-12-27T00:00:00Z' });
  assert.equal(capped.delivery, 'verify');
  assert.equal(TA.held(null, capped, 'commit'), false);
});

test('"do not push" → a ceiling: it never turns a verification task into a commit, and never loosens', () => {
  const f = makeRepo();
  start(f);
  edit(f, 'const a = 2;\n');
  passAll(f);
  assert.equal(json(f, 'delivery', 'limit', 'commit').delivery, 'verify', 'nothing chosen: still no commit');
  assert.ok(json(f, 'task', 'commit-check').reasons.includes('policy-off'));
  assert.equal(json(f, 'goal-commit', '--format=json').ok, true, 'a goal the user set may still commit');
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo');
  assert.equal(json(f, 'delivery').delivery, 'commit', 'a later repository choice does not lift it');
  assert.equal(json(f, 'delivery', 'limit', 'verify').delivery, 'verify');
  assert.equal(json(f, 'delivery', 'limit', 'commit').delivery, 'verify', 'the narrower word stays');
  assert.equal(json(f, 'goal-commit', '--format=json').reason, 'held');
  assert.notEqual(run(f, 'delivery', 'limit', 'draft-pr').status, 0);
  assert.equal(json(f, 'delivery', 'set', 'draft-pr', '--scope', 'task').delivery, 'draft-pr', 'the user\'s newer word');
});

test('"never push here" → takes back a grant the shared file was hiding, and reaches the running task', () => {
  const f = makeRepo();
  const rules = join(f.repo, 'rules');
  const override = join(rules, 'git-workflow-project.md');
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo');
  mkdirSync(rules);
  writeFileSync(override, '## Auto Commit\n\noff\n');
  assert.equal(json(f, 'delivery').delivery, 'verify', 'the shared file hides the choice');
  json(f, 'delivery', 'limit', 'commit', '--scope', 'repo');
  rmSync(rules, { recursive: true });
  assert.equal(json(f, 'delivery').delivery, 'commit', 'the push does not come back with the setting gone');

  const g = makeRepo(); // no repository choice, a task that may publish
  start(g);
  json(g, 'delivery', 'set', 'draft-pr', '--scope', 'task');
  const after = json(g, 'delivery', 'limit', 'commit', '--scope', 'repo');
  assert.equal(after.delivery, 'commit');
  assert.equal(after.repo.endpoint, 'verify', 'no commit is granted to later tasks');
  json(g, 'delivery', 'limit', 'verify', '--scope', 'repo');
  assert.equal(json(g, 'delivery').repo.source, 'delivery', '"never commit here" is remembered');

  const h = makeRepo(); // an older adoption keeps its commits and loses Goal publish
  assert.equal(run(h, 'policy-decide', 'adopted').status, 0);
  json(h, 'delivery', 'limit', 'commit', '--scope', 'repo');
  const p = json(h, 'policy', '--format=json');
  assert.deepEqual([p.delivery, p.goal_publish], ['commit', 'off']);
});

test('"never push here" → reaches a task running in another worktree, and a later choice for that task wins', () => {
  const f = makeRepo(); // no repository choice
  const wt = join(tmp('td-wt-'), 'w');
  git(f.repo, 'worktree', 'add', '-q', '-b', 'fix/other', wt);
  const other = { ...f, repo: wt };
  start(other);
  json(other, 'delivery', 'set', 'draft-pr', '--scope', 'task');
  assert.equal(json(f, 'delivery', 'limit', 'commit', '--scope', 'repo').delivery, 'verify', 'grants nothing here');
  const seen = json(other, 'delivery');
  assert.deepEqual([seen.delivery, seen.from], ['commit', 'limit']);
  assert.ok(json(other, 'task', 'publish-check', '--format=json').reasons.includes('policy-off'));
  assert.equal(run(f, 'policy-decide', 'adopted', '--if-pending').status, 0);
  assert.equal(json(f, 'policy', '--format=json').goal_publish, 'off', 'an installer does not answer over it');
  assert.equal(json(other, 'delivery', 'set', 'draft-pr', '--scope', 'task').delivery, 'draft-pr');
});

test('"never push here" → does not renew an earlier "do not commit" over a commit the user has since asked for', () => {
  for (const earlier of [['set', 'verify'], ['limit', 'verify']]) {
    const f = makeRepo();
    json(f, 'delivery', ...earlier, '--scope', 'repo');
    start(f);
    assert.equal(json(f, 'delivery', 'set', 'commit', '--scope', 'task').delivery, 'commit');
    assert.equal(json(f, 'delivery', 'limit', 'commit', '--scope', 'repo').delivery, 'commit', earlier.join(' '));
    edit(f, 'const a = 2;\n');
    passAll(f);
    commit(f);
    json(f, 'delivery', 'limit', 'verify', '--scope', 'repo');
    assert.equal(json(f, 'delivery').delivery, 'verify', 'said again, it does reach the task');
  }
});

test('interrupted between the commit and its verification → resumes there, never reads as done', () => {
  for (const endpoint of ['commit', 'draft-pr']) {
    const f = makeRepo();
    json(f, 'delivery', 'set', endpoint, '--scope', 'repo');
    start(f);
    edit(f, 'const a = 2;\n');
    passAll(f);
    assert.equal(json(f, 'task', 'commit-check').ok, true);
    git(f.repo, 'add', '--', 'a.js');
    git(f.repo, 'commit', '-q', '-m', 'fix: bug');
    assert.equal(json(f, 'task', 'status').next, 'committed', endpoint);
    assert.notEqual(run(f, 'task', 'end', 'completed').status, 0);
    assert.equal(json(f, 'task', 'committed').ok, true);
    assert.equal(json(f, 'task', 'status').next, endpoint === 'commit' ? null : 'push');
    git(f.repo, 'commit', '-q', '--allow-empty', '-m', 'someone else');
    assert.equal(json(f, 'task', 'status').next, 'head-moved');
  }
});

test('the user answers after the task ended → the same task goes on, re-checked', () => {
  const f = makeRepo();
  start(f);
  edit(f, 'const a = 2;\n');
  passAll(f);
  assert.equal(run(f, 'task', 'end', 'completed').status, 0);
  assert.notEqual(run(f, 'delivery', 'set', 'draft-pr', '--scope', 'task').status, 0, 'an ended task takes no choice');
  json(f, 'task', 'resume');
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'task');
  commit(f);
  assert.equal(json(f, 'task', 'publish-check').ok, true);
  assert.equal(run(f, 'task', 'end', 'partial').status, 0);
  git(f.repo, 'commit', '-q', '--allow-empty', '-m', 'in between');
  json(f, 'task', 'resume');
  assert.ok(json(f, 'task', 'publish-check').reasons.includes('head-moved'));
  assert.equal(run(f, 'task', 'end', 'cancelled').status, 0);
  assert.notEqual(run(f, 'task', 'resume').status, 0, 'a stopped task stays stopped');
});

test('an undeclared file left behind → the commit endpoint is not reached', () => {
  const f = makeRepo();
  json(f, 'delivery', 'set', 'commit', '--scope', 'repo');
  start(f);
  writeFileSync(join(f.repo, 'b.js'), 'const b = 1;\n');
  passAll(f);
  assert.deepEqual(json(f, 'task', 'status').missing, ['commit']);
  assert.notEqual(run(f, 'task', 'end', 'completed').status, 0);
});

test('a later wider repository choice → does not lift an earlier "not this one"', () => {
  const p = (endpoint, decidedAt) => TA.resolvePolicy({ choice: { endpoint, dest: 'd', base: 'main' }, decidedAt });
  const task = { status: 'active', delivery: { endpoint: 'commit', time: '2026-12-27T10:00:00.000Z' } };
  assert.equal(TA.effectiveDelivery(task, p('draft-pr', '2026-12-27T11:00:00.000Z')).endpoint, 'commit');
  assert.equal(TA.effectiveDelivery(task, p('verify', '2026-12-27T11:00:00.000Z')).endpoint, 'verify');
  assert.equal(TA.effectiveDelivery(task, p('verify', '2026-12-27T09:00:00.000Z')).endpoint, 'commit', 'an explicit later task choice stands');
});

test('publish-check → the destination and base are the ones the choice was made for', () => {
  const f = makeRepo();
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo');
  start(f);
  edit(f, 'const a = 2;\n');
  passAll(f);
  commit(f);
  assert.deepEqual(json(f, 'task', 'publish-check').reasons, []);
  const other = tmp('td-other-');
  execFileSync('git', ['clone', '-q', '--bare', f.remote, other]);
  git(f.repo, 'config', 'remote.origin.pushurl', other);
  assert.deepEqual(json(f, 'task', 'publish-check').reasons, ['destination-changed']);
  assert.ok(json(f, 'goal-publish', '--format=json').reasons.includes('destination-changed'));
  const shown = json(f, 'delivery');
  assert.deepEqual([shown.destination, shown.grant.destination, shown.grant.matches], [other, f.remote, false], 'a later step can see it too');
  // The shared file lowering how far tasks go does not free a goal from the destination.
  mkdirSync(join(f.repo, 'rules'));
  writeFileSync(join(f.repo, 'rules', 'git-workflow-project.md'), '## Auto Commit\n\noff\n');
  assert.ok(json(f, 'goal-publish', '--format=json').reasons.includes('destination-changed'));
  rmSync(join(f.repo, 'rules'), { recursive: true });
  git(f.repo, 'config', '--unset', 'remote.origin.pushurl');
  assert.equal(json(f, 'delivery').grant.matches, true);
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo', '--base', 'develop');
  assert.deepEqual(json(f, 'task', 'publish-check').reasons, ['base-changed']);
});

test('a dirty start or somebody else\'s file → stays in the tree, whatever the endpoint', () => {
  const f = makeRepo();
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo');
  writeFileSync(join(f.repo, 'theirs.js'), 'x\n');
  json(f, 'task', 'start', '--intent', 'fix this bug');
  edit(f, 'const a = 2;\n');
  passAll(f);
  const c = json(f, 'task', 'commit-check');
  assert.equal(c.ok, false);
  assert.ok(['baseline-dirty', 'unowned', 'protected'].every((r) => c.reasons.includes(r)), c.reasons.join());
  assert.deepEqual(c.unowned, ['theirs.js']);
  assert.deepEqual(json(f, 'task', 'status').missing, ['commit', 'push', 'pr', 'ci']);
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
  commit(f);
  assert.equal(json(f, 'task', 'status').next, 'push');
  const h1 = publish();
  assert.ok(json(f, 'task', 'publish-check').reasons.includes('nothing-to-publish'), 'a restart reads back and never pushes twice');
  assert.deepEqual(readCi(h1, 'failure'), ['fail', 'fail']);
  json(f, 'task', 'record', '--ci', 'fail');
  assert.deepEqual(json(f, 'task', 'status').missing, ['ci']);
  assert.notEqual(run(f, 'task', 'record', '--delivery', 'ci-pass').status, 0, 'a failed read cannot be recorded as passing');
  assert.match(run(f, 'task', 'end', 'completed').stderr, /still missing for draft-pr: ci/);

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
  json(f, 'task', 'record', '--ci', 'pass', '--delivery', 'ci-pass');
  assert.equal(json(f, 'task', 'status').reached, true);
  edit(f, 'const a = 4;\n');
  assert.deepEqual(json(f, 'task', 'status').missing, ['gates', 'commit'], 'an edit after CI reopens the task');
  git(f.repo, 'checkout', '-q', '--', 'a.js');
  assert.equal(run(f, 'task', 'end', 'completed').status, 0);
});

test('CI that cannot be shown to pass → the task ends as partial, never as completed', () => {
  const f = makeRepo();
  json(f, 'delivery', 'set', 'draft-pr', '--scope', 'repo');
  start(f);
  edit(f, 'const a = 2;\n');
  passAll(f);
  const head = commit(f);
  json(f, 'task', 'record', '--pushed', head, '--pr', '7', '--ci', 'none');
  assert.notEqual(run(f, 'task', 'end', 'completed').status, 0);
  assert.match(run(f, 'task', 'end', 'partial').stdout, /partial/);
});

// --- review-loop history ------------------------------------------------------------------------

test('loop → totals outlive a pass, and a round that closes nothing is told from one that does', () => {
  const f = makeRepo();
  start(f);
  edit(f, 'const a = 2;\n');
  const fail = (...keys) => assert.equal(run(f, 'note', 'code_review', 'fail', ...keys.flatMap((k) => ['--open', k])).status, 0);
  const code = () => json(f, 'loop').planes.code_review;
  fail('a.js|null check', 'a.js|race');
  fail('a.js|race'); // one closed
  assert.deepEqual([code().rounds, code().stall_streak], [2, 0]);
  fail('a.js|race');
  fail('a.js|race', 'a.js|new one'); // nothing closed, one added
  fail(); // not comparable: the streak holds
  assert.deepEqual([code().rounds, code().stall_streak, code().stalls], [5, 2, 0]);
  fail('a.js|race', 'a.js|new one');
  assert.deepEqual([code().stall_streak, code().stalls], [3, 1]);
  assert.match(run(f, 'check', '--format=fact').stdout, /loop=code_review:rounds6\/stall3\/stalls1/);
  assert.equal(run(f, 'note', 'code_review', 'pass').status, 0);
  assert.deepEqual([code().stall_streak, code().stalls], [0, 1], 'a pass ends the streak, not the total');
  edit(f, 'const a = 3;\n');
  fail('a.js|late');
  assert.equal(code().stalls, 1);
  assert.deepEqual([code().rounds, code().failed, code().since_pass, code().stall_streak], [8, 7, 1, 0]);
  assert.equal(json(f, 'check', '--format=json').code_review.rounds, 1, 'the slot counts since the last pass only');
  assert.match(run(f, 'check').stdout, /累計審查 8 輪/, 'what a compacted session reads back');
  json(f, 'task', 'start', '--intent', 'next', '--supersede');
  assert.equal(code().rounds, 0, 'a new change starts clean');
});

test('loop adjust → a failed adjustment is remembered and refused a second time', () => {
  const f = makeRepo();
  start(f);
  const adjust = (outcome, tried = 'split into two batches') => run(f, 'loop', 'adjust', '--diagnosis', 'ATTENTION_DIFFUSION', '--tried', tried, '--outcome', outcome);
  assert.equal(adjust('pending').status, 0);
  assert.equal(adjust('failed').status, 0);
  assert.match(adjust('pending').stderr, /already failed on this change/);
  assert.match(adjust('worked').stderr, /already failed on this change/, 'nor by way of another outcome');
  assert.equal(adjust('pending', 'smaller batches').status, 0);
  assert.deepEqual(json(f, 'loop').adjustments.map((a) => a.outcome), ['failed', 'pending']);
  assert.notEqual(run(f, 'loop', 'adjust', '--diagnosis', 'LUCK', '--tried', 'x', '--outcome', 'pending').status, 0);
  assert.notEqual(run(f, 'note', 'code_review', 'pass', '--open', 'a.js|x').status, 0, 'a pass has nothing open');
});
