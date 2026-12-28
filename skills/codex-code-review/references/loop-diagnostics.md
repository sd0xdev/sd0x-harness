# Loop Diagnostics — stall detection and the cap diagnostic protocol

Loaded on demand. `rules/auto-loop.md` carries the resident core: the terminal completion invariant,
the tier table and its round caps, sub-threshold handling, and the gate sentinels. This file carries
what a session needs only once a loop is *not converging* — how a stall is recognised from the
review reports, what a diagnosis is made of, the closed class table, and the anti-loop budgets.

Load it when review rounds are failing to close findings, when a round cap or the round-10
checkpoint is reached, or when a bounded adjustment is being chosen.

§ Stall Detection and § Cap Diagnostic Protocol were resident prose until 2026-08-29 and **the
move changed no policy**
(`docs/features/rules-residency/2-tech-spec.md` § 3.4). One prose edit was made in the move: the
`/refactor` paragraph named "those two classes", whose antecedent did not travel, so the two are
now named outright. § Attention-Diffusion Subtypes and the Banking Sequence is **new content**
(review-loop-recovery, 2026-09-01), not relocated prose — its tiers are assigned below, not
inherited.

**Tier.** This file sits outside `rules/discretion.md` § File Baselines, which assigns tiers to
the 12 plugin-managed `rules/*.md` files. The relocated sections inherit the tier each statement
already had in `rules/auto-loop.md`, the new section resolves its Register hits at step 0 and
takes Default for the rest, and the result is **not uniform**:

- **Anchor** — "It edits files, so the code gate re-opens" (§ Cap Diagnostic Protocol,
  `/refactor` constraints). `discretion.md` § File Baselines gives `auto-loop.md` "Register #5–#7
  items → Anchor", and this is Register #6(a). § Attention-Diffusion Subtypes and the Banking
  Sequence carries four more direct Register hits, Anchor by step-0 resolution: Fixing ≠
  Verifying (local batch checks are never a review verdict — Register #5); the whole-change
  re-review after edits (Register #6); the `/smart-commit --execute` route as the only mutating
  git path, under its per-use approval contract (Register #4); and the prohibition on mutating
  git/checkpoint/stash during the recovery adjustment (Register #4).
- **Default** — everything else here (the subtype choice, signals, budgets and bounded
  directions included), and the two statements about security and
  data-integrity changes (they skip this protocol and go to ⚠️ Need Human; `/refactor` is excluded
  for them). These **cite** Register #3 but are not it: `discretion.md` scopes that hit to
  `auto-loop.md` **§ Tiers** — "a security or data-integrity change is reviewed at `thorough`
  whatever tier is configured" — a review-*depth* rule. Stall routing is a different rule with a
  different consequence, and it resolved to `auto-loop.md`'s Default baseline. Default means a
  stated deviation is available, as it was before the move.

Inherited tiers resolve at step 0 and **are not new Register items**. Reading the Default pair as
Anchor would delete their deviation route, which would be a policy change — and this move makes
none. Changing either tier is an Anchor Register amendment in `rules/discretion.md` plus
`test/rules/discretion-tiers.test.js`, with human approval.

**Where the two layers overlap, this file is canonical.** The thresholds and budgets also appear
in `rules/auto-loop.md` § Stall Detection and Diagnosis, because a session must know them before
it knows it needs this file; that resident statement is a summary of what follows, and any
disagreement between them is a defect in the summary.

## Stall Detection

A cap answers "how long has this gone on"; what matters is "is anything moving". You name the open findings; `review-state.js loop` does the counting.

Each finished review files its own round (`codex-transport.md` § Gate rounds). Add one key per finding that still blocks, the
same key while it is the same finding:
`review-state.js note code_review fail --report <report file> --open '<file>|<canonical issue>'` (repeat `--open`;
`doc_review` likewise; only a fallback reviewer's verdict goes without `--report`). A blocked round without keys
counts as a round but can show no stall; the next dispatch says so and names the report to note. Word the key yourself, short (200 characters count) and in single quotes without a quote mark inside: never paste
review text into the command, no secrets. The same goes for `--tried`. `loop --format=json` then gives, per plane and for this change only, all rounds so far, failures
since the last pass, the current stall streak and how many stalls there have been. It outlives a pass,
a compaction, a new session and a rotated reviewer thread. It belongs to the running task or, without one, to the
current HEAD, so another task or HEAD starts a separate one, as does `:new` on a request's first review without a task.
`task start --same-request` carries the history over, once this request has a verdict of its own. A running task that
is an earlier editing request is ended before this request's first review (`task end completed`, or `partial` when it is
unfinished): `:new` keeps a running task's history. A review with no edits of its own leaves the task alone. After a compaction, a new session or a
new thread, read it instead of the summary. The slot's `rounds` is only the noted failures since the last pass: never
quote it as the total.

A **stall round** is one where the gate is still blocked, findings are outstanding and the round closed none of them. Count findings, not severities. **3** consecutive stall rounds is the signal to stop fixing and diagnose. Closing a finding — or leaving none outstanding — resets the streak; a round you cannot compare per-finding holds it where it was (**absence is not a signal**) — that is what a `fail` noted without `--open` is.

On the signal, run § Cap Diagnostic Protocol — the same three steps, at the point the evidence appeared rather than at an arbitrary round. Nothing blocks. `✅ Ready` with only sub-threshold findings is not a stall; it is `/precommit`.

### Stall Memory

Trying the same adjustment twice is the failure this prevents. Once a bounded adjustment has resolved — or failed to — **record it**: `review-state.js loop adjust --diagnosis <CLASS> --tried '<what>' --outcome <pending|worked|failed>` — `pending` before you try it, then `worked` or `failed` with the same diagnosis and wording — and state it in the conversation (e.g. "stall adjustment: ATTENTION_DIFFUSION — split the 6-file batch into 2 — closed 3 of 5, streak reset"). The record is kept with the round history and refuses to reopen an adjustment that already failed.

**Never re-try an adjustment recorded as failed.** A class appearing twice with two failed adjustments is itself the signal — the class is probably wrong, or it is `ARCHITECTURE` under another name. The record is scoped to the change: a new change starts clean.

## Cap Diagnostic Protocol

Reached from any trigger — a stall (evidence), the round cap (budget), or the round-10 checkpoint below — and from none for security or data-integrity changes, which skip this protocol entirely: **any** trigger → ⚠️ Need Human directly. Otherwise all are diagnosis points, not automatic hand-offs, and all are behaviour-layer: `review-state.js loop` keeps the count, you call the trigger.

The checkpoint fires at round 10 on the same change: run this same protocol once — diagnose, one bounded adjustment, back to the loop. Once per change; it is a checkpoint, not a cap — nothing blocks and the round budget is untouched. It catches the loop that circles without ever producing a clean no-progress streak (round 10 sits inside the budget at `standard`/`thorough`, past it at `fast`).

1. **Diagnose** — classify the stall as exactly one class from the closed table below; state the class and its observed signals in a short block, not free prose.
2. **One bounded adjustment** — declared *before* it is made: name the scope (which files), the nature (the class's direction column), and the size (a single split, a single re-scope, or ≤ 5 focused edits). An adjustment must never grow into a rewrite mid-loop; if the diagnosis itself shows architecture-level change is needed, exit ⛔ Need Human instead of adjusting.
3. **Return to the loop** — re-enter review with the adjustment as the change under review.

**Anti-loop budget.** The cap and the stall are budgeted separately, because they mean different things:

| Trigger | Budget | On exhaustion |
|---------|--------|---------------|
| Round cap | **1** diagnosis per change | The same change hitting the cap a **second** time → ⚠️ Need Human, no second diagnosis |
| Stall | **3** per change | A **fourth** stall on the same change → ⚠️ Need Human, no fourth diagnosis |

A stall may recur where a cap hit may not: the cap fires at a fixed number, so a second hit says the adjustment bought nothing, whereas a stall re-arms only after real progress, so a second one says the loop moved and stopped again — still addressable. Past three it stops being true — a fourth is not the answer.

Both budgets are yours to keep, from the counts `review-state.js loop` gives; nothing blocks, so this rule is the only enforcement; treat it as binding.

**What the diagnosis is made of.** Compare consecutive review reports by finding *identity* — closed, persisted, new. Counts alone cannot tell "fixed one, introduced one" from "nothing moved". A report you cannot compare per-finding is not evidence — **absence is not a signal**; never read an uncomparable round as "nothing closed". Rounds closing nothing with findings outstanding is the churn signature (`ATTENTION_DIFFUSION` or `ARCHITECTURE`); steady closing says keep going. That hand-read run and a stall call are the same observation: one streak, one diagnosis.

| Class | Signals | Bounded direction |
|-------|---------|-------------------|
| `ARCHITECTURE` | Same defect recurs across files; fixing A breaks B | Stop patching; back to design, re-scope |
| `DOC_TOO_LONG` | Target exceeds the `@rules/docs-numbering.md` limit; reviewer repeatedly flags inconsistency | Prune dead sections first, then merge; `/refactor --target <file>` **condenses** and splitting is manual — `@rules/docs-numbering.md` § Size Limit |
| `ATTENTION_DIFFUSION` | Fixes introduce new defects; the same fact is recorded wrong repeatedly | Shrink the batch; verify each item before merging — `/refactor --target <churning files>` when the diffusion is structural |
| `UNVERIFIED_CLAIM` | Blocking findings cluster on unmeasured claims | Measure first; write the derivation command into the doc |
| `TIER_MISMATCH` | Findings persistently below the blocking threshold | Converge per tier and move to the next gate |
| `REQUIREMENT_AMBIGUITY` | Reviewer and implementer disagree on what "correct" means | Ask the human; stop guessing |

**`/refactor` as a bounded adjustment** — available for **`DOC_TOO_LONG` and `ATTENTION_DIFFUSION` only**. The other four need something a refactor cannot deliver: `ARCHITECTURE` and `REQUIREMENT_AMBIGUITY` exit rather than adjust, `UNVERIFIED_CLAIM` needs a measurement, `TIER_MISMATCH` needs the loop to stop. Five constraints, none optional:

| Constraint | Why |
|-----------|-----|
| `--target <paths>` always, never `--auto` | `--auto` scans the repo for up to 10 targets — the rewrite step 2 forbids growing into. The target list is the scope you declared |
| It edits files, so the gate of each class it edited re-opens | Anchor Register #6: prior verdicts are invalid and review re-runs. Re-entering the gate, not routing around it |
| Its own internal quality check is **not** this loop's precommit gate | `/refactor` runs one per target. The loop's gate is still owed afterwards, on the whole change |
| Excluded for security and data-integrity changes | Register #3 escalates those to `thorough`; a stalled security change goes to ⚠️ Need Human |
| It consumes the diagnosis budget, never an extra one | A refactor *is* the one bounded adjustment for that stall |

## Attention-Diffusion Subtypes and the Banking Sequence

An `ATTENTION_DIFFUSION` diagnosis states its observed **subtype** at declaration time. These
are adjustment directions under the existing class — not new diagnosis classes, and the closed
class table above is unchanged.

| Subtype | Signal | Bounded adjustment |
|---------|--------|--------------------|
| `SCATTER` | Findings move across a wide file surface; fixes introduce new defects; rounds close some findings, expose others | One declared **fix-batch partition inside a single fix phase** (below). Same tier, review prompts untouched, central loop contract untouched |
| `REFERENCE_DRIFT` | Persistent findings are stale positional references in maintained docs/comments | One `/refactor --mode reference-stability` pass (`skills/refactor/SKILL.md` § Reference-Stability Targets): at most 5 explicitly enumerated files, never `--auto`, declared with measured pointer counts |

**The `SCATTER` partition is fix-side, inside one fix phase — no intermediate re-review.** It
sequences the fixing work: partition the outstanding blocking findings into coherent batches,
fix batch A completely and verify it locally (targeted tests/lint on its files — orchestrator
evidence, never a review verdict: Fixing ≠ Verifying), then batch B, and only when **every**
known blocking finding is fixed does the ordinary whole-change re-review run. Review dispatch
is untouched: every dispatch still sees the full changed-file list and the whole patch, and
nothing is injected into review prompts — `rules/codex-invocation.md` forbids
dispatcher-synthesized `FOCUS`, and a round-scoped focus field would be exactly that pattern.

Either subtype consumes the diagnosis budget as usual. Each has its own stall-memory
declaration form — for `SCATTER`, batch membership is what must survive rotation/fallback:

```
stall adjustment: ATTENTION_DIFFUSION / SCATTER — batches: A=[files…], B=[files…] — active: A — outcome: …
stall adjustment: ATTENTION_DIFFUSION / REFERENCE_DRIFT — targets: <file — N refs, …> — size: K files, M replacements — outcome: …
```

**Banking sequence** — how recovered work is committed, and the order is the contract:
bounded adjustment → outer gate pass at the post-adjustment digest (code: review Ready **and**
required precommit PASS; docs: Mergeable) → note the verdicts → user-approved
`/smart-commit --execute` under its normal full-plan, per-use approval contract. The pass
before the commit is the whole point: committing work whose gates have not passed hides it
from later dispatches (`git diff HEAD` shrinks) and silences reminders (a clean tree is not
owed). The recovery adjustment itself performs no mutating git operation and never creates a
checkpoint or stash — suggesting the user create one before a risky pass is advisory prose,
never a step. Committing the passed digest does not re-open gates; a commit alone never
defines a change boundary, and a later edit re-opens its gate and starts with a fresh first dispatch. The round
history is separate from that. `review-state.js loop` keeps it for the whole active task, across its
commits — a CI fix continues the same count, stalls and failed adjustments — and, with no active
task, for the current `HEAD`. Feature-wide obligations (AC trace, branch/PR
integration review) are untouched by increment boundaries.

