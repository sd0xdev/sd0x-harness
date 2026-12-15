# Code Investigate Output Template

## Report Structure

```
┌────────────────────────────────────────┐
│ 1. Investigation Question              │
├────────────────────────────────────────┤
│ 2. Claude Perspective                  │
│    - Related files                     │
│    - Core logic                        │
│    - Data flow                         │
├────────────────────────────────────────┤
│ 3. Codex Perspective                   │
│    - Related files (independently found)│
│    - Core logic                        │
│    - Data flow                         │
├────────────────────────────────────────┤
│ 4. Consolidated Conclusion             │
│    - Agreement points                  │
│    - Divergence points (table)         │
│    - Final conclusion                  │
│    - Possible gaps                     │
└────────────────────────────────────────┘
```

## Standard Report Format

```markdown
# Code Investigation Report: [Topic]

## Investigation Question

[User's original question]

---

## Claude Perspective

### Related Files

| File                  | Purpose              |
| --------------------- | -------------------- |
| `src/service/xxx.ts`  | Main processing logic|
| `src/provider/yyy.ts` | External data source |

### Core Logic

[Claude's understanding, with key code snippets]

### Data Flow

[Claude's analysis: input -> processing -> output. When the flow crosses three or more files or
steps, show it as one Mermaid `sequenceDiagram` or `flowchart` drawn only from what this side read —
unless both flows are proven the same, then point to the shared diagram under Agreement Points.]

---

## Codex Perspective

### Related Files

| File                 | Purpose              | Note                  |
| -------------------- | -------------------- | --------------------- |
| `src/service/xxx.ts` | Main processing logic| Same as Claude        |
| `src/util/zzz.ts`   | Utility functions    | Not found by Claude   |

### Core Logic

[Codex's understanding]

### Data Flow

[Codex's analysis — same diagram rule, drawn from Codex's own findings, never redrawn from Claude's.
When the two flows are proven the same, this subsection keeps its prose and citations and points
to the shared diagram under Agreement Points instead of repeating it.]

---

## Consolidated Conclusion

### Agreement Points

- [Finding both sides agree on 1]
- [Finding both sides agree on 2]
- [Shared data flow — only when proven the same: the one diagram, then
  `Claude: <file:line, ...> · Codex: <file:line, ...>` so each side's evidence stays its own]

### Divergence Points

| Topic      | Claude            | Codex             |
| ---------- | ----------------- | ----------------- |
| [Topic 1]  | [Claude's view]   | [Codex's view]    |

### Final Conclusion

[Complete understanding after integration]

### Possible Gaps

- [Found by Codex but missed by Claude]
- [Aspects needing further investigation]
```

## Report Writing Principles

| Principle            | Description                              | Checklist                           |
| -------------------- | ---------------------------------------- | ----------------------------------- |
| Separate perspectives| Claude/Codex conclusions presented separately | Two perspectives have independent sections |
| Mark sources         | Each finding attributed to who found it  | Divergence table notes source       |
| Prioritize differences| Focus on presenting differing findings  | Divergence points have detailed explanation |
| Integrated summary   | Provide complete understanding at the end| Has final conclusion section        |
| Acknowledge gaps     | List potentially overlooked aspects      | Has possible gaps section           |
| Diagram what was read | A Data Flow diagram per side when the flow spans three or more files or steps; two different pictures are how a divergence shows. Rules: `@skills/create-pr/references/mermaid-diagrams.md` §§ 1–4 | Every node is a file, function or step that side cited |
| Draw a shared flow once | Two flows are the same only when each side independently cited every node and edge (same steps, same order, same branches). Then draw it once under Agreement Points, attribute it to both with each side's own citations, and have each Data Flow subsection refer to it. Any difference — an extra step, another order, one side's evidence missing or not checked — keeps the perspectives separate, each drawing only what its own evidence supports (or no diagram); sameness is never assumed | The shared diagram carries both attributions; each perspective still lists its own citations |

## Report Quality Checklist

| Check                | Standard                                |
| -------------------- | --------------------------------------- |
| Question is clear    | Investigation question clearly recorded |
| Views independent    | Claude/Codex conclusions not mixed      |
| File paths complete  | Using absolute paths                    |
| Code snippets relevant| Quoted code supports conclusions       |
| Differences explained| Divergence points explain why they differ|
| Conclusion actionable| Reader knows what to do next            |
