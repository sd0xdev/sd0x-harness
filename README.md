# sd0x-harness

![sd0x-harness: a loop track carries code from implementation to independent review and back, and work that passes the checks leaves with a green check mark](https://raw.githubusercontent.com/sd0xdev/sd0x-harness/main/banner.jpg)

The Claude Code plugin you install from this repository is still named `sd0x-dev-flow`.

**Language**: English | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [Español](README.es.md)

> The harness layer for Claude Code.

**Let the model choose the path. Keep "done" verifiable.**

Claude plans the work and decides how to do it. Codex, the default reviewer, checks the result separately and reads the project for itself. A change counts as finished only when its checks have passed after the last edit:

- **Code**: a Codex review, then `/precommit`, which runs the lint, build and test steps your project has.
- **Documents** (`.md`): a Codex document review.

Edit again, and the checks for that kind of file are due again. The plugin reminds Claude what is still due.

Claude Code gets the full plugin: skills, rules, hooks and this review loop. Codex CLI and other compatible agents get the skills only.

**Find your way**: [Quick Start](#quick-start) · [When to Use](#when-to-use) · [Benchmark](#compared-with-no-plugin) · [Why v5](#why-v5) · [Upgrading](#upgrading) · [Older versions and history](#older-versions-upgrade-and-history) · [How It Works](#how-it-works) · [Workflows](#workflow-tracks) · [Skill Reference](#skill-reference) · [Architecture](#architecture)

<!-- BEGIN:HERO-COUNT -->
103 bundled · 103 public skills · 16 agents — procedures load on demand
<!-- END:HERO-COUNT -->

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE) [![npm](https://img.shields.io/badge/npx-skills%20add-blue)](https://www.npmjs.com/package/skills)

## Quick Start

```text
# Claude Code — the full plugin
/plugin marketplace add sd0xdev/sd0x-harness
/plugin install sd0x-dev-flow@sd0xdev-marketplace

# Configure your project
/project-setup
```

One command auto-detects framework, package manager, database, entrypoints, and scripts. Installs all 16 rule files (13 managed rules and 3 override templates that are yours to edit) and 7 hooks. Use `--lite` to only configure CLAUDE.md (skip rules/hooks).

```bash
# Codex CLI / Cursor / Windsurf / Aider — skills only
npx skills add sd0xdev/sd0x-harness
```

Then, inside Codex CLI, generate the AGENTS.md kernel and install the `commit-msg` hook. The `pre-push` gate is opt-in — add `--with-push-gate` to install it too:

```text
$codex-setup init
```

<!-- BEGIN:INSTALL-COVERAGE -->
| Method | Tools | Coverage |
|--------|-------|----------|
| Plugin install | Claude Code | Full (103 bundled skills, hooks, rules, auto-loop) |
| `npx skills add` | Codex CLI, Cursor, Windsurf, Aider | Skills only (103 public skills) |
| `$codex-setup init` | Codex CLI | AGENTS.md kernel + commit-msg hook (pre-push gate opt-in) |
<!-- END:INSTALL-COVERAGE -->

**Requirements**:

- Claude Code 2.1+
- Node.js 18+
- `jq` (`pre-edit-guard`, `pre-bash-codex-launch-guard` and `post-edit-format` parse their hook payload with it — without `jq` all three exit 0, so the sensitive-path guard, the Codex launch guard and auto-formatting are silently off)
- [Codex CLI](https://github.com/openai/codex) (optional to install the plugin; it is the default reviewer for the `/codex-*` review gates)

### Codex exec setup

The review loop talks to Codex through `codex exec`, driven by a small adapter. There is no MCP
server to register.

**1. In a shell** — check that the Codex CLI is installed (0.149.0 or later) and signed in:

```bash
codex --version
codex login status
```

If the command is not found or the version is older, follow OpenAI's [install guide](https://github.com/openai/codex#installing-and-running-codex-cli). If the status says you are not logged in, run `codex login`.

**2. In Claude Code** — install the transport adapter into this project. This is a slash command,
not a shell command; typed into a terminal it would try to run an absolute path:

```text
/sd0x-dev-flow:install-scripts codex-exec.js
```

Step 2 is optional: the first review that needs the adapter installs it. If that review finds several installed versions of the plugin, it stops instead of guessing which one is current. Run step 2 yourself then.

<details>
<summary>Optional Codex settings, and what happens when Codex fails</summary>

**Set the model and reasoning effort in a Codex profile.** Name one
in `.claude/rules/auto-loop-project.md`:

```markdown
## Codex Profile

review
```

That name resolves to `$CODEX_HOME/<name>.config.toml` — the profile-v2 form `codex exec -p` layers
on top of your base user config (`codex exec --help`: "Layer `$CODEX_HOME/<name>.config.toml` on top
of the base user config"). So a `review` profile holding `model_reasoning_effort = "high"` makes the
review loop reason at that effort and leaves your interactive Codex sessions alone. Leaving `## Codex Profile` empty is fine: the adapter then passes no `-p` and Codex uses its
own default configuration.

The adapter pins the sandbox and the approval policy itself for every dispatch, so neither is a
setup decision — see `skills/codex-code-review/references/codex-transport.md` for the full contract.

**When Codex cannot review.** Only on `codex_fail`, when the adapter's `start` or `resume` exits 1, does a contract-aware fallback reviewer carry the gate under the same mechanism, fail-closed per family contract with `[REVIEWER_FALLBACK]` recorded. A missing adapter, a configuration error, an unfinished run, or an `alloc`/`cleanup` failure dispatches no fallback, records no marker and leaves the gate open. When every carrier is exhausted, the review shows `⚠️ Need Human` instead of a verdict.

</details>

## Hand over a task

Say what you want changed; no `/goal` or start command is needed. Claude makes the change, tests it, has it
reviewed and fixes what the review finds, then stops where you chose:

| Say | Where tasks end |
|-----|-----------------|
| *(nothing, and nothing chosen before)* | Checked in your work tree, uncommitted |
| "From now on, commit when it is done" | Committed on a local task branch |
| "From now on, open a Draft PR when it is done" | Pushed, in one Draft PR, with CI passing for that commit |

"This time" instead of "from now on" covers one task. An earlier choice, or automatic commits you adopted before 5.6, keeps
applying until you change it. If the work tree already had changes, nothing is committed for you; if you chose a Draft PR and the
push is refused, for example by Claude Code's own permission settings, or passing CI cannot be confirmed, the task is reported as
unfinished. If its own change broke CI, it first tries to fix that and pushes to the same PR again. Only the Draft PR choice
pushes: it sends the changes and their history to your remote and can trigger CI cost and notifications. It never pushes to a
protected branch, force-pushes, merges, releases or deploys; those need your separate approval. "Do not push" and "just look"
apply at once, and you can ask what is set or withdraw it at any time.

## When to Use

| Good Fit | Not Ideal |
|----------|-----------|
| Solo or small-team projects with Claude Code | Teams not using Claude Code |
| Projects needing automated review gates | One-off scripts with no CI |
| Codex CLI / Cursor / Windsurf users (skills subset) | Projects requiring custom LLM providers |
| Repos where quality gates prevent regressions | Repos with no test infrastructure |

### Compared with no plugin

**Given one sentence for each of three small jobs, Claude got all of them right, with or without the plugin. The 5.6 candidate (`55adeea`), which is not released yet, needed no replies and always left page tests you can run again, but took a little over twice as long as no plugin.**

Three page features on an existing site, two runs each: 6 deliveries per row, 36 in all. Claude Opus 5.6, completed on 2026-12-27.

| Setup | Passed every check | Replies the user had to give | Page tests you can re-run | Minutes per delivery | Fable 5.2 user view /100 |
|---|---:|---:|---:|---:|---:|
| Direct · no plugin | 6/6 | 0 | 0/6 | 3.1 | 79.2 |
| Direct · 5.5.0 | 6/6 | 2 | 0/6 | 7.3 | 76.2 |
| Direct · 5.6 candidate | 6/6 | 0 | 6/6 | 6.7 | 80.8 |
| With a PM · no plugin | 6/6 | 0 | 0/6 | 3.5 | 79.7 |
| With a PM · 5.5.0 | 6/6 | 0 | 0/6 | 7.2 | 83.7 |
| With a PM · 5.6 candidate | 6/6 | 0 | 6/6 | 7.6 | 78.7 |

The user was a script. Both replies went to a commit menu that 5.5.0 opened after the work was done. "User view" is one model's opinion of using the page.

- **Is it worth installing?** For a small job you will check yourself, going without was enough here. Consider the plugin when others will maintain the code: every plugin delivery had an independent review, and the candidate left page tests you can re-run in 12 of 12. It was not shown to make more features correct.
- **Will it take less of my attention?** Not shown. The commit menus were gone, but 11 of the candidate's 12 deliveries still ended with an optional offer, and it wrote 124 progress messages, against 114 for 5.5.0 and 31 without the plugin.
- **Was it nicer to use, and did a PM help?** Mixed. Fable 5.2's user view of the candidate was higher than of 5.5.0 when Claude worked directly, and lower with a PM. A PM did not raise the number of checks passed.
- **When should it ask you first?** When only you know the answer. In a separate job, nobody had said which file format a shop's system accepts. Working directly, all three setups asked first and got it right. With a PM, no plugin and 5.5.0 guessed, and their first file could not be imported; this candidate asked, but an earlier 5.6 candidate had guessed too. Each setup ran once. Put such facts in your request.

The PM here was Codex coordinating on the test machine, not the public [Codex Dev Team](https://github.com/sd0xdev/codex-dev-team) skill. We suggest that skill if you want to try a similar split: one Codex conversation manages the goal and acceptance for several Claude Code sessions. It is optional and was not measured. Every target project needs the full plugin, so it does not reproduce the rows without one ([details](#optional-codex-dev-team)).

No real person's time was measured, and no real GitHub push or CI was tested. Two runs per job do not promise you the same result. [Every delivery, the failed candidate, method and limits](docs/benchmark-v5-6.md).

<details>
<summary>Earlier rounds: 5.5.0, 5.4.0 and no plugin</summary>

**One-sentence requests, the round before**: the same three jobs, 24 separate deliveries with 5.5.0 and without the plugin. All passed the everyday and edge-case checks, with average scores from 99.2 to 100. Fable 5.2 rated how well the tests covered edge cases at 8.0 out of 10 with the plugin, against 7.0 without it and 6.3 without it but with a PM; its user view was lower with the plugin. Time was about 7.3 minutes instead of 3.6. These runs are not part of the table above. [Full results](docs/benchmark-one-line.md).

**Detailed specs, two rounds**: These rounds used other tasks and another scale. Do not compare their scores with the table above.

Three tasks, one run per setup, with Claude Opus 5.6 and a very detailed spec. The comparison was completed on 2026-12-27; six of the 18 deliveries come from the earlier batch. "PM-style" adds requests for risks, progress reports, evidence and the review steps that apply.

| Brief | Setup | Quality /100 | Extra boundary checks | Page tests kept | Ready to hand over | Total development time |
|---|---|---:|---:|---:|---:|---:|
| Direct | No plugin | 97.29 | 16/18 | 0/3 | 3/3 | 1,785 s |
| Direct | 5.4.0 | 96.16 | 18/18 | 0/3 | **2/3** | 4,449 s |
| Direct | 5.5.0 | 96.73 | 18/18 | 0/3 | 3/3 | 3,267 s |
| PM-style | No plugin | 96.95 | 16/18 | 0/3 | 3/3 | 2,615 s |
| PM-style | 5.4.0 | 97.93 | 18/18 | 3/3 | 3/3 | 6,338 s |
| PM-style | 5.5.0 | 96.79 \* | 18/18 | 2/3 | 3/3 | 4,836 s |

\* One of these deliveries could not be fully scored at first. The average uses a stricter re-check applied to all 18, where its two Chrome tests were skipped. The quality score includes the speed and memory use of the finished programs; without them, all six come to about 99.49. The page-test column counts tests kept in the project; the re-check also skipped 13 Chrome tests of 5.4.0 with the PM-style brief.

- **When is no plugin enough?** The spec is clear, you will check the result yourself, and a miss is cheap to fix. Ordinary features came out about the same, in less time.
- **When is review worth paying for?** Unusual but valid input matters, or other people will maintain the code. The plugin runs passed every extra boundary check; the two setups without it missed two each. 5.5.0 took about 1.8 times as long.
- **If I act as the PM myself, is the gap already small?** In these runs, features built from a detailed spec came out close, but boundary checks and kept page tests still differed under the PM-style brief. So the gap was not shown to be attention alone. No human PM was tested and no attention was measured. The plugin may take over some reminding and tracking; how much that saves is unknown.
- **What got worse?** With a direct brief, 5.5.0 came last in a separate blind reading by a model: 78.7 out of 100, against 82.3 without the plugin and 83.3 for 5.4.0. In one task, a long car name made the whole page scroll sideways on a narrow screen. 5.4.0 handed over one task with its code review still blocked.

[Full results of this round](docs/benchmark-v5-5.md) · [The first round, 5.4.0 only](docs/benchmark-v5.md), where a PM assigned the work in both setups.

</details>

## Why v5

**Recommended models: Claude Opus 5.5 or later.**

Claude does the work, Codex checks it, and the steps that cannot be undone stay with you:

| Who | Does what |
|---|---|
| **Claude** | Plans and groups the work, and chooses when to review and how deeply. It may depart from a default rule when the situation calls for it, and says so when it matters |
| **Codex** | Reviews independently: it reads the project itself and is not handed Claude's conclusions |
| **The plugin** | Tracks which checks are due for the files as they are now, and holds a short list of rules that project settings cannot loosen. Two optional git hooks add a check at commit and push: `commit-msg`, installed by `/codex-setup init`, and `pre-push`, which you turn on separately |
| **You** | Push, commit and merge, approved each time unless a goal, policy or task endpoint you chose allows a commit or plain push in advance; and the listed points where work stops for you |

Those fixed rules are called **Anchors**. They cover security, secrets, data integrity, destructive git operations and the required checks. They are listed in `rules/discretion.md`, and the test suite fails if one is removed.

Everything loaded at launch competes with your task for Claude's attention. So only a small core of rules loads at launch, and the detailed procedures, called **contracts**, are read when their situation comes up.

<details>
<summary>What loads, and when</summary>

| Loading path | What loads | When |
|--------------|------------|------|
| **Launch core** | `CLAUDE.md` and the 9 plugin rules without `paths:` frontmatter, plus your unscoped `*-project.md` overrides | Every session, at launch |
| **Path-scoped rules** | `testing.md`, `docs-writing.md`, `docs-numbering.md`, `override-contract.md` and `testing-project.md` | When Claude reads or edits a matching file |
| **Contracts** | The detailed procedures under `skills/*/references/` — review loop, scope, push authorization, testing and documentation | When the situation is recognized and the contract is Read; the § Contract Triggers table in `CLAUDE.md` maps nine situations to their contracts |

- **A failed Read stops the action it governs** instead of proceeding from memory. The contracts ship with the plugin, so rules copied into a project without it have nothing to read.
- **A path match is automatic; a contract is not.** It is reached through the trigger table, the resident rule's pointer, the skill that runs the work, or an advisory `procedure_hint` in the reminder facts.
- **The launch core has a ceiling.** `test/rules/residency-budget.test.js` keeps the plugin-managed text of a rendered fresh install within 50,000 characters and 600 lines. This limits how much there is to read; it is not a measurement of how well the model follows it.

</details>

### New in 5.5: fewer rules to read on ordinary work

Claude settles reversible, low-risk choices without asking or filing a deviation record, and still says so when a departure matters. Long contracts are read only when they apply. The instruction text an ordinary path prescribes, in characters:

| Ordinary path, first round | 5.4.0 | 5.5.0 | Change |
|---|---:|---:|---:|
| `/codex-review-fast`: nothing out of scope, uncertain or deferred | 161,202 | 127,550 | −20.9% |
| `/codex-review-doc`: no split or exemption to judge | 83,931 | 75,124 | −10.5% |

This counts text to read. It says nothing about speed or quality.

## Upgrading

**Upgrading from an earlier 5.x**: update the plugin and run `/install-rules --all`. Rules you have not edited are upgraded, rules only you edited are kept, a rule changed on both sides is asked about, and your `*-project.md` files are never rewritten. Details: [CHANGELOG.md](CHANGELOG.md#560--ordinary-tasks-deliver-themselves).

**If your project has copies of the scripts or hooks** in `.claude/scripts/` or `.claude/hooks/`, `/install-rules` does not update them. Preview first (this writes nothing), back up, then overwrite only what you have decided to replace:

```text
/install-scripts --all --dry-run
/install-hooks --all --dry-run
```

**Before a real run**: `--force` replaces a differing script without merging your edits. With or without it, both installers also clean up retired files and remove their settings entries, even for a hook you edited.

**Only if you want tasks to commit on their own**: a commit needs four scripts in the project, normally in `.claude/scripts/`. A full `/project-setup` from 5.6 includes them. If any are missing, for example because the project was set up earlier or has only the plugin, preview with `/install-scripts --skill smart-commit --dry-run`, then run it without `--dry-run`. Scripts that differ are kept and listed: settle each one, without a blanket `--force`, and commit the result on its own. This installs no git hook. If your tasks stay uncommitted, skip this.

<details>
<summary>Full steps: preview, back up, overwrite, check</summary>

**Scripts and hooks in your project**: `/project-setup`, `/install-scripts` and `/install-hooks` put copies in `.claude/scripts/` and `.claude/hooks/`, and most skills use those script copies first; task delivery and review notes use the plugin's own script. `/install-rules` does not update them, and `/install-scripts --all` skips any that differ. If you have such copies:

1. **Preview.** `/install-scripts --all --dry-run` covers the core scripts only. For each skill whose scripts you installed separately, also run `/install-scripts --skill <name> --dry-run`. For hooks, run `/install-hooks --all --dry-run`. These write nothing.
2. **Back up.** Copy `.claude/scripts/`, `.claude/hooks/`, `.claude/settings.json` and `.claude/settings.local.json` to a private place outside the repository. Do not rely on a commit: `.claude/settings.local.json` holds personal settings and does not belong in version control, and ignored files would be left out.
3. **Overwrite only what you have decided to replace.** `--force` replaces a differing script without merging your edits. Use `/install-scripts <script> --force` for single scripts, `/install-scripts --all --force` for every core script, and `/install-scripts --skill <name> --force` for a skill's scripts. `/install-hooks --all` asks about each hook that differs.
4. **Check.** Run the previews again: only the files you chose to keep should still differ. `node .claude/scripts/review-state.js delivery --format=json` is a quick extra test, but it only shows that this one script knows the 5.6 `delivery` command.

Every real run of either installer, with or without `--force`, first cleans up a fixed list of retired files. It removes their entries, and the old `STOP_GUARD_MODE` setting, from your settings files, even for a hook you edited. It deletes a retired script or hook only when the install record shows it unmodified, and otherwise leaves the file in place. With an install record it also deletes the old hooks' own state files. It does not look for any other outdated file.

</details>

**Your `.claude/CLAUDE.md`**: the installer updates only its rule references. Compare the rest with the plugin's `CLAUDE.template.md`, § Contract Triggers and Development Rule 4 first: later 5.x versions changed both, and with the old Rule 4 the Draft PR choice contradicts your project's own instructions.

<a id="why-v4"></a><a id="whats-new-in-44"></a>

### Older versions: upgrade and history

**From 4.x or older, or if your `.claude/CLAUDE.md` has no § Contract Triggers**: `/install-rules --all` is not enough on its own, because it does not add that table. Copy § Contract Triggers from the plugin's `CLAUDE.template.md` as well, or Claude may miss the detailed procedures. See [the full steps](docs/archive/v4.md#upgrade-from-4x-or-older). The v4 history, including what changed in 4.4, is in the [archive](docs/archive/v4.md#why-v4).

## How It Works

```mermaid
flowchart LR
    P["🎯 Plan"] --> B["🔨 Build"]
    B --> G["🛡️ Gate"]
    G --> S["🚀 Ship"]

    P -.- P1["/codex-brainstorm<br/>/feasibility-study<br/>/tech-spec"]
    B -.- B1["/feature-dev<br/>/bug-fix<br/>/codex-implement"]
    G -.- G1["/codex-review-fast<br/>/precommit<br/>/codex-test-review"]
    S -.- S1["/smart-commit<br/>/push-ci<br/>/create-pr<br/>/pr-review"]
```

Everything orbits one rule — the **terminal completion invariant**: work on a change may be declared complete only when every gate its change class requires has passed *after the last edit in that class*. Code edits require an independent review — Codex by default, or a validated contract-aware fallback reviewer when Codex is unavailable — then `/precommit`; `.md` docs require `/codex-review-doc`. When to run them, how to batch edits, and how deep to review are the model's calls — the invariant constrains the end state, not the choreography.

Hooks report **facts, not orders**: they print reminders and an `[AUTO_LOOP_STATE]` fact line (change class, per-plane verdict state) and the model owns the decision. What blocks comes from the tier (`fast` P0 · `standard` P0/P1 · `thorough` P0/P1/P2); findings below that line are logged and the loop proceeds rather than opening another round. If review rounds stop closing findings, the loop diagnoses itself and makes one bounded adjustment, and the listed cases go to you: see [Tiered Review](#feature-spotlight-tiered-review).

There is no enforcement mode: every review-layer hook is a reminder that exits 0. The reviewer's report is what establishes the verdict. The model then records code and document verdicts with `review-state.js note <plane> <pass|fail>`, using the plugin's own script; `/precommit` records its own result. Only a `pass` recorded for the current file contents clears the reminder: a `fail` leaves it on, and a later edit brings it back. A verdict never noted still stands — it just keeps its reminder alive — and the honest way to silence a reminder is to run the gate and note the outcome. The guards outside the review layer keep their teeth: pre-edit-guard still blocks sensitive-path edits (when `jq` is available; without it the guard does not fire), and the git-level guards remain hard where installed (commit-msg-guard via `/codex-setup init`, pre-push-gate opt-in).

A second reviewer is available via `/codex-review-branch --dual` and is off by default. See [docs/hooks.md](docs/hooks.md) for hook and dependency details.

<details>
<summary>Detailed: Review Loop Sequence Diagram</summary>

```mermaid
sequenceDiagram
    participant D as Developer
    participant C as Claude
    participant X as Codex exec
    participant H as Hooks

    D->>C: Edit code
    H->>H: Reminder state re-opens (digest changed)
    C->>X: Codex review (sandbox, researches repo itself)
    X-->>C: Findings + gate sentinel
    C->>C: note the verdict (review-state.js)
    C->>C: Gate on the tier's blocking severity

    alt Blocking findings
        C->>C: Fix them (sub-threshold: stays in the report)
        alt R-a threshold (3 replies; override 2–6) or R-b context overrun
            C->>X: Fresh first dispatch on a new thread (frozen baseline rides along)
            X-->>C: Fresh report
            C->>C: Reconcile old findings onto the fresh report, re-derive the gate
            C->>C: Record [THREAD_ROTATED] (old → new threadId)
        else Under threshold
            C->>X: codex exec resume <threadId>
            X-->>C: Re-verify
        end
        Note over C,X: Rotation keeps the frozen scope baseline; stall streaks and round caps continue unreset
    end

    C->>C: /precommit (auto)
    C-->>D: ✅ All gates passed

    Note over H: Stop: owed gates re-reminded — never blocked
```

</details>

## Workflow Tracks

| Workflow | Commands | Gate | State |
|----------|----------|------|-------|
| Feature | `/feature-dev` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | ✅/⛔ | Digest-bound reminder (noted verdicts) |
| Bug Fix | `/issue-analyze` → `/bug-fix` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | ✅/⛔ | Digest-bound reminder (noted verdicts) |
| Auto-Loop | Code edit → `/codex-review-fast` → `/precommit` | ✅/⛔ | Digest-bound reminder (noted verdicts) |
| Doc Review | `.md` edit → `/codex-review-doc` | ✅/⛔ | Digest-bound reminder (noted verdicts) |
| Planning | `/codex-brainstorm` → `/feasibility-study` → `/tech-spec` | — | — |
| Onboarding | `/project-setup` → `/repo-intake` | — | — |

<details>
<summary>Visual: Workflow Flowcharts</summary>

```mermaid
flowchart TD
    subgraph feat ["🔨 Feature Development"]
        F1["/feature-dev"] --> F2["Code + Tests"]
        F2 --> F3["/verify"]
        F3 --> FT["/codex-test-review"]
        FT --> F4["/codex-review-fast"]
        F4 --> F5["/precommit"]
        F5 --> F6["/update-docs"]
    end

    subgraph fix ["🐛 Bug Fix"]
        B1["/issue-analyze"] --> B2["/bug-fix"]
        B2 --> B3["Fix + Regression test"]
        B3 --> B4["/verify"]
        B4 --> BT["/codex-test-review"]
        BT --> B5["/codex-review-fast"]
        B5 --> B6["/precommit"]
    end

    subgraph docs ["📝 Docs Only"]
        D1["Edit .md"] --> D2["/codex-review-doc"]
        D2 --> D3["Done"]
    end

    subgraph plan ["🎯 Planning"]
        P1["/codex-brainstorm"] --> P2["/feasibility-study"]
        P2 --> P3["/tech-spec"]
        P3 --> P4["/codex-architect"]
        P4 --> P5["Implementation ready"]
    end

    subgraph ops ["⚙️ Operations"]
        O1["/project-setup"] --> O2["/repo-intake"]
        O2 --> O3["Develop"]
        O3 --> O4["/project-audit"]
        O3 --> O7["/best-practices"]
        O3 --> O5["/risk-assess"]
        O4 --> O6["/next-step --go"]
        O5 --> O6
        O7 --> O6
    end
```

</details>

## Cookbook

Real-world scenarios showing which skills to combine and in what order.

| Scenario | Flow | Docs |
|----------|------|------|
| First day in a repo | `/project-setup` → `/repo-intake` → `/next-step` | [→](docs/cookbook/first-day.md) |
| Implement a new feature | `/feature-dev` → `/verify` → `/codex-test-review` → `/codex-review-fast` → `/precommit` | [→](docs/cookbook/new-feature.md) |
| Resolve PR review comments | `/load-pr-review` → fix → `/codex-review-fast` → `/precommit` → `/push-ci` | [→](docs/cookbook/pr-review-comments.md) |
| Security pre-merge pass | `/codex-security` → `/dep-audit` → `/risk-assess` → `/pre-pr-audit` | [→](docs/cookbook/security-pre-merge.md) |
| **Showcase:** Validate direction | `/deep-research` → `/best-practices` → `/feasibility-study` → `/codex-brainstorm` | [→](docs/cookbook/validate-direction.md) |
| **Showcase:** Adversarial design | `/codex-brainstorm` (adversarial debate) → `/codex-architect` | [→](docs/cookbook/adversarial-design.md) |

[All 10 scenarios →](docs/cookbook/)

## Feature Spotlight: Tiered Review

One reviewer — Codex — runs everywhere by default. The **tier** decides how much rigour a change gets, and what a reviewer finding has to be before it re-opens the loop:

| Tier | Use for | Blocks on | Round cap |
|------|---------|-----------|-----------|
| `fast` | Docs, config, small low-risk edits | P0 | 6 |
| `standard` **(default)** | Ordinary features and bug fixes | P0, P1 | 15 |
| `thorough` | Security, data integrity, releases, public API | P0, P1, P2 | 30 |

The configured tier is a baseline, not a ceiling — the model escalates when the change warrants it, and security or data-integrity changes are always reviewed at `thorough` whatever is configured.

**80 is a passing grade.** Findings below the tier's blocking severity stay in the review report and the loop proceeds to `/precommit` — no fix pass or extra review round is owed. Taking a small one that is worth it is the model's call, and the edit is re-reviewed like any other. `/codex-review-branch` picks them up when the change is next reviewed at depth.

The round caps above are deliberately loose, because **a cap cannot tell a converging loop from a churning one** — it stops both at the same number. What tells them apart is the evidence: three consecutive review rounds that close no findings — the model names what is still open, `review-state.js loop` counts, normally many rounds before the cap — trigger the diagnosis below. The cap is left as the runaway backstop.

The caps are defaults; a project `## Max Rounds` (3–50) overrides them. The model diagnoses the cause and makes one bounded adjustment at each stall, at a one-time checkpoint in round 10, and at the first cap hit. **It hands over to you** at the fourth stall or the second cap hit on the same change, at any of these points for a security or data-integrity change, and when the cause is the architecture or an ambiguous requirement. Architecture-level changes, feature removal and your request to stop hand over at any time. Details: [`loop-diagnostics.md`](skills/codex-code-review/references/loop-diagnostics.md).

A second reviewer is available via `/codex-review-branch --dual` and is **off unless the flag is passed** — it runs a second review in parallel. That uses more tokens, and any extra time depends on the slower reviewer and on merging the findings. It is worth it for a release or a security review, not for a typical fix. Under `--dual`, findings are severity-normalized, deduplicated (file + issue key, ±5 line tolerance) and source-attributed.

Gate: `✅ Ready` or `⛔ Blocked` — behaviour-layer signals the model acts on; the verdict is noted into the reminder state.

## What's Included

<!-- BEGIN:WHATS-INCLUDED-COUNT -->
| Category | Count | Examples |
|----------|-------|---------|
| Skills | 103 public (103 bundled) | `/project-setup`, `/codex-review-fast`, `/verify`, `/smart-commit`, `/deep-research` |
| Agents | 16 | strict-reviewer, verify-app, coverage-analyst, architecture-designer |
| Hooks | 7 | pre-edit-guard, pre-bash-codex-launch-guard, auto-format, stop reminder, post-compact-auto-loop, post-skill-auto-loop, user-prompt-review-guard |
| Rules | 16 | auto-loop, auto-loop-project, codex-invocation, scope-discipline, security, testing, git-workflow, self-improvement, context-management |
| Scripts | 28 | precommit runner, verify runner, review-state CLI, dep audit, namespace hint, skill runner, commit-msg guard, pre-push gate, protected-branch resolver, build-codex-artifacts, resolve-feature (node entrypoint + shell shim + CLI), classify-docs, detect-scope, migration-audit, migrate-hook-lightweighting, security-redact, readme-catalog, check-doc-links, resolve-review-profile, instruction-budget, codex-exec adapter, jira entry, CI readback |
<!-- END:WHATS-INCLUDED-COUNT -->

### Minimal Context Footprint

The plugin-managed launch core of a rendered fresh install measures **49,922 characters / 591 lines** at 5.5.0, and `test/rules/residency-budget.test.js` holds it at ≤ 50,000 / 600 — [Why v5](#why-v5) describes what is in it. Path-scoped rules, contracts, skill bodies and agents load only when they are used.

To measure your own project — your `CLAUDE.md`, your overrides and the plugin's share together — run `/claude-health --scope budget`. It reproduces Claude Code's launch accounting (measured on 2.1.281) in characters; the limits it compares against are model-dependent estimates, not a live token count.

## Skill Reference

<!-- BEGIN:ESSENTIAL-SKILLS -->
| Skill | Use when |
|-------|----------|
| `/project-setup` | First-time project configuration |
| `/bug-fix` | Fixing bugs and resolving issues |
| `/feature-dev` | Implementing new features end-to-end |
| `/smart-commit` | Committing changes with smart grouping |
| `/push-ci` | Pushing code and monitoring CI |
| `/create-pr` | Creating GitHub pull requests, including stacked PR chains (--stack) |
| `/codex-review-fast` | Quick code review (diff only) |
| `/codex-review-doc` | Reviewing documentation changes |
| `/codex-security` | OWASP Top 10 security audit |
| `/verify` | Running full test verification chain |
| `/precommit` | Pre-commit quality gate (lint + build + test) |
| `/precommit-fast` | Quick pre-commit (lint + test, no build) |
| `/codex-brainstorm` | Adversarial brainstorming (debate until no new objections, or the round limit) |
| `/tech-spec` | Writing technical specifications |
| `/pr-review` | PR self-review before merge |
<!-- END:ESSENTIAL-SKILLS -->

<!-- BEGIN:FULL-CATALOG -->
<details>
<summary>All 103 public skills</summary>

### Development (37)

| Skill | Description |
|-------|-------------|
| `/agentctl-setup` | Install and set up the optional agentctl mod (task scope, refusal before execution, evidence that goes stale, model-f... |
| `/ask` | Context-aware Q&A with auto context gathering. |
| `/bug-fix` | Bug fix workflow. |
| `/bump-version` | Bump package and plugin version in sync. |
| `/code-explore` | Pure Claude code investigation. |
| `/code-investigate` | Dual-perspective code investigation. |
| `/codex-architect` | Codex architecture consulting. |
| `/codex-implement` | Implement features via Codex exec. |
| `/codex-setup` | Initialize sd0x-dev-flow infrastructure for Codex CLI and other non-Claude agents. |
| `/create-pr` | Create or update GitHub PR with gh CLI. |
| `/debug` | Interactive debugging workflow with hypothesis-driven probe loop. |
| `/deep-explore` | Multi-wave parallel code exploration orchestrator. |
| `/deploy-flow` | Run the release flow a project declares in rules/git-workflow-project.md § Deploy Workflow: its git merge steps, and ... |
| `/epic-merge` | Sequential squash-merge of stacked PR chains into an epic branch. |
| `/feature-dev` | Feature development workflow. |
| `/feature-verify` | Feature verification (READ-ONLY, P0-P5). |
| `/gh-stack` | Native stacked pull requests through the github/gh-stack extension. |
| `/git-investigate` | Git history investigation. |
| `/git-profile` | Git identity and GPG signing profile manager. |
| `/install-hooks` | Install plugin hooks into project .claude/ for persistent use without plugin loaded |
| `/install-rules` | Install plugin rules into project .claude/rules/ for persistent use without plugin loaded |
| `/install-scripts` | Install plugin runner scripts into project .claude/scripts/ for persistent use without plugin loaded |
| `/issue-analyze` | GitHub Issue and PR review thread deep analysis with Codex blind verdict. |
| `/jira` | Jira integration — view issues, generate branches, create tickets, transition status. |
| `/load-pr-review` | Load GitHub PR review comments into AI session — analyze, triage, plan. |
| `/merge-prep` | Pre-merge analysis and preparation. |
| `/next-step` | Change-aware next step advisor. |
| `/post-dev-test` | Post-development test completion. |
| `/pr-artifact` | List, preview and publish GitHub PR verification reports, walkthroughs, review summaries and visual diffs |
| `/pr-comment` | Post friendly review comments to a GitHub PR — prepare locally, preview, then submit as atomic review. |
| `/project-setup` | Project configuration initialization. |
| `/push-ci` | Push to remote and monitor CI. |
| `/remind` | Lightweight model correction with context-aware rule loading. |
| `/repo-intake` | Project initialization inventory (one-time). |
| `/smart-commit` | Smart batch commit. |
| `/smart-rebase` | Smart partial rebase for squash-merge repositories. |
| `/watch-ci` | Monitor GitHub Actions CI runs until completion. |

### Review (Codex exec) (15)

| Skill | Description | Loop Support |
|-------|-------------|--------------|
| `/codex-cli-review` | Code review via Codex CLI with full disk access. | - |
| `/codex-code-review` | Code review using Codex exec. | - |
| `/codex-explain` | Explain complex code via Codex exec. | - |
| `/codex-review` | Full second-opinion using Codex exec (with lint:fix + build). | `--continue <threadId>` |
| `/codex-review-branch` | Fully automated review of an entire feature branch using Codex exec | - |
| `/codex-review-doc` | Review documents using Codex exec. | `--continue <threadId>` |
| `/codex-review-fast` | Quick second-opinion using Codex exec (diff only, no tests). | `--continue <threadId>` |
| `/codex-security` | OWASP Top 10 security review using Codex exec. | `--continue <threadId>` |
| `/codex-test-gen` | Generate unit tests for specified functions using Codex exec | - |
| `/codex-test-review` | Review test case sufficiency using Codex exec, suggest additional edge cases. | `--continue <threadId>` |
| `/doc-review` | Document review via Codex exec. | - |
| `/plan-review` | Pre-ExitPlanMode adversarial plan review loop via Codex exec. | - |
| `/security-review` | Security review via Codex exec. | - |
| `/seek-verdict` | Independent second-opinion verification for any finding. | - |
| `/test-review` | Test coverage review via Codex exec. | - |

### Verification (13)

| Skill | Description |
|-------|-------------|
| `/best-practices` | Industry best practices conformance audit with mandatory adversarial debate. |
| `/check-coverage` | Comprehensive assessment of Unit / Integration / E2E three-layer test coverage, identify gaps and provide actionable ... |
| `/dep-audit` | Audit dependency security risks |
| `/dev-security-audit` | Comprehensive developer workstation security audit — scans for exposed credentials, compromised application data, per... |
| `/necessity-audit` | Necessity audit for over-designed spec elements. |
| `/pre-pr-audit` | Pre-PR confidence audit with 5-dimension scoring. |
| `/precommit` | Pre-commit checks — lint:fix -> build -> test |
| `/precommit-fast` | Quick pre-commit checks — lint:fix -> test |
| `/project-audit` | Project health audit with deterministic scoring. |
| `/risk-assess` | Uncommitted code risk assessment with breaking change detection, blast radius analysis, and scope metrics. |
| `/test-deep` | Context-aware test orchestration. |
| `/test-health` | Holistic test coverage measurement. |
| `/verify` | Verification loop — lint -> typecheck -> unit -> integration -> e2e |

### Planning (17)

| Skill | Description |
|-------|-------------|
| `/architecture` | Architecture design and documentation. |
| `/codex-brainstorm` | Adversarial brainstorming via Claude+Codex debate. |
| `/deep-analyze` | Deep-dive analysis of an initial proposal — research code implementation, produce an actionable roadmap and alternatives |
| `/deep-research` | Universal multi-source research orchestration. |
| `/feasibility-study` | Feasibility analysis from first principles. |
| `/fp-brief` | First-principles briefing from technical documents. |
| `/orchestrate` | Agent-driven workflow orchestration (v1 report-only). |
| `/post-dev-recap` | Post-development recap wrapper. |
| `/project-brief` | Convert a technical spec into a PM/CTO-readable executive summary. |
| `/recap-ask` | Interactive Q&A over an existing recap document. |
| `/recap-doc` | Post-development recap document generator. |
| `/req-analyze` | Requirements analysis — problem decomposition, stakeholder scan, requirement structuring. |
| `/request-tracking` | Request tracking knowledge base. |
| `/review-spec` | Review technical spec documents from completeness, feasibility, risk, and code consistency perspectives. |
| `/tech-brief` | Technical briefing for developer sharing. |
| `/tech-spec` | Tech spec generation and review. |
| `/ui-first-principles` | First-principles UI/IA reasoning: turns a `<scenario>` + API field set into JTBD analysis, principle-anchored field-p... |

### Documentation & Tooling (21)

| Skill | Description |
|-------|-------------|
| `/adr` | Write an Architecture Decision Record (ADR) for a feature — Context / Decision / Status / Consequences / Alternatives... |
| `/claude-health` | Claude Code config health check + plugin sync. |
| `/contract-decode` | EVM contract error and calldata decoder. |
| `/create-request` | Create, update, or scan per-task request tickets for progress tracking. |
| `/de-ai-flavor` | Remove AI artifacts from documents. |
| `/doc-refactor` | Refactor documents — simplify without losing information, visualize flows with sequenceDiagram. |
| `/generate-runner` | Generate a customized precommit runner for any ecosystem. |
| `/obsidian-cli` | Obsidian vault integration via official CLI. |
| `/op-session` | Initialize 1Password CLI session for Claude Code. |
| `/portfolio` | Portfolio system knowledge base. |
| `/pr-review` | PR self-review — review changes, produce checklist, update rules |
| `/pr-summary` | List open PRs, filter automation PRs, group by ticket ID, format as Markdown. |
| `/refactor` | Multi-target refactoring orchestrator. |
| `/runbook` | Generate/update feature release runbook |
| `/safe-remove` | Safely remove plugin assets (skill/agent/rule/script/hook) with dependency detection and reference cleanup. |
| `/sharingan` | Replicate knowledge from any source as sd0x-dev-flow skill definition. |
| `/simplify` | Wrap-up refactoring — simplify code, eliminate duplication, preserve behavior |
| `/skill-health-check` | Validate skill quality against routing, progressive loading, and verification criteria. |
| `/statusline-config` | Customize Claude Code statusline. |
| `/update-docs` | Research current code state then update corresponding docs, ensuring docs stay in sync with code. |
| `/zh-tw` | Rewrite the previous reply in Traditional Chinese |

</details>
<!-- END:FULL-CATALOG -->

## Rules & Hooks

16 rules + 7 hooks. The rules are tiered contracts: of the 13 plugin-managed rule files, `discretion.md` resolves every instruction in the other 12 to exactly one of Anchor / Default / Guidance, and the 3 user-owned override files resolve Anchor-first under their parent rules. Nine plugin rules load at launch and four when a matching file is read; the detailed procedures live in contracts read on demand ([Why v5](#why-v5), [docs/rules.md](docs/rules.md)). The hook set is 4 advisory reminder hooks plus an auto-formatter and two blocking guards. The reminder roles differ per hook: the Stop and post-compact hooks render owed-gate reminders from the digest-bound state (`review-state.js`), the prompt hook prints the `[AUTO_LOOP_STATE]` fact line, the post-skill hook prints a static gate-order line, and the post-compact hook also re-injects the git baseline; the review layer never blocks — pre-edit-guard still blocks sensitive-path edits (a security guard; it needs `jq` and does not fire without it), pre-bash-codex-launch-guard blocks a Codex dispatch launched with its progress redirected away from the task panel, and the hard gates live at the git level (commit-msg-guard, installed by `/codex-setup init`; pre-push-gate, opt-in).

**What the plugin runs and reaches.** Review skills shell out to the [Codex CLI](https://github.com/openai/codex), which sends each review prompt, and the repository files Codex reads in its read-only sandbox, to OpenAI under your own Codex configuration. Git and CI skills call `gh`, which reaches GitHub for pull requests, CI runs and the `gh stack` extension; a push runs only after your per-use approval, under Goal publish for a goal you set, or under Task publish once you chose Draft PR as where tasks end. `/deep-research` and other research skills fetch web pages. Hooks run the plugin's own shell and Node scripts locally, and the post-edit formatter runs `prettier` only when the project has it in `node_modules/.bin`, or has a Prettier config file and a `prettier` on `PATH` — no hook downloads anything.

**Usage-limit wrap-up.** When a Claude subscription reaches its usage limit mid-task, recent Claude Code versions can give Claude a small allowance to reach a stopping point. That helps a change end in a clean state; it does not close a gate. A review or `/precommit` still owed stays owed, and the Stop hook's reminder may not appear during the allowance, so read `review-state.js check` or the next `[AUTO_LOOP_STATE]` line before treating the work as done. This is host behaviour, documented here and not tested by this repository.

> **Customization**: Edit `auto-loop-project.md` to override auto-loop behavior per project. Plugin updates won't conflict — see [Rule Override Pattern](docs/features/rule-override-pattern/2-tech-spec.md).

For full rules, hooks, and environment variable reference, see [docs/rules.md](docs/rules.md) and [docs/hooks.md](docs/hooks.md).

## Customization

Run `/project-setup` to auto-detect and configure all placeholders, or manually edit `.claude/CLAUDE.md`:

| Placeholder | Description | Example |
|-------------|-------------|---------|
| `{PROJECT_NAME}` | Your project name | my-app |
| `{FRAMEWORK}` | Your framework | MidwayJS 3.x, NestJS, Express |
| `{CONFIG_FILE}` | Main config file | src/configuration.ts |
| `{BOOTSTRAP_FILE}` | Bootstrap entry | bootstrap.js, main.ts |
| `{DATABASE}` | Database | MongoDB, PostgreSQL |
| `{TEST_COMMAND}` | Test command | yarn test:unit |
| `{LINT_FIX_COMMAND}` | Lint auto-fix | yarn lint:fix |
| `{BUILD_COMMAND}` | Build command | yarn build |
| `{TYPECHECK_COMMAND}` | Type checking | yarn typecheck |

Overrides resolve **Anchor-first**: user-owned override files (`auto-loop-project.md`, `testing-project.md`, `git-workflow-project.md`) customize Default- and Guidance-tier behavior only — no project override can downgrade an entry in the Anchor Register, and an attempt is reported as a conflict rather than honoured.

## Showcase: Multi-Agent Research

Run `/deep-research` to orchestrate 2-3 parallel researcher agents across web sources, codebase, and community knowledge — with claim registry synthesis and conditional adversarial debate.

| Feature | Details |
|---------|---------|
| Agents | 2-3 parallel (web + code + community) |
| Synthesis | Claim registry with consensus detection |
| Validation | Conditional /codex-brainstorm debate |
| Scoring | 4-signal completeness model |

[Full documentation](docs/features/deep-research/)

## Optional: Agent Control Plane (`agentctl`)

Hand a task to Claude and step away; when you come back, three questions — `agentctl` answers them
inside one Claude Code session. It is a separate, opt-in plugin (`mods/agentctl/`): **installing
sd0x-dev-flow never installs it**. Run `/agentctl-setup` to install it, then type what you are doing —
`/agentctl add a login test` — and press Enter on the request it puts in your prompt box: Claude
drafts the scope, and Tab + Enter accepts it. `/feature-dev`, `/bug-fix` and `/refactor` offer the
same draft for each task.

| Question | What it does |
|---|---|
| Did it stay in scope? | Claude drafts the scope from the ticket (edit paths, checks, acceptance); the mod previews it and binds it only when **you** type `/agentctl accept`. A direct `git push`, `gh pr merge` or production write is **refused before it runs**, even with no task; so is an edit outside the accepted directories. Anything the mod cannot classify goes to Claude Code's own permission prompt or auto mode — it reads each tool call, not what a script runs inside |
| Is "tests pass" true? | A test run is recorded with a Git-derived fingerprint of the tree; a later change to a tracked or untracked file reads **stale** within 30 s, not "passed". Ignored files, submodule contents and the environment are outside the fingerprint |
| Where is it, do I step in? | A one-line band above the prompt, `/agentctl` for detail, `/agentctl handoff` for a hand-over built from records with no model call |

![agentctl in a Claude Code session: a git push refused before it runs, a test pass gone stale after an edit, and the band above the prompt](docs/assets/agentctl-preview.svg)

```mermaid
flowchart LR
    C([Claude]) -- "drafts a proposal" --> F["proposal file<br/>outside the worktree"]
    F --> V["preview + digest"]
    U([You]) -- "/agentctl accept" --> V
    V --> S[("$.store<br/>task · binding · session<br/>keyed per worktree")]
    C -- tool call --> P{"tool.call<br/>classify"}
    S --> P
    P -- forbidden --> R["refused, rule named"]
    P -- unclassified --> H
    P -- allowed --> E1["Git fingerprint<br/>before a check"]
    E1 --> H["host permission path<br/>tool.check · never weakens a deny"]
    H -- runs if permitted --> E2["Git fingerprint<br/>after"]
    E2 --> S
    S --> B["band · /agentctl · handoff"]
    G["review-state.js"] -. read only .-> B
    B --> U
```

| Cost | When | Size |
|---|---|---|
| `/agentctl-setup` listing | every session (name + description only) | ≈ 60 tokens |
| `/agentctl-setup` body | only when you or Claude invoke it; it runs on **Sonnet** (`model: sonnet`) for that turn | ≈ 2.2k tokens |
| In `/feature-dev`, `/bug-fix`, `/refactor` | the optional section, plus one `status` line per task | ≈ 180 tokens; the drafting reference (≈ 850) and a proposal preview only when the mod is installed and you say yes |
| A refusal | per refused call, as the tool result | ≈ 25 tokens |
| `/agentctl …` replies | only when you run them — Claude reads command output | ≈ 200–400 tokens typical; a hand-over is capped at 16,384 characters (UTF-16 code units); its token count depends on the language |
| The mod itself | never calls a model; the band, the proposal preview and the reopen hand-over are not sent to Claude | 0 |

It is a control and a display, **not a security boundary** — production stays protected by your
credentials. Design and tests: [docs/features/agent-control-plane-mod/](docs/features/agent-control-plane-mod/) ·
[mods/agentctl/README.md](mods/agentctl/README.md).

## Optional: Codex Dev Team

[Codex Dev Team](https://github.com/sd0xdev/codex-dev-team) is a separate, public Codex skill for running Claude Code sessions from one Codex conversation. Invoke it in Codex as `$codex-dev-team`. Codex manages the goal, the scope and acceptance against usage scenarios; Claude chooses the approach and uses this plugin to implement, test and review.

It is optional, and installing sd0x-dev-flow never installs it. If you use it, **every target project needs this harness**: install the Claude Code plugin there and run `/project-setup`. The skills-only `npx skills add` install is not enough.

## What This Harness Does

> [Harness engineering](https://martinfowler.com/articles/exploring-gen-ai/harness-engineering.html) is the discipline of engineering everything around the LLM — tool loops, context management, hooks, state machines, safety layers — as opposed to training the model itself. Mitchell Hashimoto coined the term in Feb 2026; [Anthropic engineering](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) and [Martin Fowler](https://martinfowler.com/articles/exploring-gen-ai/harness-engineering.html) have published on it; [arXiv 2603.05344](https://arxiv.org/html/2603.05344v1) formalizes it.

sd0x-dev-flow is a reference implementation. Each row below maps a canonical harness sub-problem to concrete code you can study:

| # | Harness sub-problem | sd0x-dev-flow implementation | Code evidence |
|---|---------------------|------------------------------|---------------|
| 1 | **Tool loop control** | Terminal completion invariant — every gate a change class requires must pass after the last edit; the model chooses when and how to run them | [`rules/auto-loop.md`](rules/auto-loop.md) + [`scripts/review-state.js`](scripts/review-state.js) |
| 2 | **Digest-bound reminder state** | Code and document verdicts are noted by the model (`review-state.js note <plane> <pass\|fail>`), the precommit result by its runner; all are bound to the tree digest — an edit re-opens its plane's reminder because the digest changed; gate sentinels (`✅ Ready` / `## Overall: ✅ PASS`) stay behaviour-layer signals | [`scripts/review-state.js`](scripts/review-state.js) + [`rules/auto-loop.md`](rules/auto-loop.md) (§ Gate Sentinels, § Enforcement) |
| 3 | **Context recovery across compaction** | Git baseline (branch + uncommitted files) and owed-gate reminders re-injected after SessionStart(compact) | [`hooks/post-compact-auto-loop.sh`](hooks/post-compact-auto-loop.sh) |
| 4 | **Lifecycle interceptors** | 5 hook event types dispatched to 7 scripts — 4 advisory reminder hooks, an auto-formatter, and two blocking guards (sensitive-path edits; a mis-launched Codex dispatch) (SessionStart additionally runs `scripts/namespace-hint.sh`): PreToolUse / PostToolUse / Stop / SessionStart / UserPromptSubmit | [`hooks/`](hooks/) (7 scripts) + [`hooks/hooks.json`](hooks/hooks.json) |
| 5 | **Tool permission pre-approval** | Skill frontmatter `allowed-tools` lists what runs without a prompt; it does not block other tools — e.g., `/ask` does not pre-approve Edit/Write | 95 of 103 public skills declare `allowed-tools` |
| 6 | **Defense-in-depth safety** | Git-level guards stay hard where they are installed — commit-msg-guard wherever `/codex-setup init` installed it (the Claude plugin plus `/project-setup` does not), pre-push-gate over `/dev/tty` when opted in; edit-time pre-edit-guard still blocks sensitive-path edits (a security guard, not workflow enforcement — it needs `jq`, and without it the guard does not fire); the Stop hook reminds — the layers that gate irreversible actions and secrets kept their teeth, the review layer became advisory by design | [`scripts/pre-push-gate.sh`](scripts/pre-push-gate.sh) + [`scripts/commit-msg-guard.sh`](scripts/commit-msg-guard.sh) + [`hooks/stop-guard.sh`](hooks/stop-guard.sh) |
| 7 | **Generator-evaluator split** | Codex reviews what Claude wrote, researching the repo independently — never handed a conclusion to confirm | [`rules/codex-invocation.md`](rules/codex-invocation.md) + [`rules/auto-loop.md`](rules/auto-loop.md) (Review Dispatch) |
| 8 | **Incremental progress tracking** | Evidence-based stall discipline: three review rounds that close no findings — the model names what is still open, `review-state.js loop` counts — trigger a structured classification plus one bounded adjustment. The per-tier round budget (default 6 / 15 / 30, overridable 3–50) is the runaway backstop and runs the same diagnosis on its first hit, with enumerated human exits | [`rules/auto-loop.md`](rules/auto-loop.md) (§ Stall Detection and Diagnosis; details in `skills/codex-code-review/references/loop-diagnostics.md`) |
| 9 | **Human-in-the-loop safety gates** | `AskUserQuestion` approval before every `/push-ci` push — required unless Goal publish or Task publish applies (a plain, non-protected push with its checks passing, for a goal you set under an adopted `goal_publish: draft` policy, or for a task whose endpoint you chose as Draft PR), and the whole credential where the opt-in `pre-push` hook is absent or does not prompt. Installed, the hook asks over `/dev/tty` in two cases: a protected branch, and a push that rewrites a ref other people may hold (the unshared attestation); a non-fast-forward push without a lease is refused before either | [`scripts/pre-push-gate.sh`](scripts/pre-push-gate.sh) + [`authorization-contract.md`](skills/push-ci/references/authorization-contract.md) |
| 10 | **Self-improvement loop** | Correction → record lesson → promote to rule after 3+ recurrences | [`rules/self-improvement.md`](rules/self-improvement.md) |
| 11 | **Instruction residency** | A measured launch core — the Anchor Register, gates, tiers and a contract index — with the detailed procedures in contracts read when their situation arises; a failed Read stops the governed action ([Why v5](#why-v5)) | [`residency-manifest.json`](docs/features/rules-residency/residency-manifest.json) + [`residency-budget.test.js`](test/rules/residency-budget.test.js) + [`CLAUDE.template.md`](CLAUDE.template.md) (§ Contract Triggers) |

Each row links to the code that implements it, which makes the repository useful as a study target, not just a tool.

## Architecture

Six layers, each owning one concern:

| Layer | Owns |
|-------|------|
| **Skills** | Capabilities loaded on demand — the verbs (`/feature-dev`, `/codex-review-fast`, …) |
| **Model** | The route: batching, timing, review depth escalation, Default-tier deviations |
| **Rules** | Tiered contracts (Anchor / Default / Guidance): a small core loaded every session, path-scoped rules on matching files, detailed procedures in contracts read on demand ([Why v5](#why-v5)) |
| **Hooks + state** | Reminders + `[AUTO_LOOP_STATE]` facts, digest-bound verdict notes, recovery across compaction |
| **Codex** | Independent review — researches the repo itself, never handed a conclusion |
| **Scripts + agents** | Deterministic checks (precommit, guards) and isolated subagents |

For advanced architecture details (agentic control stack, context architecture, control-loop failure modes, sandbox rules), see [docs/architecture.md](docs/architecture.md); `rules/auto-loop.md` and `rules/discretion.md` remain the source of truth.

## Contributing

PRs welcome. Please:

1. Follow existing naming conventions (kebab-case)
2. Include `When to Use` / `When NOT to Use` in skills
3. Add `disable-model-invocation: true` for dangerous operations
4. Test with Claude Code before submitting

## License

MIT

## Star History

<a href="https://www.star-history.com/?repos=sd0xdev%2Fsd0x-harness&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/image?repos=sd0xdev/sd0x-harness&type=date&legend=top-left" />
 </picture>
</a>
