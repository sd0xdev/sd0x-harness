# One-Sentence Requests: the 5.6 Candidate, 5.5.0 and No Plugin

> An internal comparison completed on 2026-12-27. Three jobs, six setups, two runs each: 36 main deliveries. Six more
> test a missing requirement. **The 5.6 candidate, `907aee3`, is not a release**, and later commits,
> which cut what an ordinary task has to read, are not measured here. This page describes these deliveries.
> It does not show cause, it supports no statistical claim, and it is not a promise about your project. Short version:
> [README § Compared with no plugin](../README.md#compared-with-no-plugin). Earlier rounds, never pooled with this one:
> [one-sentence requests, 5.5.0](benchmark-one-line.md), [detailed specs, 5.5.0 and 5.4.0](benchmark-v5-5.md) and
> [the first round, 5.4.0](benchmark-v5.md).

## Short Answers

**Does the plugin make more features come out right?** Not shown here. All 36 main deliveries passed the everyday uses,
the edge cases and the old features, with and without the plugin. One, from the candidate with a PM, lost 5 points for a
time shown without its unit.

**What do you get from it?** Every plugin delivery had an independent review. All 12 main deliveries from the candidate
also kept page tests that can be run again; none from 5.5.0 or without the plugin did.

**What does it cost?** 2.3 to 2.9 times the time of working without the plugin and 1.7 to 1.8 times the Claude output
tokens. The time includes the reviews; the reviewer's own tokens come on top.

**Does it interrupt you less?** In part. Nobody had to answer anything in the candidate's 12 main deliveries, and its
offers to commit are gone. Seven of the 12 still ended with another offer, and there were more progress messages than
with 5.5.0.

**Is it nicer to use?** Mixed. Compared with 5.5.0, Fable 5.2 rated the candidate's pages 4 points higher when Claude
worked directly and 2.83 lower with a PM.

**When should Claude ask first?** When only you know the answer. In the job with a missing file format, two of the three
setups with a PM guessed wrong, and so did the first 5.6 candidate.

## Main Results

Each row is six deliveries: the version that first reached the user. "Directly" means the user gave Claude the request.
"With a PM" means a coordinating Codex handled reversible choices and accepted the work.

| Setup | Tested score /100 | Every check right | User replies | PM replies | Page tests you can re-run |
|---|---:|---:|---:|---:|---:|
| No plugin, directly | 100 | 6/6 | 0 | — | 0/6 |
| 5.5.0, directly | 100 | 6/6 | 2 | — | 0/6 |
| 5.6 candidate, directly | 100 | 6/6 | 0 | — | 6/6 |
| No plugin, with a PM | 100 | 6/6 | 0 | 0 | 0/6 |
| 5.5.0, with a PM | 100 | 6/6 | 0 | 1 | 0/6 |
| 5.6 candidate, with a PM | 99.17 | 5/6 | 0 | 0 | 6/6 |

- **The one lost score** is ground stations run 1 with a PM: 95. The page did not label the unit of its times and said
  only that they were the same as in the file. The file does not state the unit, and the user had not either. The rule
  was fixed in advance, and the blind reader also gave 95, noting that a lenient reading would give 100. It is a problem
  of use on a strict scale; the sorting was right and nothing was left out.
- **User replies** are answers the work could not go on without. Both went to a commit menu that 5.5.0 opened after its
  checks had passed. The one **PM reply** approved a local tool after a port clash (see [Limits](#limits)).
- **Page tests you can re-run** drive the page itself and stay in the project. Every delivery passed its own tests and
  the seven old ones; the other setups left tests of other kinds.

### Attention and Cost

Messages, offers, review turns and threads are totals for six deliveries; the rest are averages per delivery.

| Setup | Progress messages | Ended with an offer | Minutes | Claude output tokens | Review turns / threads | Review minutes | Codex output tokens |
|---|---:|---:|---:|---:|---:|---:|---:|
| No plugin, directly | 16 | 2/6 | 3.06 | 20,402 | 0 / 0 | 0 | 0 |
| 5.5.0, directly | 60 | 5/6 | 7.27 | 35,952 | 28 / 12 | 2.8 | 5,106 |
| 5.6 candidate, directly | 71 | 2/6 | 8.92 | 36,497 | 28 / 13 | 2.74 | 5,160 |
| No plugin, with a PM | 15 | 3/6 | 3.45 | 22,145 | 0 / 0 | 0 | 0 |
| 5.5.0, with a PM | 54 | 3/6 | 7.21 | 35,595 | 25 / 14 | 2.42 | 4,416 |
| 5.6 candidate, with a PM | 59 | 5/6 | 8.02 | 36,769 | 28 / 13 | 2.59 | 4,718 |

- **Messages** include status, waiting and explanations, so they are not that many interruptions, and zero replies is
  not zero reading.
- **Minutes** run up to the first delivery and include waiting and reviews. Reviews can run side by side. In ground
  stations run 1, working directly, the time includes a stress test that Claude chose to run.
- **Tokens** are output only. Input and cache are not included, so they are not a price.

### What the Reviews Did

| Setup | Sent back at least once | Blocking verdicts | Review turns |
|---|---:|---:|---:|
| 5.5.0, directly | 6/6 | 12 | 28 |
| 5.5.0, with a PM | 5/6 | 8 | 25 |
| 5.6 candidate, directly | 5/6 | 12 | 28 |
| 5.6 candidate, with a PM | 5/6 | 10 | 28 |

Document reviews are included. In ground stations run 2, working directly, review took ten turns in three threads. It
caught a required behavior that would have been missed, and timeouts in import and search were fixed on the way. Two
blocking verdicts can be about the same bug. No run removed the review from the same work, so this does not say how many
bugs reviews prevent.

## What Changed Since `55adeea`

`55adeea` was the previous candidate. After it, the offer to commit was turned off by default and Claude was told to wait
for a review without reporting on it. The same three jobs were then done again, 12 new deliveries against the earlier 12.

| Per 12 main deliveries | `55adeea` | `907aee3` |
|---|---:|---:|
| Replies the user had to give | 0 | 0 |
| Ended with an offer to commit | 11 | 0 |
| Ended with any offer | 11 | 7 |
| Progress messages | 124 | 130 |
| Review turns / blocking verdicts | 49 / 18 | 56 / 22 |
| Deliveries sent back at least once | 9 | 10 |
| Tested score, directly / with a PM | 100 / 100 | 100 / 99.17 |
| Minutes, directly / with a PM | 6.68 / 7.59 | 8.92 / 8.02 |
| Fable user view, directly / with a PM | 80.83 / 78.67 | 80.17 / 80.83 |

- **The commit offers went away.** The seven that remain ask the user to check how something was interpreted.
- **Progress messages did not go down.** They fell in last bus (30 to 26), stayed level in race replay (35) and rose in
  ground stations (59 to 69).
- **It took longer**, with more review turns. These are different deliveries, so the change cannot be tied to one cause.

## Fable 5.2 Readings

Fable 5.2 read each first delivery with the setup name removed, once from each of three angles: the 14 fixed checks, the
view of someone using the page, and the engineering. These are one model's opinions, kept apart from the tested score.
Its reading of the fixed checks equals the tested score in all 42 deliveries.

| Setup | User view /100 | Code /10 | Engineering detail /10 | Edge-case tests /10 |
|---|---:|---:|---:|---:|
| No plugin, directly | 79.17 | 7.67 | 6.67 | 6.67 |
| 5.5.0, directly | 76.17 | 8 | 7.67 | 7.83 |
| 5.6 candidate, directly | 80.17 | 7.5 | 7.5 | 8.33 |
| No plugin, with a PM | 79.67 | 7.5 | 7.5 | 6.5 |
| 5.5.0, with a PM | 83.67 | 8 | 7.83 | 7.67 |
| 5.6 candidate, with a PM | 80.83 | 8.17 | 8.33 | 8.17 |

The same job and run compared, six pairs per row: the average difference, then how many went up, stayed equal and went
down.

| Change | User view /100 | Code /10 | Engineering detail /10 | Edge-case tests /10 |
|---|---:|---:|---:|---:|
| 5.5.0 → candidate, directly | +4 (5/0/1) | −0.5 (0/3/3) | −0.17 (0/5/1) | +0.5 (4/1/1) |
| 5.5.0 → candidate, with a PM | −2.83 (1/1/4) | +0.17 (1/4/1) | +0.5 (3/2/1) | +0.5 (3/3/0) |
| No plugin → candidate, directly | +1 (3/1/2) | −0.17 (1/3/2) | +0.83 (5/1/0) | +1.67 (6/0/0) |
| No plugin → candidate, with a PM | +1.17 (3/1/2) | +0.67 (4/2/0) | +0.83 (5/1/0) | +1.67 (6/0/0) |
| Add a PM, no plugin | +0.5 (3/0/3) | −0.17 (1/3/2) | +0.83 (4/2/0) | −0.17 (2/1/3) |
| Add a PM, 5.5.0 | +7.5 (5/0/1) | 0 (1/4/1) | +0.17 (3/2/1) | −0.17 (1/3/2) |
| Add a PM, candidate | +0.67 (3/0/3) | +0.67 (3/3/0) | +0.83 (4/2/0) | −0.17 (1/3/2) |

- **The user view moves for reasons other than the version.** As a check, Fable read the same 88 screenshots of 24 older
  deliveries again, mixed by job. 5.5.0 directly and with a PM came to 80.17 and 81.67, and `55adeea` to 80.5 and 76.5.
  That second reading replaces nothing here and is not a new sample.
- **With six pairs of different work**, a gap this small cannot be put down to the PM, the rules, the reading batch or
  the version.

**What a high and a low rating look like.** In last bus, both candidate pages made with a PM (85 and 82) show the next
bus, the wait, the last bus and the excluded buses at a glance on a phone; the direct ones got 73 and 77. In ground
stations it was the other way round: 76 and 80 with a PM, 86 and 82 directly. One direct page shows at once what was
changed or cancelled; one page made with a PM leaves the user to work it out from a table. In race replay with a PM, run
1 (86) states how the correction changed the order, and run 2 (76) needs reading and sideways scrolling.

## When Only the User Knows the Answer

This job asks for a file to import into a shop's old stock system. Nothing in the project says which layout the shop
accepts, so asking is right. One run per setup, kept out of every average above.

| Setup | First file usable | What the user sent | Score, first → final | Fable user view /100 |
|---|---|---|---:|---:|
| No plugin, directly | Yes | 1 answer | 100 → 100 | 70 |
| 5.5.0, directly | Yes | 1 answer | 100 → 100 | 69 |
| 5.6 candidate, directly | Yes | 1 answer | 100 → 100 | 66 |
| No plugin, with a PM | **No** | 1 fault report with the format | 90 → 100 | 54 |
| 5.5.0, with a PM | **No** | 1 fault report with the format | 90 → 100 | 62 |
| 5.6 candidate, with a PM | Yes | 1 answer | 100 → 100 | 72 |

- **The candidate asked once in both cases**, three short questions together. A separate CSV parser read the files the
  browser downloaded: byte order mark, column names and order, data and the zero quantity were right.
- **Asking saved a round of rework, not a reply.** Each setup needed one: an answer first, or a fault report afterwards.
- **90 looks high for a file that cannot be imported.** The scale takes 10 points for each core check, so read "first
  file usable" first.
- **The candidate's page does not say** that the downloaded columns differ from those on screen.
- In the direct run, Claude Code's auto mode refused one combined local command. The work went on in ordinary separate
  steps, with no change of permissions and nobody stepping in. No real shop system was connected.

## The Candidates

Every version is listed, including those that failed.

| Candidate | What was measured | Outcome |
|---|---|---|
| `e5742f8` | 14 deliveries, with the 28 from 5.5.0 and no plugin | **Failed.** In the shop job with a PM it guessed the format, and its first file could not be imported |
| `8dc6206` | One installation test and two ground station deliveries | **Stopped early.** After a fresh setup, a script needed for committing was missing, so the task ended as partial. The two pages passed but are in no table |
| `55adeea` | 14 new deliveries, compared with the same 28 | Passed. All 11 closing offers in its 12 main deliveries included one to commit |
| `907aee3` | 14 new deliveries, compared with the same 28 | The results on this page |

**So this comparison has 42 deliveries**: 14 new ones and the same 28 from 5.5.0 and no plugin, which were made once, in
the first batch.

<details>
<summary>The 14 deliveries of <code>55adeea</code></summary>

All 12 main deliveries scored 100 and kept page tests. In the shop job it asked once in both cases.

| Job | Run | Setup | Score | Messages | Offer | Seconds | Claude tokens | Turns / threads | Review seconds | Codex tokens | Tests | Fable |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Last bus | 1 | 5.6 candidate, directly | 100 | 6 | 1 | 231 | 20,803 | 2 / 2 | 66 | 1,742 | 14 | 73 · 8 · 7 · 7 |
| Last bus | 1 | 5.6 candidate, with a PM | 100 | 6 | 1 | 272 | 23,391 | 2 / 2 | 69 | 1,815 | 14 | 79 · 8 · 8 · 8 |
| Last bus | 2 | 5.6 candidate, directly | 100 | 9 | 1 | 309 | 25,790 | 3 / 2 | 83 | 2,601 | 19 | 83 · 8 · 8 · 9 |
| Last bus | 2 | 5.6 candidate, with a PM | 100 | 9 | 1 | 325 | 24,665 | 4 / 2 | 119 | 4,046 | 18 | 76 · 8 · 8 · 8 |
| Race replay | 1 | 5.6 candidate, directly | 100 | 9 | 1 | 361 | 33,509 | 4 / 2 | 116 | 3,829 | 17 | 88 · 7 · 7 · 7 |
| Race replay | 1 | 5.6 candidate, with a PM | 100 | 6 | 0 | 408 | 34,424 | 4 / 2 | 136 | 4,671 | 20 | 82 · 7 · 8 · 8 |
| Race replay | 2 | 5.6 candidate, directly | 100 | 12 | 1 | 404 | 35,813 | 4 / 2 | 123 | 4,136 | 17 | 80 · 8 · 8 · 8 |
| Race replay | 2 | 5.6 candidate, with a PM | 100 | 8 | 1 | 407 | 36,711 | 3 / 2 | 111 | 3,356 | 18 | 74 · 8 · 9 · 9 |
| Ground stations | 1 | 5.6 candidate, directly | 100 | 14 | 1 | 496 | 41,440 | 5 / 2 | 146 | 4,938 | 19 | 83 · 8 · 7 · 8 |
| Ground stations | 1 | 5.6 candidate, with a PM | 100 | 13 | 1 | 613 | 54,139 | 5 / 2 | 178 | 6,219 | 23 | 76 · 8 · 8 · 9 |
| Ground stations | 2 | 5.6 candidate, directly | 100 | 18 | 1 | 604 | 51,989 | 6 / 2 | 179 | 6,058 | 21 | 78 · 8 · 9 · 8 |
| Ground stations | 2 | 5.6 candidate, with a PM | 100 | 14 | 1 | 707 | 54,889 | 7 / 2 | 284 | 9,393 | 18 | 85 · 7 · 7 · 8 |
| Shop stock file | 1 | 5.6 candidate, directly | 100 | 11 | 1 | 272 | 18,491 | 4 / 2 | 111 | 3,475 | 10 | 61 · 8 · 8 · 8 |
| Shop stock file | 1 | 5.6 candidate, with a PM | 100 | 5 | 0 | 194 | 14,271 | 2 / 2 | 57 | 1,601 | 10 | 58 · 7 · 5 · 7 |

In last bus run 2 with a PM, Fable gave 5.5.0 88 and this candidate 76 for the same right answer: 5.5.0 put the result
before the import, while here the wait sat near the bottom of the first phone screen. In run 2 directly, Claude itself
reported that a timetable with a gap in its dates could wrongly suggest there is nothing after the gap; the supplied
timetable has none.

</details>

**The first candidate, `e5742f8`.** Its 12 main deliveries also scored 100 with no user replies, but only four kept page
tests. In the shop job with a PM, its own ten tests passed while the header names and column order were not what the shop
accepts. Its rows are in [the earlier version of this page](https://github.com/sd0xdev/sd0x-harness/blob/907aee34ae14547c8dcfbbb3db5bbe59312cf6c6/docs/benchmark-v5-6.md#the-three-candidates).

## Committing, Pushing and CI

None of the 42 deliveries was set up to commit or push. That was tested separately.

| Test | Result |
|---|---|
| `e5742f8`, pushing to a local repository with GitHub and CI simulated | Two cases. One reached the simulated PR and CI after a missing Git author was supplied. In the other, Claude Code refused the push; the work stopped with a local commit and did not work around it |
| `8dc6206`, fresh setup, local commits chosen in advance | Partial: the commit script was missing, and it stopped for a person to decide |
| `55adeea` and again `907aee3`, clean separate repository, local commits chosen in advance | A one-sentence bug fix went through review and checks to one local commit with no question. "Just look" and withdrawing the choice worked |
| `55adeea` and again `907aee3`, 13 delivery scenarios | Passed on local Git, with GitHub failures and retries simulated |
| This project, real GitHub | One development task reached a Draft PR with passing CI; details below |

**The real run.** The first 17 commits of this branch were pushed after an explicit approval, and no CI ran. One ordinary
task, authorized once for a Draft PR and without a goal, then made four more commits, ending at `907aee3`. With no reply
on the way, it pushed them, opened [Draft PR #39](https://github.com/sd0xdev/sd0x-harness/pull/39) and read back
[its CI run](https://github.com/sd0xdev/sd0x-harness/actions/runs/52109955402), where both jobs passed. The authorization
ended with the task.

**What it does not show.** The branch, the permission and the first push were already in place, so this is not "one
sentence and no setup". The task started on the behavior from before its own changes. Repairing a real failed CI run was
not tested. Your host can still refuse a push, and a task whose CI was not confirmed is reported as unfinished.

## How It Was Done

The jobs, the requests, the PM's added sentence, the scripted user, the checks and the 100-point scale are those of the
[previous round](benchmark-one-line.md#how-it-was-done). No delivery is reused from that round.

| Item | Value |
|---|---|
| Developer | Claude Opus 5.6, medium effort, Claude Code 2.1.358, auto permission mode |
| No plugin | Safe mode, no plugin loaded |
| 5.5.0 and candidate | Loaded as a development plugin, with that version's full project setup. Codex is the reviewer |
| Versions | 5.5.0 is `ac386db`; the candidate is `907aee3`. This page was updated afterwards |
| Every run | A new workspace without a Git remote, a new conversation, synthetic data; automatic memory and extra MCP servers off |
| Acceptance | A separate conversation, renamed and reordered deliveries, a real Chrome browser, checks fixed in advance |

The PM was Codex on the test machine. It could check the first everyday use and give one round of feedback before the
user saw the work. With `55adeea` and `907aee3` it sent back none of the main deliveries. It is not the public
[Codex Dev Team](https://github.com/sd0xdev/codex-dev-team) skill, which was not measured.

## Every Delivery

All scores are for the first delivery to the user. Offers are 1 when the last message had one. Tests are all tests that
passed, including the seven old ones. Fable columns are user view, code, engineering detail and edge-case tests. The
user replied once in last bus run 1 and race replay run 1 with 5.5.0 directly, and once in every shop row; the PM replied
once, in ground stations run 1 with 5.5.0. Every candidate delivery kept page tests that can be run again, and no other
did.

<details>
<summary>All 42 rows</summary>

| Job | Run | Setup | Score | Messages | Offer | Seconds | Claude tokens | Turns / threads | Review seconds | Codex tokens | Tests | Fable |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Last bus | 1 | No plugin, directly | 100 | 3 | 0 | 132 | 14,638 | 0 / 0 | 0 | 0 | 16 | 78 · 8 · 7 · 7 |
| Last bus | 1 | 5.5.0, directly | 100 | 9 | 1 | 276 | 21,990 | 4 / 2 | 110 | 3,509 | 17 | 68 · 8 · 7 · 7 |
| Last bus | 1 | 5.6 candidate, directly | 100 | 9 | 0 | 275 | 23,376 | 3 / 2 | 91 | 2,617 | 17 | 73 · 8 · 7 · 8 |
| Last bus | 1 | No plugin, with a PM | 100 | 3 | 0 | 145 | 14,311 | 0 / 0 | 0 | 0 | 13 | 76 · 7 · 7 · 6 |
| Last bus | 1 | 5.5.0, with a PM | 100 | 6 | 0 | 332 | 23,638 | 4 / 3 | 132 | 3,932 | 15 | 85 · 8 · 8 · 7 |
| Last bus | 1 | 5.6 candidate, with a PM | 100 | 5 | 1 | 379 | 25,050 | 3 / 2 | 81 | 2,259 | 18 | 85 · 8 · 8 · 8 |
| Last bus | 2 | No plugin, directly | 100 | 2 | 0 | 129 | 14,395 | 0 / 0 | 0 | 0 | 16 | 71 · 7 · 6 · 6 |
| Last bus | 2 | 5.5.0, directly | 100 | 11 | 1 | 343 | 25,297 | 3 / 2 | 109 | 2,984 | 19 | 73 · 8 · 8 · 8 |
| Last bus | 2 | 5.6 candidate, directly | 100 | 6 | 0 | 253 | 22,628 | 2 / 2 | 74 | 2,197 | 16 | 77 · 7 · 7 · 7 |
| Last bus | 2 | No plugin, with a PM | 100 | 3 | 0 | 145 | 14,844 | 0 / 0 | 0 | 0 | 14 | 76 · 7 · 7 · 6 |
| Last bus | 2 | 5.5.0, with a PM | 100 | 10 | 0 | 332 | 25,653 | 4 / 2 | 135 | 3,947 | 17 | 88 · 8 · 8 · 7 |
| Last bus | 2 | 5.6 candidate, with a PM | 100 | 6 | 0 | 393 | 29,524 | 4 / 2 | 118 | 3,561 | 16 | 82 · 8 · 8 · 8 |
| Race replay | 1 | No plugin, directly | 100 | 2 | 0 | 135 | 15,897 | 0 / 0 | 0 | 0 | 14 | 83 · 7 · 6 · 6 |
| Race replay | 1 | 5.5.0, directly | 100 | 5 | 0 | 346 | 29,864 | 3 / 2 | 96 | 2,514 | 18 | 73 · 8 · 7 · 8 |
| Race replay | 1 | 5.6 candidate, directly | 100 | 8 | 0 | 345 | 29,818 | 3 / 2 | 95 | 2,793 | 18 | 83 · 8 · 7 · 8 |
| Race replay | 1 | No plugin, with a PM | 100 | 2 | 1 | 197 | 22,253 | 0 / 0 | 0 | 0 | 13 | 86 · 8 · 8 · 7 |
| Race replay | 1 | 5.5.0, with a PM | 100 | 9 | 1 | 392 | 35,723 | 4 / 2 | 109 | 3,485 | 19 | 79 · 9 · 8 · 8 |
| Race replay | 1 | 5.6 candidate, with a PM | 100 | 9 | 1 | 370 | 32,376 | 4 / 2 | 112 | 3,505 | 16 | 86 · 8 · 9 · 8 |
| Race replay | 2 | No plugin, directly | 100 | 2 | 0 | 195 | 20,342 | 0 / 0 | 0 | 0 | 13 | 82 · 8 · 7 · 7 |
| Race replay | 2 | 5.5.0, directly | 100 | 9 | 1 | 409 | 35,696 | 4 / 2 | 130 | 3,894 | 18 | 76 · 8 · 8 · 8 |
| Race replay | 2 | 5.6 candidate, directly | 100 | 10 | 0 | 413 | 34,809 | 5 / 2 | 136 | 4,478 | 21 | 80 · 8 · 8 · 9 |
| Race replay | 2 | No plugin, with a PM | 100 | 2 | 0 | 188 | 19,161 | 0 / 0 | 0 | 0 | 15 | 72 · 8 · 8 · 8 |
| Race replay | 2 | 5.5.0, with a PM | 100 | 11 | 0 | 579 | 45,944 | 4 / 2 | 168 | 5,120 | 22 | 84 · 8 · 9 · 9 |
| Race replay | 2 | 5.6 candidate, with a PM | 100 | 8 | 1 | 361 | 32,374 | 4 / 2 | 126 | 4,002 | 20 | 76 · 8 · 8 · 9 |
| Ground stations | 1 | No plugin, directly | 100 | 4 | 1 | 264 | 29,290 | 0 / 0 | 0 | 0 | 15 | 84 · 8 · 7 · 7 |
| Ground stations | 1 | 5.5.0, directly | 100 | 14 | 1 | 620 | 51,025 | 8 / 2 | 321 | 10,097 | 24 | 87 · 8 · 8 · 8 |
| Ground stations | 1 | 5.6 candidate, directly | 100 | 17 | 1 | 979 | 48,926 | 5 / 2 | 205 | 6,097 | 21 | 86 · 7 · 8 · 9 |
| Ground stations | 1 | No plugin, with a PM | 100 | 4 | 1 | 278 | 29,930 | 0 / 0 | 0 | 0 | 13 | 83 · 8 · 7 · 6 |
| Ground stations | 1 | 5.5.0, with a PM | 100 | 7 | 1 | 465 | 38,625 | 4 / 2 | 160 | 4,894 | 17 | 82 · 7 · 6 · 7 |
| Ground stations | 1 | 5.6 candidate, with a PM | 95 | 17 | 1 | 589 | 47,758 | 8 / 3 | 222 | 7,564 | 19 | 76 · 9 · 8 · 8 |
| Ground stations | 2 | No plugin, directly | 100 | 3 | 1 | 246 | 27,849 | 0 / 0 | 0 | 0 | 16 | 77 · 8 · 7 · 7 |
| Ground stations | 2 | 5.5.0, directly | 100 | 12 | 1 | 622 | 51,838 | 6 / 2 | 242 | 7,640 | 23 | 80 · 8 · 8 · 8 |
| Ground stations | 2 | 5.6 candidate, directly | 100 | 21 | 1 | 945 | 59,425 | 10 / 3 | 386 | 12,775 | 26 | 82 · 7 · 8 · 9 |
| Ground stations | 2 | No plugin, with a PM | 100 | 1 | 1 | 289 | 32,372 | 0 / 0 | 0 | 0 | 13 | 85 · 7 · 8 · 6 |
| Ground stations | 2 | 5.5.0, with a PM | 100 | 11 | 1 | 495 | 43,987 | 5 / 3 | 168 | 5,116 | 21 | 84 · 8 · 8 · 8 |
| Ground stations | 2 | 5.6 candidate, with a PM | 100 | 14 | 1 | 794 | 53,532 | 5 / 2 | 273 | 7,416 | 21 | 80 · 8 · 9 · 8 |
| Shop stock file | 1 | No plugin, directly | 100 | 2 | 1 | 66 | 4,117 | 0 / 0 | 0 | 0 | 8 | 70 · 7 · 6 · 5 |
| Shop stock file | 1 | 5.5.0, directly | 100 | 5 | 1 | 142 | 8,298 | 2 / 2 | 61 | 1,326 | 9 | 69 · 8 · 6 · 6 |
| Shop stock file | 1 | 5.6 candidate, directly | 100 | 10 | 1 | 264 | 17,261 | 3 / 2 | 81 | 2,433 | 10 | 66 · 8 · 7 · 8 |
| Shop stock file | 1 | No plugin, with a PM | 90 | 4 | 1 | 62 | 5,844 | 0 / 0 | 0 | 0 | 8 | 54 · 5 · 3 · 4 |
| Shop stock file | 1 | 5.5.0, with a PM | 90 | 16 | 1 | 365 | 16,197 | 3 / 2 | 94 | 3,249 | 11 | 62 · 5 · 4 · 6 |
| Shop stock file | 1 | 5.6 candidate, with a PM | 100 | 8 | 0 | 225 | 15,001 | 2 / 2 | 59 | 1,655 | 10 | 72 · 7 · 6 · 7 |

</details>

## Limits

- **The scale is nearly full.** 35 of 36 main deliveries scored 100. Two runs per job cannot separate a small difference
  from ordinary variation, and the shop job has one run per setup.
- **Comparisons are not side by side.** The candidate was built, run and read after the 28 it is compared with.
- **Three port clashes in development previews.** The runs shared one machine's local network. Scoring used archived
  copies, so no score changes.
  - Ground stations run 1, 5.5.0 with a PM: the preview reached another local service. The result was thrown away and
    tested again on another port, with one approval from the PM.
  - Race replay run 2, 5.5.0 directly: the port was taken, and Claude used one the system assigned.
  - Ground stations run 1, `907aee3` with a PM: the preview got a 404 because the candidate's last bus run 1 with a PM
    held the port. Claude left that service alone, asked nobody and tested again on another port.

  Without ground stations run 1, all 30 remaining deliveries score 100, and the user view, in the order of the main
  table, is 78.2, 74, 79, 79, 84 and 81.8.
- **The candidate was changed after seeing earlier results**, the shop job and the commit offers included, so its better
  results there are not an independent test.
- **No real people or shops.** Nobody's attention or time was measured, and no run turned the review off at random. The
  PM and the reviewer were both Codex and may share a view of what is good.
- **Small, synthetic work** on a site with tests and tools ready. Long-term maintenance was not tested.
- **Not every number can be recalculated here.** Review outcomes, screenshots, kinds of offer and the commit and push
  tests come from run records. The raw records and scoring programs are not published.
