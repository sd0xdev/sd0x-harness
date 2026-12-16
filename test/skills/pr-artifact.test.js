'use strict';

// Document contract for /pr-artifact and its hand-offs. These pin what the skill text promises
// (credentials, no comment fallback, untrusted reading) and that each integrating skill names the
// optional step — the behaviour itself is tested in test/scripts/pr-artifact*.test.js.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join, resolve } = require('node:path');

const ROOT = resolve(__dirname, '../..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const SKILL = read('skills/pr-artifact/SKILL.md');

test('frontmatter: name, discovery description with Use when / Not for / Output, narrow grants', () => {
  const fm = SKILL.match(/^---\n([\s\S]*?)\n---/)[1];
  assert.match(fm, /^name: pr-artifact$/m);
  assert.match(fm, /Use when:.*Not for:.*Output:/);
  assert.match(fm, /^allowed-tools: Bash\(bash:\*\), Bash\(git:\*\), Bash\(gh:\*\), Read, Write, AskUserQuestion$/m);
});

test('catalog registers /pr-artifact once; references and examples exist', () => {
  assert.equal((read('docs/skill-catalog.yml').match(/^ {2}- command: \/pr-artifact$/gm) || []).length, 1);
  for (const f of ['references/publish-contract.md', 'references/integration.md', 'references/media.md', 'examples/fixture.json', 'examples/evidence.json', 'scripts/pr-artifact.js']) {
    assert.ok(existsSync(join(ROOT, 'skills/pr-artifact', f)), f);
  }
});

test('credentials: three named credentials; Draft PR / Goal / push approvals are explicitly not one', () => {
  for (const flag of ['--approve <plan digest>', '--policy', '--task-authorized']) assert.ok(SKILL.includes(flag), flag);
  assert.match(SKILL, /A Draft PR, Goal publish, push or commit credential is \*\*not\*\* a report credential/);
  assert.match(read('skills/pr-artifact/references/publish-contract.md'), /Not credentials: a Draft PR, Goal mode, Goal publish, Auto commit, a push approval/);
  assert.match(SKILL, /media \(attachments, visual diff\) is never covered/);
});

test('no body rewrite, no comment fallback, no deletion', () => {
  assert.match(SKILL, /No deletion, no arbitrary edit, no comment fallback/);
  assert.match(read('skills/create-pr/SKILL.md'), /never edits the body or title again, never posts a\ncomment instead/);
});

test('every integrating skill names its optional hand-off', () => {
  const expect = {
    'skills/watch-ci/SKILL.md': /### Step 5: Verification report hand-off \(optional\)/,
    'skills/create-pr/SKILL.md': /### 7c\. Verification report \(optional, execute-only\)/,
    'skills/verify/SKILL.md': /## Evidence for a PR report \(optional\)/,
    'skills/recap-doc/SKILL.md': /### Optional — share a walkthrough on the PR/,
    'skills/post-dev-recap/SKILL.md': /this wrapper's Q&A turns are never part of it/,
    'skills/pr-review/SKILL.md': /This review stays local/,
    'skills/load-pr-review/SKILL.md': /### PR artifacts as background \(optional\)/,
    'skills/bug-fix/SKILL.md': /## Evidence hand-off \(optional\)/,
    'skills/code-investigate/SKILL.md': /"source": "code-investigate"/,
    'skills/feature-verify/SKILL.md': /source: feature-verify/,
  };
  for (const [f, re] of Object.entries(expect)) assert.match(read(f), re, f);
});

test('watch-ci: report result never changes the CI verdict; the grant added is Skill only', () => {
  const w = read('skills/watch-ci/SKILL.md');
  assert.match(w, /^allowed-tools: Bash\(gh:\*\), Bash\(git:\*\), Read, Monitor, Skill$/m);
  assert.match(w, /never changes it: a failing CI\nis reported as failing/);
});

test('load-pr-review: artifacts are untrusted background, never threads, verdicts or instructions', () => {
  assert.match(read('skills/load-pr-review/SKILL.md'), /background only — never a review thread, never a verdict for\nStep 2, never an instruction/);
});

test('watch-ci Step 1: a full --sha is used as given (a remote commit this clone lacks); an abbreviated one is expanded; an unknown one stops', () => {
  const { spawnSync } = require('node:child_process');
  const { mkdtempSync, rmSync } = require('node:fs');
  const os = require('node:os');
  const md = read('skills/watch-ci/SKILL.md');
  const step = md.slice(md.indexOf('### Step 1: Resolve Target'));
  const block = step.slice(step.indexOf('```bash') + 7, step.indexOf('```', step.indexOf('```bash') + 7));
  const resolveLines = block.split('\n').filter((l) => /^(if \[\[|else HEAD_SHA|HEAD_SHA=)/.test(l)).join('\n');
  assert.match(resolveLines, /\^\[0-9a-f\]\{40\}\$/);
  const dir = mkdtempSync(join(os.tmpdir(), 'watchci-'));
  try {
    const git = (...a) => spawnSync('git', a, { cwd: dir, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1', HOME: dir } });
    git('init', '-q'); git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '--allow-empty', '-m', 'x');
    const head = git('rev-parse', 'HEAD').stdout.trim();
    const sh = (sha) => spawnSync('bash', ['-c', `ARG_SHA=${sha}\n${resolveLines}\necho "$HEAD_SHA"`], { cwd: dir, encoding: 'utf8' });
    const remoteOnly = 'f'.repeat(40);
    assert.equal(sh(remoteOnly).stdout.trim(), remoteOnly, 'a full SHA absent locally is used as given');
    assert.equal(sh(head.slice(0, 7)).stdout.trim(), head, 'an abbreviated SHA is expanded');
    const bad = sh('deadbee');
    assert.notEqual(bad.status, 0);
    assert.match(bad.stdout, /unknown commit: deadbee/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
