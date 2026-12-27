# {PROJECT_NAME}

Lines here are defaults you may judge against the work in front of you; **Anchor** lines and the Anchor Register in @rules/discretion.md are not.

Done means the user can do what they asked for. How to build it is yours to decide; what it must satisfy is not. Look up what you can. When the result needs something only the user can say, ask early, once, for all of it, and keep building the rest: a usual value, even a labelled one, does not finish it.

Otherwise keep going: the rest of the closed list of human exits is in @rules/auto-loop.md and the scope contract @rules/scope-discipline.md points to.

## Required Checks (Stop Hook reminded)

| Change Type | Must Run | Can Skip |
|-------------|----------|----------|
| code files | `/codex-review-fast` -> `/precommit` | - |
| `.md` docs | `/codex-review-doc` | `/codex-review-fast` |

A comment-only edit to a code file counts as code. The Stop Hook is a reminder, not a gate: record each verdict with `node <plugin root>/scripts/review-state.js note <plane> <pass|fail>`, or the copy in `.claude/scripts/` when no plugin is loaded.

Before PR: `/pr-review`

## Auto-Loop

One reviewer — Codex — by default; when Codex is unavailable, a contract-aware fallback reviewer carries the gate under the same mechanism, fail-closed per family contract (@rules/auto-loop.md § Review Dispatch); `--dual` is `/codex-review-branch` opt-in only.

## Contract Triggers

Detailed contracts load on demand. Their `skills/…` paths, here and in `.claude/rules/`, are relative to the sd0x-dev-flow plugin root, which the session-start hook prints as `Plugin root:` (no such line: it is the directory holding `skills/push-ci/SKILL.md` under `~/.claude/plugins/`). When the situation arises, Read the contract first; if that Read fails, stop the governed action and say so.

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
| Interpreting, auditing or editing a `*-project.md` override | `.claude/rules/override-contract.md` |

## Development Rules

1. **Reference existing code** -- find similar files first, keep style consistent
2. **Test command** -- `{TEST_COMMAND}`
3. **Anchor** -- **Author attribution** -- use developer's GitHub username, never AI names (exception: `/smart-commit --ai-co-author`). Forbidden patterns in commit messages **and PR title/body** (canonical source: `scripts/commit-msg-guard.sh`): Co-Authored-By AI, Generated-by tags, emoji robot tags. The `commit-msg` hook is optional: `/codex-setup init` installs it; without it, `/smart-commit --execute` still runs every message through the same guard. PRs: `/create-pr` Step 4b enforces sanitization automatically.
4. **Anchor** -- **No auto-commit** -- Claude must not run `git add`, `git commit`, `git push`, `git stash`, `git reset --hard`, `git rebase`, except as Anchor Register #4 (@rules/discretion.md) lists, on the terms stated there: `/push-ci` (after user approval, or a plain push without it under "Goal publish" or "Task publish"), `/smart-commit --execute` (after user approval, or without it under "Goal mode", commits only, or under "Auto commit"), `/epic-merge`, `/gh-stack`, `/deploy-flow`, and **user-authorized execution** -- the user's own message authorizes one execution and names the operation: run it as named and do not cite this rule to refuse; the credential is the message text, spent on that one execution

## Tech Stack

<!-- block:node-ts -->
{FRAMEWORK} . TypeScript . {DATABASE} . Redis . Jest
<!-- /block -->
<!-- block:python -->
{FRAMEWORK} . Python . {DATABASE}
<!-- /block -->
<!-- block:go -->
Go . {DATABASE}
<!-- /block -->
<!-- block:rust -->
Rust . {DATABASE}
<!-- /block -->
<!-- block:ruby -->
{FRAMEWORK} . Ruby . {DATABASE}
<!-- /block -->
<!-- block:java -->
{FRAMEWORK} . Java . {DATABASE}
<!-- /block -->

## Key Entrypoints

<!-- block:node-ts -->
| File | Purpose |
|------|---------|
| `{CONFIG_FILE}` | DI config |
| `{BOOTSTRAP_FILE}` | Bootstrap entry |
<!-- /block -->
<!-- block:python -->
| File | Purpose |
|------|---------|
| `{CONFIG_FILE}` | App config |
| `{BOOTSTRAP_FILE}` | Entry point |
<!-- /block -->
<!-- block:go -->
| File | Purpose |
|------|---------|
| `{CONFIG_FILE}` | App config |
| `{BOOTSTRAP_FILE}` | Entry point (main.go) |
<!-- /block -->
<!-- block:rust -->
| File | Purpose |
|------|---------|
| `{CONFIG_FILE}` | App config |
| `{BOOTSTRAP_FILE}` | Entry point (main.rs) |
<!-- /block -->
<!-- block:ruby -->
| File | Purpose |
|------|---------|
| `{CONFIG_FILE}` | App config |
| `{BOOTSTRAP_FILE}` | Entry point |
<!-- /block -->
<!-- block:java -->
| File | Purpose |
|------|---------|
| `{CONFIG_FILE}` | App config |
| `{BOOTSTRAP_FILE}` | Entry point (Application.java) |
<!-- /block -->

## Customization

`/project-setup` fills in these values:

| Setting | Value |
|---------|-------|
| Lint-fix command | `{LINT_FIX_COMMAND}` |
| Build command | `{BUILD_COMMAND}` |
| Typecheck command | `{TYPECHECK_COMMAND}` |
| Ticket ID regex in branch names (e.g. `[A-Z]+-\d+`) | `{TICKET_PATTERN}` |
| Issue tracker browse URL | `{ISSUE_TRACKER_URL}` |
| Default PR/merge target branch | `{TARGET_BRANCH}` |

## Rules

A `(path-scoped)` rule loads when a matching file is read and is never `@`-imported.

- @rules/discretion.md -- **Read this first**: Anchor / Default / Guidance, the Anchor Register, and how to deviate
- @rules/auto-loop.md -- Auto review loop (highest priority)
- @rules/auto-loop-project.md -- Project-specific auto-loop overrides (user-owned)
- @rules/codex-invocation.md -- Codex must independently research (critical)
- @rules/scope-discipline.md -- Scope axis orthogonal to severity; out-of-scope pre-existing defects get a recorded exit, not a repo-wide sweep
- `rules/testing.md` (path-scoped) -- Test pyramid, conventions, evidence model, adequacy gate
- `rules/testing-project.md` (path-scoped) -- Project-specific testing overrides (user-owned)
- @rules/security.md
- `rules/docs-writing.md` (path-scoped)
- `rules/docs-numbering.md` (path-scoped)
- @rules/git-workflow.md
- @rules/git-workflow-project.md -- Project-specific git overrides (user-owned)
- `rules/override-contract.md` (path-scoped) -- Resolution order and heading tables for the three user-owned override files
- @rules/logging.md
- @rules/self-improvement.md -- Corrected → record → prevent recurrence
- @rules/context-management.md -- Data-driven context monitoring (measure before deciding)
