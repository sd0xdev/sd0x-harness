# Rules Residency — Technical Spec

> **Current behavior authority**: Yes
> **Doc role**: Current authority
> **Requirements**: [1-requirements.md](./1-requirements.md) · **Feasibility**: [0-feasibility-study.md](./0-feasibility-study.md) § 7 (trigger carriers and override placement, decided 2026-09-25; folded into § 3.2–§ 3.4 below) · **Intent**: [intent-rules-residency.md](./intent-rules-residency.md)

> Restructure the rules layer around **residency**: a budgeted resident activation kernel,
> on-demand canonical contracts, mechanical carriers for exact-and-dangerous behaviour, and an
> enforced growth budget. Policy is not weakened anywhere; what changes is where each piece lives.
> Origin: `/codex-brainstorm` Nash equilibrium, 2026-08-29 (3 rounds, 7 valid attacks, converged).

## 1. Requirement Summary

- **Problem**: `CLAUDE.md` + `rules/*.md` load resident into every session — 1,106 lines /
  97,826 bytes ≈ 24–28K tokens, an estimated 150–300 discrete directives. External measurement
  (IFScale, arXiv 2507.11538) shows frontier-model adherence degrading from ~10–15 simultaneous
  instructions with strong primacy bias; context-rot studies show near-duplicate restatements act
  as distractors. Locally, high-priority concepts are restated 3–4× across files, and doc review
  has repeatedly caught the restatements contradicting each other. Compaction alone is refuted by
  history: the 2026-07-30 tier rewrite cut the layer to 767 lines and it regrew +339 within
  24 days, because incident knowledge defaults into resident prose.
- **Goals**: (1) plugin-managed resident surface (§ 3.5 — user-owned `*-project.md` excluded)
  ≤ 50,000 characters on a rendered fresh install (maintainer decision 2026-09-25; v4.7.0
  measures 78,369), plus a line ceiling fixed in task 4, test-pinned; (2) every Anchor and gate
  invariant preserved with zero policy weakening;
  (3) detailed procedures reachable on demand from ad-hoc sessions, not only via skills;
  (4) a placement rule that stops regrowth. A fifth goal — a canary showing behavioural
  non-inferiority before 5.0.0 — was withdrawn by maintainer decision 2026-09-26 (§ 6).
- **Scope**: `CLAUDE.md`, `rules/*.md`, the skills that gain reference files, hook fact-line
  output, and the tests that pin rules prose. Out of scope: any change to what the anchors
  prohibit, the gate semantics, or `pre-push-gate.sh` / guard scripts themselves.

## 2. Existing State Analysis

Measured 2026-08-29 on `main` (6bbc589):

| Component | Lines | Bytes | Notes |
|---|---:|---:|---|
| `CLAUDE.md` | 74 | 7,944 | restates anchors, gates, sub-threshold rules |
| `rules/auto-loop.md` | 133 | 20,000 | invariant + dispatch + rotation + stall + caps + overrides + enforcement |
| `rules/scope-discipline.md` | 193 | 12,844 | full contract incl. field normalization, breaker counters |
| `rules/discretion.md` | 70 | 10,919 | tiers + Anchor Register + contains a pinned § Efficacy Boundary whose long paragraph is 3,702 chars (whole pinned section: 4,268) |
| `rules/git-workflow.md` | 25 | 8,835 | one 7,493-char push-safety line |
| 12 other rules files | 611 | 37,284 | mixed anchor/procedure/style content |
| **Total resident** | **1,106** | **97,826** | ≈ 24–28K tokens per session |

Consumer analysis (distinct referencing files in `skills/ scripts/ test/ hooks/`): strongly wired —
`auto-loop.md` (49), `git-workflow.md` (27), `testing.md` (26), `security.md` (20); weakly wired —
`context-management.md` (3), `scope-discipline.md` (3), `fix-all-issues.md` (1); unwired —
`framework.md` (0), `self-improvement.md` (0). "Referenced by tests" mostly means *prose pinned*,
not *behaviour enforced*; the dangerous operations already have mechanical carriers (push/commit
guards, digest-bound review state, sentinel validators).

Counter-evidence, recorded so the spec does not overclaim: in a very long real session
(2026-08-27..29) anchors were never violated and gates never skipped — the local failure is not
noncompliance but the certain token tax, drift between restatements, and unbounded regrowth.

## 3. Technical Solution

### 3.1 Architecture

```mermaid
flowchart TD
    K["Resident activation kernel\n≤50,000 chars ∧ line ceiling, digest-pinned"] --> K1["Anchors first (primacy)\n+ terminal completion + gate invariants"]
    U["User-owned *-project.md without paths:\nresident as-is, outside the kernel budget"]
    UP["User-owned path-scoped *-project.md\nloads on matching file reads, not resident"]
    K --> K3["Codex-independence core (4 lines)"]
    K --> K4["Semantic trigger table\nsituation → contract"]
    K4 -->|ad-hoc work| C["On-demand canonical contracts\nskills/*/references/"]
    S["Skills"] -->|tested reference edges| C
    H["Hooks"] -->|"fact-conditioned procedure_hint\n(reminders; § 3.3)"| C
    H -.->|"deny on a mechanical fact only\n(required contract missing; never a verdict)"| C
    C --> C1["review-loop / stall / cap diagnostics"]
    C --> C2["scope contract (fields, breaker, dispositions)"]
    C --> C3["push authorization topology"]
    C --> C4["testing & AC evidence"]
    C --> C5["documentation mechanics"]
    M["Mechanical carriers"] --> M1["push/commit guards · sentinel validators\ndigest-bound review state · checkers"]
    G["Growth control"] --> G1["dual budget test\n+ residency manifest\n+ default placement = on-demand"]
```

### 3.2 Resident kernel content (the whole of it)

Ordered for primacy. Target ≤ 50,000 characters across the rendered `CLAUDE.md` + surviving
plugin-managed `rules/*.md` (every `*-project.md` excluded — see item 7):

1. **Anchor Register + tier system** (`discretion.md`, compacted to ~40–50 lines): three tiers,
   closed register, `[DEVIATION]` syntax, proposal channel. § Efficacy Boundary is replaced by a
   compact semantic rule + pointer to the push authorization contract (**Anchor-level change —
   approved by the maintainer 2026-09-25; lands with coordinated test updates**).
2. **Auto-loop core** (~70–90 lines): terminal completion invariant, per-plane freshness, gate
   sequence, tier table + blocking thresholds, sentinel vocabulary, sub-threshold rule, human-exit
   summary, "hooks are reminders". Dispatch/fallback/rotation/stall/cap/override mechanics move
   out.
3. **Git/security anchors** (compact): prohibited mutations, the enumerated approval workflows
   and their exact operations, no bare force, protected branches, no secrets, attribution
   whitelist. The 7,493-char topology matrix (`git-workflow.md` § Push safety) and the
   § Proactive Offer / Goal mode procedure move to the push authorization contract (Anchor-level,
   same approval); the resident core keeps a one-line rule for each.
4. **Codex-independence core** (~4 lines, resident as high-priority Default): first dispatch —
   metadata only, mandate exploration, never feed conclusions or diff; same-thread reply may carry
   the new diff but never the interpretation; rotation restores the first-dispatch rule.
5. **Scope guard** (~15–25 lines): frozen baseline, one-hop/branch-introduced scope, uncertainty
   fails closed, no repo-wide helper sweeps, out-of-scope critical → human exit.
6. **Semantic trigger table** — the ad-hoc activation kernel:

| Situation observed | Read first — stop the governed action if the Read fails |
|---|---|
| First or rotated Codex dispatch | independent-dispatch contract |
| First review report, or any blocking verdict | review-loop contract |
| Finding/edit outside frozen baseline; uncertain scope; deferring or excepting a blocking finding | scope contract |
| Repeated failed rounds; no-progress evidence | stall-diagnosis contract |
| Git mutation intent | push/git authorization contract |
| Test or AC work; a page behaves differently | testing contract |
| Splitting a feature document; claiming a line-budget exemption the resident list does not settle; relying on a comment-block exemption or changing the comment-block checker | documentation contract (pruning and merging need only the resident core) |
| Before the first edit of a task that goes on to a commit, push or Draft PR, names a ticket, or that the user limits; an automatic commit | task contract |
| Interpreting, auditing or editing a `*-project.md` override | override resolution contract (`rules/override-contract.md`) |

Each row names its canonical file in the residency manifest. The instruction is an actual Read of
that file as the first step, and a failed Read stops the governed action (FR-6) — the shape
`rules/codex-invocation.md` already uses for the Codex prompt contract ([0-feasibility-study.md](./0-feasibility-study.md)
§ 7, Q1-C). Skills make the same Read their first step, pinned by routing tests. The table ships
as § Contract Triggers in `CLAUDE.template.md` and this repository's `CLAUDE.md`; only the latter
follows it with the placement rule (§ 3.5). Its `skills/…` paths exist only inside the plugin install, so they resolve
against the plugin root that the `namespace-hint` SessionStart hook prints as `Plugin root:` (matcher
`startup|clear|compact`; a resumed transcript already carries the line). Where no such line is in
context, the template names a fallback: the directory holding `skills/push-ci/SKILL.md` under
`~/.claude/plugins/`. `test/rules/residency-budget.test.js` runs the hook inside a rendered install
and checks every contract path the install names can be found under the printed root.

**7.** **User-owned project settings are not kernel content.** The `*-project.md` files are the
plugin user's customization space. The migration never modifies, strips or re-heads any of them.
Those without `paths:` frontmatter (`auto-loop-project.md`, `git-workflow-project.md`) load at
launch exactly as the user left them; they count toward the total resident measure but never
toward the plugin-managed budget. A path-scoped one (`testing-project.md`) loads only when a
matching file is read and is outside every resident measure — in a **rendered install**, where
`CLAUDE.template.md` never `@`-imports it (pinned by `test/rules/path-scoped-rules.test.js`).
Task 3 removed this repository's own `@` imports of it and of the three other path-scoped rules
(`testing.md`, `docs-writing.md`, `docs-numbering.md`); `CLAUDE.md` now names each in plain text
with when to Read it, so the checkout loads the same resident set as a rendered install (pinned for
both files by `test/rules/path-scoped-rules.test.js`) ([1-requirements.md](./1-requirements.md) FR-4,
§ 7).

### 3.3 Three-path activation

1. **Resident triggers** (table above) — primary path for ad-hoc sessions; the model recognizes
   situations hooks cannot (baseline membership, finding identity, semantic progress).
2. **Skills** — each mutating/reviewing skill lists its required contracts; routing tests pin the
   skill→contract edges.
3. **Hooks** — `[AUTO_LOOP_STATE]` gains an optional `procedure_hint=<contract,…>` field on the
   same line, after `intent_hint=` (task 5; one fact line, not two). It carries plugin-relative
   contract paths, sorted and de-duplicated, derived from three mechanical facts only: a plane
   whose slot records ≥ 3 failed rounds → `review-common.md` and `loop-diagnostics.md`; a changed
   `*-project.md` directly under `rules/` or `.claude/rules/` → `rules/override-contract.md`; a changed feature document under `docs/features/`
   (request tickets excluded) past 500 lines → `documentation-contract.md`. A hook may **deny** a
   recognisable tool call on a mechanical fact — a required contract file missing — with a reason
   naming the contract and the route to retry. Hooks never diagnose, classify, interpret a verdict
   or grant git authorization, and `rounds` remains a floor, not a semantic stall verdict. A
   denial is a bounded refusal, not a guarantee: a timed-out or crashing command hook does not
   block (Claude Code hooks reference). A PreToolUse git-mutation guard is optional hardening for
   a separately measured post-5.0 change, not part of the kernel change
   ([0-feasibility-study.md](./0-feasibility-study.md) § 7).

### 3.4 Two-carrier principle and destinations

Every critical policy = one compact resident semantic rule + one behaviourally independent carrier
(mechanical guard or workflow-loaded exact contract). No third resident paraphrase. One recorded
exception: an ad-hoc git mutation — lawful only as a user-authorized execution — has the resident
Anchor rule and a behavioural Read, and an independent carrier only where the opt-in
`commit-msg-guard.sh` / `pre-push-gate.sh` hooks are installed ([0-feasibility-study.md](./0-feasibility-study.md)
§ 5.5). Moves:

| Content | Destination |
|---|---|
| Review fallback, rotation, stall/cap diagnostics | `skills/codex-code-review/references/` |
| Override resolution tables (`auto-loop.md` § Override Contract, `testing.md` and `git-workflow.md` § Project Customization) | `rules/override-contract.md`, one canonical path-scoped rule (`paths: [".claude/rules/*-project.md"]`) that `/install-rules` installs beside the user-owned files. Each parent keeps its heading as a live stub with the compact core — Anchor-first; the closed list of shipped settings and the one section replacement (`rules/override-contract.md` counts them); an exact parent heading is a replacement; an unknown heading fails closed to Default and is reported; user files are never edited — and a Read pointer, so links from installed `*-project.md` files keep resolving |
| Push authorization topology (the 7,493-char line + Efficacy narrative) and the § Proactive Offer / Goal mode procedure | `skills/push-ci/references/authorization-contract.md`, loaded by every git-mutating skill (§ 6) |
| Scope field normalization, gate derivation, breaker counters, dispositions | `skills/codex-code-review/references/scope-contract.md` |
| Evidence priority, exception gates and caps, Adequacy Gate sentinels, pre-PR execution (non-anchor rows) | `skills/test-review/references/testing-contract.md`, read first by `/test-review` and before `/pre-pr-audit`'s exception checks. The test pyramid (a `testing-project.md` section-replacement target), the conventions (cited throughout the repo) and the three Anchor domain rows stay in `rules/testing.md` |
| Split procedure, functional-document exemption rationale, comment-block counting, exemptions and checker wiring | `skills/doc-review/references/documentation-contract.md`, read first by `/doc-review`. The numbering tables, the size-limit core with its prune/merge/split order, and the comment thresholds stay in `rules/docs-numbering.md` and `rules/docs-writing.md` |
| Context thresholds | Removed 2026-12-27: the harness compacts by itself |
| Lesson-log format | Stays resident, in short form, in `rules/self-improvement.md` |
| Historical rationale and measurements | `docs/features/…` records |

Not moved: anything inside a `*-project.md`, including its comments and customization guidance.
Those files are user-owned and outside this migration (§ 3.2 item 7).

Cut/merge: `framework.md` deleted (0 consumers); `fix-all-issues.md` merged into auto-loop core +
scope contract; duplicate anchor restatements in `CLAUDE.md` reduced to the single early summary.

### 3.5 Growth control

- **Dual budget test**: the plugin-managed resident set (the rendered `CLAUDE.md` template +
  transitively imported plugin rules without `paths:`, excluding every `*-project.md`) ≤ 50,000
  characters, measured on a rendered fresh install, AND ≤ 600 physical lines (fixed by task 4 from
  the landed kernel's 581). The install is rendered the way `/project-setup` writes it — one
  ecosystem block per render, every ecosystem measured, placeholders filled with representative
  values — and measured through `scripts/instruction-budget.js`
  (`test/rules/residency-budget.test.js`). The user-owned resident set (the `*-project.md` files
  without `paths:`) is reported separately and never rejected; the total is reported alongside
  both, and a path-scoped override is in none of the three
  ([1-requirements.md](./1-requirements.md) § 7). The 50,000 target is the maintainer's
  2026-09-25 decision (requirements § 9).
- **Placement rule** (one paragraph, resident in this repository's `CLAUDE.md` only since 2026-12-27: it speaks to whoever maintains the plugin): new policy lands on-demand by default; promotion
  to residency requires either pre-activation necessity (needed before task type is knowable) or
  an irreversible/security/attribution/secret/gate-supremacy failure mode that cannot wait for a
  reference load. Over-budget additions must displace or compress. A genuinely new Anchor takes a
  human-approved exception (budget must not outrank safety).
- **Residency manifest** (`docs/features/rules-residency/residency-manifest.json`): per resident
  block — owner, tier, pre-activation justification, canonical detail reference, line/character
  contribution, mechanical carrier if any. The budget test fails on an unlisted, duplicated or
  stale entry.

### 3.6 Test policy for the migrated layer

Adversarial observation from the 2026-08-28 review session, unpersisted as a standalone experiment
record: claim-keyed semantic tests were the failure class — paraphrase-plus-decoy and equal-length
in-fence edits passed them — while digest pins and executable tests survived. The surviving
artifacts (`test/skills/create-request-scan.test.js`'s header and commit `6bbc589`) record the
resulting executable-test philosophy, not the specific experiments. Task 6 persisted a minimal
reproduction beside the re-pinning, in `test/rules/kernel-digests.test.js`: a paraphrase plus a
decoy, and an equal-length edit inside a fence, each passing the phrase or live-text check it
targets and failing the digest. Code review added a third — a duplicate heading, which a name-keyed
digest map silently overwrote until `unitDigests()` refused duplicates. Therefore:

- Compact resident kernel: **exact digest pins** per stable contract unit (small + rarely edited ⇒
  hash churn is proportionate friction, not the old chore).
- Executable claims (regexes, recipes, commands): **executable fixture tests**.
- Claim-keyed semantic assertions: supplemental diagnostics only, never the authorizing guard.
- Every guard ships with a negative control (reversed contract + plausible decoy must fail).
- Existing pinned Anchors (`discretion-tiers.test.js` et al.) are unchanged by task 3: the Anchor
  Register, `security.md`, `logging.md` and `git-workflow.md`'s Anchor sections are byte-identical;
  compaction and re-pinning landed as one reviewed change. The kernel's digest pins cover the
  preamble and each `##` section of every plugin-managed resident rule, the whole template and this
  checkout's § Contract Triggers.

## 4. Risks and Dependencies

| Risk | Mitigation |
|---|---|
| Trigger recognition is itself semantic — a degraded session may miss its own cue | Path redundancy: skills and hook hints activate the same contracts independently |
| On-demand contract not loaded before an ad-hoc dangerous act | Anchors + mutation prohibitions stay resident; mechanical guards are load-independent |
| Copied-not-moved content → split-brain contracts | Each contract has exactly one canonical file; skills/rules point, never restate; manifest + routing tests pin the edges |
| Removing duplicate restatements loses reinforcement | Two-carrier: resident semantics + independent mechanical/workflow carrier beats three prose copies |
| Budget gamed by dense lines or unreadable compression | Dual line+character ceiling; review still rejects clarity-damaging wording |
| Anchor-level compaction (discretion § Efficacy, git-workflow § Push safety and § Proactive Offer / Goal mode) mis-migrated | Maintainer approval granted 2026-09-25 for all three; single reviewed change; old and new text diffed side-by-side; pinned tests updated in the same commit |
| Local benefit unproven | The canary that would have measured it was withdrawn 2026-09-26 (§ 6). What stands: the budget is measured (78,378 → 49,614 characters on a rendered install), the six logged changes carry no hard incident, and every Anchor and gate invariant is pinned by test |

Dependencies: maintainer approval for the Anchor-level migrations (granted 2026-09-25 for
§ Push safety, § Efficacy Boundary and § Proactive Offer / Goal mode); `review-state.js` hook
output extension for `procedure_hint`.

## 5. Work Breakdown

| # | Task | Size | Depends on |
|---|---|---|---|
| 1 | Create canonical on-demand contracts (move, don't copy): push authorization, scope, review-loop/stall, testing, docs, and `rules/override-contract.md` (§ 3.4) — path-scoped, picked up by `/install-rules`' `*.md` enumeration (it is not a `*-project.md`, so the managed-set exclusion does not apply), added to `/project-setup`'s fixed rule list, covered by `path-scoped-rules.test.js` including a check that nothing `@`-imports it; the three parent override headings become stubs carrying the compact core and a Read pointer; `override-contract.test.js` is re-pointed to the canonical file with every check it has today | M | — |
| 2 | Point skills at contracts: each governed workflow's **first step Reads its contract and stops when the Read fails** (§ 3.2); register every contract in `contract-routing.test.js` with its activation sources, including the override contract and its three stubs; add FR-6 tests that remove a contract and show the governed workflow refuses | M | 1 |
| 3 | Compact resident kernel: rewrite `CLAUDE.md`, `auto-loop.md`, `discretion.md`, `git-workflow.md`, `security.md`, scope guard; add trigger table; carry the temporary canary-staging duty as a manifest-marked temporary block; delete `framework.md`, merge `fix-all-issues.md`; remove every `@` import of a path-scoped rule from this repository's own `CLAUDE.md` — today `testing.md`, `testing-project.md`, `docs-writing.md` and `docs-numbering.md`, in rule 5 and in the § Rules list — so the dev checkout loads the same resident set as the rendered template, with a test that pins `CLAUDE.md` the way `path-scoped-rules.test.js` pins the template | L | 1, 2 (Anchor-migration approval granted 2026-09-25) |
| 4 | Dual-budget test + residency manifest + placement rule | S | 3 |
| 5 | Hook `procedure_hint` (fact-conditioned only) | S | 1 |
| 6 | Re-pin: digest pins on compact kernel, executable tests, retire big prose pins; **persist the minimal adversarial reproduction** (§ 3.6) | M | 3 |
| 7 | ~~Strip `*-project.md` scaffolds to live values; move tutorials to `/install-rules`~~ — **withdrawn** 2026-09-25: `*-project.md` files are user-owned and never modified ([1-requirements.md](./1-requirements.md) FR-4) | — | — |
| 8a | Install the temporary staging duty on the **current** layer (own gated change: one resident line naming the duty + staging path), then log baseline changes | M | — |
| 8b | Land the prepared kernel change — it is committed on the stacked branch `feat/rules-residency-v5-kernel`; merging the stack is the pull request's step | — | 3–6, 8a |
| 8c | Import the logged records into `canary-log.jsonl` and **remove the staging duty**. No candidate cohort and no decision table: maintainer decision 2026-09-26 (§ 6) | S | 8b |
| 9 | `CHANGELOG.md` 5.0.0 entry with a migration guide, following the 3.0.0 precedent: (a) a 4.x → 5.0 comparison — what left residency and where each piece now lives; (b) no `*-project.md` edit is required; (c) the model line — 5.0 recommends Claude Opus 5.5 or later; (d) the 3.0 line is marked deprecated, suitable only for models before Claude Opus 4.8, and the 3.0.0 historical section keeps that mark; (e) **delivery** — `CHANGELOG.md` is today outside the npm package (`package.json` `files`) and unread by `.github/workflows/release.yml`, which builds the release body from commit subjects, so the task also adds `CHANGELOG.md` to `files` and makes the workflow append the 5.0.0 migration section (or a link to it) to the generated release body, verified by `npm pack --dry-run` listing the file and the published release page carrying the guide; (f) **installs without the plugin** — rules copied by `/install-rules` with the plugin not loaded get no push authorization contract, so a user-authorized push there stops at the trigger's failed Read (FR-6). Maintainer decision 2026-09-25: this case is not handled beyond stating it in the guide | S | 8c |
| 10 | Make `review-state.js` `overrideSetting` fail closed: a selected override file that cannot be read answers each setting's most restrictive value (`Offer Mode` → `off`, `Goal Commit` → `off`) instead of the default, matching `protected-branches.sh` for that case. `review-state.js` also treats an override whose existence cannot be decided (an `lstat` error other than `ENOENT`/`ENOTDIR`) the same way; the shell guards do not — their `[ -e ] \|\| [ -L ]` test reads that case as absent, and fixing them is deferred as a mechanical-guard change. `protectedStatus`'s fallback shares the same selection; regression test in both directions ([request](./requests/2026-09-25-override-setting-fail-closed.md)). Independent of the migration; lands on this branch (maintainer decision 2026-09-25) | S | — |

Suggested tickets: one per row 1–2 (movement), one covering 3–4+6 (the kernel change, single
reviewed unit), one for 5, one for 8, one for 9, one for 10. 5.0.0 is released once 8c and task 9 land.

## 6. Testing Strategy

- **Mechanical**: dual-budget test; manifest completeness test; routing tests (every git-mutating
  skill loads the authorization contract; every review skill loads loop+scope+dispatch contracts;
  doc/test skills load theirs); digest pins on kernel units; executable fixture tests for every
  executable claim; negative controls per guard.
- **Fail-closed contracts (FR-6)**: per governed workflow, a test removes the contract and shows
  the workflow refuses before acting; `override-contract.test.js` keeps its live-text, Anchor
  supremacy, mapping and unknown-heading checks against the canonical file. The no-skill case —
  an ad-hoc session that meets a trigger with the contract missing — is **demonstrated** with a
  headless `claude -p` probe in an isolated repository, the way instruction-budget measured
  path-scoped loading, and reported as behaviour observed, never as a guarantee a hook supplies.
- **Canary — closed by maintainer decision 2026-09-26.** The prospective non-inferiority design
  (20 baseline + 20 candidate changes, +20% soft-metric margins, a fixed attribution map, and a
  release gate on 5.0.0) was withdrawn before its cohorts filled: the 20-change baseline is no
  longer required, no candidate cohort runs, and the canary does not gate 5.0.0. What remains is
  the record. The task 8a staging duty logged six changes to an out-of-tree, append-only file;
  task 8c imported them into `docs/features/rules-residency/canary-log.jsonl` with the nine-field
  schema `{date, change_id, review_rounds, scope_expansions, deviations, contracts_activated[],
  resident_chars, resident_tokens, hard_incidents[]}`, corrected three counts at import, and
  removed the duty, its resident line and its tool. `resident_chars` shows which layer each change
  ran on: the last record was measured on the compacted kernel, not the baseline layer. The
  corrections and the per-record layer are in
  [requests/2026-09-26-canary-closeout-8b-8c.md](./requests/2026-09-26-canary-closeout-8b-8c.md);
  `test/rules/canary-log.test.js` pins the log's shape. No imported record carries a hard incident
  (an Anchor violation, a gate declared passed without a noted fresh verdict, or a destructive-git
  or AI-attribution incident).

## 7. Open Questions

1. **Anchor-level approvals** (blocking): compaction of `discretion.md` § Efficacy Boundary and
   `git-workflow.md`'s push-safety line into the push authorization contract — maintainer must
   approve the migration and the replacement wording before task 3. **Migration approved
   2026-09-25** for § Push safety, § Efficacy Boundary and § Proactive Offer / Goal mode; the
   replacement wording still goes to the maintainer inside task 3's reviewed change.
2. ~~Exact byte ceiling: 40,000 is ~10K tokens by heuristic; confirm or tune after task 3 lands.~~
   **Resolved 2026-09-25**: the target is ≤ 50,000 characters of plugin-managed resident text on a
   rendered fresh install (§ 3.5); task 4 fixed the paired line ceiling at 600.
3. ~~`procedure_hint` shape: extend `[AUTO_LOOP_STATE]` line vs. second fact line — decide in task 5.~~
   **Resolved 2026-09-25 (task 5)**: an optional field on the existing line, § 3.3 item 3.
4. Whether `docs-numbering.md`'s mechanical taxonomy half stays resident for `doc-classifier.js`
   parity, or moves with the rest — decide during task 1 by checking what the classifier reads.
5. ~~Installs without the plugin: install the push authorization contract with the rules?~~
   **Resolved 2026-09-25**: not handled. A user-authorized push there stops at the failed Read;
   task 9 (f) states it in the migration guide.
6. ~~Exact wording and character cost of the compact override core in the three stubs (target
   ≤ ~0.6k together) — measured in task 3.~~ **Measured 2026-09-25 (task 3)**: 1,069 + 1,141 +
   1,238 = 3,448 characters, of which 2,210 are resident (`testing.md` is path-scoped). The target is
   not met: each stub must name its closed heading list, Anchor supremacy, the fail-closed rule, both
   Read locations and the stop, which costs about 1.1k per stub. The 50,000 budget holds regardless.
