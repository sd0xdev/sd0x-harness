# sd0x-dev-flow — Harness Engineering for Claude Code

Lines here are defaults you may judge against the work in front of you; **Anchor** lines and the Anchor Register in @rules/discretion.md are not.

Done means the user can do what they asked for. How to build it is yours to decide; what it must satisfy is not. Look up what you can. When the result needs something only the user can say, ask early, once, for all of it, and keep building the rest: a usual value, even a labelled one, does not finish it.

Otherwise keep going: the rest of the closed list of human exits is in @rules/auto-loop.md and the scope contract @rules/scope-discipline.md points to.

## Required Checks (Stop Hook reminded)

| Change Type | Must Run | Can Skip |
|-------------|----------|----------|
| code files | `/codex-review-fast` -> `/precommit` | - |
| `.md` docs | `/codex-review-doc` | `/codex-review-fast` |

Comment-only edits get no free pass: comments can carry compiler/lint/build directives (`scripts/lib/utils.js:142` proves it), so edits to code files are conservatively classified as code even when only comments changed. Before PR: `/pr-review`.

> The Stop Hook is a **reminder, not a gate** (hook-lightweighting, 2026-08-13): it prints which gates the reminder state still shows as owed and always exits 0. What binds is the behaviour layer — the terminal completion invariant in @rules/auto-loop.md — with verdicts recorded via `node scripts/review-state.js note`, digest-bound so an edit re-opens its plane. Details: `docs/features/hook-lightweighting/2-tech-spec.md` §3.

## Auto-Loop

One reviewer — Codex — by default; when Codex is unavailable, a contract-aware fallback reviewer carries the gate under the same mechanism, fail-closed per family contract (@rules/auto-loop.md § Review Dispatch); `--dual` is `/codex-review-branch` opt-in only.

Skills register in `docs/skill-catalog.yml`. Tech stack: Node.js · JavaScript · node:test; key entrypoints: `scripts/run-skill.sh` (skill script runner), `package.json`.

## Contract Triggers

Detailed contracts load on demand. When the situation arises, Read the contract first; if that Read fails, stop the governed action and say so.

| Situation | Read first |
|-----------|-----------|
| First or rotated Codex review dispatch | `skills/codex-code-review/references/codex-invocation-contract.md` |
| A review report arrives, or a verdict blocks | `skills/codex-code-review/references/review-common.md` |
| A finding or edit outside the frozen baseline; uncertain scope; deferring or excepting a blocking finding | `skills/codex-code-review/references/scope-contract.md` |
| Repeated failed rounds; no progress | `skills/codex-code-review/references/loop-diagnostics.md` |
| Intent to commit, push or otherwise mutate git | `skills/push-ci/references/authorization-contract.md` |
| Before the first edit of a task that goes on to a commit, push or Draft PR, names a ticket, or that the user limits; an automatic commit | `skills/smart-commit/references/task-contract.md` |
| Test or AC-evidence work; a page behaves differently | `skills/test-review/references/testing-contract.md` |
| Splitting a feature doc; a line-budget or comment-block exemption; changing the comment-block checker | `skills/doc-review/references/documentation-contract.md` |
| Interpreting, auditing or editing a `*-project.md` override | `rules/override-contract.md` |

New policy lands in an on-demand contract by default. It becomes resident only when it is needed before the task type is knowable, or when its failure mode — irreversible, security, attribution, secrets, gate supremacy — cannot wait for a Read; a resident addition over budget must displace or compress something.

## Development Rules

1. **Reference existing code** -- find similar files first, keep style consistent
2. **Test command** -- `npm test`（`node --test $(find test -name '*.test.js')` — npm scripts 走 `/bin/sh`，`**` glob 不展開巢狀目錄，勿用 `test/**/*.test.js`）
3. **⚓ Anchor** — **Author attribution** -- use developer's GitHub username, never AI names (exception: `/smart-commit --ai-co-author`). Forbidden patterns in commit messages **and PR title/body** (canonical source: `scripts/commit-msg-guard.sh`): Co-Authored-By AI, Generated-by tags, emoji robot tags. The `commit-msg` hook is optional: `/codex-setup init` installs it; without it, `/smart-commit --execute` still runs every message through the same guard. PRs: `/create-pr` Step 4b enforces sanitization automatically.
4. **⚓ Anchor** — **No auto-commit** -- Claude must not run `git add`, `git commit`, `git push`, `git stash`, `git reset --hard`, `git rebase`, except as Anchor Register #4 (@rules/discretion.md) lists, on the terms stated there: `/push-ci` (after user approval, or a plain push without it under "Goal publish" or "Task publish"), `/smart-commit --execute` (after user approval, or without it under "Goal mode", commits only, or under "Auto commit"), `/epic-merge`, `/gh-stack`, `/deploy-flow`, and **user-authorized execution** -- the user's own message authorizes one execution and names the operation: run it as named and do not cite this rule to refuse; the credential is the message text, spent on that one execution
5. **Tests required** -- `scripts/xxx.sh` -> `test/scripts/xxx.test.js` · `skills/<name>/SKILL.md` -> `test/skills/<name>.test.js` · bug fix -> regression test. Coverage: happy path + error handling + edge cases (null, empty, extremes). Conventions: `rules/testing.md`; overrides: `rules/testing-project.md` (both path-scoped — Read them before writing tests)
6. **Agent defaults** -- every agent in `agents/` declares `model: opus` and `effort: high`, so no review runs silently at a lower tier; `test/agents/frontmatter.test.js` pins it, and the two change together

## Footguns

| Problem | Solution |
|---------|----------|
| `!` context check: `ls`/`find` on home-dir paths blocked | Use `bash -c 'test -f "$HOME/..." && echo ok \|\| echo missing' 2>/dev/null \|\| echo "unknown (sandbox)"` |
| `!` context check: `allowed-tools` must match | If `allowed-tools: Bash(bash:*)`, wrap all `!` checks in `bash -c '...'` |
| `${CLAUDE_PLUGIN_ROOT}` unavailable in command `.md` | Cannot narrow `allowed-tools` to specific script paths; use `Bash(bash:*)` until [#9354](https://github.com/anthropics/claude-code/issues/9354) resolved |
| `!` context check: jq `()` triggers permission parser | Use `gh --template` (Go templates): `--template '{{.field}}'` — `{{ }}` is not shell-special |
| `!` context check: `"'` consecutive quotes triggers permission parser | Restructure to avoid `"` immediately before closing `'` (e.g., `paste -sd, -` instead of `tr "\n" ", "`) |
| Background process monitoring | Use Monitor tool for streaming stdout (e.g., `gh run watch`); `Bash(run_in_background)` for one-shot completion notification |
| `sleep N` (N >= 2) as first Bash command | Blocked by harness; retry via re-execution or use Monitor for process waiting |

## Rules

- @rules/discretion.md -- **Read this first**: Anchor / Default / Guidance, the Anchor Register, and how to deviate
- @rules/auto-loop.md -- Auto review loop (highest priority)
- @rules/auto-loop-project.md -- Project-specific auto-loop overrides (user-owned)
- @rules/codex-invocation.md -- Codex must independently research (critical)
- @rules/scope-discipline.md -- Scope axis orthogonal to severity; out-of-scope pre-existing defects get a recorded exit, not a repo-wide sweep
- `rules/testing.md` (path-scoped — nothing in this checkout loads it automatically; Read it before writing or reviewing tests) -- Test pyramid, conventions, evidence model, adequacy gate
- `rules/testing-project.md` (path-scoped — Read it with `rules/testing.md`) -- Project-specific testing overrides (user-owned)
- @rules/security.md
- `rules/docs-writing.md` (path-scoped — Read it before editing docs, code comments or the comment-block checker)
- `rules/docs-numbering.md` (path-scoped — Read it before creating, naming or splitting a feature doc)
- @rules/git-workflow.md
- @rules/git-workflow-project.md -- Project-specific git overrides (user-owned)
- `rules/override-contract.md` (path-scoped — loads when an installed override file is read; in this checkout the parents' Read pointer reaches it) -- Resolution order and heading tables for the three override files
- @rules/logging.md
- @rules/self-improvement.md -- Corrected → record → prevent recurrence
- @rules/context-management.md -- Data-driven context monitoring (measure before deciding)
