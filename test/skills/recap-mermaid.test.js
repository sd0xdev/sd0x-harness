const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, mkdtempSync, writeFileSync, rmSync } = require('node:fs');
const { resolve, join } = require('node:path');
const { tmpdir } = require('node:os');
const { spawnSync } = require('node:child_process');
const { redact, AbortError } = require('../../scripts/security-redact.js');

// Reader diagrams in /recap-doc briefings (and so in /post-dev-recap), plus the three follow-ups
// to the shared contract (skills/create-pr/references/mermaid-diagrams.md). Diagrams are an
// authoring rule with no runtime checker: contract tests pin the wording across every carrier,
// behaviour tests run the existing redactor and sanitizer over diagram-bearing output.

const repoRoot = resolve(__dirname, '../..');
const read = (rel) => readFileSync(join(repoRoot, rel), 'utf8');
const section = (text, from, to) => {
  const start = text.indexOf(from);
  assert.ok(start >= 0, `missing anchor: ${from}`);
  const end = to ? text.indexOf(to, start + from.length) : text.length;
  return text.slice(start, end < 0 ? text.length : end);
};
const diagrams = (text) => [...text.matchAll(/^(`{3,}|~{3,})mermaid\n([\s\S]*?)\n\1$/gm)].map((m) => m[2]);

const contract = read('skills/create-pr/references/mermaid-diagrams.md');
const recapSkill = read('skills/recap-doc/SKILL.md');
const recapTpl = read('skills/recap-doc/references/output-template.md');
const recapPrompt = read('skills/recap-doc/references/prompt-template.md');
const wrapper = read('skills/post-dev-recap/SKILL.md');
const investigate = read('skills/code-investigate/references/output-template.md');
const bugFix = read('skills/bug-fix/SKILL.md');

/** Diagram caps by depth, as each carrier states them: [brief, normal, deep]. */
function caps() {
  const skillRows = section(recapSkill, '## Depth Levels', '## Save Behavior');
  const fromSkill = ['brief', 'normal', 'deep'].map((d) => Number(skillRows.match(new RegExp(`\\|\\s*${d}\\s*\\|\\s*\\d+\\s*\\|\\s*≤ (\\d) or omitted`))[1]));
  const tplRow = recapTpl.match(/^\| §1 How It Works \| at most (\d) diagram, or omitted \| at most (\d), or omitted \| at most (\d), or omitted \|$/m);
  const promptRow = recapPrompt.match(/at most (\d) \/ (\d) \/ (\d)\s+diagrams at brief \/ normal \/ deep/);
  const skillStep = recapSkill.match(/at most (\d) \/ (\d) \/ (\d) by depth/);
  return { fromSkill, tpl: tplRow.slice(1).map(Number), prompt: promptRow.slice(1).map(Number), step: skillStep.slice(1).map(Number) };
}

test('recap diagram caps agree across SKILL, output template and prompt, within the contract limit', () => {
  const c = caps();

  assert.deepEqual(c.fromSkill, [1, 2, 4]);
  assert.deepEqual(c.tpl, c.fromSkill, 'output-template depth matrix');
  assert.deepEqual(c.prompt, c.fromSkill, 'prompt-template');
  assert.deepEqual(c.step, c.fromSkill, 'SKILL Phase 4b step');
  assert.match(contract, /At most \*\*4\*\* diagrams in one output/, 'deep cap equals the contract ceiling');
});

test('the briefing places How It Works inside §1, after the Overview and before Changed Files', () => {
  const sectionTpl = section(recapTpl, '## Section Template', '## Reader Diagrams');
  const at = (s) => sectionTpl.indexOf(s);

  assert.ok(at('## 1. Overview') < at('### How It Works'));
  assert.ok(at('### How It Works') < at('```mermaid'));
  assert.ok(at('```mermaid') < at('## 2. Changed Files'));
  assert.ok(recapSkill.indexOf('## 1. Overview\n### How It Works') > 0, 'SKILL Output Structure mirrors it');
});

test('recap rules borrow the shared contract, prefer before/after only with both sides in evidence', () => {
  const rules = section(recapTpl, '## Reader Diagrams', '## Depth Matrix');

  assert.match(rules, /mermaid-diagrams\.md` §§ 1–4/);
  assert.match(rules, /\*\*Before\/after first\*\*.*when the hunks show the old and the new behaviour/);
  assert.match(rules, /New code with nothing replaced is not a before\/after/);
  assert.match(rules, /may pick the question, never a node; a commit subject is never pasted into a label/);
  assert.match(rules, /`## Workflow` sequence never goes into a briefing/);
  assert.match(recapPrompt, /Prefer a Before\/After flowchart when the hunks show both the\s+removed and the added behaviour/);
  assert.match(recapPrompt, /\{\{GIT_LOG\}\} subjects may choose the question but never supply a node or label/);
});

test('no gain, no evidence or no rendering → heading and diagrams omitted together, reason in the summary only', () => {
  const rules = section(recapTpl, '## Reader Diagrams', '## Depth Matrix');

  assert.match(rules, /Leave out the heading and the diagrams together — no placeholder, no "N\/A"/);
  assert.match(rules, /`Diagrams: <n> in §1 How It Works` or `Diagrams: omitted — <reason>`/);
  assert.match(recapSkill, /Emit the path and summary; the summary carries `Diagrams: <n> in §1 How It Works` or `Diagrams: omitted — <reason>` \(never written into the briefing\)/);
  assert.match(recapPrompt, /`### How It Works` is the one optional heading: present only with at least one diagram, never\s+as a placeholder/);
  assert.match(contract, /a report a reader\s+only ever sees as terminal text omits the diagram/);
});

test('the wrapper shares /recap-doc diagrams: relays the summary line, draws none, adds no flag', () => {
  const phase2 = section(wrapper, '### Phase 2', '### Phase 3');

  assert.match(phase2, /the wrapper draws none of its own, copies none into its terminal summary, and triggers nothing extra/);
  assert.match(section(wrapper, '## Output Format', '### Scope-fail'), /^\*\*Diagrams\*\*: <n> in §1 How It Works of the recap \| omitted — <reason from \/recap-doc>/m);
  assert.equal(diagrams(section(wrapper, '## Output Format', '## Verification')).length, 0, 'no Mermaid in the terminal summary');
  assert.match(wrapper, /^\/post-dev-recap \[<focus>\] \[--interactive\] \[--depth brief\|normal\|deep\]$/m, 'signature unchanged');
  assert.match(recapSkill, /^\/recap-doc --scope <json-path-or-inline> \[--focus <str>\] \[--depth brief\|normal\|deep\] \[--output <path>\]$/m, 'signature unchanged');
});

test('existing recap contracts survive: §5 always, §6 off at brief, ScopeReport gate, tmp default, fail-closed redaction', () => {
  assert.match(recapTpl, /## 5\. Blind Spots {24}<!-- ALWAYS present \(FR-9 Must\) -->/);
  assert.match(recapTpl, /\| §6 Anticipated Questions \| \*\*omitted\*\* \|/);
  assert.match(recapSkill, /`scan_error !== false` ⇒ the source sets are \*\*unknown, not empty\*\*/);
  assert.match(recapSkill, /Default \(no `--output`\) \| `<tmp>\/sd0x-dev-flow-recap\/briefing-recap-<YYYY-MM-DD>\.md`/);
  assert.match(recapSkill, /invoke `redact\(text\)` on the complete markdown output, Mermaid diagrams included/);
  assert.match(recapSkill, /If `AbortError` is thrown → do \*\*not\*\* write/);
  assert.match(wrapper, /\| Non-interactive \(default\) \| \*\*No bypass\*\* — Phase 3 always runs \|/);
});

test('prompt §7 evidence follows the depth matrix: SHAs only at brief, file index from normal, diff stats at deep', () => {
  assert.match(recapTpl, /^\| §7 Evidence \| commit SHAs only \| commits \+ file index \| commits \+ file index \+ diff stats \|$/m);
  assert.match(recapPrompt, /commit SHAs only at brief; add the file:line index at normal; add diff stats too at deep/);
  assert.doesNotMatch(recapPrompt, /§7 Evidence — commit SHAs and file:line index\./, 'no depth-blind instruction left');
});

test('full-document redaction reaches into a diagram: a token in a label aborts, a medium value is masked', () => {
  const briefing = (label) => ['# Recap: auth', '', '## 1. Overview', '', 'Login now checks the session first.', '',
    '### How It Works', '', '```mermaid', 'flowchart LR', `  n1["${label}"] --> n2["auth/session.js verify"]`, '```', ''].join('\n');
  const highConfidence = `ghp_${'a1B2c3D4e5'.repeat(3)}a1B2c3`;

  assert.throws(() => redact(briefing(`client uses ${highConfidence}`)), AbortError);
  const masked = redact(briefing('api_key=Zx9wQ7vR2mK4pL8s'));
  assert.doesNotMatch(masked, /Zx9wQ7vR2mK4pL8s/);
  assert.match(masked, /n1\["api_key=\[REDACTED\]"\]/);
  const clean = briefing('auth/login.js handler');
  assert.equal(redact(clean), clean, 'names-only labels pass through unchanged');
});

test('the shipped recap example survives redaction untouched and names no values', () => {
  const tplDiagrams = diagrams(recapTpl);

  assert.equal(tplDiagrams.length, 1);
  assert.match(tplDiagrams[0], /subgraph before\["Before"\][\s\S]*subgraph after\["After"\]/);
  assert.equal(redact(tplDiagrams[0]), tplDiagrams[0]);
});

test('prose that replaces a label is sanitized too: a copied stripped sentence vanishes, a reworded one stays', () => {
  const row = section(contract, '**Nothing the sanitizer would strip.**', '\n');
  assert.match(row, /Prose is no escape hatch: it sits in the same body Step 4b sanitizes, so a fact moved out of a label is reworded there too, never the stripped sentence copied over/);
  assert.match(row, /Step 4b and the author-content rule below stay as they are/);

  const dir = mkdtempSync(join(tmpdir(), 'recap-mermaid-'));
  try {
    const file = join(dir, 'pr-body-1.md');
    const lines = ['## Summary', '', '- x', '', '## How It Works', '', 'Generated with Claude: the report node was moved here.',
      'The report writer node is described here instead.', ''];
    writeFileSync(file, lines.join('\n'));
    const run = spawnSync('/bin/bash', ['-p', join(repoRoot, 'scripts/run-skill.sh'), 'create-pr', 'sanitize-pr-content.sh', 'body-inplace', file], { encoding: 'utf8' });
    const out = readFileSync(file, 'utf8');

    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual([...`${run.stdout}${run.stderr}`.matchAll(/\[AI_STRIPPED\] line (\d+)/g)].map((m) => Number(m[1])), [7]);
    assert.doesNotMatch(out, /the report node was moved here/);
    assert.match(out, /The report writer node is described here instead\./);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('code-investigate draws a proven-identical flow once, keeps both attributions, never assumes sameness', () => {
  const row = section(investigate, '| Draw a shared flow once |', '\n');

  assert.match(row, /only when each side independently cited every node and edge/);
  assert.match(row, /Any difference — an extra step, another order, one side's evidence missing or not checked — keeps the perspectives separate, each drawing only what its own evidence supports \(or no diagram\); sameness is never assumed/);
  assert.match(investigate, /`Claude: <file:line, \.\.\.> · Codex: <file:line, \.\.\.>` so each side's evidence stays its own/);
  assert.match(section(investigate, '## Codex Perspective', '## Consolidated Conclusion'), /keeps its prose and citations and points\s+to the shared diagram under Agreement Points/);
});

test('bug-fix ships a failure-path example that marks the cut and keeps the one-function omission', () => {
  const report = section(bugFix, '**Failure path diagram**', '## Verification Checklist');
  const [example] = diagrams(report);

  assert.ok(example, 'an example diagram ships');
  assert.match(example, /-->\|"before: [^"]+"\|/, 'the faulty step on the old path');
  assert.match(example, /-\.->\|"after fix: [^"]+"\|/, 'the dotted edge is where the fix cuts it');
  assert.match(example, /symptom:/);
  assert.match(report, /Omit it for\s+a fault inside one function/);
  assert.match(report, /there would be no diagram, only the Root cause line/);
});

test('the contract registers both recap skills, and no runtime checker or dependency ships', () => {
  const borrowers = section(contract, '## 6. Use by Other Skills', null);

  assert.match(borrowers, /^\| `\/recap-doc` \| Briefing `### How It Works`, inside `## 1\. Overview` \|/m);
  assert.match(borrowers, /^\| `\/post-dev-recap` \| None of its own/m);
  assert.match(borrowers, /for `\/recap-doc`, the Phase 5 redaction over the\s+complete briefing, diagrams included/);
  const pkg = JSON.parse(read('package.json'));
  assert.equal(JSON.stringify({ ...pkg.dependencies, ...pkg.devDependencies }).includes('mermaid'), false);
  assert.doesNotMatch(recapSkill + wrapper, /mermaid\.parse|check-.*mermaid/i);
});
