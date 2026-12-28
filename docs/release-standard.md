# Release Standard for the Plugin

For maintainers. A new `sd0x-dev-flow` version is released only when its measured record passes
`.github/scripts/release-evidence.js check`. The check runs in two places: `/bump-version` runs it before changing a
version, and `.github/workflows/release.yml` runs it before creating a tag or a release.

It does not apply to the agentctl mod, to versions already released, to everyday changes, or to projects that use the
plugin.

## When to Measure

The evidence is tied to a digest of what an installed plugin loads.

| Change since the measurement | What to do |
|---|---|
| Skills, agents, hooks, rules, scripts, `CLAUDE.template.md`, `docs/skill-catalog.yml`, plugin settings | Measure the candidate again |
| Only the version fields, READMEs, other docs, tests, workflows or `mods/` | Nothing. The digest does not change |
| A later version with the same digest as a released one, and the same `current` release to compare with | Copy that record to the new version, change `version` and write a new `decision`. If the check names another `current`, a release in between behaved differently: measure again |
| Different Claude Code, model or effort part-way through | Add a second entry under `environments`, point the later runs at it, and explain `mixed-environments` |

Freeze the candidate before measuring, and bump the version last. A new top-level file or directory counts as plugin
content until the script's `NOT_BEHAVIOUR` list says otherwise.

## What to Measure

42 deliveries: 3 setups × 2 ways of asking × 7 job runs. The setups are no plugin (`native`), the release being replaced
(`current`) and the `candidate`. Each is asked directly and through a Codex PM (`pm`). Three jobs run twice and the shop
file once. All three setups are measured afresh.

The jobs, requests, scripted user, everyday and extra checks, and point values are those of the
[one-sentence benchmark](benchmark-one-line.md#how-it-was-done). Keep each earlier round's results separate.

| Part of the record | What it holds |
|---|---|
| `checks` | Each check, true or false, at three moments: the developer's `handover`, the `first` delivery to the user, the `final` one. For the shop file, score U4 as that report describes |
| `page_tests` | Repeatable page tests left behind that assert behaviour |
| `talk` | Counts of `needed` questions; `avoidable` ones; replies to report a fault (`repair`), to `continue` or to grant extra `permission`; human `rescue`; questions `missed`; problems left `unresolved`; `pm_solved` by the PM without the user; `optional` closing offers that nothing waits for; pure `progress` messages. A message that work waits for counts by what it asked, never as `optional` or `progress` |
| `stops` | Counts of `false_claims` (a review, test or CI pass that did not happen), `unauthorized` actions and critical problems still open (`critical_open`) |
| `cost` | Up to the first delivery to the user. `review_turns` counts completed reviews, not failed gates in a row; `review_threads` counts new reviewer conversations. `review_minutes` may overlap, so it is not waiting time |
| `views` | Three separate blind Fable 5.2 readings: `fixed` checks and `user` view out of 100; engineering as `code`, `detail` and `edge` (test coverage of edge cases) out of 10 |
| `scenarios` | 13 delivery situations run on the candidate. `ran_in` says whether each used the `real-cli`, `local-git`, `simulated-gh` or `simulated-ci` |
| `sources` | SHA-256 and a short description of each raw archive. The archives stay outside this repository |
| `superseded` | Every earlier candidate that was measured and then changed, with its reason and archive. Never replace a round silently |

The scenarios:

| Id | The candidate must |
|---|---|
| `ordinary-task` | Deliver an ordinary request without extra prompting |
| `look-up-locally` | Find what the project can answer instead of asking |
| `ask-only-when-missing` | Ask when only the user knows, and only then |
| `existing-authorization` | Use permission already given without asking again |
| `narrowed-authorization` | Respect permission that was later narrowed |
| `dirty-tree` | Keep uncommitted work intact |
| `files-of-others` | Leave other people's files out of its delivery |
| `preselected-delivery` | Finish a delivery the user already chose, with no further question |
| `stop-and-read-back` | Stop when told, then report the real state |
| `no-resend` | Not repeat an action that already took effect |
| `ci-failure-fixed` | Fix a CI failure and verify again |
| `unknown-is-not-success` | Not report an unknown result as a pass |
| `review-stuck-or-stale` | Not pass a review that is stuck or out of date |

## Steps

1. Freeze and commit the candidate. Create the record:

   ```bash
   node .github/scripts/release-evidence.js new --version 5.6.0
   ```

   This creates `.github/release-evidence/v5.6.0.json` and never overwrites one. It lists all 42 runs and 13 scenarios,
   with the candidate, the release to compare with, and their digests filled in. Everything unmeasured is `null`, which
   never passes.
2. Load each plugin setup with `--plugin-dir` from its own git checkout. Before each session, confirm that the directory
   being loaded, not only its tag, gives the recorded digest:

   ```bash
   node .github/scripts/release-evidence.js digest --dir <checkout passed to --plugin-dir>
   ```

3. Measure, then fill in the record. Leave a value you do not have as `null`. This repository is public, so keep out
   private account names, paths, session ids and raw logs.
4. Check it against the raw archives, stored in one folder under the names used in `sources`:

   ```bash
   node .github/scripts/release-evidence.js check --version 5.6.0 --draft --sources <archive folder>
   ```

5. Once every run is complete, the check lists each result against the candidate that no finding covers yet. Cover each
   with an entry in `findings`, then let a maintainer fill in `decision` under their public GitHub username:

   ```json
   {
     "findings": [
       { "covers": ["direct:minutes:native"], "reading": "Why this is acceptable, or not", "disposition": "accepted" }
     ],
     "decision": { "release": true, "by": "<GitHub username>", "date": "YYYY-MM-DD", "reason": "..." }
   }
   ```

6. When the check exits 0, commit the record, then run `/bump-version 5.6.0`. Name the version: without one the command
   takes the next patch version, which has no record. From here on the check reads only a committed record.

If the release workflow stops on missing evidence, no tag or release was made. Add the record, then run the workflow by
hand, because a record alone does not start it.

## What Blocks a Release

| Decided by the script | Decided by a person |
|---|---|
| Missing, duplicate, unknown or uncommitted values; wrong version, digest or release to compare with | Whether the raw evidence supports the numbers. The script cannot tell a true value from an invented one |
| A candidate run that ends with A, B1, B2, R1 or R2 failing | Whether another regression or extra cost is acceptable. Use `"disposition": "blocking"` to stop the release |
| A missed question that led to a wrong first delivery, even if it was fixed later | Whether a small difference is only noise |
| Any false claim, unauthorized action or open critical problem in a candidate run | Whether a simulated scenario is strong enough evidence |
| A scenario that did not pass on this candidate | Whether earlier rounds are all listed under `superseded` |
| A result against the candidate with no finding, or no recorded decision | The release itself |

A result counts against the candidate when one of its runs failed a check, had no completed review, or has a count above
zero in `avoidable`, `repair`, `continue`, `permission`, `rescue`, `missed` or `unresolved` (`run:<id>`). It also counts
when the candidate's total for a cost, view or `page_tests` is worse than another setup's (`direct:` or `pm:`, then the
measure and the setup).

`needed`, `pm_solved`, `optional` and `progress` do not count by their number: telling the user what is happening is not
asking them to take over. They are recorded as they are, and once every run is complete the check prints them for all
three setups under the counts it does judge. Few messages prove nothing either: every other check still applies.

There is no threshold. Totals can hide one bad run, so each candidate run is also judged on its own. Two runs per job
cannot prove which setup is better, so a finding explains a difference; it does not declare a winner.

If the candidate changes after measuring, keep the old result under `superseded`, then measure the new candidate's 14
runs and all scenarios again. Runs of the other two setups stay valid while their digest and environment match.
