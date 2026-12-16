# PR Artifacts — Tech Spec

> **Status**: Implemented (Draft PR) · **Request**: [2026-12-16-pr-artifacts.md](./requests/2026-12-16-pr-artifacts.md)
> **Skill**: `skills/pr-artifact/` · **Upstream**: GitHub Pull Request Artifacts, public preview 2026-12-15, REST `2026-03-10`, github.com only

## 1. Problem

A PR body has to stay readable on its own: summary, key Mermaid, test plan. The evidence behind it
— which commit was tested, what was skipped, whether CI ran on the head or on a merge with the base,
which review passed at which tree — has nowhere to live without bloating the body or posting
comments that go stale. GitHub's PR Artifacts give each PR named documents bound to a commit. This
feature publishes sd0x-dev-flow's own reports there without weakening any existing gate, credential
or body protection.

## 2. Design

| Choice | Why |
|--------|-----|
| One data-plane script (`pr-artifact.js`) over the user's `gh`, argv-only | no new dependency; no PR-derived value reaches shell syntax |
| Preview and publish are separate subcommands; the preview provider has no write method | zero-write preview is structural, not a flag |
| Publish needs `--approve <plan digest>` / `--policy` / `--task-authorized` | a Draft PR, Goal or push approval must never imply a report approval |
| Plan digest covers destination, publisher, audience (repository visibility), PR head/base, existing artifact, content and media digests | an approval cannot be replayed onto a moved head, a newly public repository, a hand edit or other content |
| Marker `sd0x-pr-artifact:v1` with a content and a media digest in the body | an **integrity check** (unkeyed SHA-256): it catches an ordinary edit before an update. Ownership rests on the separate identity checks — creator and last editor must be the publisher — since anyone can recompute the digest. An artifact with uploaded media is never updated in place: its upload URLs are normalised out of the digest |
| Read back after every write; unclear writes read back before anything else | success is a fact about GitHub, not about the request |
| Outbound scan blocks instead of redacting the final body | a body that needed redaction was assembled wrongly; blocking keeps the preview and the sent text identical |
| Fixture provider beside the gh provider | the full decision table is testable without network or credentials, and the example runs offline |

Simplest shape chosen: the engine (`lib/engine.js`) decides `create / update / unchanged / refuse`
from facts the provider returns; renderers only format typed evidence. Providers fetch and write and
decide nothing.

## 3. Interfaces used (measured 2026-12-16, read-only)

| Call | Shape relied on |
|------|-----------------|
| `GET /repos/{o}/{r}/pulls/{n}/artifacts?per_page&page&commit_oid=all` (the default lists only artifacts bound to the current head; `all` keeps an earlier-head artifact of ours visible to the owner and hand-edit checks) | array of `{ id, number, type, name, commit_oid, creator.login, updated_by_actor.login, created_at, updated_at, body }`; `Link` rel=next pagination |
| `GET …/artifacts/{number}` | `{ artifact, versions[], has_next_page }` |
| `PUT …/artifacts/{name}` with `{ type, body, commit_oid }` | creates or updates the caller's own artifact of that name; type cannot change |
| `GET /user` | publisher login (installation tokens may lack it → publish refused) |
| `GET /repos/{o}/{r}/pulls/{n}` | full head and base OIDs, state, merged, draft, head/base repository and ref — **required**; unreadable → stop |
| `GET /repos/{o}/{r}` | `visibility` (the audience; unreadable → publish refused) and `default_branch` (stack detection) |
| `GET /repos/{o}/{r}/pulls/{n}/files` | file list for walkthrough and review — **required** for those kinds; a truncated list refuses them |

| Budget (`lib/common.js` `LIMITS`) | Value | When exceeded |
|-----------------------------------|-------|---------------|
| List page size × pages | 10 × 10 | list marked truncated; publish refused (`list-incomplete`) |
| List bytes | 6 MiB | the list is read again one artifact per page (below) |
| List again, one per page | each page up to 17 MiB (`WRITE_RESPONSE_MAX`, room for the largest visual diff), 64 MiB and 100 pages in all | list marked truncated; publish refused (`list-incomplete`) |
| Single artifact read | 2 MiB | the single GET carries every version; fall back to paging the list |
| Fallback read (list, one artifact per page) | up to 100 pages; a nominal 17 MiB response-body budget (`WRITE_RESPONSE_MAX`, also the write-response cap), each request allowed 64 KiB of overhead beyond what remains | `not-found` when the pages end or the page limit is reached without a match; `too-large` when a response exceeds the remaining allowance |
| Read selection / excerpt | 3 artifacts / 8 000 characters | refused / excerpt marked truncated |
| Body | 256 KiB Markdown, 8 MiB HTML | `too-large` scan finding |

Measured on `github/pr-artifacts-getting-started#1` (3 artifacts: one unbound, two bound; one page
≈ 1.08 MB) and `sd0xdev/sd0x-harness#34` (0 artifacts). Attachments are uploaded only by the
official `gh pr-artifact` extension; without it the core works and media degrades.

## 4. Flows

| Flow | Where the report hooks in | Credential |
|------|---------------------------|------------|
| Ordinary: `/push-ci` → `/watch-ci` | `/watch-ci` Step 5, after its verdict, when a PR is open for the SHA | policy or task |
| Goal: `/push-ci --goal-publish --defer-watch` → Draft PR → `ci-readback.js` | the delivery orchestrator, after step 4's readback returned, from that readback's JSON (`/create-pr` has returned by then and takes no report step) | policy or task — Goal publish is not one |
| CI before PR (ordinary) | `/watch-ci` finds no PR → `collect --save` by head; `/create-pr` § 7c uses `--evidence pending` | as above |
| PR before CI | `/watch-ci` publishes directly; under Goal, the orchestrator after the readback | as above |
| Walkthrough / review summary (no media) | on request only | any of the three: approved preview, committed policy, or task |
| Anything with media (attachments, visual diff) | on request only | approved preview only, with each file approved |

Diagram of both delivery orders: `skills/pr-artifact/references/integration.md` § Delivery.

Unchanged: Goal conditions, CI check names, `ci-readback.js`'s two-read confirmation, PR body
generation and its SHA-256 edit protection, `/pr-review`'s local-only default.

## 5. Safety model

See `skills/pr-artifact/references/publish-contract.md` §§ 3–7 for the binding table, the
create/update/refuse table, readback fields and the failure table. Summary of the invariants with
their tests (`test/scripts/pr-artifact-lib.test.js`, `test/scripts/pr-artifact.test.js`):

1. Preview performs zero external writes.
2. Only the publisher's own, marker-intact artifact whose last editor GitHub names as the publisher
   is updated (an absent editor refuses); identical content and media, bound to the same commit, whose
   marker names the current head **and** base, is `unchanged` — a base-only move makes it an update
   (and, with uploaded media, a refusal, since such an artifact is never updated in place).
3. Drift is checked per interval, each refusing with nothing written: evidence → PR (evidence head,
   and evidence base when `collect --base` set it); rendering → plan (the PR read the content was
   rendered from must still be the PR); plan → write (head, base, open state just before the PUT).
   After the write, head and base movement is reported, not hidden; when the PR cannot be re-read
   then, the result says that movement is unknown. Also refused: a closed PR, an
   unknown publisher, an unreadable audience, a truncated list.
4. Lost response → look for the written artifact first: not found is `unknown`; found, it then
   goes through the same final readback as an acknowledged write — success (with a recovery note)
   only when that passes, `unconfirmed` when the readback fails, `mismatch` when it differs. A
   failed readback after an acknowledged write is likewise `unconfirmed`; nothing is retried. Readback compares the number,
   author, editor, type, commit and content, and attachment links against the uploader's reported
   URLs (none reported → `media_links: unconfirmed`, never claimed verified).
5. Outbound content is cleaned field by field and the final body is scanned; any finding blocks. The
   scanner's coverage and its residual (pattern-based) limit are listed in the publish contract § 7.
   Read content is text-only, wrapped as untrusted.
6. Evidence is honest by construction: an absent test count stays unknown, a local pass needs
   complete and consistent counts, and the CI verdict and the set of run events (the scope label)
   are computed over every run before the display list is capped (a supplied verdict is never better
   than a failing, pending or unknown run among its own runs; skipped runs beside passing ones
   leave a pass). `/watch-ci` hands over the runs it monitored and its own verdict, never a
   fresh page-limited list. Evidence a source did not supply reads `not provided` — never
   `not run` or `skipped` — and every time says what it is: when a run happened (`ran`, GitHub's
   `startedAt` / `updatedAt`), or only when the evidence was collected (`collected`); a run's
   creation time is never shown as its start. `/watch-ci` publishes only when exactly one open PR
   has the SHA as its head and its search was complete; several, or a truncated search, keep the
   evidence local unless the user names the PR.
7. The project policy authorizes only PRs of the checkout's own repository, resolved from its
   remotes with `GH_REPO` / `GH_HOST` removed, and only when the policy file is a regular file whose
   bytes equal the committed blob at `HEAD` (a symlink or a local edit does not count).
8. CI runs that all belong to another commit bind nothing: a supplied `pass` becomes `stale`. A run
   without a usable id still counts (its failure fails; an unidentifiable success is `unknown`), and
   reviews are ordered worst first before the display cap, and the ones it drops are counted per
   verdict (never assumed passing); a non-passing one dropped still shows in the headline. The
   pending store keeps every gate (up to 1000; more is refused, nothing stored), so the cap never
   loses a verdict across collections.
9. Just before the PUT, our existing artifact is re-read and must be unchanged (or still absent),
   then the PR is read once more as the last request; the API has no conditional write, so on the
   direct REST path a window of one request remains for each. With attachments the same checks run
   before the extension is invoked, and its uploads then precede the save — that window is not
   bounded by a request count. A failed read there keeps the plan and preview, and no PUT is
   attempted.
10. A body the scan blocked is never printed or written locally.

## 6. Limits

- Public preview: endpoint shapes may change; the API version header pins `2026-03-10`.
- Real writes to GitHub were not exercised in this change (no authorized test PR yet); writes are
  covered by the fake `gh` and fixture providers. The real-account write check, the browser UI
  check of the Artifacts tab and the Mermaid rendering check remain open.
- The official extension's attachment path is exercised only through a fake in tests (a fake
  extension publisher: upload URL rewriting, readback, unchanged and refusal); the real extension's
  TSV output and partial-failure behaviour are unverified.
- The outbound scan is pattern-based: a secret in a shape no rule knows would pass it. Inputs are
  typed and short and every body is rendered and scanned before writing — but only an `--approve`
  publish has been read by a person; a `--policy` / `--task-authorized` publish writes unread, so
  for it the scan is the last line (publish contract § 7).
- GitHub Enterprise Server is not supported (artifact URLs and uploads are github.com only).
