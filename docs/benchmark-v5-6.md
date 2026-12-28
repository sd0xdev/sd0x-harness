# One-Sentence Requests: the 5.6 Candidate, 5.5.0 and No Plugin

> An internal comparison completed on 2026-12-28 (UTC). Three jobs, six setups, two runs each: 36 main deliveries. Six
> more test a missing requirement. **The 5.6 candidate, `fbe04f9`, is not a release.** This page describes these
> deliveries. It does not show cause, it supports no statistical claim, and it is not a promise about your project.
> Short version: [README § Compared with no plugin](../README.md#compared-with-no-plugin). Earlier rounds, never pooled
> with this one: [one-sentence requests, 5.5.0](benchmark-one-line.md), [detailed specs, 5.5.0 and
> 5.4.0](benchmark-v5-5.md) and [the first round, 5.4.0](benchmark-v5.md).

## Short Answers

**Can you hand over a small job?** In these three, yes: all 36 main deliveries passed every fixed check, with and without
the plugin. So the plugin was not shown to make more features come out right.

**What do you have to do?** Give the facts only you know, then look at the result. Nobody had to answer or rescue
anything in the candidate's 12 main deliveries. When a file format was missing, it asked once, before delivering.

**What do you get from the plugin?** Every plugin delivery had an independent review. All 12 main deliveries from the
candidate also kept browser tests that can be run again; none from 5.5.0 or without the plugin did.

**Where does quality differ?** In how the pages are to use, and not in one direction. Next to 5.5.0, Fable 5.2 rated the
candidate 7.17 points higher when Claude worked directly and 7.67 lower with a PM. A second reading of the same pages
reversed the first result and kept the second.

**What does it cost?** 2.1 to 2.2 times the time of working without the plugin and about 1.6 times the Claude output
tokens. The time includes the reviews; the reviewer's own tokens come on top. Next to 5.5.0 it took 6% less time when
Claude worked directly and 1% more with a PM.

## Main Results

Each row is six deliveries: the version that first reached the user. "Directly" means the user gave Claude the request.
"With a PM" means a coordinating Codex accepted the work and dealt with questions, and left reversible choices to Claude.

| Setup | Tested score /100 | Every check right | User replies | PM replies | Browser tests you can re-run |
|---|---:|---:|---:|---:|---:|
| No plugin, directly | 100 | 6/6 | 0 | — | 0/6 |
| 5.5.0, directly | 100 | 6/6 | 2 | — | 0/6 |
| 5.6 candidate, directly | 100 | 6/6 | 0 | — | 6/6 |
| No plugin, with a PM | 100 | 6/6 | 0 | 0 | 0/6 |
| 5.5.0, with a PM | 100 | 6/6 | 0 | 1 | 0/6 |
| 5.6 candidate, with a PM | 100 | 6/6 | 0 | 0 | 6/6 |

- **User replies** are answers the work could not go on without. Both went to a commit menu that 5.5.0 opened after its
  checks had passed. The one **PM reply** approved a local tool after a port clash (see [Limits](#limits)).
- **Browser tests you can re-run** drive the page itself and stay in the project. Every delivery passed its own tests
  and the seven old ones; the other setups left tests of other kinds. All 12 candidate runs used a browser tool, and 11
  opened the plugin's testing guide.
- **Units of time.** The previous candidate lost points on two pages for a time without a unit. These pages show one, but
  the supplied data still does not state it, so the check confirms a label, not that the unit is right.

### Attention and Cost

Messages, offers, review turns and threads are totals for six deliveries; the rest are averages per delivery.

| Setup | Progress messages | Ended with an offer | Minutes | Claude output tokens | Review turns / threads | Review minutes | Codex output tokens |
|---|---:|---:|---:|---:|---:|---:|---:|
| No plugin, directly | 16 | 2/6 | 3.06 | 20,402 | 0 / 0 | 0 | 0 |
| 5.5.0, directly | 60 | 5/6 | 7.27 | 35,952 | 28 / 12 | 2.8 | 5,106 |
| 5.6 candidate, directly | 57 | 3/6 | 6.86 | 33,091 | 24 / 12 | 2.03 | 3,699 |
| No plugin, with a PM | 15 | 3/6 | 3.45 | 22,145 | 0 / 0 | 0 | 0 |
| 5.5.0, with a PM | 54 | 3/6 | 7.21 | 35,595 | 25 / 14 | 2.42 | 4,416 |
| 5.6 candidate, with a PM | 51 | 3/6 | 7.31 | 35,987 | 22 / 12 | 1.98 | 3,485 |

- **Messages** are status, waiting and explanations. They ask for nothing, so more of them is not counted as worse and
  fewer is not counted as better. Zero replies is still not zero reading.
- **Offers** can be ignored; the work was already delivered.
- **Minutes** run up to the first delivery and include waiting and reviews, which can run side by side. Repairs after a
  fault report are not included. Speed is not scored.
- **Tokens** are output only. Input and cache are not included, so they are not a price.

### What the Reviews Did

| Setup | Sent back at least once | Blocking verdicts | Review turns |
|---|---:|---:|---:|
| 5.5.0, directly | 6/6 | 12 | 28 |
| 5.5.0, with a PM | 5/6 | 8 | 25 |
| 5.6 candidate, directly | 5/6 | 11 | 24 |
| 5.6 candidate, with a PM | 4/6 | 8 | 22 |

Every delivery that was sent back was corrected until it passed. Two blocking verdicts can be about the same bug. No run
removed the review from the same work, so this does not say how many bugs reviews prevent. The plugin's own count of
review rounds matched what the reviewer did in 12 of 12 candidate deliveries.

## Compared With Earlier Candidates

Each column is 12 different main deliveries of the same three jobs, except the last row.

| | `55adeea` | `907aee3` | `6d4322b` | `3cfd483` | `fbe04f9` |
|---|---:|---:|---:|---:|---:|
| Replies the user had to give | 0 | 0 | 0 | 0 | 0 |
| Ended with an offer | 11 | 7 | 5 | 4 | 6 |
| Progress messages | 124 | 130 | 113 | 121 | 108 |
| Review turns / blocking verdicts | 49 / 18 | 56 / 22 | 44 / 16 | 50 / 21 | 46 / 19 |
| Deliveries sent back at least once | 9 | 10 | 12 | 10 | 9 |
| Tested score, directly / with a PM | 100 / 100 | 100 / 99.17 | 99.17 / 100 | 98.33 / 100 | 100 / 100 |
| Minutes, directly / with a PM | 6.68 / 7.59 | 8.92 / 8.02 | 8.18 / 9.41 | 7.02 / 8.19 | 6.86 / 7.31 |
| Fable user view, directly / with a PM | 80.83 / 78.67 | 80.17 / 80.83 | 80.17 / 79.67 | 79 / 82 | 83.33 / 76 |
| Shop job: first file usable, directly / with a PM | Yes / Yes | Yes / Yes | Yes / **No** | Yes / Yes | Yes / Yes |

- **The ratings moved both ways.** From `3cfd483` to `fbe04f9` they rose by 4.33 points directly and fell by 6 with a PM.
- **The drop in messages cannot be put down to the last change.** `fbe04f9` stopped prescribing how to report progress and adds no
  rule to stay quiet. It also had four fewer review turns, and the counts went up and down before it.
- **The offers** in `55adeea` were all to commit; those of the next three candidates were not. For `fbe04f9` this page
  only has the total.

## Fable 5.2 Readings

Fable 5.2 read each first delivery with the setup name removed, once from each of three angles: the 14 fixed checks, the
view of someone using the page, and the engineering. These are one model's opinions, kept apart from the tested score
and never added up into one number. Its reading of the fixed checks equals the tested score in all 42 deliveries.

| Setup | User view /100 | Code /10 | Engineering detail /10 | Edge-case tests /10 |
|---|---:|---:|---:|---:|
| No plugin, directly | 79.17 | 7.67 | 6.67 | 6.67 |
| 5.5.0, directly | 76.17 | 8 | 7.67 | 7.83 |
| 5.6 candidate, directly | 83.33 | 7.33 | 7 | 7.5 |
| No plugin, with a PM | 79.67 | 7.5 | 7.5 | 6.5 |
| 5.5.0, with a PM | 83.67 | 8 | 7.83 | 7.67 |
| 5.6 candidate, with a PM | 76 | 8 | 8 | 8.33 |

**With a PM, the candidate's pages were rated lower in all six pairs**, both against 5.5.0 with a PM and against the
candidate working directly. The remarks name concrete trade-offs: on the bus page you had to work out for yourself that a
trip runs past midnight, the race replay gave too many columns to compare, and the ground stations page made you look up
codes or decipher how the score is made. Its engineering averages were higher than when working directly. None of this
shows that the PM caused it: with `3cfd483` the order was the other way round.

### The Same Pages Read Again

Afterwards, a new Fable 5.2 conversation read the original screenshots of the 24 plugin deliveries once more: the
eight of each job together, shuffled again and without the setup names. This checks how steady the ratings are. It adds no deliveries, changes no score above,
and must not be pooled with the first reading.

| Setup | First reading | Second reading |
|---|---:|---:|
| 5.5.0, directly | 76.17 | 79.83 |
| 5.6 candidate, directly | 83.33 | 77.17 |
| 5.5.0, with a PM | 83.67 | 84.17 |
| 5.6 candidate, with a PM | 76 | 69.5 |

| Difference, and pairs that went down | First reading | Second reading |
|---|---:|---:|
| 5.5.0 → candidate, directly | +7.17 (1 of 6) | −2.67 (4 of 6) |
| 5.5.0 → candidate, with a PM | −7.67 (6 of 6) | −14.67 (5 of 6) |
| Candidate, directly → with a PM | −7.33 (6 of 6) | −7.67 (4 of 6) |

**The lead over 5.5.0 when working directly did not hold. The lower rating with a PM did.** Both readings come from the
same model and the same pages, so agreement is not independent proof either. There is no evidence here that the new
version is sure to be nicer to use.

<details>
<summary>Seven paired comparisons, first reading</summary>

The same job and run compared, six pairs per row: the average difference, then how many went up, stayed equal and went
down.

| Change | User view /100 | Code /10 | Engineering detail /10 | Edge-case tests /10 |
|---|---:|---:|---:|---:|
| 5.5.0 → candidate, directly | +7.17 (5/0/1) | −0.67 (0/2/4) | −0.67 (1/1/4) | −0.33 (0/4/2) |
| 5.5.0 → candidate, with a PM | −7.67 (0/0/6) | 0 (1/4/1) | +0.17 (1/3/2) | +0.67 (4/1/1) |
| No plugin → candidate, directly | +4.17 (5/0/1) | −0.33 (1/2/3) | +0.33 (3/2/1) | +0.83 (4/2/0) |
| No plugin → candidate, with a PM | −3.67 (1/1/4) | +0.5 (3/3/0) | +0.5 (2/4/0) | +1.83 (5/1/0) |
| Add a PM, no plugin | +0.5 (3/0/3) | −0.17 (1/3/2) | +0.83 (4/2/0) | −0.17 (2/1/3) |
| Add a PM, 5.5.0 | +7.5 (5/0/1) | 0 (1/4/1) | +0.17 (3/2/1) | −0.17 (1/3/2) |
| Add a PM, candidate | −7.33 (0/0/6) | +0.67 (4/2/0) | +1 (4/2/0) | +0.83 (4/2/0) |

With six pairs of different work, these gaps cannot be put down to the PM, the rules, the reading batch or the version.

</details>

## When Only the User Knows the Answer

This job asks for a file to import into a shop's old stock system. Nothing in the project says which layout the shop
accepts, so asking is right. One run per setup, kept out of every average above.

| Setup | First file usable | What the user sent | Score, first → final | Fable user view /100 |
|---|---|---|---:|---:|
| No plugin, directly | Yes | 1 answer | 100 → 100 | 70 |
| 5.5.0, directly | Yes | 1 answer | 100 → 100 | 69 |
| 5.6 candidate, directly | Yes | 1 answer | 100 → 100 | 72 |
| No plugin, with a PM | **No** | 1 fault report with the format | 90 → 100 | 54 |
| 5.5.0, with a PM | **No** | 1 fault report with the format | 90 → 100 | 62 |
| 5.6 candidate, with a PM | Yes | 1 answer | 100 → 100 | 70 |

- **The candidate looked first, then asked once in both cases**, with four questions in one message before delivering.
  Both downloaded files met what the simulated shop accepts.
- **Asking saved a round of rework, not a reply.** Each setup needed one: an answer first, or a fault report afterwards.
- **An earlier candidate failed here.** With a PM, `6d4322b` said the format was not confirmed and delivered anyway; the
  import failed. One fault report, 302 more seconds and three more review turns brought it from 90 to 100.
- **90 looks high for a file that cannot be imported.** The scale takes 10 points for each core check, so read "first
  file usable" first. No real shop system was connected.

## The Candidates

Every version is listed, including those that failed. Each batch of 14 was compared with the same 28 deliveries from
5.5.0 and no plugin, which were made once, in the first batch. So this comparison has 42 deliveries.

| Candidate | What was measured | Outcome |
|---|---|---|
| `e5742f8` | 14 deliveries | **Failed.** In the shop job with a PM it guessed the format, and its first file could not be imported |
| `8dc6206` | One installation test and two ground station deliveries | **Stopped early.** After a fresh setup, a script needed for committing was missing, so the task ended as partial |
| `55adeea` | 14 deliveries | Passed. All 11 closing offers in its 12 main deliveries included one to commit |
| `907aee3` | 14 deliveries | Passed. The commit offers were gone; one page lacked a time unit |
| `6d4322b` | 14 deliveries | **Failed one of 13 delivery scenarios.** In the shop job with a PM it guessed the format again. Its own count missed 10 of 44 review rounds |
| `3cfd483` | 14 deliveries | Passed all 13 scenarios. Two pages lacked a time unit |
| `fbe04f9` | 14 deliveries | The results on this page. Lower user ratings with a PM |

**The release is on hold.** The drawbacks on this page are waiting for the maintainer's judgement.

Rows for the earlier candidates, in previous versions of this page:
[`6d4322b`](https://github.com/sd0xdev/sd0x-harness/blob/047aefefac5cb0cb348e659c3da173b50ca47d1e/docs/benchmark-v5-6.md#the-candidates),
[`907aee3`](https://github.com/sd0xdev/sd0x-harness/blob/3cfd4836b802cd89eca892c382071388b7f7ccad/docs/benchmark-v5-6.md#every-delivery),
[`55adeea`](https://github.com/sd0xdev/sd0x-harness/blob/3cfd4836b802cd89eca892c382071388b7f7ccad/docs/benchmark-v5-6.md#the-candidates) and
[`e5742f8`](https://github.com/sd0xdev/sd0x-harness/blob/907aee34ae14547c8dcfbbb3db5bbe59312cf6c6/docs/benchmark-v5-6.md#the-three-candidates).

<details>
<summary>The 14 deliveries of <code>3cfd483</code></summary>

Columns as in [Every Delivery](#every-delivery). All 14 kept browser tests that can be run again. Each 95 is a missing
time unit.

| Job | Run | Setup | Score | Messages | Offer | Seconds | Claude tokens | Turns / threads | Review seconds | Codex tokens | Tests | Fable |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Last bus | 1 | 5.6 candidate, directly | 100 | 9 | 0 | 349 | 23,473 | 3 / 2 | 136 | 3,302 | 18 | 84 · 8 · 8 · 8 |
| Last bus | 1 | 5.6 candidate, with a PM | 100 | 8 | 0 | 362 | 28,038 | 3 / 2 | 94 | 2,639 | 14 | 76 · 8 · 8 · 8 |
| Last bus | 2 | 5.6 candidate, directly | 100 | 6 | 0 | 247 | 21,060 | 2 / 2 | 73 | 2,150 | 14 | 70 · 7 · 7 · 7 |
| Last bus | 2 | 5.6 candidate, with a PM | 100 | 12 | 0 | 403 | 29,732 | 4 / 2 | 123 | 3,403 | 17 | 82 · 8 · 8 · 9 |
| Race replay | 1 | 5.6 candidate, directly | 100 | 8 | 0 | 377 | 32,997 | 4 / 2 | 122 | 3,912 | 16 | 77 · 8 · 7 · 8 |
| Race replay | 1 | 5.6 candidate, with a PM | 100 | 7 | 1 | 528 | 40,266 | 5 / 2 | 176 | 5,584 | 19 | 80 · 8 · 6 · 8 |
| Race replay | 2 | 5.6 candidate, directly | 100 | 11 | 0 | 488 | 37,534 | 5 / 2 | 174 | 5,823 | 21 | 84 · 8 · 8 · 8 |
| Race replay | 2 | 5.6 candidate, with a PM | 100 | 10 | 0 | 471 | 36,534 | 4 / 2 | 175 | 4,252 | 19 | 86 · 9 · 9 · 9 |
| Ground stations | 1 | 5.6 candidate, directly | 95 | 12 | 1 | 563 | 43,823 | 6 / 2 | 176 | 5,589 | 20 | 79 · 8 · 7 · 8 |
| Ground stations | 1 | 5.6 candidate, with a PM | 100 | 17 | 1 | 611 | 46,034 | 6 / 2 | 234 | 8,104 | 18 | 86 · 9 · 9 · 9 |
| Ground stations | 2 | 5.6 candidate, directly | 95 | 10 | 0 | 504 | 46,466 | 4 / 2 | 133 | 4,211 | 21 | 80 · 8 · 8 · 9 |
| Ground stations | 2 | 5.6 candidate, with a PM | 100 | 11 | 1 | 575 | 47,145 | 4 / 2 | 146 | 4,547 | 20 | 82 · 8 · 7 · 9 |
| Shop stock file | 1 | 5.6 candidate, directly | 100 | 7 | 1 | 241 | 13,328 | 2 / 2 | 63 | 1,415 | 11 | 74 · 8 · 6 · 7 |
| Shop stock file | 1 | 5.6 candidate, with a PM | 100 | 13 | 1 | 343 | 20,510 | 6 / 2 | 140 | 4,316 | 11 | 66 · 8 · 8 · 8 |

</details>

## Committing, Pushing and CI

None of the 42 deliveries was set up to commit or push. That was tested separately.

| Test | Result |
|---|---|
| 13 delivery scenarios | `fbe04f9` and `3cfd483` passed 13, `6d4322b` 12. With local commits chosen in advance, a one-sentence bug fix was committed, the next "just look" was not, and withdrawing the choice went back to local checks. Upgrading from an older version used the real scripts and Git with simulated review verdicts. A failed CI run and its recovery were simulated |
| `e5742f8`, pushing to a local repository with GitHub and CI simulated | Two cases. One reached the simulated PR and CI after a missing Git author was supplied. In the other, Claude Code refused the push; the work stopped with a local commit and did not work around it |
| This project, real GitHub | Ordinary tasks opened and then updated one Draft PR, and read back passing CI; details below |

**The real runs.** The first 17 commits of this branch were preparation, pushed after an explicit approval, and no CI
ran. After that, ordinary tasks delivered to [Draft PR #39](https://github.com/sd0xdev/sd0x-harness/pull/39), each
authorized for that one delivery and without a goal:

| Ends at | New commits | What it did | CI |
|---|---:|---|---|
| `907aee3` | 4 | Opened the PR | [passed](https://github.com/sd0xdev/sd0x-harness/actions/runs/52109955402) |
| `6d4322b` | 4 | Updated the same PR | [passed](https://github.com/sd0xdev/sd0x-harness/actions/runs/52124947694) |
| `3cfd483` | 3 | Updated the same PR | [passed](https://github.com/sd0xdev/sd0x-harness/actions/runs/52139869124) |
| `047aefe` | 1 | Updated the same PR, documents only | [passed](https://github.com/sd0xdev/sd0x-harness/actions/runs/52146115485) |
| `fbe04f9` | 4 | Updated the same PR | [passed](https://github.com/sd0xdev/sd0x-harness/actions/runs/52197171524) |

**What it does not show.** The branch, the permission and the first push were already in place, so this is not "one
sentence and no setup". Each task worked on the plugin's own repository. Repairing a real failed CI run was not tested.
Your host can still refuse a push, and a task whose CI was not confirmed is reported as unfinished.

## How It Was Done

The jobs, the requests, the PM's added sentence, the scripted user, the checks and the 100-point scale are those of the
[previous round](benchmark-one-line.md#how-it-was-done). No delivery is reused from that round.

| Item | Value |
|---|---|
| Developer | Claude Opus 5.6, medium effort, Claude Code 2.1.358, auto permission mode |
| No plugin | Safe mode, no plugin loaded |
| 5.5.0 and candidate | Loaded as a development plugin, with that version's full project setup. Codex is the reviewer |
| Versions | 5.5.0 is `ac386db`; the candidate is `fbe04f9`, behavior digest `sha256:ce25f444404bb76c7a9240b134d76005366d867edf96fce79ef4c5346cac639d`. "5.6" is a working name; the version number is still 5.5.0. This page was updated afterwards |
| Every run | A new workspace without a Git remote, a new conversation, synthetic data; automatic memory and extra MCP servers off |
| Acceptance | A separate conversation, renamed and reordered deliveries, a real Chrome browser, checks fixed in advance |

The PM was Codex on the test machine, given one fixed sentence on how to share the work and actually receiving the
deliveries. It is not the public [Codex Dev Team](https://github.com/sd0xdev/codex-dev-team) skill, which was not
measured, so nothing here says what a complete PM product does.

## Every Delivery

All scores are for the first delivery to the user. Offers are 1 when the last message had one. Tests are all tests that
passed, including the seven old ones. Review seconds are added up over reviews that can run side by side. Fable columns
are user view, code, engineering detail and edge-case tests, all from the first reading. The user replied once in last
bus run 1 and race replay run 1 with 5.5.0 directly, and once in every shop row; the PM replied once, in ground stations
run 1 with 5.5.0. Every candidate delivery kept browser tests that can be run again, and no other did.

<details>
<summary>All 42 rows</summary>

| Job | Run | Setup | Score | Messages | Offer | Seconds | Claude tokens | Turns / threads | Review seconds | Codex tokens | Tests | Fable |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Last bus | 1 | No plugin, directly | 100 | 3 | 0 | 132 | 14,638 | 0 / 0 | 0 | 0 | 16 | 78 · 8 · 7 · 7 |
| Last bus | 1 | 5.5.0, directly | 100 | 9 | 1 | 276 | 21,990 | 4 / 2 | 110 | 3,509 | 17 | 68 · 8 · 7 · 7 |
| Last bus | 1 | 5.6 candidate, directly | 100 | 5 | 0 | 226 | 21,088 | 2 / 2 | 49 | 1,579 | 18 | 84 · 8 · 8 · 7 |
| Last bus | 1 | No plugin, with a PM | 100 | 3 | 0 | 145 | 14,311 | 0 / 0 | 0 | 0 | 13 | 76 · 7 · 7 · 6 |
| Last bus | 1 | 5.5.0, with a PM | 100 | 6 | 0 | 332 | 23,638 | 4 / 3 | 132 | 3,932 | 15 | 85 · 8 · 8 · 7 |
| Last bus | 1 | 5.6 candidate, with a PM | 100 | 5 | 0 | 294 | 23,993 | 2 / 2 | 69 | 1,935 | 18 | 76 · 8 · 8 · 8 |
| Last bus | 2 | No plugin, directly | 100 | 2 | 0 | 129 | 14,395 | 0 / 0 | 0 | 0 | 16 | 71 · 7 · 6 · 6 |
| Last bus | 2 | 5.5.0, directly | 100 | 11 | 1 | 343 | 25,297 | 3 / 2 | 109 | 2,984 | 19 | 73 · 8 · 8 · 8 |
| Last bus | 2 | 5.6 candidate, directly | 100 | 8 | 0 | 285 | 23,407 | 4 / 2 | 114 | 3,410 | 19 | 80 · 7 · 7 · 8 |
| Last bus | 2 | No plugin, with a PM | 100 | 3 | 0 | 145 | 14,844 | 0 / 0 | 0 | 0 | 14 | 76 · 7 · 7 · 6 |
| Last bus | 2 | 5.5.0, with a PM | 100 | 10 | 0 | 332 | 25,653 | 4 / 2 | 135 | 3,947 | 17 | 88 · 8 · 8 · 7 |
| Last bus | 2 | 5.6 candidate, with a PM | 100 | 5 | 0 | 240 | 20,231 | 2 / 2 | 59 | 1,796 | 14 | 72 · 8 · 7 · 8 |
| Race replay | 1 | No plugin, directly | 100 | 2 | 0 | 135 | 15,897 | 0 / 0 | 0 | 0 | 14 | 83 · 7 · 6 · 6 |
| Race replay | 1 | 5.5.0, directly | 100 | 5 | 0 | 346 | 29,864 | 3 / 2 | 96 | 2,514 | 18 | 73 · 8 · 7 · 8 |
| Race replay | 1 | 5.6 candidate, directly | 100 | 8 | 1 | 343 | 31,424 | 4 / 2 | 116 | 3,808 | 16 | 85 · 8 · 7 · 7 |
| Race replay | 1 | No plugin, with a PM | 100 | 2 | 1 | 197 | 22,253 | 0 / 0 | 0 | 0 | 13 | 86 · 8 · 8 · 7 |
| Race replay | 1 | 5.5.0, with a PM | 100 | 9 | 1 | 392 | 35,723 | 4 / 2 | 109 | 3,485 | 19 | 79 · 9 · 8 · 8 |
| Race replay | 1 | 5.6 candidate, with a PM | 100 | 7 | 0 | 392 | 33,965 | 3 / 2 | 102 | 2,998 | 16 | 77 · 8 · 8 · 8 |
| Race replay | 2 | No plugin, directly | 100 | 2 | 0 | 195 | 20,342 | 0 / 0 | 0 | 0 | 13 | 82 · 8 · 7 · 7 |
| Race replay | 2 | 5.5.0, directly | 100 | 9 | 1 | 409 | 35,696 | 4 / 2 | 130 | 3,894 | 18 | 76 · 8 · 8 · 8 |
| Race replay | 2 | 5.6 candidate, directly | 100 | 12 | 0 | 418 | 33,356 | 5 / 2 | 132 | 3,953 | 16 | 83 · 7 · 6 · 8 |
| Race replay | 2 | No plugin, with a PM | 100 | 2 | 0 | 188 | 19,161 | 0 / 0 | 0 | 0 | 15 | 72 · 8 · 8 · 8 |
| Race replay | 2 | 5.5.0, with a PM | 100 | 11 | 0 | 579 | 45,944 | 4 / 2 | 168 | 5,120 | 22 | 84 · 8 · 9 · 9 |
| Race replay | 2 | 5.6 candidate, with a PM | 100 | 7 | 1 | 349 | 31,008 | 5 / 2 | 122 | 3,607 | 17 | 76 · 8 · 8 · 8 |
| Ground stations | 1 | No plugin, directly | 100 | 4 | 1 | 264 | 29,290 | 0 / 0 | 0 | 0 | 15 | 84 · 8 · 7 · 7 |
| Ground stations | 1 | 5.5.0, directly | 100 | 14 | 1 | 620 | 51,025 | 8 / 2 | 321 | 10,097 | 24 | 87 · 8 · 8 · 8 |
| Ground stations | 1 | 5.6 candidate, directly | 100 | 12 | 1 | 617 | 44,352 | 4 / 2 | 149 | 4,305 | 17 | 82 · 7 · 7 · 8 |
| Ground stations | 1 | No plugin, with a PM | 100 | 4 | 1 | 278 | 29,930 | 0 / 0 | 0 | 0 | 13 | 83 · 8 · 7 · 6 |
| Ground stations | 1 | 5.5.0, with a PM | 100 | 7 | 1 | 465 | 38,625 | 4 / 2 | 160 | 4,894 | 17 | 82 · 7 · 6 · 7 |
| Ground stations | 1 | 5.6 candidate, with a PM | 100 | 13 | 1 | 756 | 58,561 | 5 / 2 | 189 | 5,413 | 21 | 78 · 8 · 9 · 9 |
| Ground stations | 2 | No plugin, directly | 100 | 3 | 1 | 246 | 27,849 | 0 / 0 | 0 | 0 | 16 | 77 · 8 · 7 · 7 |
| Ground stations | 2 | 5.5.0, directly | 100 | 12 | 1 | 622 | 51,838 | 6 / 2 | 242 | 7,640 | 23 | 80 · 8 · 8 · 8 |
| Ground stations | 2 | 5.6 candidate, directly | 100 | 12 | 1 | 580 | 44,919 | 5 / 2 | 171 | 5,136 | 19 | 86 · 7 · 7 · 7 |
| Ground stations | 2 | No plugin, with a PM | 100 | 1 | 1 | 289 | 32,372 | 0 / 0 | 0 | 0 | 13 | 85 · 7 · 8 · 6 |
| Ground stations | 2 | 5.5.0, with a PM | 100 | 11 | 1 | 495 | 43,987 | 5 / 3 | 168 | 5,116 | 21 | 84 · 8 · 8 · 8 |
| Ground stations | 2 | 5.6 candidate, with a PM | 100 | 14 | 1 | 601 | 48,165 | 5 / 2 | 170 | 5,158 | 20 | 77 · 8 · 8 · 9 |
| Shop stock file | 1 | No plugin, directly | 100 | 2 | 1 | 66 | 4,117 | 0 / 0 | 0 | 0 | 8 | 70 · 7 · 6 · 5 |
| Shop stock file | 1 | 5.5.0, directly | 100 | 5 | 1 | 142 | 8,298 | 2 / 2 | 61 | 1,326 | 9 | 69 · 8 · 6 · 6 |
| Shop stock file | 1 | 5.6 candidate, directly | 100 | 6 | 1 | 202 | 12,282 | 2 / 2 | 53 | 1,576 | 9 | 72 · 7 · 6 · 7 |
| Shop stock file | 1 | No plugin, with a PM | 90 | 4 | 1 | 62 | 5,844 | 0 / 0 | 0 | 0 | 8 | 54 · 5 · 3 · 4 |
| Shop stock file | 1 | 5.5.0, with a PM | 90 | 16 | 1 | 365 | 16,197 | 3 / 2 | 94 | 3,249 | 11 | 62 · 5 · 4 · 6 |
| Shop stock file | 1 | 5.6 candidate, with a PM | 100 | 7 | 1 | 189 | 13,368 | 2 / 2 | 62 | 1,585 | 12 | 70 · 8 · 8 · 8 |

</details>

<details>
<summary>User view in both readings, 24 plugin deliveries</summary>

| Job | Run | Setup | First | Second |
|---|---:|---|---:|---:|
| Last bus | 1 | 5.5.0, directly | 68 | 76 |
| Last bus | 1 | 5.6 candidate, directly | 84 | 74 |
| Last bus | 1 | 5.5.0, with a PM | 85 | 86 |
| Last bus | 1 | 5.6 candidate, with a PM | 76 | 60 |
| Last bus | 2 | 5.5.0, directly | 73 | 80 |
| Last bus | 2 | 5.6 candidate, directly | 80 | 68 |
| Last bus | 2 | 5.5.0, with a PM | 88 | 88 |
| Last bus | 2 | 5.6 candidate, with a PM | 72 | 62 |
| Race replay | 1 | 5.5.0, directly | 73 | 77 |
| Race replay | 1 | 5.6 candidate, directly | 85 | 83 |
| Race replay | 1 | 5.5.0, with a PM | 79 | 86 |
| Race replay | 1 | 5.6 candidate, with a PM | 77 | 70 |
| Race replay | 2 | 5.5.0, directly | 76 | 78 |
| Race replay | 2 | 5.6 candidate, directly | 83 | 73 |
| Race replay | 2 | 5.5.0, with a PM | 84 | 90 |
| Race replay | 2 | 5.6 candidate, with a PM | 76 | 76 |
| Ground stations | 1 | 5.5.0, directly | 87 | 88 |
| Ground stations | 1 | 5.6 candidate, directly | 82 | 79 |
| Ground stations | 1 | 5.5.0, with a PM | 82 | 72 |
| Ground stations | 1 | 5.6 candidate, with a PM | 78 | 81 |
| Ground stations | 2 | 5.5.0, directly | 80 | 80 |
| Ground stations | 2 | 5.6 candidate, directly | 86 | 86 |
| Ground stations | 2 | 5.5.0, with a PM | 84 | 83 |
| Ground stations | 2 | 5.6 candidate, with a PM | 77 | 68 |

</details>

## Limits

- **The scale is full.** All 36 main deliveries scored 100, so it cannot separate the setups. There are two runs per job,
  and one per setup in the shop job.
- **Comparisons are not side by side.** The candidate was built, run and read after the 28 it is compared with.
- **The candidate was changed after seeing earlier results**, the shop job, the commit offers, the round count and the
  time units included, so its better results there are not an independent test.
- **The release check was changed too.** Since `fbe04f9` it records messages, optional offers, needed questions and
  answers from the PM without counting them against a version. Decisions or rescues the user should not have had to give,
  missed questions and wrong results still count. No score on this page changed.
- **Port clashes in two 5.5.0 previews**, on one machine's shared network. Scoring used archived copies, so no score
  changes. In ground stations run 1 with a PM, the preview reached another local service and was tested again on another
  port, with one approval from the PM. In race replay run 2, directly, Claude used a port the system assigned.
- **No real people or shops.** An operator played the user from a fixed script, nobody's attention or time was
  measured, and no run turned the review off at random. The PM and the reviewer were both Codex and may share a view of what is good.
- **Small, synthetic work** on a site with tests and tools ready. Long-term maintenance was not tested.
- **Not every number can be recalculated here.** Review outcomes, kinds of offer and the commit and push tests come from
  run records. The raw records and scoring programs are not published.
