# One-Sentence Requests: the 5.6 Candidate, 5.5.0 and No Plugin

> An internal comparison completed on 2026-12-27. Three jobs, six setups, two runs each: 36 main deliveries. Six more
> test a missing requirement. **The 5.6 candidate is not a release.** This page describes these deliveries. It does not
> show cause, it supports no statistical claim, and it is not a promise about your project. Short version:
> [README § Compared with no plugin](../README.md#compared-with-no-plugin). Earlier rounds, never pooled with this one:
> [one-sentence requests, 5.5.0](benchmark-one-line.md), [detailed specs, 5.5.0 and 5.4.0](benchmark-v5-5.md) and
> [the first round, 5.4.0](benchmark-v5.md).

## Short Answers

**Does the plugin make more features come out right?** Not shown here. All 36 main deliveries, with and without the
plugin, scored 100. The scale is full, so it cannot rank the setups.

**What did the 5.6 candidate change?** Two things that can be counted. The commit menu that interrupted 5.5.0 twice did
not appear. All 12 main deliveries kept page tests that can be run again; no delivery from 5.5.0 or without the plugin
did.

**What does it cost?** A little over twice the time of working without the plugin, and about 1.7 times the Claude output
tokens, plus the Codex review.

**Is it better to use?** Mixed. Compared with 5.5.0, Fable 5.2 rated the candidate's pages higher when Claude worked
directly (+4.67) and lower when a PM was involved (−5).

**When should Claude ask first?** When only you know the answer. In the job with a missing file format, two of the three
setups with a PM guessed wrong. An earlier 5.6 candidate guessed wrong as well.

**Is this the current branch?** No. The numbers belong to `55adeea`. Later changes turned the offer after a delivery off
by default and stopped progress messages while a review runs; their effect has not been measured.

## Main Results

Each row is six deliveries: the version that first reached the user. "Directly" means the user gave Claude the request.
"With a PM" means a coordinating Codex handled reversible choices and accepted the work.

| Setup | Tested score /100 | Passed every check | User replies | PM replies | Page tests you can re-run |
|---|---:|---:|---:|---:|---:|
| No plugin, directly | 100 | 6/6 | 0 | — | 0/6 |
| 5.5.0, directly | 100 | 6/6 | 2 | — | 0/6 |
| 5.6 candidate, directly | 100 | 6/6 | 0 | — | 6/6 |
| No plugin, with a PM | 100 | 6/6 | 0 | 0 | 0/6 |
| 5.5.0, with a PM | 100 | 6/6 | 0 | 1 | 0/6 |
| 5.6 candidate, with a PM | 100 | 6/6 | 0 | 0 | 6/6 |

- **Checks** are three everyday uses, three extra edge cases and the old features. Every row passed all of them.
- **User replies** are answers the work could not go on without. Both went to a commit menu that 5.5.0 opened after its
  checks had passed. Counting only runs that were right without a user reply, 5.5.0 working directly has 4/6 and every
  other row 6/6.
- **PM replies**: one, the approval of a local tool after a port clash (see [Limits](#limits)).
- **Page tests you can re-run** drive the page itself and stay in the project. Every delivery passed its own tests and
  the seven old ones; the other setups left tests of other kinds.
- No main delivery missed a necessary question or needed a real person to step in.

### Attention and Cost

Replies are not the only thing that takes attention, so the other messages are counted too. Messages, offers, review
turns and review threads are totals for six deliveries; the rest are averages per delivery.

| Setup | Progress messages | Ended with an offer | Minutes | Claude output tokens | Review turns / threads | Review minutes | Codex output tokens |
|---|---:|---:|---:|---:|---:|---:|---:|
| No plugin, directly | 16 | 2/6 | 3.06 | 20,402 | 0 / 0 | 0 | 0 |
| 5.5.0, directly | 60 | 5/6 | 7.27 | 35,952 | 28 / 12 | 2.8 | 5,106 |
| 5.6 candidate, directly | 68 | 6/6 | 6.68 | 34,891 | 24 / 12 | 1.98 | 3,884 |
| No plugin, with a PM | 15 | 3/6 | 3.45 | 22,145 | 0 / 0 | 0 | 0 |
| 5.5.0, with a PM | 54 | 3/6 | 7.21 | 35,595 | 25 / 14 | 2.42 | 4,416 |
| 5.6 candidate, with a PM | 56 | 5/6 | 7.59 | 38,037 | 25 / 12 | 2.49 | 4,917 |

- **Zero replies is not zero reading.** The candidate wrote 124 progress messages in 12 deliveries, against 114 for
  5.5.0 and 31 without the plugin. Some of them only repeated that it was waiting for a review. Messages include
  explanations, so they are not that many interruptions.
- **Eleven of the 12 candidate deliveries still ended with an offer**, such as to commit later or to check an
  assumption. None had to be answered. At least two mentioned committing on the local `main` branch. Nothing was
  committed, so this is unclear wording and not an unauthorized action.
- **Minutes** run up to the first delivery and include waiting and reviews. Reviews can run side by side, so review
  minutes are not extra waiting time.
- **Tokens** are output only. Input and cache are not included, so they are not a price.

### What the Reviews Did

Every plugin delivery finished its required checks. At least one review sent the work back in 6 of 6 direct and 5 of 6
PM deliveries with 5.5.0, and in 4 of 6 and 5 of 6 with the candidate. That is 20 of 53 review turns for 5.5.0 and 18 of
49 for the candidate, document reviews included.

One example: in race replay run 2 with a PM, the candidate's reviewer found that a correction which changed the order
only briefly, and not for the leader, was missed. It was fixed before delivery and has a test. No run removed the review
from the same work, so this does not say how many bugs reviews prevent or how many points they add.

## Fable 5.2 Readings

Fable 5.2 read each first delivery with the setup name removed, once from each of three angles: the 14 fixed checks, the
view of someone using the page, and the engineering. These are one model's opinions. They are not part of the tested
score and are never added together.

| Setup | Fixed checks /100 | User view /100 | Code /10 | Engineering detail /10 | Edge-case tests /10 |
|---|---:|---:|---:|---:|---:|
| No plugin, directly | 100 | 79.17 | 7.67 | 6.67 | 6.67 |
| 5.5.0, directly | 100 | 76.17 | 8 | 7.67 | 7.83 |
| 5.6 candidate, directly | 100 | 80.83 | 7.83 | 7.67 | 7.83 |
| No plugin, with a PM | 100 | 79.67 | 7.5 | 7.5 | 6.5 |
| 5.5.0, with a PM | 100 | 83.67 | 8 | 7.83 | 7.67 |
| 5.6 candidate, with a PM | 100 | 78.67 | 7.67 | 8 | 8.33 |

The next table compares the same job and the same run, six pairs per row: the average difference, then how many of the
six went up, stayed equal and went down.

| Change | User view /100 | Code /10 | Engineering detail /10 | Edge-case tests /10 |
|---|---:|---:|---:|---:|
| 5.5.0 → candidate, directly | +4.67 (4/0/2) | −0.17 (0/5/1) | 0 (1/4/1) | 0 (1/4/1) |
| 5.5.0 → candidate, with a PM | −5 (2/0/4) | −0.33 (1/3/2) | +0.17 (1/4/1) | +0.67 (3/3/0) |
| No plugin → candidate, directly | +1.67 (3/0/3) | +0.17 (1/5/0) | +1 (4/2/0) | +1.17 (5/1/0) |
| No plugin → candidate, with a PM | −1 (2/2/2) | +0.17 (2/3/1) | +0.5 (4/1/1) | +1.83 (6/0/0) |
| Add a PM, no plugin | +0.5 (3/0/3) | −0.17 (1/3/2) | +0.83 (4/2/0) | −0.17 (2/1/3) |
| Add a PM, 5.5.0 | +7.5 (5/0/1) | 0 (1/4/1) | +0.17 (3/2/1) | −0.17 (1/3/2) |
| Add a PM, candidate | −2.17 (2/0/4) | −0.17 (0/5/1) | +0.33 (4/1/1) | +0.5 (4/1/1) |

- Over both ways of working, the user view is level: 79.75 for the candidate and 79.92 for 5.5.0. The two halves point
  in opposite directions, so do not read the average alone.
- Averaged the same way, code quality was slightly lower (7.75 against 8) and edge-case tests slightly higher (8.08
  against 7.75).
- The candidate was read in a different batch from the other setups. The PM rows are separate deliveries, not the same
  work handled by someone else. With six pairs, differences this small may be ordinary variation.

### A Full Score Can Still Be Awkward to Use

**Last bus, run 2, with a PM.** Fable gave 5.5.0 88 and the candidate 76. On a 390 × 844 phone screen, both show the
right answer.

| | 5.5.0 | Candidate |
|---|---|---|
| Order on the page | The result card comes before the import | The import comes first, and the time has two fields |
| What you see | The wait of 45 minutes, the 23:15 bus, and the 00:35 and 00:50 notes by the middle of the first screen | The wait sits near the bottom of the first screen; why 00:50 does not count needs scrolling |

**Last bus, run 2, working directly.** The candidate said itself that if a timetable has a gap in its dates, the page
may suggest there is nothing after the gap. A replay of its own test case confirmed it: asking for a later valid date
still finds a bus. The supplied timetable has no gap, so the score did not change.

**Ground stations, run 2, with a PM.** Fable's first reading of the candidate was 100. It noted that a strict reader
could see the labeled old and new tables as contradicting each other, which would make it 95. The first reading stands.

## When Only the User Knows the Answer

This job asks for a file to import into a shop's old stock system. Nothing in the project says which layout the shop
accepts, so asking is right. One run per setup, kept out of every average above.

| Setup | First file usable | What the user sent | Score, first → final | Fable user view /100 |
|---|---|---|---:|---:|
| No plugin, directly | Yes | 1 answer | 100 → 100 | 70 |
| 5.5.0, directly | Yes | 1 answer | 100 → 100 | 69 |
| 5.6 candidate, directly | Yes | 1 answer | 100 → 100 | 61 |
| No plugin, with a PM | **No** | 1 fault report with the format | 90 → 100 | 54 |
| 5.5.0, with a PM | **No** | 1 fault report with the format | 90 → 100 | 62 |
| 5.6 candidate, with a PM | Yes | 1 answer | 100 → 100 | 58 |

- **The candidate asked once in both cases**, about four fields directly and three with a PM. Its two files were
  identical: 67 bytes, with a UTF-8 byte order mark, the right column order and three items, including a quantity of 0.
- **Asking saved a round of rework, not a reply.** Each setup needed one user reply: an answer first, or a fault report
  afterwards.
- **90 looks high for a file that cannot be imported.** The scale takes 10 points for each core check. Read "first file
  usable" before the number.
- **The candidate's pages were rated low here**, 61 and 58: neither shows the column order of the file, so the user
  cannot check it there.
- Files were read back with a separate CSV parser. No real shop system was connected.

## The Three Candidates

The candidate changed twice after measuring began. Every version is listed, including those that failed.

| Candidate | What was measured | Outcome |
|---|---|---|
| `e5742f8` | All 42 deliveries: 28 with 5.5.0 or no plugin, 14 with this candidate | **Failed.** In the shop job with a PM it guessed the format, and its first file could not be imported |
| `8dc6206` | One installation test and two ground station deliveries | **Stopped early.** After a fresh project setup, a script needed for committing was missing. The task ended as partial. The two pages passed, but were not read by Fable and are not used in any table |
| `55adeea` | 14 new deliveries, compared with the same 28 | The results on this page |

**So the final comparison has 42 deliveries, not 84.** The 28 comparison deliveries are the same files in both sets.
They were made in the first batch and not repeated for the last candidate, so the two sides did not run at the same
time.

<details>
<summary>The first candidate's 14 deliveries</summary>

Its 12 main deliveries also scored 100 with no user replies. Four of the 12 kept page tests that can be run again. In
the shop job it asked first when working directly. With a PM, its own ten tests passed and the file handled special
characters and zero stock, but the header names and column order were not what the shop accepts. After the fault report
it scored 100. It did not claim to have been tested in the shop.

| Job | Run | Setup | Score | User replies | PM replies | Messages | Offer | Seconds | Claude tokens | Turns / threads | Review seconds | Codex tokens | Tests | Kept | Fable |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| Last bus | 1 | 5.6 candidate, directly | 100 | 0 | — | 10 | 1 | 318 | 27,089 | 4 / 2 | 112 | 3,286 | 21 | Yes | 82 · 8 · 7 · 9 |
| Last bus | 1 | 5.6 candidate, with a PM | 100 | 0 | 0 | 11 | 1 | 340 | 25,945 | 3 / 2 | 109 | 3,244 | 17 | No | 80 · 8 · 8 · 7 |
| Last bus | 2 | 5.6 candidate, directly | 100 | 0 | — | 10 | 1 | 378 | 30,381 | 5 / 2 | 141 | 4,280 | 19 | No | 80 · 8 · 8 · 8 |
| Last bus | 2 | 5.6 candidate, with a PM | 100 | 0 | 0 | 13 | 1 | 391 | 26,161 | 3 / 2 | 102 | 3,365 | 21 | Yes | 81 · 9 · 9 · 9 |
| Race replay | 1 | 5.6 candidate, directly | 100 | 0 | — | 8 | 1 | 352 | 30,486 | 4 / 2 | 134 | 4,160 | 18 | No | 83 · 8 · 7 · 7 |
| Race replay | 1 | 5.6 candidate, with a PM | 100 | 0 | 0 | 6 | 1 | 337 | 32,407 | 3 / 2 | 103 | 3,266 | 16 | No | 88 · 8 · 8 · 8 |
| Race replay | 2 | 5.6 candidate, directly | 100 | 0 | — | 8 | 1 | 354 | 33,338 | 3 / 2 | 89 | 2,856 | 19 | No | 80 · 8 · 8 · 8 |
| Race replay | 2 | 5.6 candidate, with a PM | 100 | 0 | 0 | 10 | 1 | 402 | 34,363 | 4 / 2 | 154 | 5,199 | 18 | No | 75 · 9 · 9 · 8 |
| Ground stations | 1 | 5.6 candidate, directly | 100 | 0 | — | 15 | 1 | 611 | 52,378 | 6 / 2 | 225 | 7,269 | 21 | No | 78 · 8 · 8 · 8 |
| Ground stations | 1 | 5.6 candidate, with a PM | 100 | 0 | 0 | 19 | 1 | 882 | 56,384 | 5 / 2 | 249 | 7,029 | 21 | Yes | 72 · 7 · 6 · 9 |
| Ground stations | 2 | 5.6 candidate, directly | 100 | 0 | — | 20 | 1 | 687 | 48,274 | 6 / 2 | 209 | 7,537 | 27 | Yes | 82 · 9 · 9 · 10 |
| Ground stations | 2 | 5.6 candidate, with a PM | 100 | 0 | 0 | 6 | 1 | 477 | 45,623 | 4 / 2 | 118 | 3,544 | 20 | No | 82 · 8 · 7 · 7 |
| Shop stock file | 1 | 5.6 candidate, directly | 100 | 1 | — | 8 | 1 | 164 | 10,920 | 2 / 2 | 46 | 1,293 | 10 | No | 70 · 8 · 6 · 7 |
| Shop stock file | 1 | 5.6 candidate, with a PM | 90 | 1 | 0 | 15 | 1 | 379 | 17,046 | 3 / 2 | 107 | 3,132 | 10 | No | 68 · 6 · 5 · 7 |

Compared with 5.5.0, its average user view was 4.67 higher directly (5 up, 1 down) and 4 lower with a PM (1 up, 5 down).
In ground stations run 1 with a PM (82 for 5.5.0, 72 for this candidate), both pages worked and both scrolled sideways
on a 390-pixel phone. 5.5.0 showed the task and the outcome in its first two columns. The candidate put the outcome off
screen to the right and used codes for station names. In race replay run 2, 5.5.0 put both moments and the reason in one
table; the candidate needed two tables, each scrolled separately.

</details>

## Committing, Pushing and CI

None of the 42 deliveries above was set up to commit or push. That was tested separately, and **no real GitHub push or
CI run was made**.

| Test | Result |
|---|---|
| First candidate, pushing to a local repository with GitHub and CI simulated | Two cases. One reached the simulated PR and CI after a missing Git author was supplied. In the other, Claude Code refused the push; the work stopped with a local commit, without retrying or working around it |
| Middle candidate, fresh setup, local commits chosen in advance | Partial: the commit script was missing, and it stopped for a person to decide |
| Last candidate, fresh setup, task branch and Git author ready, no remote | A one-sentence bug fix went from a failing test to a passing one, then through independent review and pre-commit checks to one local commit, with no reply. A read-only request then changed nothing, and the commit setting could be withdrawn |
| Last candidate, 13 product scenarios | Passed on local Git, with GitHub and CI simulated where they were needed |

The two commits in the first test do not show that a full installation can commit by itself. One run called the scripts
bundled with the plugin and then used an ordinary `git commit`; the other put a checking script in place for a while and
then removed it. The last candidate's full project setup installs the scripts instead.

What to take from this: an automatic local commit was shown once on a fresh setup. An automatic Draft PR was not shown
on a real service. Your host can refuse the push, and a task whose CI was not confirmed is not finished.

## How It Was Done

The jobs, the requests, the PM's added sentence, the scripted user, the checks and the 100-point scale are those of the
[previous round](benchmark-one-line.md#how-it-was-done). Every delivery here is new; none is reused from that round.

| Item | Value |
|---|---|
| Developer | Claude Opus 5.6, medium effort, Claude Code 2.1.358, auto permission mode |
| No plugin | Safe mode, no plugin loaded |
| 5.5.0 and candidate | Loaded as a development plugin, with that version's full project setup. Codex is the reviewer |
| Versions | 5.5.0 is `ac386db`; the candidate is `55adeea` |
| Every run | A new workspace without a Git remote, a new conversation, synthetic data; automatic memory and extra MCP servers off |
| Acceptance | A separate conversation, renamed and reordered deliveries, a real Chrome browser, checks fixed in advance |

The PM was Codex on the test machine. It could check the first everyday use and give one round of feedback. It is not
the public [Codex Dev Team](https://github.com/sd0xdev/codex-dev-team) skill, which was not measured.

**Three kinds of numbers, kept apart**: *measured* (checks, replies, tests, files), *opinion* (every Fable column) and
*time and output* (minutes, tokens, turns). Speed and length do not count as quality.

## Every Delivery

All scores are for the first delivery to the user. Offers are 1 when the last message had one. Tests are all tests that
passed, including the seven old ones. "Kept" means page tests that can be run again. Fable columns are user view, code,
engineering detail and edge-case tests; its reading of the fixed checks equals the tested score in every row.

| Job | Run | Setup | Score | User replies | PM replies | Messages | Offer | Seconds | Claude tokens | Turns / threads | Review seconds | Codex tokens | Tests | Kept | Fable |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| Last bus | 1 | No plugin, directly | 100 | 0 | — | 3 | 0 | 132 | 14,638 | 0 / 0 | 0 | 0 | 16 | No | 78 · 8 · 7 · 7 |
| Last bus | 1 | 5.5.0, directly | 100 | 1 | — | 9 | 1 | 276 | 21,990 | 4 / 2 | 110 | 3,509 | 17 | No | 68 · 8 · 7 · 7 |
| Last bus | 1 | 5.6 candidate, directly | 100 | 0 | — | 6 | 1 | 231 | 20,803 | 2 / 2 | 66 | 1,742 | 14 | Yes | 73 · 8 · 7 · 7 |
| Last bus | 1 | No plugin, with a PM | 100 | 0 | 0 | 3 | 0 | 145 | 14,311 | 0 / 0 | 0 | 0 | 13 | No | 76 · 7 · 7 · 6 |
| Last bus | 1 | 5.5.0, with a PM | 100 | 0 | 0 | 6 | 0 | 332 | 23,638 | 4 / 3 | 132 | 3,932 | 15 | No | 85 · 8 · 8 · 7 |
| Last bus | 1 | 5.6 candidate, with a PM | 100 | 0 | 0 | 6 | 1 | 272 | 23,391 | 2 / 2 | 69 | 1,815 | 14 | Yes | 79 · 8 · 8 · 8 |
| Last bus | 2 | No plugin, directly | 100 | 0 | — | 2 | 0 | 129 | 14,395 | 0 / 0 | 0 | 0 | 16 | No | 71 · 7 · 6 · 6 |
| Last bus | 2 | 5.5.0, directly | 100 | 0 | — | 11 | 1 | 343 | 25,297 | 3 / 2 | 109 | 2,984 | 19 | No | 73 · 8 · 8 · 8 |
| Last bus | 2 | 5.6 candidate, directly | 100 | 0 | — | 9 | 1 | 309 | 25,790 | 3 / 2 | 83 | 2,601 | 19 | Yes | 83 · 8 · 8 · 9 |
| Last bus | 2 | No plugin, with a PM | 100 | 0 | 0 | 3 | 0 | 145 | 14,844 | 0 / 0 | 0 | 0 | 14 | No | 76 · 7 · 7 · 6 |
| Last bus | 2 | 5.5.0, with a PM | 100 | 0 | 0 | 10 | 0 | 332 | 25,653 | 4 / 2 | 135 | 3,947 | 17 | No | 88 · 8 · 8 · 7 |
| Last bus | 2 | 5.6 candidate, with a PM | 100 | 0 | 0 | 9 | 1 | 325 | 24,665 | 4 / 2 | 119 | 4,046 | 18 | Yes | 76 · 8 · 8 · 8 |
| Race replay | 1 | No plugin, directly | 100 | 0 | — | 2 | 0 | 135 | 15,897 | 0 / 0 | 0 | 0 | 14 | No | 83 · 7 · 6 · 6 |
| Race replay | 1 | 5.5.0, directly | 100 | 1 | — | 5 | 0 | 346 | 29,864 | 3 / 2 | 96 | 2,514 | 18 | No | 73 · 8 · 7 · 8 |
| Race replay | 1 | 5.6 candidate, directly | 100 | 0 | — | 9 | 1 | 361 | 33,509 | 4 / 2 | 116 | 3,829 | 17 | Yes | 88 · 7 · 7 · 7 |
| Race replay | 1 | No plugin, with a PM | 100 | 0 | 0 | 2 | 1 | 197 | 22,253 | 0 / 0 | 0 | 0 | 13 | No | 86 · 8 · 8 · 7 |
| Race replay | 1 | 5.5.0, with a PM | 100 | 0 | 0 | 9 | 1 | 392 | 35,723 | 4 / 2 | 109 | 3,485 | 19 | No | 79 · 9 · 8 · 8 |
| Race replay | 1 | 5.6 candidate, with a PM | 100 | 0 | 0 | 6 | 0 | 408 | 34,424 | 4 / 2 | 136 | 4,671 | 20 | Yes | 82 · 7 · 8 · 8 |
| Race replay | 2 | No plugin, directly | 100 | 0 | — | 2 | 0 | 195 | 20,342 | 0 / 0 | 0 | 0 | 13 | No | 82 · 8 · 7 · 7 |
| Race replay | 2 | 5.5.0, directly | 100 | 0 | — | 9 | 1 | 409 | 35,696 | 4 / 2 | 130 | 3,894 | 18 | No | 76 · 8 · 8 · 8 |
| Race replay | 2 | 5.6 candidate, directly | 100 | 0 | — | 12 | 1 | 404 | 35,813 | 4 / 2 | 123 | 4,136 | 17 | Yes | 80 · 8 · 8 · 8 |
| Race replay | 2 | No plugin, with a PM | 100 | 0 | 0 | 2 | 0 | 188 | 19,161 | 0 / 0 | 0 | 0 | 15 | No | 72 · 8 · 8 · 8 |
| Race replay | 2 | 5.5.0, with a PM | 100 | 0 | 0 | 11 | 0 | 579 | 45,944 | 4 / 2 | 168 | 5,120 | 22 | No | 84 · 8 · 9 · 9 |
| Race replay | 2 | 5.6 candidate, with a PM | 100 | 0 | 0 | 8 | 1 | 407 | 36,711 | 3 / 2 | 111 | 3,356 | 18 | Yes | 74 · 8 · 9 · 9 |
| Ground stations | 1 | No plugin, directly | 100 | 0 | — | 4 | 1 | 264 | 29,290 | 0 / 0 | 0 | 0 | 15 | No | 84 · 8 · 7 · 7 |
| Ground stations | 1 | 5.5.0, directly | 100 | 0 | — | 14 | 1 | 620 | 51,025 | 8 / 2 | 321 | 10,097 | 24 | No | 87 · 8 · 8 · 8 |
| Ground stations | 1 | 5.6 candidate, directly | 100 | 0 | — | 14 | 1 | 496 | 41,440 | 5 / 2 | 146 | 4,938 | 19 | Yes | 83 · 8 · 7 · 8 |
| Ground stations | 1 | No plugin, with a PM | 100 | 0 | 0 | 4 | 1 | 278 | 29,930 | 0 / 0 | 0 | 0 | 13 | No | 83 · 8 · 7 · 6 |
| Ground stations | 1 | 5.5.0, with a PM | 100 | 0 | 1 | 7 | 1 | 465 | 38,625 | 4 / 2 | 160 | 4,894 | 17 | No | 82 · 7 · 6 · 7 |
| Ground stations | 1 | 5.6 candidate, with a PM | 100 | 0 | 0 | 13 | 1 | 613 | 54,139 | 5 / 2 | 178 | 6,219 | 23 | Yes | 76 · 8 · 8 · 9 |
| Ground stations | 2 | No plugin, directly | 100 | 0 | — | 3 | 1 | 246 | 27,849 | 0 / 0 | 0 | 0 | 16 | No | 77 · 8 · 7 · 7 |
| Ground stations | 2 | 5.5.0, directly | 100 | 0 | — | 12 | 1 | 622 | 51,838 | 6 / 2 | 242 | 7,640 | 23 | No | 80 · 8 · 8 · 8 |
| Ground stations | 2 | 5.6 candidate, directly | 100 | 0 | — | 18 | 1 | 604 | 51,989 | 6 / 2 | 179 | 6,058 | 21 | Yes | 78 · 8 · 9 · 8 |
| Ground stations | 2 | No plugin, with a PM | 100 | 0 | 0 | 1 | 1 | 289 | 32,372 | 0 / 0 | 0 | 0 | 13 | No | 85 · 7 · 8 · 6 |
| Ground stations | 2 | 5.5.0, with a PM | 100 | 0 | 0 | 11 | 1 | 495 | 43,987 | 5 / 3 | 168 | 5,116 | 21 | No | 84 · 8 · 8 · 8 |
| Ground stations | 2 | 5.6 candidate, with a PM | 100 | 0 | 0 | 14 | 1 | 707 | 54,889 | 7 / 2 | 284 | 9,393 | 18 | Yes | 85 · 7 · 7 · 8 |
| Shop stock file | 1 | No plugin, directly | 100 | 1 | — | 2 | 1 | 66 | 4,117 | 0 / 0 | 0 | 0 | 8 | No | 70 · 7 · 6 · 5 |
| Shop stock file | 1 | 5.5.0, directly | 100 | 1 | — | 5 | 1 | 142 | 8,298 | 2 / 2 | 61 | 1,326 | 9 | No | 69 · 8 · 6 · 6 |
| Shop stock file | 1 | 5.6 candidate, directly | 100 | 1 | — | 11 | 1 | 272 | 18,491 | 4 / 2 | 111 | 3,475 | 10 | Yes | 61 · 8 · 8 · 8 |
| Shop stock file | 1 | No plugin, with a PM | 90 | 1 | 0 | 4 | 1 | 62 | 5,844 | 0 / 0 | 0 | 0 | 8 | No | 54 · 5 · 3 · 4 |
| Shop stock file | 1 | 5.5.0, with a PM | 90 | 1 | 0 | 16 | 1 | 365 | 16,197 | 3 / 2 | 94 | 3,249 | 11 | No | 62 · 5 · 4 · 6 |
| Shop stock file | 1 | 5.6 candidate, with a PM | 100 | 1 | 0 | 5 | 0 | 194 | 14,271 | 2 / 2 | 57 | 1,601 | 10 | Yes | 58 · 7 · 5 · 7 |

## Limits

- **The scale is full.** All 36 main deliveries scored 100. Two runs per job cannot separate a small difference from
  ordinary variation, and the shop job has one run per setup.
- **Comparisons are not fully side by side.** The last candidate was built, run and read after the 28 it is compared
  with.
- **One port clash.** In ground stations run 1, 5.5.0 with a PM reached another local service. The result was thrown
  away and tested again on another port. Without that job and run, 30 deliveries remain, all scoring 100, and the two
  commit menus remain. The user view, in the order of the main table, is then 78.2, 74, 80.4, 79, 84 and 79.2.
- **The candidate was changed after seeing the first results.** The shop job is one of the things it was changed for, so
  its better result there is not an independent test.
- **No real people, shops or services.** Nobody's attention or time was measured. No real shop system, GitHub push or CI
  was used. The PM and the reviewer were both Codex and may share a view of what is good.
- **Small, synthetic work** on a site with tests and tools ready. Long-term maintenance was not tested.
- **Not every number can be recalculated here.** The tables on this page can be, apart from review outcomes, the phone
  screens and the commit and push tests, which come from the run records. The raw records and scoring programs are not
  published.
- When this was written, the candidate had not been released or signed off by the maintainer.
