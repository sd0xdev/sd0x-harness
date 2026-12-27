---
name: bug-fix
description: "Bug fix workflow. Use when: fixing bugs, resolving issues, regression fixes. Not for: new features (use feature-dev), understanding code (use code-explore). Output: fix + regression test + review gate."
allowed-tools: Read, Grep, Glob, Edit, Write, Bash, AskUserQuestion, Skill
---

# Bug Fix Skill

## Trigger

- Keywords: bug, issue, fix, error, broken, failing

## When NOT to Use

- New feature development (use feature-dev)
- Just want to understand code (use code-explore)
- Pure test-only tasks without feature changes (use `/codex-test-review` directly)

## Prohibited Actions

```
❌ git add | git commit | git push — per @rules/git-workflow.md
```

**Before the first edit**, Read `@skills/smart-commit/references/task-contract.md` and follow § Start sequence and § Questions. This skill fixes bugs but does **not** commit; once its gates pass, the task goes on to its endpoint by itself (§ Delivery there): the commit and any publish run through `/smart-commit --execute`, `/push-ci` and `/create-pr`, never from here. When `review-state.js offer --format=json` returns `offer: true`, work that ends uncommitted is offered in the report's last line (`rules/git-workflow.md` § Proactive Offer), not in a question that waits; never print a command for the user to copy.

## Workflow

```
Investigate → Locate → Fix → Test + Review → Precommit Gate
  │             │       │         │                │
  ▼             ▼       ▼         ▼                ▼
gh issue      Grep    Edit     /verify          /precommit
/git-investigate  Read  tests  /codex-test-review
                               /codex-review-fast
```

## agentctl (optional)

At the start, run `node "${CLAUDE_PLUGIN_ROOT}/skills/agentctl-setup/scripts/agentctl-setup.js" status`
once. Only when `state` is `installed/enabled`, offer to draft a task proposal from the ticket per
`@skills/agentctl-setup/references/workflow-integration.md` — the user accepts it with
`/agentctl accept`; any other state, say nothing about agentctl and continue. It is never a gate:
every review and precommit obligation in this skill is unchanged, and its evidence is context
beside a verdict, never the verdict.

## Phase 1: Investigation

Before fixing: if the bug maps to a feature under `docs/features/`, read
`docs/features/<key>/intent-<key>.md` when it exists — a fix that contradicts one of its `INV-*`
invariants or Non-goals stops and asks the user (cite the line). No identifiable feature →
nothing to load; proceed.

| Source | Action |
|--------|--------|
| GitHub Issue | `gh issue view <number>` |
| Error message | `Grep("error message")` |
| Code history | `/git-investigate` |

**Output root cause analysis**:

- Problem location: `src/<module>/<file>:<line>`
- Root cause: <specific cause>
- Impact scope: <which features are affected>

## Phase 2: Fix

| Principle | Description |
|-----------|-------------|
| Minimal changes | Only modify what is necessary |
| No new issues | Confirm changes don't affect other features |
| Design preserved | Choose the smallest root-cause fix that keeps current responsibilities. If the fix moves a boundary or adds an abstraction, say which shape you chose and why — "direct fix; existing design retained" is the expected common answer |

## Phase 3: Add Regression Test ⚠️

Follow `@rules/testing.md` for conventions (AAA, naming, evidence model).
Follow `@rules/testing-project.md` for project-specific overrides.

**Bug fixes must have tests at the corresponding level:**

| Bug Type | Required | Recommended |
|----------|----------|-------------|
| Logic error | Unit | - |
| Service issue | Unit | Integration |
| API issue | Integration | E2E |
| Cross-service/data flow | Integration | E2E |
| User flow, or what a page does | E2E: a kept test that drives the page, with the tools the project has (`@skills/test-review/references/testing-contract.md` § Behaviour people see on a page) | - |

## Phase 4: Verify + Review

### Step 1: Run tests

```
/verify → all tests pass?
  Yes → Step 2
  No → fix failures → re-run /verify
```

### Step 2: Test adequacy review (mandatory for code changes)

```
/codex-test-review → ✅ Tests sufficient?
  Yes → Step 3
  No → close gaps (Step 2a) → /codex-test-review --continue <threadId>
```

### Step 2a: Gap closure

| Gap Type | Remediation |
|----------|-------------|
| Unit test missing | `/codex-test-gen` → write tests → `/verify` |
| Integration/E2E missing | `/post-dev-test` → write tests → `/verify` |

### Step 3: Code review (auto-loop)

```
/codex-review-fast → ✅ Ready?
  Yes → Precommit Gate
  No → fix issues → re-run /codex-review-fast (auto-loop)
```

### Freshness rule

If code changes after the latest `✅ Tests sufficient` gate (e.g., fixes from code review), rerun `/verify` then `/codex-test-review --continue <threadId>` before proceeding to precommit gate.

## Review Loop

**MUST re-review after fix until PASS** (per @rules/auto-loop.md)

```
Fix → Review → Issues found → Fix again → ... → ✅ Pass → Next step
```

## Evidence hand-off (optional)

When the user wants the fix's proof beside the PR, write the entries to a file and pass it to `/pr-artifact` (`collect --extra <file>`):

```json
[{ "source": "bug-fix", "claim": "Regression reproduced", "result": "Fails before the fix, passes after", "ref": "test/cache.test.js" }]
```

Report only what was observed — a baseline that was never run is "unknown". A verification report shows the source skill, claim, result and repository-relative reference; a walkthrough shows the source skill, claim and result. Raw logs and transcripts never travel.

## Doc Sync

Doc Sync is governed by `@rules/auto-loop.md` (behavior-layer rule). After precommit pass, triggers conditionally when changes map to `docs/features/`.

## Output

```markdown
## Bug Fix Report
- **Root cause**: <analysis>
- **Fix**: <description of changes>
- **Regression test**: <test result>
- **Gate**: ✅ Fixed / ⛔ Needs further investigation
```

**Failure path diagram** — when the failure crosses two or more components or steps, add one Mermaid
`flowchart` (or `sequenceDiagram`) under **Root cause**: trigger → faulty step → symptom, with the
fix marked where it cuts the path. Draw only steps the investigation read or reproduced. Omit it for
a fault inside one function — the Root cause line already says it. Rules:
`@skills/create-pr/references/mermaid-diagrams.md` §§ 1–4.

Example — a config error that used to surface as a misleading timeout, three files apart. The
sentence states the cut; solid edges are the path before the fix, the dotted edge is where the fix
stops it:

> `loadConfig` swallowed the parse error and returned an empty object, so the server started on a
> random port and health checks timed out; it now throws `ConfigError` and startup exits at once.

```mermaid
flowchart LR
  n1["config.json with a trailing comma"] --> n2["config/load.js loadConfig"]
  n2 -->|"before: catch returns empty object"| n3["server.js listen(cfg.port)"]
  n3 --> n4["random port bound"]
  n4 --> n5["symptom: health check timeout"]
  n2 -.->|"after fix: throws ConfigError"| n6["startup exits 1 naming the file"]
```

Had the fault and its symptom both stayed inside `loadConfig` — say, it threw the wrong error type
for a missing file — there would be no diagram, only the Root cause line.

## Verification Checklist

- [ ] Root cause identified and documented
- [ ] Regression test written at appropriate level
- [ ] All tests pass (`/verify`)
- [ ] Test adequacy reviewed (`/codex-test-review`)
- [ ] Code review passed (`/codex-review-fast` ✅ Ready)
- [ ] Precommit passed (`/precommit` ✅ All Pass)
- [ ] No `git add/commit/push` executed

## Examples

```
Input: Fix issue #123 - calculation error
Action: gh issue view → locate → fix → write Unit Test → /verify → /codex-test-review → /codex-review-fast → /precommit
```

```
Input: API returning 500 error
Action: Grep error → read code → fix → write Integration Test → /verify → /codex-test-review → /codex-review-fast → /precommit
```
