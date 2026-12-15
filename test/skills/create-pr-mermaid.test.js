const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync, mkdtempSync, writeFileSync, rmSync } = require('node:fs');
const { resolve, join } = require('node:path');
const { tmpdir } = require('node:os');
const { spawnSync } = require('node:child_process');

// Behaviour contract for reader diagrams (skills/create-pr/references/mermaid-diagrams.md).
// Diagrams are an authoring rule, not a gate: these tests pin the rule's wording and keep the
// shipped examples inside their own safety rules.

const repoRoot = resolve(__dirname, '../..');
const read = (rel) => readFileSync(join(repoRoot, rel), 'utf8');
const skill = read('skills/create-pr/SKILL.md');
const contract = read('skills/create-pr/references/mermaid-diagrams.md');
const section = (text, from, to) => text.slice(text.indexOf(from), text.indexOf(to, text.indexOf(from)));

/** Mermaid fence bodies (backtick or tilde) in a document. */
function diagrams(text) {
  return [...text.matchAll(/^(`{3,}|~{3,})mermaid\n([\s\S]*?)\n\1$/gm)].map((m) => m[2]);
}

/** The § Diagram Safety rules, applied to a diagram this repository ships. */
function unsafeParts(diagram) {
  const problems = [];
  for (const label of diagram.match(/"[^"]*"/g) || []) {
    if (!/^"[A-Za-z0-9 ._/:(),-]*"$/.test(label)) problems.push(`label ${label}`);
  }
  if (/\b(?:click|links?|callback|href)\b|:\/\/|%%\{|@\{|<[A-Za-z/!]|`/i.test(diagram)) {
    problems.push('interactive, remote, directive, HTML or backtick syntax');
  }
  return problems;
}

test('Step 4 template places the diagram region between Summary and Ticket', () => {
  const template = section(skill, '### 4. Generate Body', '**Rules:**');

  assert.ok(template.indexOf('## Summary') < template.indexOf('Step 4a diagrams'));
  assert.ok(template.indexOf('Step 4a diagrams') < template.indexOf('## Ticket'));
});

test('Step 4a states draw-or-omit, the per-question limit, safe authoring and author preservation', () => {
  const step4a = section(skill, '### 4a. Reader Diagrams (Mermaid)', '### 4b.');

  assert.match(step4a, /references\/mermaid-diagrams\.md/);
  assert.match(step4a, /Omit for a trivial change/);
  assert.match(step4a, /at most 4/);
  assert.match(step4a, /reworded from trusted structured facts/);
  assert.match(step4a, /copied over verbatim after the region, never edited, relabelled or re-checked/);
  assert.match(step4a, /No new checker or script: Step 4b sanitizes the whole body exactly as before/);
});

test('no checker ships: Step 4b row 4 keeps exit 2 and adds only the author-diagram stop', () => {
  const step4b = section(skill, '### 4b.', '### 5.');

  assert.match(step4b, /^\| 4 \| `body-inplace` mode on each body file \| Exit 2 → teardown, then hard fail\. \*\(update mode\)\* Exit 0 with an `\[AI_STRIPPED\] line <n>` inside a carried-over author Mermaid fence \(Step 4a\) → teardown \(`<PRIOR_STATUS>` = `0`\), then stop and report that line \|$/m);
  assert.doesNotMatch(skill + contract, /check-pr-mermaid/);
  assert.equal(existsSync(join(repoRoot, 'skills/create-pr/scripts/check-pr-mermaid.js')), false);
});

test('contract keeps per-layer stack scope, goal-publish and template behaviour', () => {
  const placement = section(contract, '## 5. Placement in a PR Body', '## 6.');

  assert.match(placement, /generated \*\*per layer\*\* from that layer's own range/);
  assert.match(placement, /`--goal-publish` \| No change/);
  assert.match(placement, /Step 4b runs on the whole body exactly as before/);
  assert.doesNotMatch(placement, /Repository PR template/, 'create-pr reads no repository template');
});

test('worked PR body shows two complementary diagrams inside one marked region', () => {
  const body = contract.match(/^````markdown\n([\s\S]*?)\n````$/m)[1];
  const region = section(body, '<!-- create-pr:diagrams:start -->', '<!-- create-pr:diagrams:end -->');
  const shipped = diagrams(region);

  assert.equal(shipped.length, 2);
  assert.notEqual(shipped[0].split('\n')[0], shipped[1].split('\n')[0], 'two questions, two diagram types');
  assert.ok(body.indexOf('## Summary') < body.indexOf('## How It Works'));
});

test('every shipped example diagram follows its own safety rules', () => {
  const sources = [
    'skills/create-pr/references/mermaid-diagrams.md',
    'skills/codex-brainstorm/references/templates.md',
    'skills/bug-fix/SKILL.md',
    'skills/recap-doc/references/output-template.md',
  ];
  for (const rel of sources) {
    const found = diagrams(read(rel));

    assert.ok(found.length > 0, `${rel} ships an example`);
    for (const d of found) assert.deepEqual(unsafeParts(d), [], rel);
  }
});

test('the safety check above rejects the constructs it exists for (negative control)', () => {
  assert.notDeepEqual(unsafeParts('flowchart LR\n  a["fix: x; y"] --> b'), []);
  assert.notDeepEqual(unsafeParts('flowchart LR\n  a --> b\n  click b "https://example.org"'), []);
  assert.notDeepEqual(unsafeParts('%%{init: {"theme": "dark"}}%%\nflowchart LR\n  a --> b'), []);
  assert.deepEqual(unsafeParts('flowchart LR\n  a["api/items.js"] -->|"miss"| b["db/items.js"]'), []);
});

test('author diagrams: the sanitizer still runs over them, and a strip inside one stops the run', () => {
  const placement = section(contract, '## 5. Placement in a PR Body', '## 6.');

  assert.match(placement, /if it reports an `\[AI_STRIPPED\] line <n>` inside one, run the teardown fence and stop with that line number/);
  assert.match(section(skill, '### 4a.', '### 4b.'), /Step 4b still sanitizes it; if it strips a line inside a carried-over fence, the run stops/);

  // The stop is detectable: the sanitizer strips a matching author line and names its line number.
  const dir = mkdtempSync(join(tmpdir(), 'create-pr-mermaid-'));
  try {
    const file = join(dir, 'pr-body-1.md');
    const lines = ['## Summary', '', '- x', '', '```mermaid', 'flowchart LR', '  a["Generated by GPT"] --> b', '```', ''];
    writeFileSync(file, lines.join('\n'));
    const run = spawnSync('/bin/bash', ['-p', join(repoRoot, 'scripts/run-skill.sh'), 'create-pr', 'sanitize-pr-content.sh', 'body-inplace', file], { encoding: 'utf8' });
    const stripped = [...`${run.stdout}${run.stderr}`.matchAll(/\[AI_STRIPPED\] line (\d+)/g)].map((m) => Number(m[1]));

    assert.equal(run.status, 0);
    assert.deepEqual(stripped, [7], 'line 7 sits inside the author fence (lines 5-8)');
    assert.doesNotMatch(readFileSync(file, 'utf8'), /Generated by/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('generated diagrams avoid text Step 4b would strip', () => {
  assert.match(section(contract, '## 4. Diagram Safety', '## 5.'), /\*\*Nothing the sanitizer would strip\.\*\*/);
  assert.match(section(skill, '### 4a.', '### 4b.'), /no text Step 4b's forbidden patterns match/);
});

test('brainstorm Option Map yields to the shared destination rule', () => {
  const template = section(read('skills/codex-brainstorm/references/templates.md'), '### Option Map', '~~~mermaid');

  assert.match(template, /goes where\s+Mermaid renders/);
  assert.match(template, /`Diagrams: omitted — <reason>`/);
  assert.match(read('skills/codex-brainstorm/SKILL.md'), /and the report renders Mermaid; otherwise omitted, with the reason reported/);
});

test('borrowing skills place their diagram and cite the contract', () => {
  const borrowers = {
    'skills/codex-brainstorm/references/templates.md': /### Option Map/,
    'skills/bug-fix/SKILL.md': /\*\*Failure path diagram\*\*/,
    'skills/code-investigate/references/output-template.md': /Diagram what was read/,
    'skills/req-analyze/references/output-template.md': /Never the feature's internals/,
  };
  for (const [rel, anchor] of Object.entries(borrowers)) {
    const text = read(rel);

    assert.match(text, anchor, rel);
    assert.match(text, /create-pr\/references\/mermaid-diagrams\.md` §§ [13]–4\b/, `${rel} cites the contract`);
  }
});
