# R9 — Ordinary tasks deliver themselves: delivery endpoint and Task publish

> **Doc class**: Request ticket (date-prefixed non-lifecycle — per `@rules/docs-numbering.md`). Per-task work breakdown unit for progress tracking. **Not** a feature-level requirements doc — for that see `../1-requirements.md`.
> **Created**: 2026-12-27
> **Status**: Completed
> **Priority**: P1
> **Tech Spec**: [2-tech-spec.md](../2-tech-spec.md) — § 3.7
> **Intent**: [intent-git-autonomy.md](../intent-git-autonomy.md) — § Re-decision 2026-12-27
> **Depends On**: [R8](./2026-11-16-git-autonomy-r8.md)

## Background

The user wants to hand over a task and get on with their own work: a plain request should deliver without a
`/goal`, a start command or a commit menu. In the measurements that prompted this, one ordinary task stopped
at the commit menu, two hand-overs guessed a store's import format before asking for it, and no UI task left a
re-runnable page test. One Register #4 credential is added, so the change is `thorough`.

## Acceptance Criteria

- [x] No choice recorded → the task ends at `verify`, with nothing asked (`task-delivery.test.js`)
- [x] `commit` and `draft-pr` are chosen per task or per repository, shown, narrowed and withdrawn
- [x] The full path — branch, commit, plain push to a local bare remote, one Draft PR, CI readback — reaches
      `completed` with no further reply (PR and CI facts simulated)
- [x] An old adoption, a goal grant and an override's `on`/`draft` never give an ordinary task a push
- [x] A changed destination or base, a dirty baseline and a foreign file or commit stop the publish or commit
- [x] "Do not push" only narrows: it never gives a commit to a task that would have ended at `verify`
- [x] A restart resumes at the step `task status` names; a step already done is not repeated
- [x] A CI verdict is dropped by the next push; failed, pending or unread CI never ends `completed`
- [x] Total rounds and stalls survive a pass and a new session, while the current streak resets on a pass; an adjustment that failed is not reopened
- [x] A Codex gate review that finished with one clear verdict for the current request is counted without a note; only a note opens the gate, and one resting on an unfinished,
      unclear or outdated review is refused (`task-delivery.test.js`)
- [x] The contracts tell the model to ask once, together, for what only the user knows and the result depends on (an import
      format), and to keep a re-runnable page test for changed page behaviour. Rule text, checked by reading it; whether a
      model follows it is measured before release (`docs/release-standard.md`: `ask-only-when-missing`, `page_tests`)
- [x] A project with a 5.5 script copy delivers a task and keeps its review history, and a fresh `/project-setup` has what
      the commands need (which script the reviews note with, and the install list, are tested; the whole delivery beside a real 5.5 copy was run by hand)
- [x] Register #4, the grant block, § Efficacy Boundary, rule 4, the contracts and every pin agree
- [x] A code or security review and `/pre-pr-audit` list staged, unstaged and untracked paths and both sides of a rename,
      and reviewers are told to read the staged text apart from the work tree's (`staged-review.test.js`)
- [x] Progress, closing offers, needed questions and PM answers are recorded and printed by the release check, and none
      counts against a candidate by its number; every other regression still does (`release-evidence.test.js`)
- [x] Pass /codex-review-fast
- [x] Pass /precommit
- [x] Pass /codex-review-doc

## Progress

| Phase | Status | Note |
| ----- | ------ | ---- |
| Development | Done | Scripts, rules, contracts, skills, docs |
| Review | Done | Codex code review: seven rounds, the last two ✅ Ready. Rounds 1–5 were blocked and each defect fixed with a regression test: a restart between commit and check read as completed; "do not push" could add a commit; "never push here" missed a choice hidden by the override, then a task in another linked worktree, then renewed an older "do not commit"; Goal publish could skip the destination check; a restart after a second push skipped the PR update; a failed adjustment could be reopened by another outcome. Doc review: all eight batches ✅ Mergeable. AC trace: ✅ Adequate, 11 of 11 at this first review, no exception |
| Trim | Done | User decision 2026-12-27: core tests only, no wording locks where live acceptance covers the behaviour. Delivery tests went from 20 to 10 and 21 added wording locks were dropped, the four about page tests included; the ones from R8 stay. Fixed on the way: `/project-setup` and `/precommit-fast` installed `review-state.js` without `lib/task-autonomy.js`, and a 5.5 copy does not know the new commands, so the task contract and both review skills now use the plugin's own script; `/claude-health` no longer asks for the command files removed in 3.0 |
| Testing | Done | `/precommit` `## Overall: ✅ PASS`: 5656 tests, 5646 pass, 0 fail, 10 skipped. GitHub is simulated in every test. Not covered here: a real GitHub push, PR or CI run, and how a live model follows the rule text — both belong to the pre-release runs on the frozen candidate |
| Follow-up | Done | The first measured round showed two gaps: a hand-over that had guessed what the receiving side accepts, and page changes that left no re-runnable test. The contract was named only at delivery or in a trigger table the project may not have, and `CLAUDE.md`'s closed list of human exits left no room to ask for a fact only the user has. Fixed at the entry points; the effect is not measured yet |
| Install gap | Done | On a fresh `/project-setup` a task that was to end in a commit stopped with both gates passed: the install list lacked the message check and the three `/smart-commit` scripts. They are on the list now, and the install test makes a real commit from exactly the listed files. An older project gets the install command at the start of the task |
| Less to read | Done | User direction 2026-12-27, after the comparison: 11 of 12 deliveries at `55adeea` ended with an offer and some progress messages only said a review was still running. The offer is off by default, a local `verify` task on a clean work tree starts without a notice, and a review is awaited without a watcher. Endpoints, credentials, gates and stall handling are unchanged. The effect is not measured, and the numbers for `55adeea` do not describe this version |
| Measured | Done | 14 new deliveries of `907aee3`. Across the 12 main deliveries of each candidate, compared with `55adeea`, offers to commit went from 11 to 0 and all closing offers from 11 to 7; progress messages did not fall (124 to 130) and it took longer. On the real GitHub, one ordinary task opened a Draft PR and read back passing CI; repairing a real failed CI run was not tested. Numbers and limits: `docs/benchmark-v5-6.md` |
| Closer to native | Done | User direction 2026-12-27, after the measurement: 9 of 12 deliveries of `907aee3` opened by mentioning the task contract or the rules, and none without the plugin did. An ordinary `verify` task no longer reads the contract or keeps a record, and `loop new` keeps its review history apart; generic and repeated text left the project template, the entry skills and two rules. Endpoints, credentials, narrowing, gates, round caps and stall handling are unchanged. The effect is not measured, and the numbers for `907aee3` do not describe this version |
| First delivery and round records | Done | User direction 2026-12-27, after the comparison of `6d4322b`: one of its new deliveries could not find a decisive fact, used a common value, said so and failed in use, which is a clue and not a proven cause. The opening of `CLAUDE.md`, the project template and the session-start hint now start from what the user has to be able to do, and the task contract no longer repeats it. In five of 12 `verify` projects the review history had fewer rounds than the reviewer finished (34 of 44), because a round existed only once the model noted it. A gate review now files its own round when it finishes, and `loop new` is left only for a request whose first review is a fallback reviewer's. A filed pass counts as a round only, until it is noted, and is bound to the content that was reviewed. A fallback reviewer's round still rests on its note. The finding keys that show a stall still come from `note`. Gates, tiers, blocking severities, credentials and endpoints are unchanged. The effect is not measured |
| Staged content and reporting | Done | User direction 2026-12-28, after the comparison of `3cfd483`: messages follow the number of review rounds, and telling the user what happens is not asking them to take over. Instructions that forced a report, a table or silence were dropped or left to the model; failures, skipped checks, risks, out-of-scope commits and decisions are still told. The release check records and prints progress, closing offers, needed questions and PM answers without counting them against a candidate. A code or security review and `/pre-pr-audit` list staged, unstaged and untracked paths and both sides of a rename, and reviewers read the staged text apart from the work tree's: a staged change undone in the work tree used to pass unreviewed. Not covered: tests read only the work tree, and a pass stays when only the index changes afterwards. The effect on a live model is not measured, and the numbers for `3cfd483` do not describe this version |
| Plainer opening | Done | User direction 2026-12-28: the opening of `CLAUDE.md` and the project template read like contract terms and overlapped the task and scope contracts. It now starts from a result people can understand and use without piecing it together, and is slightly shorter; the session-start hint says the same. How to build and present it stays the model's choice; looking things up, asking once for what only the user can say, carrying on meanwhile, the closed list of human exits and every gate are unchanged. An existing project keeps its own `.claude/CLAUDE.md` and gets the new hint with the plugin. The effect is not measured, and the numbers for `fbe04f9` do not describe this version |
| Simpler opening and test fixtures | Done | User direction 2026-12-28, after the review of `5181248`: the opening is shorter and more direct, and the session-start hint is more direct at the same length; their limits are unchanged. Two directory-mode tests assumed a new directory is `0755` and failed where the umask is `077`. They now set that mode before the snapshot; what they compare and assert is unchanged. The effect of the wording is not measured |

## References

- Contract: `skills/push-ci/references/authorization-contract.md` § Task autonomy
- Procedure: `skills/smart-commit/references/task-contract.md`
- Migration: `CHANGELOG.md` § 5.6.0
