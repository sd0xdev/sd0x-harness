# Self-Improvement Loop

When the user corrects a mistake **that can recur**, append a lesson to
`.claude/sd0x-dev-flow-lessons.md` (created on the first one, never inside `CLAUDE.md`). A one-off — a
typo, a path wrong just this once — is not a lesson.

## Lesson format

```markdown
### L<number> — <brief description>

- **Context**: What situation led to the mistake
- **Error pattern**: What was done (or not done) incorrectly
- **Correct approach**: What to do instead
- **Prevention**: The signal you would notice, or the check that would fail — not "be careful"
- **Source**: <date> — <topic summary, redacted>
```

## Redaction

Keep dates, file paths, function names, error types, topic summaries. Never record tokens, keys, passwords, internal URLs with credentials, personal data, or stack traces carrying secrets (per @rules/security.md).

## Management

At most 20 active lessons: merge duplicates first, then run `/codex-review-doc` on the log. A pattern seen
3+ times becomes a rule in `.claude/rules/`, and its lesson is marked promoted.
