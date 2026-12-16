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

test('watch-ci Step 5: several open PRs on one SHA are never chosen between — named PR only, else kept local; run times are read', () => {
  const w = read('skills/watch-ci/SKILL.md');
  assert.match(w, /\| The search returned 100 rows \(incomplete — other matches may exist, whatever matched\), \*\*or\*\* more than one open PR whose `headRefOid` equals the SHA — with or without `--run-id` \| never pick one/);
  // The publishing rows require a complete search, so no row overlaps the never-pick row.
  for (const row of ['| Complete search (fewer than 100 rows), exactly one PR', '| Complete search, exactly one such PR, nothing enabled', '| Complete search, no such PR yet (CI before PR), enabled', '| Complete search, no such PR yet, nothing enabled']) assert.ok(w.includes(row), row);
  assert.match(w, /never pick one: list them, and publish only to a PR the user's task names/);
  assert.match(w, /otherwise keep the evidence local \(`collect --head <sha> --watch-ci <ci\.json> --save`\)/);
  assert.match(w, /--json databaseId,headSha,event,status,conclusion,workflowName,url,startedAt,updatedAt/);
  assert.match(w, /gh pr list --search "\$REPORT_SHA" --state open --limit 100 --json number,url,headRefOid/);
  const i = read('skills/pr-artifact/references/integration.md');
  assert.match(i, /the PR search is complete \(under its 100-row limit\) and finds exactly one open PR[\s\S]*\*\*several\*\* open PRs on that SHA, or a PR search that hit its 100-row limit \(also with `--run-id`\): no PR is chosen/);
  assert.match(i, /a collection time\nis never shown as a run time/);
  assert.match(i, /a missing record keeps a verdict already collected, and only a newly supplied verdict\nreplaces it/);
  assert.match(i, /reported as \*\*not provided\*\*, never as not run/);
});

test('pr-review and the review hand-off never claim redaction: the scan blocks and the author trims', () => {
  const pr = read('skills/pr-review/SKILL.md');
  assert.doesNotMatch(pr, /which redacts them/);
  assert.match(pr, /Only recognised local paths\nand e-mail addresses are replaced by placeholders; the outbound scan then \*\*blocks\*\*/);
  assert.match(pr, /nothing else is redacted for\nyou, so you prepare and read the findings/);
  assert.match(read('skills/pr-artifact/references/integration.md'), /\*\*blocks\*\* — never redacts and sends/);
});

test('media.md § Try it separates preview, per-file approval, plan digest and sending, on the shipped synthetic images', () => {
  const m = read('skills/pr-artifact/references/media.md');
  assert.match(m, /## Try it \(offline, nothing sent\)/);
  for (const step of ['1. `media-check`', '2. Open both images', '3. `preview`', '4. `publish`']) assert.ok(m.includes(`| ${step}`), step);
  assert.match(m, /the file approvals only let those exact bytes into the preview/);
  assert.match(m, /`--ext` has no effect with the real `gh` provider/);
  for (const f of ['before.png', 'after.png']) {
    const buf = readFileSync(join(ROOT, 'skills/pr-artifact/examples/media', f));
    assert.equal(buf.slice(0, 8).toString('hex'), '89504e470d0a1a0a', f);
    assert.ok(buf.length < 4096, `${f} stays a tiny synthetic image`);
    assert.ok(!/tEXt|iTXt|zTXt|eXIf/.test(buf.toString('latin1')), `${f} carries no text or EXIF chunk`);
  }
});

test('media.md § Try it: the documented commands run as written from the plugin root, offline', () => {
  const { mkdtempSync, symlinkSync, rmSync, existsSync: ex } = require('node:fs');
  const { spawnSync } = require('node:child_process');
  const { tmpdir } = require('node:os');
  const m = read('skills/pr-artifact/references/media.md');
  const fence = m.split('## Try it (offline, nothing sent)')[1].match(/```bash\n([\s\S]*?)```/)[1];
  const dir = mkdtempSync(join(tmpdir(), 'pa-tryit-'));
  try {
    // A stand-in plugin root: the real scripts/ and skills/, and nowhere for writes to land but here.
    symlinkSync(join(ROOT, 'scripts'), join(dir, 'scripts'));
    symlinkSync(join(ROOT, 'skills'), join(dir, 'skills'));
    const env = { PATH: `${require('node:path').dirname(process.execPath)}:/usr/bin:/bin`, HOME: join(dir, 'home'), TMPDIR: join(dir, 'tmp/'), SD0X_PR_ARTIFACT_STATE: join(dir, 'state') };
    require('node:fs').mkdirSync(env.TMPDIR, { recursive: true });
    const lines = fence.trim().split('\n');
    const head = lines.slice(0, 3).join('\n');
    const step1 = spawnSync('/bin/bash', ['-c', head], { cwd: dir, env, encoding: 'utf8' });
    assert.equal(step1.status, 0, step1.stderr);
    const sha = Object.fromEntries(step1.stdout.trim().split('\n').map((l) => { const [h, k, , , f] = l.split(/\s+/); assert.equal(k, 'png'); return [f, h]; }));
    const filled = fence.replace(/<sha of (before|after)\.png>/g, (_, n) => sha[`${n}.png`]);
    assert.doesNotMatch(filled, /<sha of/);
    const all = spawnSync('/bin/bash', ['-c', `set -e\n${filled}`], { cwd: dir, env, encoding: 'utf8' });
    assert.equal(all.status, 0, all.stdout + all.stderr);
    assert.match(all.stdout, /sd0x-visual-diff would CREATE .*preview, nothing written/);
    assert.match(all.stdout, /saved locally as visual-diff\.html/);
    assert.match(all.stdout, /Limit: media-not-sent: .*nothing was installed/);
    assert.ok(ex(join(dir, 'visual-diff.html')));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
