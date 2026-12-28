# Agent Control Plane Mod — Technical Spec

> **Doc class**: Lifecycle — Phase 2 technical spec (per `@rules/docs-numbering.md`).
> **Created**: 2026-10-03
> **Requirements**: [1-requirements.md](./1-requirements.md) (its FR-7 "unclassifiable → refused" is superseded by the 2026-10-04 deny-list re-decision: § 3.4, intent INV-004) · **Feasibility**: [0-feasibility-study.md](./0-feasibility-study.md) (Option A, § 6 rules) · **Intent**: [intent-agent-control-plane-mod.md](./intent-agent-control-plane-mod.md)
> **Host**: Claude Code 2.1.288; every API named here is in the type declarations the host writes beside a mod. The mod's code lives in `mods/agentctl/` of this repository, on no path the sd0x-dev-flow plugin loads or packages (intent Non-goals, re-decided 2026-10-04); users install it through the `/agentctl-setup` skill (the `agentctl` entry in this marketplace) or load it per session with `--plugin-dir mods/agentctl`.

## 1. Requirement Summary

- **Problem**: supervise one delegated Claude Code session without reading its transcript (requirements § 1).
- **Goals**: one band and `/agentctl` text that show task, state, evidence and intervention reasons with source and time; task-scoped refusal that never weakens a deny; evidence bound to tree readings; a model-free hand-over; stop with honest reporting.
- **Scope (v1)**: one interactive session on one Mac; FR-1..FR-10, FR-12..FR-19, FR-23..FR-26. **Out**: pause (FR-11), multi-session (FR-20), off-machine notices (FR-21), model summary (FR-22), any sidecar service.
- **Hard boundaries are not this mod's job**: production read-only stays with credentials and target IAM/RBAC; named dangerous invocations stay in the user's own `permissions.deny` settings. The mod adds task scope on top.

## 2. Existing Code Analysis

| Source | Reused for | Note |
|---|---|---|
| Spike `sd0x-gate-band` (`hooks/register.js`, `hooks/summarize.js`) | Band rendering beside other bands, `$.command.register`, gate reading via `review-state.js check --format=json` | Presentation patterns and the `unknown` rendering tests carry over |
| Spike `acp-verify` (`hooks/register.js`, `tests/verify.test.ts`) | The `.catch` pattern (`called` → replay, else deny) and the § 3.4 verdict table | 8 tests pass under `claude plugin test` |
| `scripts/review-state.js` | Gate slots (read only, `check` never `note`) | Located installed-copy first, as the spike does |
| `scripts/precommit-runner.js`, `scripts/verify-runner.js` | Not started by the mod | They note verdicts; starting them would make the mod a verdict producer (FR-19) |

The mod changes none of sd0x-dev-flow's hooks, gates or verdict producers; its only additions are the opt-in setup skill and the marketplace entry (§ 3.5).

## 3. Technical Solution

### 3.1 Architecture

```mermaid
flowchart TB
  subgraph Native["Native (user's settings, credentials)"]
    D[permissions.deny / ask rules]
    S[status line]
  end
  subgraph Mod["agentctl mod (one hooks module)"]
    P[policy hook · tool.call] --> E[evidence hook · tool.call]
    K[verdict hook · tool.check]
    R[reducer · pure]
    ST[(store · per task / per session)]
    U[band · AbovePrompt]
    C["/agentctl commands"]
    H[handoff formatter · pure]
  end
  E -- next --> Core[(core: permission + tool)]
  Core --> K
  E --> R --> ST
  ST --> U & C & H
```

Modules (plain ES modules; no Node APIs, no dynamic import — create page § static analysis):

| File | Responsibility | Side effects |
|---|---|---|
| `hooks/register.js` | Wiring only: registers hooks and commands, calls the modules below | `$` calls |
| `lib/policy.js` | `classify(task, call) → {outcome, rule}` — pure | None |
| `lib/firstrun.js` | First-run parsing, drafting request, copy and language, check lines, next step (§ 3.7) | None |
| `lib/adapters.js` | Per-command argv grammars for observational commands | None |
| `lib/verdict.js` | `combine(outcome, downstream, surfaceVerified) → decision` (§ 3.4) | None |
| `lib/fingerprint.js` | Builds `git` argv lists and folds their output into a fingerprint | None; `register.js` runs them |
| `lib/reducer.js` | `reduce(state, observation) → state` over the four dimensions (FR-4) | None |
| `lib/sanitize.js` | Redacts command text, URLs, paths, errors (NFR-9) | None |
| `lib/handoff.js` | `handoff(state, task) → markdown` answering the eight questions | None |
| `lib/view.js` | Band, `/agentctl` and policy text from state; the `AbovePrompt` element is built in the `ui.render` hook of `register.js` | None |
| `lib/notices.js` | Notice de-duplication and task-notification parsing (FR-24, V5) | None |
| `lib/store.js` | Store keys, task scoping, the per-session write chain, retention | `$.store` through `register.js` |
| `lib/proposal.js` | Proposal reading, validation, effective object, SHA-256 digest, preview text (§ 3.6) | `crypto.subtle` only |

Keeping every decision in pure modules is what makes `claude plugin test` cover them without a session.

### 3.2 Data Model (`$.store`, 4 MiB total)

| Key | Value | Writer |
|---|---|---|
| `task/<scope>` | `{ id, goal, worktree, allow: [classes], editRoots: [paths], forbid: [classes], executors: [{argv, check: bool}], needsUser: [argv], tools: [names], acceptance: [text], policyVersion, result, confirmedAt }` | `/agentctl task set` or `/agentctl accept` from a **composer** origin only (FR-25) |
| `binding/<worktreeKey>` | `taskId` | same |
| `session/<sessionId>` | `{ taskId: <scope> or null, surface, interactive, startedAt, state, decisions: [PolicyDecision ≤ 50], evidence: {checkKey → Evidence}, notices: {reason → {at, severity, active}}, pending: {effective, digest, at} or null, proposalSeen, health }`; `state` is the reducer's `{ phase, runtime, interventions: {reason → {since, detail, severity}}, result, ops: {tool_use_id → Operation}, background, lastEventAt }` | hooks of this session only |
| `proposal/<worktreeKey>` | `{ text, at }` — digest of the proposal file text last accepted or discarded, so a later session does not offer it again | `/agentctl accept` and `/agentctl discard` |
| `checkpoint/<scope>/<sessionId>` | `{ savedAt, taskId, markdown }` — the last hand-over | this session's `/agentctl handoff` and `/agentctl stop`; nothing is saved automatically at session end |

- `<scope>` is `<worktreeKey>:<taskId>` (`taskScope` in `lib/store.js`): task ids are chosen at the prompt and not unique across worktrees, so the same id in two worktrees names two separate tasks and hand-overs. A binding whose record is missing resolves to a task that refuses everything but reads in the worktree. A record or checkpoint written before scoping (`task/<taskId>`, `checkpoint/<taskId>/…`) is read only when that legacy record names the current worktree.
- `Operation`: `{ requested (sanitized), startedAt, endedAt?, outcome: 'refused'|'error'|'ok'|'backgrounded'|'unresolved', backgroundId? }`, capped at 200 per session, oldest resolved first.
- `Evidence`: `{ checkKey, taskId, policyVersion, requested, outcome, before: Fingerprint, after?: Fingerprint, coverage, at }`; freshness is computed on read against the current fingerprint (FR-5), and only records of the bound task and policy version are shown. A `Fingerprint` carries the time it was read (`at`), and every view states it.
- Writes are **serialized per session** through one promise chain in `register.js`. Every key a hook writes carries the session id (`session/*`, `checkpoint/<scope>/<sessionId>`), so no two sessions write one record; `task/*` and `binding/*` are written only by a composer command (feasibility § 7, store race). Resume shows the checkpoint with the newest `savedAt` among the scoped task's sessions.
- Retention: at `session.start`, session records older than 7 days, and all but the 5 newest sessions and checkpoints per task, are deleted; text fields are capped (requested command 500 chars, reasons 300, hand-over 16 KiB); evidence keeps the latest record per check. A failed store write sets `health: store-error`, which the band and `/agentctl status --details` show.
- Sources stay apart (FR-25): `task/*` is user-confirmed; Claude's claims are never stored as facts; `ops` and `evidence` are tool-observed.

### 3.3 Commands (`$.command.register` with `immediate: true`, answered without a model call)

| Command | Reply |
|---|---|
| `/agentctl` | Status that leads with the next step for the current state (§ 3.7), then the band's fields with source and age (FR-2, FR-3, FR-17); `/agentctl status --details` adds the diagnostic detail. This reply reaches Claude, so it stays bounded |
| `/agentctl status --json` | One read-only snapshot for a coordinator (0.4.1): counts and fixed words, `unknown` with a reason for anything unreadable, too old or for another tree. Built by `lib/snapshot.js` from the band's own gate reading, kept with the tree it was taken on, and a fresh Git reading; starts no project program |
| `/agentctl <what you are doing>` | The first-run entry (§ 3.7): prepares a drafting request in the person's prompt box; binds nothing |
| `/agentctl help` · `help advanced` | Three verbs for a first run; the rest on request |
| `/agentctl last` | The last hand-over in full |
| `/agentctl proposal` · `accept [digest]` · `discard` | § 3.6; `accept` refused unless `e.origin.kind === 'composer'` |
| `/agentctl task show` · `task set <json>` · `task clear` | Show, set or clear the task; `set`/`clear` refused unless `e.origin.kind === 'composer'`. `set` validates the input (bounded `id`, array fields, no credential-like policy value, no worktree other than the session's, every edit root inside the worktree), then stores only an allowlisted record with `goal` and `acceptance` redacted |
| `/agentctl policy` | Effective classes, executors, the policy version, and the disclosed limits (host skips, other mods, text-matching native rules) |
| `/agentctl events [n]` | Last `n` policy decisions (refusals, needs-user outcomes and calls delegated to the host), sanitized; ordinary tool calls are in the `/agentctl` panel, not here |
| `/agentctl handoff` | The hand-over markdown from records and the last tree reading — no process, model or network call; also saved to `checkpoint/<scope>/<sessionId>` |
| `/agentctl stop` | § 3.4 stop |

### 3.4 Core Logic

**Policy at `tool.call`** (FR-7, FR-10):

```js
on('tool.call', ($, e, next) => {
  const v = classify(task, e)            // pure; throws → .catch
  if (v.outcome === 'deny') return { deny: refusal(v) }
  if (v.delegated) record(v)              // the host's permission flow or auto mode decides
  return next(e)                          // evidence hook beneath records the call
}).catch(($, e, next) => (next.called ? next(e) : { deny: 'agentctl: policy check failed; refused' }))
```

`classify` is a **deny-list** (INV-004, re-decided 2026-10-04) — deny takes precedence over every pass, and what the mod cannot classify passes to the host marked `delegated`. It reads the tool input only, never a script's contents or its descendants, so a push inside a script or a compound fence is the host's and its workflow's to authorize (best-effort, disclosed):

1. No bound task → Bash goes through steps 2–7 with an empty scope: the built-in classes refuse, observational adapters pass, everything else is `delegated` (and recorded). Other tools pass.
2. Bash: split on `|` only between plain words; any other operator, substitution, redirection or unparseable quoting → `delegated`.
3. **Forbidden first**: the built-in hard classes (production write: `kubectl apply|delete|patch|rollout|scale|edit`, `helm install|upgrade|uninstall|rollback`, `gcloud … deploy|delete|update`; remote git write: `git push`, `gh pr merge`) and every `task.forbid` class are matched against **each** pipeline segment → `deny`, before any adapter or executor is consulted. Matching is case-folded, and only a class's **first** word is compared by program name (`/usr/bin/git push` meets `git push`, either way round); later class words keep their full spelling, so a task forbid such as `rm /tmp/git` still matches. Because classes match as a subsequence of the command's words, an argument can supply the program word — `cat /tmp/git push` is refused too — which over-refuses, the safe direction. An authorized executor that also matches a forbidden class is denied, and `/agentctl task set` rejects a task whose executors or needs-user entries overlap its forbidden classes.
4. Exact argv prefix in `task.needsUser` → `needs-user`.
5. Exact argv prefix in `task.executors` → `pass` (authorized, effects unclassified) — before the adapters, so a declared check that is also observational still reaches the evidence bracket.
6. First word → adapter grammar (`git` read forms, `ls`, `cat`, `head`, `tail`, `wc`, `rg`/`grep` without exec/pre/config options) → `pass`.
7. Anything else → `delegated`.

Non-Bash: `Read` → pass inside the worktree; `Write`/`Edit`/`NotebookEdit` → pass only when the task allows edits and the path is inside an allowed root, else deny; the host-internal `AskUserQuestion`, `TodoWrite`, `GetTask` and `ToolSearch` → pass (they change nothing outside the session, and refusing them would break supervision itself); MCP and every other tool → `delegated` unless the task names it.

**Registration** (2.1.288 refuses a second unmatched registration of one event in a module, measured): the policy hook is the module's unmatched `tool.call`, registered first and therefore outermost; it also records start and end for allowed non-Bash calls. The evidence hook is `tool.call` with the `{ tool: 'Bash' }` matcher, nested beneath it; a third, `{ tool: 'GetTask' }`, observes terminal background results. Main-loop turns only: `turn.start`/`turn.complete` carrying an `agentId` are ignored, and a completion clears the held turn only when its `turnId` matches.

**Verdict at `tool.check`** — never weaken a deny (feasibility § 6):

| Downstream | Outcome | Result |
|---|---|---|
| any | deny | `deny` |
| `deny` | other | `deny` unchanged |
| `allow`/`ask` | pass or delegated | downstream unchanged |
| `allow`/`ask` | needs-user, surface verified | `ask` |
| `allow`/`ask` | needs-user, otherwise | `deny` + recorded |

"Surface verified" means the interactive terminal under the `default`, `acceptEdits` or `auto` permission mode — the only combinations where a host dialog was recorded (T8). The mode is read from classic hook inputs (`permission_mode` on `classic.UserPromptSubmit`, `classic.PostToolUse`, `classic.PermissionRequest`); an unknown mode, `-p`, `dontAsk`, `plan`, `bypassPermissions` and every other surface keep needs-user refused. The mod never creates an `allow`: `allow` leaves this hook only as an unchanged downstream `allow` on a pass-through call, and no downstream verdict is ever upgraded.

**Evidence** (FR-5, FR-6): the evidence hook runs beneath the policy hook. For a call classified through the authorized-executor branch with an executor marked `check`, it reads a fingerprint before `next(e)` and after the result settles; the record is keyed by an opaque `check-<digest>` of the executor argv, through `$.process.run` with `timeoutMs` on each command:
`git --no-optional-locks -c core.fsmonitor=false rev-parse HEAD` · `… ls-files -s -z` · `… status --porcelain=v2 -z --untracked-files=all` · `git hash-object --no-filters --stdin-paths` for changed and untracked paths, at most 500 (`MAX_HASHED_PATHS`; more reads as partial). `assume-unchanged`/`skip-worktree` entries, conflicts, submodules, an unreadable path or a timeout set `coverage: partial`. A read where every git command failed records `evidence unavailable`; it never refuses. While evidence exists, the tree is re-read every 30 s and at each turn end, so a later edit shows the result stale within 30 s; the gate reading is refreshed on the same tick and the band shows its age and a stale marker. A `backgroundTaskId` result records `backgrounded`; only an observed terminal status closes it — a `GetTask` result, or the host's task notification (a `prompt.submit` whose origin is `task-notification`, carrying `<task-id>` and `<status>`; measured on 2.1.288). A prompt of any other origin closes nothing.

**State** (FR-4): the reducer folds `turn.start`, `turn.complete`, `tool.call` results, `classic.PermissionRequest`, `classic.Stop` (`background_tasks` → "in flight as of T"), `session.measure` and refusals into the four dimensions. "Suspected stall" requires: no turn or tool event for the idle threshold **and** no tool running **and** no background task in flight; it is always labelled unconfirmed. How background records open, close and read since 0.4.0: [agentctl-background-status](../agentctl-background-status/2-tech-spec.md).

**Notices** (FR-24): one `$.ui.toast` per intervention reason; repeated only when the reason clears and returns, or its severity rises; cool-down 10 min.

**Stop** (FR-12): `/agentctl stop` saves the hand-over first, then calls `$.turn.abort({ turnId })` for the turn held from `turn.start`; a rejection is reported as "cancellation request failed; turn outcome unconfirmed" with the sanitized reason, and "turn ended" appears only after a `turn.complete` or `turn.abort` for that id is observed; each tracked operation is listed with its observed state; the text never says "all stopped".

**Resume** (FR-13, FR-16): on `session.start` the mod re-binds the task by worktree key, writes the whole newest checkpoint to the transcript with `$.ui.log` (not sent to the model; `-p` receives it as `ui_log`) before any work, marks it in the band, and replays nothing; `/agentctl last` returns the stored checkpoint read-only, and bare `/agentctl` only points at it. The mod holds no approvals, so none carries over.

**Sanitize** (NFR-9): before every store write and every reply, strip URL userinfo, query and fragment, `KEY=value` assignments whose key matches `/token|secret|pass|key|auth|cookie/i`, bearer headers, and values of `--token`-style flags. Paths are not shortened: a path is shown as given, after these redactions.

### 3.5 Distribution and Setup

The mod is a second, optional plugin in this repository's marketplace (`agentctl`, source
`./mods/agentctl`); the sd0x-dev-flow plugin never loads or packages it. `/agentctl-setup` is the
opt-in, and its deterministic half is `skills/agentctl-setup/scripts/agentctl-setup.js`:

| Subcommand | Does | Writes |
|---|---|---|
| `doctor` | Claude Code ≥ 2.1.288, `git`, the mod's manifest, `disableAllHooks` in user/project settings, install state from `claude plugin list --json` (`false` not installed, `null` unreadable, `{ id, enabled }`) | Nothing |
| `alloc` | Creates a 0600 answers file in a fresh 0700 temporary directory and prints its path; the skill writes the free-text answers there with the Write tool, so they never pass through a shell | That temporary file |
| `status` | One line from `claude plugin list --json`: `installed/enabled`, `installed/disabled`, `not installed` or `unknown` — configuration only, never "running" | Nothing |
| `task-line --input <file>` | Reads the answers once and deletes their directory; builds `/agentctl task set {...}`; runs the mod's own `validateTask`, then `classify` on every check (must match an executor) and needs-user command (must ask) | Nothing persistent (removes its input) |
| `propose --input <file>` | The same answers plus `tools`, `acceptance`, `base`; the same checks, then the mod's own `readProposal`; prints the preview, and the digest the mod will show only when an explicit `base` was given — without one the mod fills the base in, so its own preview names the digest | `~/.claude/agentctl/proposals/<worktreeKey>.json` (0600, atomically) |
| `deny-rules` | Lists, or with `--write` merges, recommended native `permissions.deny` rules into the settings file the user picked, keeping every other key; never offers `git push`, which `/push-ci` needs | The chosen settings file, atomically |

The skill asks before each install, enable, settings write and uninstall, and never sends the task
line: the mod accepts it only from the user's own prompt. `mods/agentctl/package.json` declares the
ES-module format so `task-line` loads the mod's validator on Node versions without syntax detection.

Release: the mod has its own version (`mods/agentctl/.claude-plugin/plugin.json`) and ships under
`agentctl-v<version>` tags (`.github/workflows/release-agentctl.yml`); sd0x-dev-flow's release reads only
`v*` tags. Claude Code caches an installed plugin by version, so `mods/agentctl/release.json` records the
version with a digest of the mod's runtime files (README and tests excluded) and CI fails when a change
lands without a bump (`.github/scripts/agentctl-version.js`). CI also runs `claude plugin validate` and
`claude plugin test` on the mod with a pinned Claude Code, which needs no credentials.

### 3.6 Proposals and the Workflow (2026-10-04)

Claude drafts, the person accepts (INV-008). The proposal file is an untrusted submission channel:

1. A workflow skill (`/feature-dev`, `/bug-fix`, `/refactor` when `status` reads `installed/enabled`, or `/agentctl-setup --task`) drafts the scope from the request ticket — `New`/`Modify` Related Files as edit paths, the project's checks found as `/verify` finds them plus the precommit runner as `/precommit` invokes it, the ACs as acceptance — and writes it with `propose` (`skills/agentctl-setup/references/workflow-integration.md`).
2. At `session.start` and each main turn's end the mod reads the file once (an unchanged text is skipped), refuses a worktree other than the session's, a `base` other than the bound task id (stale), and anything `validateTask` refuses (a check overlapping a built-in class included); the reason is logged. An omitted `base` is the task bound at reading.
3. The mod keeps the **effective** object (the stored task fields plus `base`), computes a SHA-256 digest (24 hex), and logs a preview listing every permission being accepted — each entry up to 160 characters, a longer one cut with `…` while the digest and accept still cover all of it; the band names the waiting proposal.
4. `/agentctl accept [digest prefix ≥ 8]` from a composer origin binds that retained object — never the file re-read — as a new task (`T<now>`, policy version after the replaced one), refusing a digest that does not match and a binding that changed since the preview. `/agentctl discard` drops it.

Concurrent sessions share one binding and one non-atomic store; accept in the session that showed the preview (disclosed). The harness gates are unchanged: a `/precommit` run declared as a check is recorded as evidence beside its verdict, never in place of it, and a runner that edits files reads `tree changed during the run` while its verdict stands.

### 3.7 First Run (0.3.0; 0.3.1 after the uncoached run, 2026-10-07)

A first-time user typed `/agentctl 測試一下這個新功能` and got the usage grammar; every 0.2.x path
assumed the vocabulary. A `/codex-brainstorm` reached equilibrium on this flow (INV-009, FR-19 and
FR-25 re-decided by the user):

```mermaid
sequenceDiagram
    participant P as Person
    participant M as agentctl
    participant C as Claude
    P->>M: /agentctl 測試一下這個新功能 (composer)
    M->>P: fill the empty prompt box with a drafting request; reply "press Enter"
    P->>C: Enter (an ordinary model turn)
    C->>M: node <mod>/bin/propose.mjs --stdin (unbound proposal)
    M->>P: preview + digest; suggest "/agentctl accept <digest8>"
    P->>M: Tab + Enter (composer) → bound; "now ask Claude to start"
```

1. **Parsing.** The first word is a command only if it is a known verb (`status`, `help`, `proposal`,
   `accept`, `discard`, `task`, `policy`, `events`, `handoff`, `last`, `stop`). Only a command-shaped
   line — one ASCII word, optionally followed by a digest or a number — whose word is within edit
   distance 2 of a verb gets a correction (`stauts`, `accepet ab12cd34`), never a model turn; so
   `test the login flow` stays a goal. Extra arguments to a verb that takes none — `task show|clear`
   included — and `proposal set …` are rejected with the right route. A sentence after `task` or
   `task set` is a goal. Anything else is a goal.
2. **Goal.** Only a composer origin touches the box or sets the language. If `$.prompt.read()` shows
   an empty box, `$.prompt.fill` with `mode: 'append'` puts the request there — never the default
   `replace`, since the person may type between the read and the fill — and a read-back tells a clean
   fill from one that now sits after their text; the reply says which, and that a bound task stays in
   force until a new scope is accepted. Otherwise — text in the box, no box, a failure, another
   origin — the reply carries the request to copy. Nothing is submitted (FR-19).
3. **The request** names the goal (verbatim), the worktree, the bound task (the base), the helper
   invocation with a shell-quoted path from `$.plugin.root`, and the rules: run the helper's `--help`
   first, inspect the project, propose the narrowest scope, ask and wait for the answer before writing
   anything (0.3.1: Claude had asked and written in one turn), write a proposal only, then wait. Fixed overhead ≤ 150 tokens, estimated by a proxy (about 4 ASCII characters or 1
   Han character per token), not a tokenizer; the goal and paths are never truncated.
4. **The helper** `mods/agentctl/bin/propose.mjs` reads bounded JSON on stdin, validates it with
   `readProposal`, writes the worktree's proposal file privately and atomically, and changes nothing
   else; `--help` prints the fields. Under a bound task the call is delegated to the host's permission
   handling — it may be allowed, asked or denied; a refusal is reported, and the task is never cleared
   or widened to make room.
5. **Accept.** The preview always ends with a copyable `/agentctl accept <digest8>` and says accepting
   binds scope but starts no work. `$.prompt.suggest` offers the same line, best-effort — it shows only
   in an empty box with no turn running, and its result is not relied on; the copyable line is what
   always works. It is offered again at each turn's end while the proposal waits, and a
   `prompt.suggest` hook replaces the host's own next-prompt guess with it meanwhile (found live on
   2.1.292: the guess "確認" took the box). The success reply says to ask Claude to begin and names each
   declared check as a line that reads back as its argv (quoted, never shortened). The formatter
   quotes each word in one piece; a word it cannot quote that way (one holding `'` together with `$`, a backtick, `\`, `!` or `"`) is
   shown as its JSON words, which do not match if copied as is — a correctly quoted spelling of the
   same argv still does. A pipe, redirect or wrapper keeps a run
   from counting; added arguments still match the prefix. Digest and
   revision checks stay the only authority; a stale suggestion cannot bind anything else.
6. **Status and copy.** Bare `/agentctl` opens with the state's next step: no task → how to start and
   that built-in refusals still apply; a proposal waiting → its accept line; a task bound → from its
   declared checks (0.3.1): work then run them, re-run those not current on this tree, or — all
   current — `/agentctl handoff`. The hand-over counts edit-tool calls only and says Bash changes
   are in its tree line; a task refusal tells Claude not to reach the result another way, since edit
   roots bind the edit tools and a shell redirect is the host's to classify.
   Labels say what they measure ("state storage", "execution evidence", "review gates"); a missing
   reading says why ("after Claude's first reply"). Empty states name their cause. Replies carry no
   `agentctl:` prefix of their own (the host adds one).
7. **Language.** A limited English / Traditional Chinese copy heuristic: a composer-origin goal with Han
   characters selects Traditional Chinese for this session; otherwise English. Not locale detection.
8. **Release gate** (Signal 13): the scripted interactive journey on the release artifact, standalone,
   including replacing a bound task, and one uncoached first run — done on 0.3.0 by Codex as a
   first-time user (mod README § Uncoached run); its findings are 0.3.1.

## 4. Risks and Dependencies

| Risk | Mitigation |
|---|---|
| Mods API changes between releases | Version-pinned README; `claude plugin validate` inventory checked in tests; fallback is the native baseline (feasibility § 4 Option 0) |
| Adapter grammar too narrow for real work | Since 0.2.0 an unclassified call goes to the host and `/agentctl events` lists it as delegated; authorized executors per task still decide what counts as a check |
| Adapter grammar too wide | An unknown option, or an ambient channel (`core.fsmonitor`, textconv, `RIPGREP_CONFIG_PATH`) set by the command, keeps the call from being classified as observational; it is then delegated to the host, not refused by the mod — the host's permission flow, native rules and credentials carry the rest |
| Host skips the hook (worker crash), another mod weakens a verdict | Disclosed in `/agentctl policy` and the hand-over; hard classes stay in native rules |
| Store race or 4 MiB cap | Per-session keys, one write chain, bounded records |
| Fingerprint cost on large dirty trees | Per-command timeouts → partial; measured in V8 before targets are fixed |

Dependencies: Claude Code ≥ 2.1.288 with mods enabled (V1 passed: no managed settings on this machine), `git` on `PATH`.

## 5. Work Breakdown

| # | Task | Requirements | Done when |
|---|---|---|---|
| 1 | Scaffold the mod repository; `sanitize`, `reducer`, store write chain | FR-3, FR-4, NFR-1, NFR-9 | Unit tests for every reducer transition and every redaction example pass |
| 2 | `policy` + `adapters` | FR-7, FR-8, FR-25 | Pass/deny/needs-user/unknown table tests, including the evasions in feasibility § 6 and an authorized prefix that overlaps a forbidden class |
| 3 | `tool.call` / `tool.check` wiring with `.catch` and the § 3.4 table | FR-7, FR-9, FR-10, NFR-3 | Signals 5, 6, 10 as tests |
| 4 | Evidence hook + fingerprint | FR-5, FR-6 | Signals 3, 4 as tests with `process.run` stubs; partial coverage cases |
| 5 | Band + `/agentctl`, `policy`, `events` | FR-2, FR-3, FR-17, FR-23 | Signal 2; band coexists with other bands |
| 6 | Task command, binding, resume, hand-over | FR-1, FR-13, FR-15, FR-16, FR-25 | Signals 1, 8 |
| 7 | Stop + notices | FR-12, FR-18, FR-24 | Signals 7, 11 |
| 8 | Live verification V3–V10, README with tested version, removal check | FR-26, NFR-4, NFR-7 | Results recorded; Signal 12 |
| 9 | `/agentctl-setup` skill, marketplace entry, setup helper | FR-26, NFR-7 | Helper tests pass; a real install from the marketplace loads the mod and its removal restores settings |
| 10 | Mod 0.2.0: deny-list classifier, proposals and accept, evidence by task and policy version, reading times, bounded status | FR-7, FR-25, INV-004, INV-008 | Direct push refused without a task; scripts and fences delegated; swap, stale and override cases refused; `claude plugin test` passes |
| 11 | Workflow integration: `status` and `propose`, the shared reference, optional sections in `/feature-dev`, `/bug-fix`, `/refactor` | FR-25, FR-26 | Helper and skill tests pass; the sections never present agentctl as a gate |
| 12 | First run (0.3.0): goal entry with fill, bundled helper, accept suggestion, next-step status, strict parsing, copy and language | FR-19, FR-23, FR-25, NFR-10, INV-009 | The six reported attempts each end in a valid next step; Signal 13 |
| 13 | Uncoached-run findings (0.3.1): next step from the declared checks, checks named at accept, hand-over edit count, refusal wording, ask-then-wait | FR-15, FR-23, FR-25 | Each finding has a test; the README disclosure is replaced by the run's record |

## 6. Testing Strategy

| Layer | Tool | Covers |
|---|---|---|
| Unit | `claude plugin test` on pure modules | classifier tables, verdict table, reducer, sanitizer, hand-over text |
| Hook | `claude plugin test` with `on('tool.call'/'tool.check'/'process.run')` stubs | refusal before core, `.catch` both branches, evidence brackets, `unknown` rendering |
| Inventory | `claude plugin validate` | Hooks and `$` calls: no `$.model.*`, `$.http.*`, `$.tool.register` or `$.prompt.submit`; `$.prompt.read`, `fill` and `suggest` are the only prompt calls (Signal 9) |
| Live | A scratch repository and a dev-mod load, never production | V3–V10; Signal 13's interactive first-run walk |

Acceptance follows requirements § 8 Signals 1–13; each request ticket names the signals it closes.

## 7. Open Questions

- [ ] V3: what Desktop, VS Code, mobile, `plan` and `bypassPermissions` do with `ask` — until answered, needs-user is denied there (the interactive terminal under `default`, `acceptEdits` and `auto` is verified, T8).
- [ ] V5: does `GetTask` accept a Bash `backgroundTaskId`; until answered, background checks stay "completion unobserved" unless a terminal result is seen.
- [x] Mod location: `mods/agentctl/` in this repository (2026-10-04, user decision). T1–T8 were built in a separate local repository first; the agentctl-mod commit IDs the tickets cite are from that history, which was not imported.
