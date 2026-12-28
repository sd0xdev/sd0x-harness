'use strict';

// What a review is told to list and read has to include what `git commit` would record, not only what the
// work tree shows. The commands are taken from the instructions themselves and run in a real repository.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { join, resolve } = require('node:path');
const { tmpdir } = require('node:os');
const { execFileSync } = require('node:child_process');

const root = resolve(__dirname, '../..');
const read = (p) => fs.readFileSync(resolve(root, p), 'utf8');
const REF = 'skills/codex-code-review/references';
const LISTS = ['skills/codex-code-review/SKILL.md', `${REF}/review-common.md`, `${REF}/codex-invocation-contract.md`,
  'skills/security-review/SKILL.md', 'skills/pre-pr-audit/SKILL.md'];
const READERS = [`${REF}/codex-prompt-fast.md`, `${REF}/codex-prompt-full.md`, `${REF}/codex-prompt-branch.md`,
  `${REF}/codex-research-instructions.md`, `${REF}/codex-invocation-contract.md`, `${REF}/review-common.md`,
  'skills/security-review/references/codex-prompt-security.md', 'agents/strict-reviewer.md'];
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));

let dir;
const write = (p, text) => fs.writeFileSync(join(dir, p), text);
const git = (...args) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@example.com',
  '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { env: ENV, encoding: 'utf8' });
// An instruction's own command, with its placeholders filled in; run without a shell.
const run = (command, fill = {}) => git(...command.split(' ').slice(1).map((w) => Object.entries(fill).reduce((s, [k, v]) => s.replace(k, v), w)));
const listed = (command, fill) => run(command, fill).split('\0').filter(Boolean).map((r) => r.slice(3)).sort();

before(() => {
  dir = fs.mkdtempSync(join(tmpdir(), 'staged-review-'));
  git('init', '-q', '-b', 'main');
  for (const f of ['undone.js', 'two.js', 'old.js', 'plain.js', 'kept.js', 'same.js']) write(f, `// ${f}\nbase\nbase\nbase\n`);
  git('add', '-A');
  git('commit', '-qm', 'base');
  git('checkout', '-qb', 'feature');
  write('committed.js', 'committed\n');
  git('add', '-A');
  git('commit', '-qm', 'one');
  const base = fs.readFileSync(join(dir, 'undone.js'));
  write('undone.js', 'STAGED_UNDONE\n');
  write('two.js', 'STAGED_TWO\n');
  write('added.js', 'STAGED_ADDED\n');
  git('add', '-A');
  git('mv', 'old.js', 'new.js');
  git('rm', '-q', '--cached', 'kept.js');
  fs.writeFileSync(join(dir, 'undone.js'), base); // the work tree is back to HEAD, the index is not
  write('two.js', 'WORKTREE_TWO\n');
  fs.rmSync(join(dir, 'added.js'));
  write('plain.js', 'WORKTREE_PLAIN\n');
  write('not tracked.js', 'untracked\n');
});
after(() => fs.rmSync(dir, { recursive: true, force: true }));

test('every review that lists changes → names what is staged, unstaged, untracked and renamed', () => {
  const all = ['added.js', 'kept.js', 'kept.js', 'new.js', 'not tracked.js', 'old.js', 'plain.js', 'two.js', 'undone.js'];
  for (const p of LISTS) {
    const command = read(p).match(/`(git status --porcelain[^`]+)`/)?.[1];
    assert.ok(command, `${p} gives the command`);
    assert.deepEqual(listed(command, { '<scope>': '.' }), all, p);
  }
  for (const [p, name] of [['skills/codex-code-review/SKILL.md', '$MERGE_BASE'], [`${REF}/scope-contract.md`, '$MERGE_BASE'], ['skills/pre-pr-audit/SKILL.md', '<base>']]) {
    const command = read(p).match(/`(git diff --name-only --no-renames [^`]+)`/)?.[1];
    assert.equal(run(command, { [name]: git('merge-base', 'main', 'HEAD').trim() }), 'committed.js\n', `${p}: the committed part of a branch`);
  }
});

test('/codex-security without a scope → covers the whole repository', () => {
  assert.match(read('skills/security-review/SKILL.md'), /Parse `--scope` from arguments, default to the whole repository \(`\.`\)/);
});

test('/pre-pr-audit in either mode → always hands over a path whose staged text the analyzer cannot see', () => {
  const step = read('skills/pre-pr-audit/SKILL.md').match(/Both modes, whatever the cap: every path in\s+`([^`]+)` that is also in `([^`]+)` or in\s+`([^`]+)`/);
  const [staged, unstaged, untracked] = step.slice(1).map((c) => run(c).trim().split('\n'));
  assert.deepEqual(staged.filter((p) => unstaged.includes(p) || untracked.includes(p)), ['added.js', 'kept.js', 'two.js', 'undone.js']);
});

test('every reviewer instruction → shows the text git commit would record and the one in the work tree', () => {
  for (const p of READERS) {
    const text = read(p);
    assert.doesNotMatch(text, /`git diff HEAD\b/, `${p}: that diff hides a staged text`);
    for (const c of ['git diff --cached', 'git diff']) assert.ok(text.includes(`\`${c}\``), `${p}: ${c}`);
    const show = text.match(/`(git show :(<file(?:-path)?>))`/);
    assert.equal(run(show[1], { [show[2]]: 'undone.js' }), 'STAGED_UNDONE\n', p);
  }
  // The second reviewer of a branch gets the committed part too.
  const second = read('skills/codex-code-review/SKILL.md').match(/`(git diff <MERGE_BASE>\.\.HEAD)` for\s+what is committed/)[1];
  assert.match(run(second, { '<MERGE_BASE>': git('merge-base', 'main', 'HEAD').trim() }), /\+committed\n/);
  const shown = run('git diff --cached') + run('git diff');
  for (const s of ['STAGED_UNDONE', 'STAGED_TWO', 'STAGED_ADDED', 'WORKTREE_TWO', 'WORKTREE_PLAIN']) assert.ok(shown.includes(`+${s}`), s);
  const before = run('git diff HEAD');
  for (const s of ['STAGED_UNDONE', 'STAGED_TWO', 'STAGED_ADDED']) assert.ok(!before.includes(`+${s}`), `${s} is what the earlier command could not show`);
});
