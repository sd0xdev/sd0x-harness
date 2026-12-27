# Context Management Rule

The harness owns compaction. Never guess at capacity, and never let it decide what gets done.

## Prohibited Behaviors

❌ Claiming "context too long" or "running low on context" without first running `/context` — if `/context` is unavailable or errors, proceed with work; unavailability is not evidence of exhaustion
❌ Using context state to stop or defer work, or to propose a new session, before `/compact` was tried
❌ Using context state to skip an auto-loop obligation (review / precommit)

## Compact Preservation

A compact summary must carry forward: the pending task list and current progress, this session's architectural decisions, active review threadIds (for `--continue`), the uncommitted file list, the current plan file path, and any active `/orchestrate` run's run-id and `baseline_sha256` — stored nowhere on disk, so losing it makes the run unresumable (`/orchestrate` § Flags, the `--resume` row).

Never put secrets, tokens, or passwords in a compact summary (per @rules/security.md).

## Auto-Loop Precedence

Context state never overrides auto-loop. However full the context, attempt the review/precommit obligations before stopping. See @rules/auto-loop.md.
