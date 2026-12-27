---
name: doc-review
description: "Document review via Codex exec. Use when: reviewing .md docs, tech spec audit, document quality check. Not for: code review (use codex-code-review), test review (use test-review). Output: 5-dimension rating table + gate."
allowed-tools: Bash(git:*), Bash(node:*), Read, Grep, Glob, Task, Write
context: fork
agent: Explore
---

# Document Review Skill

**Read when it applies**: `references/documentation-contract.md` before judging a split, a line-budget
exemption the resident rule does not settle, or a comment-block exemption or checker change. If that
Read fails, stop that judgement, report it and keep the gate open: other files may still be reviewed, but
no `doc_review pass` is noted while a judgement the plan needs is missing. Any other document is
reviewed without it.

## Trigger

- Keywords: review doc, document review, tech spec review, review-spec, doc-refactor, streamline doc

## When NOT to Use

- Code review (use `codex-code-review`)
- Test coverage review (use `test-review`)
- Just want to read a document (use Read directly)

## Commands

| Command             | Description            | Use Case          |
| ------------------- | ---------------------- | ----------------- |
| `/codex-review-doc` | Codex reviews .md docs | Document changes  |
| `/review-spec`      | Review tech spec       | Spec confirmation |
| `/doc-refactor`     | Streamline documents   | Doc too long      |
| `/update-docs`      | Research & update docs | After code change |

## Workflow: `/codex-review-doc`

```
Target set → Deterministic checks → Resolve profiles + batches → Codex review per batch → Rating table + Gate → Loop
```

**All changed documents (`.md` and `.mdx`) in one change are one review plan.** The plan is the unit; it holds one or more
physical batches, and within the budget it is exactly one batch and therefore one dispatch. Reviewing
file-by-file is what this workflow replaced — it multiplied a three-file change into three whole-
document reviews.

### Step 1: Determine the Target Set

| Condition | Action |
|-----------|--------|
| Paths specified | Use them — all of them, as one plan |
| No path | Every path `git status --porcelain=v1 -z --untracked-files=all --no-renames` reports — staged, unstaged and untracked, both sides of a rename — filtered to the doc plane: the `.md` and `.mdx` suffixes, case-sensitive, as `planeOf` in `scripts/lib/tree-digest.js` decides. A status that fails is not an empty set: stop and report it |
| Nothing changed | Report it and stop; there is no document to review |

Never narrow a multi-file change to one file, and never ask the user to pick one. A file the plan
drops is a file nothing reviewed. A path staged in one version and left in another (status `MM`, `AM`,
`MD`, …) is two texts: the dispatch names it and the reviewer reads both `git diff --cached -- <path>` and
`git diff -- <path>`, because `git diff HEAD` shows only the work tree's.

### Step 2: Deterministic Checks First

The scripts this workflow names are the plugin's own, whatever the project keeps under `scripts/`: run
them from the plugin root (`"${CLAUDE_PLUGIN_ROOT}/scripts/…"`; `scripts/…` only in the plugin's source
checkout without the plugin loaded), with `--root` at the project. One differs: `scripts/lib/review-dispatch.js` (Step 4) is a module —
`require` it from the plugin root and call `decide(...)`; run as a command it prints nothing.

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/check-doc-links.js" --root "$(git rev-parse --show-toplevel)" ./<changed document path> …
```

Run it from that root. The `./` matters: an argument that starts with `--` is dropped as an option. Before
treating links as settled, `checked` must equal the number of paths passed. It reads the work tree, so for
a path with two texts (Step 1) its result says nothing about the staged one: the dispatch says which paths
those are, and the reviewer checks their staged links.

Resolves the repo-local **file links** it can classify, prints the ones that do not resolve, and
prints `unresolved` — how many link shapes it declined to classify. **Heading fragments are out of
scope**: `[x](#frag)` is dropped uncounted the way an external URL is, and `[x](./a.md#frag)` is
checked as a link to `a.md` alone. A dead `#fragment` is therefore not a finding this step
establishes, and the reviewer is free to raise one.

**Scan only the paths that exist in the working tree.** A deleted document (the resolver reports it
`deleted: true`) is **omitted from this scan** — passing it produces an `unreadable` failure that
hands the reviewer a defect when the deletion *is* the change. Its review copy is
`git show HEAD:<path>`, and the prompt says so per file.

`Bash(node:*)` and `Task` are in `allowed-tools` since review-loop-resilience (2026-08-23): the
fallback dispatch below names `scripts/lib/review-dispatch.js` and `scripts/validate-family-sentinel.js`
as steps of this workflow, and a named step should not stall on a permission prompt mid-review. The
earlier deliberate omission protected against *unnamed* `node` invocations riding a review's grant;
the boundary is now behavioural — this workflow invokes `node` only for the scripts its steps name
(the link check, the profile resolver, the reviewer dispatch, the dispatch decision, the sentinel validator, the state script).
**Advisory input, not a gate**: it always exits 0, and its output is fed to the reviewer as
*findings already established* so the LLM does not spend a pass rediscovering them. `markdownlint`
does not resolve links, so nothing else answers this.

**Pass both fields to the prompt, and never `failures` alone.** It is a scanner, not a CommonMark
parser — this repository ships zero dependencies — so `failures: []` settles the link question only
alongside `unresolved: 0`. With `unresolved > 0` that many link shapes went unchecked, and saying
"already settled" over them is the one way this advisory input can cost a review rather than save
one.

### Step 3: Resolve Profiles and Batches

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/resolve-review-profile.js" --plan <plan.json|-> --root "$(git rev-parse --show-toplevel)"
```

Give it every collected path as one `{"path": …}` entry: the `--files a.md,b.md` form splits on commas and
trims each name, so it can send the reviewer to another file. Emits a per-file profile with the reasons it
is not shallower, plus the batch plan. The `##` sections a shallow profile is confined to, and whether code
landed with the change, go in the same JSON document, of the same shape the resolver prints:

```json
{ "tier": "standard", "code_changed": false,
  "files": [ { "path": "docs/features/x/2-tech-spec.md",
               "profile": "living-sync", "sections": ["3. Design"] } ] }
```

Three things this step decides, and none of them is negotiable afterwards:

- **The profile is resolved before the prompt is built.** A shallow prompt for a change that did not
  earn one is never assembled, so there is no mismatch to detect afterwards and nothing to poison.
- **Escalation is one-way and per file.** One file escalating raises that file's questions and the
  batch's shared dimensions; it never withdraws another file's `record-diff` exemption.
- **An over-budget plan splits loudly.** Say which batches were produced and why, then dispatch each.
  Never claim one dispatch you did not make, and never drop a file to fit.

### Step 4: Codex Review, One Dispatch Per Batch

**First review**: dispatch per `@skills/codex-code-review/references/codex-transport.md` § Start and § Gate rounds (`doc_review`, `:new` only on the request's first gate review) with the doc review prompt. See `references/codex-prompt-doc.md`.


**Save the returned `threadId`** — one per batch.

**Loop review**: dispatch per § Resume and § Gate rounds with the re-review template. See `references/review-loop-doc.md` — its Loop Rules carry the thread-rotation clause (central contract).

**`codex_fail` → fallback carries the gate** (adapter **exit 1** only — `@skills/codex-code-review/references/codex-transport.md` § Completion state machine: a pending or unknown completion keeps the gate **open** with no fallback, exit 2 is a configuration error, and an `alloc`/`cleanup` failure is a lifecycle error) (`@rules/auto-loop.md` § Review Dispatch): decide via `scripts/lib/review-dispatch.js` (`contract:'doc'`), record `[REVIEWER_FALLBACK] plane=doc_review from=codex to=contract-neutral-reviewer reason=<…> | <ISO8601>` (sticky for this change), dispatch `contract-neutral-reviewer` via Task with `references/codex-prompt-doc.md` as the governing template — batch manifest, profiles and frozen file list included (P3 = one retry on a fresh instance) — and validate the raw report with `node scripts/validate-family-sentinel.js doc` before adopting the verdict (exactly one of `✅ Mergeable` / `⛔ Needs revision`, no foreign terminal). Fallback agents are stateless, so each loop round is a fresh dispatch. Carriers exhausted → no gate sentinel, behaviour-layer `⚠️ Need Human`, nothing noted.

Stop `cat`-ing whole existing files into the prompt. Codex has sandbox access; the prompt carries the
file list, each file's profile, and what that profile says to read.

### Step 5: Consolidate Output

Organize results into rating table + severity-grouped findings + gate. One gate for the plan: a batch
that comes back `⛔ Needs revision` blocks the plan.

**The conjunction is behaviour-layer, and the state slot cannot hold it.** The reminder state
(hook-lightweighting § 3.2) stores one `doc_review` note and a later note overwrites it — last
write wins, whatever an earlier batch said. Hold the conjunction yourself: fix and re-dispatch
every blocked batch (`references/review-loop-doc.md` § Loop Rules), and call the plan Mergeable
only when the **latest** dispatch of every batch passed — never because the final dispatch
happened to. Then self-note the plan's verdict once, not per batch — run the **one** `note` line that applies:

```bash
CHECKER="${CLAUDE_PLUGIN_ROOT}/scripts/review-state.js"                               # the plugin's own
[ -f "$CHECKER" ] || CHECKER=".claude/scripts/review-state.js"                        # installed copy
[ -f "$CHECKER" ] || CHECKER="scripts/review-state.js"                                # source checkout, plugin not loaded
node "$CHECKER" note doc_review pass --report <report file>   # every batch's latest dispatch passed
node "$CHECKER" note doc_review fail --report <report file> --open '<file>|<canonical issue>'   # any batch still blocked — one --open per finding that still blocks
```

`--report` is any report of the plan's latest round (`@skills/codex-code-review/references/codex-transport.md` § Gate rounds);
leave it out when every batch ran on a fallback reviewer.
The note is the declared-provenance record the reminder hooks read; it is advisory and binds to the
current tree digest (a later doc edit re-opens the plane by construction). Record a verdict only after the gate has run and its result has been established for
the current change. If recording fails, the report still stands; reminders, Git offers, and automatic
commit or publish checks may continue to show the gate as open.

**A plane pass needs the whole scope.** A passing review of named files settles those files. Record a
new `doc_review pass` only when every doc-plane path it would vouch for was covered — the uncommitted
ones and those in commits a push would publish — by this plan, or by an earlier passing review of the
same content. A clean tree is not an empty scope: with two documents ahead, reviewing one covers one.
When the coverage is not complete, or not known, report the result for the files reviewed and leave
the slot alone; a pass already recorded at the same digest stays valid. This narrows `pass` only — a
blocking finding is noted `fail` as above.

## Review Profiles

Resolved by `scripts/resolve-review-profile.js`, never chosen by hand at dispatch time.

| Profile | Used when | Reviewer reads | Questions |
|---------|-----------|----------------|-----------|
| `full-design` | Design landing pre-implementation; unknown classification; security / data-integrity; any escalation | Whole changed document + linked design context | All five dimensions |
| `implementation-sync` | Current-authority doc updated after code landed | Changed hunks + enclosing `##` sections + preamble + link definitions | Does any reviewed section contradict the implementation? Is any affected cross-reference dead? |
| `living-sync` | Current-authority doc, doc-only edit | Changed sections | Accuracy and internal consistency |
| `record-diff` | Design / work / history record | Changed hunks | Is the edit internally coherent and correctly marked as a record? **No code-alignment obligation** |
| `executable` | Instruction surfaces (`skills/**`, `rules/**`) | Changed sections + the file's own contract | Does the instruction still execute? Any conflicting directive? |

New (untracked) files are read whole under any profile — every line is new.

The profile narrows what the reviewer **reads**, never **whether** review runs, and no resolver
outcome auto-passes anything (Anchor Register #5, #6). Contract and escalation table:
`docs/features/doc-review-phasing/2-tech-spec.md` § 3.3–3.4.

## Review Dimensions

| Dimension           | Checks |
| ------------------- | ------ |
| Architecture Design | System boundaries, responsibilities, dependencies, extensibility |
| Performance         | Bottlenecks, concurrency, caching, resource usage |
| Security            | Data leakage, access control, input validation, error handling |
| Documentation Quality | Structure, completeness, accuracy, examples, docs-writing standards |
| Code Consistency    | Pseudocode matches codebase, referenced files exist, technical accuracy |

## Review Loop

**⚠️ @CLAUDE.md auto-loop: fix → re-review → ... → ✅ PASS ⚠️**

⛔ Needs revision → fix 🔴 items → `/codex-review-doc --continue <threadId>` → repeat until ✅ Mergeable.

The round budget is the tier's cap (`fast` — docs are the tier's primary case — caps at 6; an
explicit `## Max Rounds` in `rules/auto-loop-project.md` overrides it, per `rules/auto-loop.md`
§ Tiers). At the cap, follow `@rules/auto-loop.md` § Stall Detection and Diagnosis.

**🔴 only.** 🟡 and ⚪ are non-blocking: their line in the review report is the record; proceed. Do not
batch-fix 🟡/⚪ and re-review to confirm — that spends a round on findings the gate already declared
non-blocking. Taking a small one that is worth it is your call, and a mis-marked security /
data-integrity issue that should have been 🔴 is always fixed (`@rules/auto-loop.md` § Sub-Threshold
Findings); either edit is re-reviewed.

What counts as 🔴 is pinned in `references/codex-prompt-doc.md § Severity Calibration` — it is the reviewer prompt, not this file, that keeps the loop short.

## Verification

- [ ] Each issue tagged with severity (🔴/🟡/⚪)
- [ ] Gate is clear (✅ Mergeable / ⛔ Needs revision)
- [ ] Codex verified code-documentation consistency independently

## Required Actions

| Change Type | Must Execute                          |
| ----------- | ------------------------------------- |
| `.md` docs  | `/codex-review-doc` or `/review-spec` |
| Tech spec   | `/review-spec`                        |
| README      | `/codex-review-doc`                   |

## References

- Doc review prompt: `references/codex-prompt-doc.md`
- Review loop: `references/review-loop-doc.md`
- Profile resolver: `scripts/resolve-review-profile.js` — profiles, escalation, batch plan
- Link checker: `scripts/check-doc-links.js` — advisory deterministic input. Reports `failures`
  **and** `unresolved`: it is a scanner, not a CommonMark parser, and `failures: []` settles the
  link question only when `unresolved` is 0
- Standards: @rules/docs-writing.md

## Examples

```
Input: /codex-review-doc docs/features/xxx/2-tech-spec.md
Action: Link check → resolve profile → Codex doc prompt scoped to the changed sections → Rating table + Findings + Gate

Input: /codex-review-doc
Action: Collect every changed .md → link check → one plan, one batch, one dispatch → Rating table + Gate

Input: /codex-review-doc (a 25-file feature folder)
Action: Resolver splits the plan loudly into batches, each within budget → one dispatch per batch → one consolidated gate

Input: Review this tech spec for me
Action: /review-spec → Check completeness/feasibility/risks → Output Gate

Input: This document is too long, streamline it
Action: /doc-refactor → Tabularize + Mermaid → Output comparison
```
