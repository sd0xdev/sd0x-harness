---
name: feature-dev
description: "Feature development workflow. Use when: implementing features, writing code, running dev loop. Not for: understanding code (use code-explore), reviewing code (use codex-code-review). Output: implemented feature + tests + review gate."
allowed-tools: Read, Grep, Glob, Edit, Write, Bash, Skill, AskUserQuestion
---

# Feature Development Skill

## Trigger

- Keywords: develop feature, implement, write code, verify, precommit, refactor, simplify

## When NOT to Use

- Just want to understand code (use Explore)
- Review code only (use codex-code-review)
- Review documents only (use doc-review)
- Pure test-only tasks without feature changes (use `/codex-test-review` directly)

## Prohibited Actions

```
❌ git add | git commit | git push — per @rules/git-workflow.md
```

This skill implements features but does **not** commit. Once its gates pass, an ordinary task is done. When the user asked for a commit, a push or a Draft PR, named a ticket or limited the task, or `review-state.js delivery --format=fact` (the plugin's own `scripts/` copy) shows `commit` or `draft-pr` as `delivery=` or `repo=`, Read `@skills/smart-commit/references/task-contract.md` before the first edit and go on to the endpoint `delivery=` then gives for this request, never past a running task's limit: the commit and any publish run through `/smart-commit --execute`, `/push-ci` and `/create-pr`, never from here.

<budget:token_budget>200000</budget:token_budget>

## Workflow

```
Requirements → Design → Implement → Test + Review → Precommit Gate → Doc Sync
                │          │            │                  │               │
                ▼          ▼            ▼                  ▼               ▼
           /codex-     /codex-    /verify              /precommit  /update-docs
           architect   implement  /codex-test-review   (or /precommit)  /create-request --update
                                  /codex-review-fast
```

**Load the intent first**: identify the feature this work belongs to (from the task, the
spec/requirements being followed, or the paths being changed) and read
`docs/features/<key>/intent-<key>.md` if it exists — it overrides your default approach. Work
that contradicts one of its `INV-*` invariants or Non-goals stops and asks the user (cite the
line; amending intent is their re-decision). No identifiable feature → nothing to load; proceed.

**Design before code**: for a non-trivial change, briefly consider who owns each responsibility,
the simplest shape that fits the existing code, and why — and say what you chose when the choice
is non-obvious. Principles (clear names, small cohesive functions, dependency direction,
composition where it reduces coupling) are questions, not quotas: never add an abstraction to
demonstrate design. `/codex-architect` is for genuinely hard trade-offs (cross-module boundaries,
new public APIs, durable abstractions), not every feature.

**A fact is not a decision.** What the receiving side already fixed — a format another system reads, a rule
the business follows — is found or asked for, never designed or defaulted below.

**Hard decisions: when to decide.** Only for a decision that is genuinely hard — a trivial feature
skips this paragraph and records nothing. Weigh two things: the **cost of changing course** later
(who depends on the choice, and what a reversal would break) and the **value of waiting** (what
evidence would arrive, when, and what the delay costs). State the outcome where the design is
already being stated — the reply, or the feature's tech spec when it has one; no separate decision
log.

| Decision | Timing |
|----------|--------|
| Costly to reverse — an external contract others build on: public API, wire or file format, event schema, CLI flags | Address it **early**, before building on it. This is where `/codex-architect` belongs |
| Cheap to reverse — a private choice behind an interface, such as the storage layout of data only this module reads | **Defer when feasible**: take the simplest shape that keeps the switch cheap, and name the **signal** that would settle it (a measurement, a usage count, a failing test). Decide when that signal arrives |
| Cannot wait — the work is blocked without it | Decide now with the simplest reversible shape, and still name the signal that would reopen it |

## agentctl (optional)

At the start, run `node "${CLAUDE_PLUGIN_ROOT}/skills/agentctl-setup/scripts/agentctl-setup.js" status`
once. Only when `state` is `installed/enabled`, offer to draft a task proposal from the ticket per
`@skills/agentctl-setup/references/workflow-integration.md` — the user accepts it with
`/agentctl accept`; any other state, say nothing about agentctl and continue. It is never a gate:
every review and precommit obligation in this skill is unchanged, and its evidence is context
beside a verdict, never the verdict.

## Tests

`/verify` runs them. A code change also needs `/codex-test-review` to find them sufficient. When the code
changes after they passed, run both again before `/precommit`. `/codex-test-gen` and `/post-dev-test` can fill a gap. New or changed
logic has a unit test, a bug fix a regression test, a new API endpoint an integration test, a cross-service
change an E2E test, and a page that behaves differently the kept test in
`@skills/test-review/references/testing-contract.md` § Behaviour people see on a page. Conventions:
`@rules/testing.md`; the project's directories and runner: `@rules/testing-project.md`.

## Output

- Implemented feature code + tests
- Test adequacy gate: ✅ Tests sufficient
- Review gate: ✅ Ready
- Precommit results: ✅ All Pass

## Verification Checklist

- [ ] All tests pass (`/verify`)
- [ ] Test adequacy reviewed (`/codex-test-review`)
- [ ] Code review passed (`/codex-review-fast` ✅ Ready)
- [ ] Precommit passed (`/precommit` ✅ All Pass), then the Adequacy Gate where a request doc maps
- [ ] No `git add/commit/push` run by this skill itself; the task continued to its delivery endpoint

## Doc Sync (after precommit Pass)

Only when change maps to a feature under `docs/features/`. `/update-docs` finds the target.

```
precommit Pass
  → /codex-test-review --ac-trace <request-path>   (Adequacy Gate; only when a request doc with acceptance criteria maps to the change)
  → Locate feature docs (see /update-docs)
  → /update-docs docs/features/<feature>/4-implementation.md (current-authority doc; a design record gets a dated note)
  → /create-request --update docs/features/<feature>/requests/<date>-<title>.md   (record: status + outcome only)
  → /codex-review-doc            (ONE review plan for every doc touched above, one dispatch per batch)
  → Safety valve: new code diff? → back to review loop (see /update-docs)
```

**Sync the current-authority doc; append to the record.** A current-authority doc states what is true now, so
code landing makes it stale and it is rewritten. A record states what was decided or done at a point in time —
it is updated with status, outcome or a dated note, never rewritten to match
today's code, because rewriting it destroys the record. `scripts/lib/doc-metadata.js` decides which a
file is (by default `4-implementation.md` is current and a tech spec, ticket, review log or ADR is a record; the file's own declaration wins); `/codex-review-doc` reviews each under the profile that classification earns.

## Examples

```
Input: Implement a fee calculation method
Action: /codex-architect → /codex-implement → /verify → /codex-test-review → /codex-review-fast → /precommit
```

```
Input: Add an export endpoint; unsure about the response schema and about how to store export jobs
Action: Response schema is an external contract → settle it first (/codex-architect). Job storage is
        private and reversible → start with the simplest table behind the repository interface, revisit
        when queue depth stays above 10,000 jobs for a day. Then implement → /verify → ... → /precommit
```
