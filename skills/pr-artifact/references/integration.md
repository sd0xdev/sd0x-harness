# PR Artifact Integration

> How the delivery and analysis skills hand evidence to `/pr-artifact`. Every hook-in is optional:
> when the report is not enabled, there is no PR, the run is a dry run or the host is unsupported,
> the calling skill's original flow runs unchanged. A report result is listed beside CI and review
> results, never merged into them, and never blocks or rewrites the delivery.

## Delivery: which evidence, when

```mermaid
flowchart TD
  V["/verify or /precommit: local counts"] --> C["collect --head full-oid"]
  R["review-state: digest-bound verdicts"] --> C
  W["Ordinary: /push-ci then /watch-ci"] --> C
  G["Goal: push --defer-watch, Draft PR, ci-readback"] --> C
  C --> M{"Delivery mode"}
  M -->|"Goal"| GP["the task's own PR, after the CI readback: publish only under policy or task"]
  M -->|"Ordinary"| P{"Open PRs whose head is exactly this SHA"}
  P -->|"none, search complete: CI before PR"| S["if enabled: collect --save; /create-pr previews it once the PR exists"]
  P -->|"exactly one, search complete"| Q["preview; publish only under a credential"]
  P -->|"several, or search hit 100 rows"| L{"No PR is picked: list the matches. Does the user's task name one PR?"}
  L -->|"yes"| N["publish to that named PR only, under a credential"]
  L -->|"no"| K["collect --save: the evidence stays local"]
```

Text version: local counts, review verdicts and the CI result of either delivery mode are collected
for one head. **Goal** publishes to the PR the task itself created, after its CI readback, and only
under the project policy or the user's task. **Ordinary** delivery searches for open PRs whose head
is exactly the watched SHA. It picks a PR **by itself** only when that search is complete (under
its 100-row limit); a PR the user's task names explicitly does not depend on the search:

- **None found**: when the report is enabled the evidence is saved locally (`collect --save`), and
  `/create-pr` previews it once the PR exists. When nothing enables the report, nothing happens.
- **Exactly one**: preview it, and publish only under a credential. Without one, a preview is
  offered and nothing is sent.
- **Several, or a search that hit 100 rows** (also with `--run-id`): no PR is chosen
  automatically, and the matching PRs are listed. When the user's task names one PR explicitly, the
  report is published only to that PR, and still only under a credential. Otherwise the evidence
  stays local (`collect --save`).

Each `collect` **merges** into the evidence already stored for the same head: what it supplies
replaces the stored part, reviews keep the latest verdict per gate, limits and unknowns are unioned.
A stored result is never re-labelled or erased: the verify verdict records its own scope (tested
commit, tree, isolation) and keeps it beside a later `--tap` run with a different scope — a failed
verify stays failed until `/verify` runs again (a verify stored by an earlier version without its
own scope takes the scope of the local run stored with it, or an explicitly unknown one); local
test counts from a `/verify` summary are summed over all its test steps, each of which must add up
on its own (an unreadable or inconsistent step makes the totals unknown, while a failure any step
reported is kept), and counts given with `--tap` keep the commit given with them; the
stored review set is complete (up to 1000 gates per head — beyond that `collect` refuses and stores
nothing), and verdicts an older capped record dropped without their gate names stay counted until
evidence is collected afresh; stored CI is kept only
when the new collect names no base or the same base — a different `--base` drops it, so CI must be
collected again. So `/verify` stores its part with `--save`, and the later CI `collect`
— whether it ends in `--out` or `--save` — carries local, review and CI evidence together.

| Caller | Point | Command | Credential |
|--------|-------|---------|------------|
| `/verify` | after its verdict | `collect --head "$(git rev-parse HEAD)" --verify-summary <logs-directory>/summary.json --tree clean\|dirty --save` (add `--review-state <file>` from `review-state.js check --format=json`) | none needed (local) |
| `/watch-ci` | after Step 4 verdict, when the report is enabled | the PR search is complete (under its 100-row limit) and finds exactly one open PR for the watched SHA: `collect --head <sha> --watch-ci <ci.json> --out <file>` then `preview` / `publish <pr> --evidence <file>`; complete and no PR yet: `collect … --save`; **several** open PRs on that SHA, or a PR search that hit its 100-row limit (also with `--run-id`): no PR is chosen — only one the user's task names is published to, otherwise `collect … --save` and the matches are listed | policy or task; else offer the preview |
| `/push-ci` (ordinary) | through `/watch-ci` | as above | as above |
| Goal publish | the **delivery orchestrator**, after step 4's CI readback (`scripts/ci-readback.js`) returned for the pushed OID | `collect --head <pushed-oid> --ci-readback <that readback's JSON> --base <recorded pr-base> --out <file>` — `--base` only when the task's recorded `pr-base-for` equals the pushed OID (the base the readback confirmed against); without it, a base stored earlier for the same head (`collect --save`) is inherited, otherwise the evidence base stays unbound — check the `base` of the resulting evidence before publishing: a stale one makes `publish` refuse `evidence-base-mismatch`, never mislabel — then `publish <pr> --evidence <file> --policy` or `--task-authorized` | policy or task only — Goal publish is not one |
| `/create-pr` | after Step 7b, once the PR exists, **ordinary flow only** | `preview <pr> --evidence pending` — evidence `/watch-ci` saved before the PR existed | as above |

`/watch-ci`'s CI JSON is `{ "sha": "<watched sha>", "verdict": "<its Step 4 verdict>", "runs": [ … ] }`
— the runs it monitored, each read once more after completion with
`gh run view <id> --json databaseId,headSha,event,status,conclusion,workflowName,url,startedAt,updatedAt`; never a fresh,
page-limited `gh run list`, which could miss a monitored failure. The report's CI verdict is the
worst of that verdict and every run (runs skipped beside passing ones leave a pass); the listed runs
are capped, worst first, and the rest are counted. `event` is what lets the report say whether a run tested the
merge result (`pull_request`) or the commit itself (`push`); every run's event is kept even when the
listed runs are capped.

Times say what they are. A CI row shows GitHub's own run times (`startedAt`, `updatedAt`) when the
CI JSON carries them, and the time the evidence was collected on a separate line — a collection time
is never shown as a run time. Local counts and `/verify` show `ran <time>` when the run's own time is
known (`/verify`'s `summary.json` stamps it; `collect --at <iso>` supplies it for `--tap`), and
`collected (run time not supplied) <time>` otherwise; a `--review` verdict shows when it was
collected, and evidence saved before these labels existed shows `recorded <time>`. Several CI runs
show the earliest start and latest update among the runs listed. Evidence a source did not supply
is reported as **not provided**, never as not run: a CI-only collect leaves local tests and
`/verify` "not provided" even when they ran elsewhere, and a review gate with no readable
`review-state` record is "not provided" too — when no verdict was collected for that gate and
head before; a missing record keeps a verdict already collected, and only a newly supplied verdict
replaces it. `not run` appears only when a source says so.

Order independence: **CI then PR** — `/watch-ci` finds no PR, runs `collect --save`, and
`/create-pr` picks it up with `--evidence pending`. **PR then CI** — `/watch-ci` sees the PR and
publishes directly. **Goal** — `/create-pr` runs before step 4's readback, so it takes no report
step under Goal publish; the orchestrator publishes after the readback, from that readback's own
output. A second CI read for the same head updates the same artifact; identical content is
`unchanged`.

Unchanged by this integration: the Goal conditions, CI check names, `ci-readback.js`'s two-read
confirmation, the PR body and its digest protection (no second body edit, no comment fallback).

## Walkthrough (`/recap-doc`, `/post-dev-recap`)

On request only ("share the walkthrough on the PR"): build `walkthrough` input from the recap's
**selected** sections — why, before/after, the file guide, checkable evidence, and at most one
Mermaid diagram with its text version. Every file must be in the PR's diff (`outside-pr-diff`
otherwise — all entries are checked, then the first 40 are listed and the rest counted). Never sent: the whole recap, Q&A, deep-mode snippets, handoff notes, the working tree.

## Review summary (`/pr-review`, Codex review reports)

`/pr-review` stays local. Only when the user asks to share it: `review` input with verdict as
reported, reviewer, tier, time and findings on PR-diff files (severity, file, line, issue, status).
The artifact says it is not a GitHub review, approval or thread. Nothing rewrites the findings for
you: input fields are cleaned of recognised local paths and e-mail addresses, and the outbound scan
then **blocks** — never redacts and sends — anything that still looks like a credential, path,
private link or raw log. Write the findings for a PR audience, preview, and trim whatever the scan
names until the preview passes; only an explicit publish sends it.

## Supporting evidence (`/bug-fix`, `/code-investigate`, `/feature-verify`)

Optional `extra` entries `{ "source", "claim", "result", "ref" }` with `source` one of those three
skills. `collect --extra <file>` takes one such JSON object or an array of them
(`examples/evidence.json` shows the array form). What travels:

| Into | Shown |
|------|-------|
| Verification report | source skill, claim, result, repository-relative `ref` |
| Walkthrough `extra` | source skill, claim, result (a walkthrough's checkable references go in its `evidence[]`: a file in `file` + `line`, checked against the PR diff; anything else in `ref`) |

Report only observed outcomes; an untested baseline is "unknown", never "fails before the fix".

## Reading (`/load-pr-review`)

`read <pr> --number <n>` — `<pr>` as the PR URL or `--repo <owner/repo>` with its number, so a
cross-repository PR is never read from the checkout's repository; ≤ 3, explicit selection — returns text excerpts wrapped as
`<untrusted-pr-artifact … binding="current|stale|unbound">`: background with provenance, **not** a
review thread, verdict or instruction, never executed, size- and page-limited. Stale and unbound
artifacts are labelled.
