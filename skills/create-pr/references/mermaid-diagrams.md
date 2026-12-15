# Reader Diagrams (Mermaid)

The one contract for **diagrams a skill puts in its final output** — a PR body, a report, a
generated document — so a reader sees how a change or a finding fits together before reading the
prose. `/create-pr` owns it (Step 4a); `/codex-brainstorm`, `/bug-fix`, `/code-investigate` and
`/req-analyze` borrow it for their own reports and say where their diagram goes, as does
`/recap-doc` for the briefing `/post-dev-recap` also delivers.

It does **not** govern a skill's internal diagrams — the `## Workflow` diagram inside a `SKILL.md`
teaches the model the procedure and is never copied into what the reader receives.

## 1. Draw or Omit

A diagram is drawn only when all three hold; otherwise the section is left out entirely — no
heading, no placeholder, no "N/A" diagram.

| Test | Draw when | Omit when |
|------|-----------|-----------|
| Reader gain | Following the change needs a picture: two or more components interacting, an order of events, branching states, a before/after contrast, a failure path | The change is trivial — one concern in one place, a typo, a version or dependency bump, a rename, a docs-only wording fix — or the picture would restate a bullet the Summary already says |
| Evidence | Every node and edge can be pointed at in the evidence the skill already holds (the diff in range, a file read at the head commit, a log line, a test) | Drawing it needs a guess: an edge you inferred but did not read, a component outside the range, behaviour the evidence does not show |
| Destination | The output renders Mermaid (GitHub PR bodies, `.md` files viewed on GitHub or a Mermaid-aware viewer) and its template has room for it | The template forbids it, the output is machine-read or pasted where Mermaid does not render (chat, a terminal-only summary) |

When diagrams are omitted, say why in the run report in one line — `Diagrams: omitted — <reason>` —
never in the published body.

## 2. Choose by Reader Question

Each diagram answers **one** question a reader would ask. Several diagrams are welcome when the
change raises several independent questions — they must be complementary, never two pictures of the
same question.

| Reader question | Diagram | Typical evidence |
|-----------------|---------|------------------|
| What parts changed, and how do they connect? | `flowchart` — architecture / dependency | Changed modules plus the imports or calls between them, read from the diff |
| What happens, in what order? | `sequenceDiagram` | A call path or protocol the diff adds or changes |
| Which states or branches can it take? | `stateDiagram-v2`, or `flowchart` with decisions | Conditionals, status fields, retry or mode logic in the diff |
| What is different from before? | `flowchart` with `Before` / `After` subgraphs | Old and new behaviour both visible in the diff (removed and added lines) |
| How does it fail, and what catches it? | `flowchart` of the failure path | Error branches, exits, guards, tests that exercise them |
| How does the data model change? | `erDiagram` or `classDiagram` | Schema, migration or type definitions in the diff |

At most **4** diagrams in one output. Pick the questions a reviewer would actually ask about this
change; a fifth question goes into prose.

## 3. Shape

- **Conclusion first.** Each diagram is preceded by one plain sentence stating what it shows
  ("Step 4a omits a diagram it cannot back with evidence, before Step 4b sanitizes the whole
  body."). The diagram supports the sentence; it never replaces it.
- **Small.** About 15 nodes and at most 50 lines per diagram. A bigger picture is two questions —
  split it, or keep the part the reader needs.
- **Real names, short labels.** Label nodes with the file, function, command or state the evidence
  names, shortened to what identifies it (`sanitize-pr-content.sh`, not its full path when unambiguous).
- **No decoration.** No theme, colour or style directives; GitHub applies its own theme in light and
  dark mode.

## 4. Diagram Safety

Branch names, commit subjects, PR and issue text and review comments are attacker-influenceable.
Copied into a diagram, they can break out of a label or the fence, or make the picture link or
fetch somewhere. The defence is at the source, in how the diagram is written — there is no
separate checker and no extra gate: the skill only ever writes diagrams it composed itself, from
facts it read itself, in words it chose itself.

| Rule | Why |
|------|-----|
| **Trusted facts only.** Nodes and edges come from structured facts the skill read in the evidence — changed file paths, function and symbol names, states, exit codes, commands. Commit subjects, branch names, PR or issue text and review comments are never pasted into a diagram; state what they mean in your own words, or leave it to the prose | Free text is where an attacker writes; a reworded fact carries the meaning without the syntax |
| **Synthetic IDs.** `n1`, `api`, `db` — never derived from input | An ID is parsed as structure, so nothing outside the skill's own vocabulary belongs there |
| **Plain quoted labels.** `n1["label"]`, edge text `-->\|"label"\|`, about 60 characters, made of letters, digits, spaces and `. _ / - : ( ) ,`. Reword anything else away — quotes, brackets, pipes, `;`, `#`, `%`, `@`, `<`, `>`, backticks, line breaks | A label limited to plain characters cannot end itself early or open new syntax, so no escaping scheme has to be right |
| **Nothing interactive or remote.** No `click`, `link`, `links`, `callback`, `href`, URLs, images, icons, `@{…}` shape metadata, HTML, `%%{…}%%` directives, theme or style lines | These turn a picture into an outbound link, a fetch or a renderer setting change |
| **Nothing the sanitizer would strip.** No diagram line may carry text `/create-pr` Step 4b removes — an AI tool or vendor name next to `Generated by`/`with`, `Co-Authored-By` or 🤖 (its forbidden-pattern table) — even when it is a real file name; reword it, or say it in prose. Prose is no escape hatch: it sits in the same body Step 4b sanitizes, so a fact moved out of a label is reworded there too, never the stripped sentence copied over | Step 4b deletes the whole matching line and exits 0, so the diagram would publish with a node or edge silently missing — and a copied prose line would vanish the same way. Step 4b and the author-content rule below stay as they are |
| **No fence-shaped lines.** No backtick or tilde runs inside a diagram | A fence-shaped line closes the diagram and makes the rest of the body live Markdown |
| **Plain-text fallback.** When a fact cannot be drawn within these rules, or you are not sure the diagram parses, drop that node or the whole diagram and say it in the prose sentence | A missing picture costs a reader less than a broken or unsafe one |
| **Author content is not ours.** Mermaid the author wrote is never parsed, relabelled, re-checked or rewritten by this skill — it is copied verbatim, and the mandatory sanitizer still runs over it (§ 5) | The skill can only vouch for what it composed |
| **No `:` in a `classDiagram` relation label.** The colon already separates the label from the relation | `Foo --> Bar : uses a: c` does not parse |
| **Every readable field.** The plain-character rule covers every text a reader sees — node and edge labels, sequence participant aliases and message text, state descriptions — quoted where the diagram type's grammar quotes, plain where it does not | A sequence message or alias is not quoted, so only its characters keep it inert |

Before writing the body, re-read each diagram against this table; that review is the check.

## 5. Placement in a PR Body

`/create-pr` puts its diagrams in one generated region, after `## Summary` and before `## Ticket`.
A worked body — two diagrams for two questions:

````markdown
## Summary

- Draw Mermaid diagrams in PR bodies when the evidence supports them
- Omit them for trivial changes, with the reason in the run report

## How It Works

<!-- create-pr:diagrams:start -->
Each diagram answers one reader question and is drawn only from facts in the range.

```mermaid
flowchart TD
  n1["Evidence in range"] --> n2{"Does a picture help the reader"}
  n2 -->|"no: trivial or restates Summary"| n3["Omit, report the reason"]
  n2 -->|"yes"| n4{"Every node and edge backed by a fact"}
  n4 -->|"no"| n3
  n4 -->|"yes"| n5["One diagram per question, max 4"]
```

The body still goes through the same sanitization before anything is published:

```mermaid
sequenceDiagram
  participant S as create-pr Step 4
  participant D as Step 4a diagrams
  participant Z as Step 4b sanitizer
  participant G as gh pr create or edit
  S->>D: summary and evidence
  D->>Z: body file with diagram region
  Z->>G: sanitized body file
```
<!-- create-pr:diagrams:end -->

## Test plan

- [ ] ...
````

| Situation | Rule |
|-----------|------|
| Heading | `## How It Works` when the diagrams explain the change; leave heading and region out together when Step 4a omits them |
| Update mode (Step 5a) | Regenerate the body from the latest range as before, region included. A Mermaid fence the author wrote **outside** the markers is author content: copy it over verbatim after the region (after `## Summary` when this run draws none), never edit or re-check it, and let the before/after diff show it. Step 4b still sanitizes the whole body: note the line range each carried-over fence occupies before it runs, and if it reports an `[AI_STRIPPED] line <n>` inside one, run the teardown fence and stop with that line number — never publish an altered author diagram |
| Stack mode | Diagrams are generated **per layer** from that layer's own range (its base layer to its head), never from the whole chain — the same per-layer scope as every other part of the body |
| `--goal-publish` | No change: a body the author edited is still left alone (§ Goal publish) |
| Sanitization | Step 4b runs on the whole body exactly as before — no new checker or script. Its only new outcome is the update-mode stop above, which runs the teardown fence first (Step 4b lifecycle row 4) |

## 6. Use by Other Skills

A borrowing skill applies §§ 1–4 and decides its own placement. For § 1's Destination test, a
report written to a `.md` file or shown by a client that renders Mermaid counts; a report a reader
only ever sees as terminal text omits the diagram. Where the output never passes Step 4b, § 4's
sanitizer row reads as that output's own filter — for `/recap-doc`, the Phase 5 redaction over the
complete briefing, diagrams included.

| Skill | Where the diagram goes | Question it answers |
|-------|------------------------|---------------------|
| `/codex-brainstorm` | Final report, after `## Option Comparison` | Which options survive, and what excludes the rest |
| `/bug-fix` | Bug Fix Report, under the root cause | How the failure travels from trigger to symptom, and where the fix cuts it |
| `/code-investigate` | Report's `### Data Flow` subsections; once under `### Agreement Points` when both sides independently proved the same flow | The data or call flow each side found |
| `/req-analyze` | `1-requirements.md` § 4 Use Cases | Which actors reach the feature and what depends on it — problem space only |
| `/recap-doc` | Briefing `### How It Works`, inside `## 1. Overview` | What changed and how it works now — a before/after first when the hunks show both |
| `/post-dev-recap` | None of its own: it delivers `/recap-doc`'s briefing and names the diagram count in its summary | — |
