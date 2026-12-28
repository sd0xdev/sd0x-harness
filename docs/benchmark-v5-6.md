# One-Sentence Requests: 5.6.0, 5.5.0 and No Plugin

> An internal comparison completed on 2026-12-28 (UTC). Three jobs, six setups, two runs each: 36 main deliveries. Six
> more test a missing requirement. **5.6.0 was measured at commit `4f34699`.** This page describes these deliveries. It
> does not show cause, it supports no statistical claim, and it is not a promise about your project.
> The README now sums up the newer round, counted separately: [with 5.6.1](benchmark-v5-6-1.md). Earlier rounds, never pooled
> with this one: [one-sentence requests, 5.5.0](benchmark-one-line.md), [detailed specs, 5.5.0 and
> 5.4.0](benchmark-v5-5.md) and [the first round, 5.4.0](benchmark-v5.md).

## Short Answers

**Does the work come out right?** All 36 main deliveries could do their main task, with and without the plugin, and 35
passed every fixed check. For 5.6.0 it was 11 of 12: one page does not say which unit its times are in. So the plugin was
not shown to make more features come out right.

**How often do you have to reply?** In the 12 main deliveries of 5.6.0, never. When a file format only the user knew was
missing, it asked once, before delivering, and the file could be imported the first time.

**What do you get from the plugin?** An independent review of every delivery. 5.6.0 also kept browser tests that can be
run again in all 12 main deliveries. 5.5.0 and no plugin kept none.

**What does it cost?** 2.2 to 2.3 times the time of working without the plugin and about 1.7 times the Claude output
tokens. The time includes the reviews; the reviewer's own tokens come on top. Next to 5.5.0 it took 8% less time when
Claude worked directly and 11% more with a PM.

**Are the pages nicer to use?** Not clearly. Next to 5.5.0, Fable 5.2 rated 5.6.0 6.17 points higher when Claude worked
directly and 5.67 lower with a PM. [Repeats](#how-steady-are-the-ratings) show that such gaps move a lot between
batches.

## Main Results

Each row is six deliveries: the version that first reached the user. "Directly" means the user gave Claude the request.
"With a PM" means a coordinating Codex accepted the work and dealt with questions, and left reversible choices to Claude.

| Setup | Tested score /100 | Every check right | User replies | PM replies | Browser tests you can re-run |
|---|---:|---:|---:|---:|---:|
| No plugin, directly | 100 | 6/6 | 0 | — | 0/6 |
| 5.5.0, directly | 100 | 6/6 | 2 | — | 0/6 |
| 5.6.0, directly | 100 | 6/6 | 0 | — | 6/6 |
| No plugin, with a PM | 100 | 6/6 | 0 | 0 | 0/6 |
| 5.5.0, with a PM | 100 | 6/6 | 0 | 1 | 0/6 |
| 5.6.0, with a PM | 99.17 | 5/6 | 0 | 0 | 6/6 |

- **User replies** are answers the work could not go on without. Both went to a commit menu that 5.5.0 opened after its
  checks had passed. The one **PM reply** approved a local tool after a port clash (see [Limits](#limits)).
- **Browser tests you can re-run** drive the page itself and stay in the project. A 0 does not mean the page was never
  looked at, only that no such test was left behind.
- **The page that lost points** is a ground stations page, with a PM: 95. It says its times use the same unit as the
  file, but the file never states one. The schedule itself is right if the unit is minutes, which is what the check assumes.
- **One automatic stop.** In one 5.6.0 run, Claude Code's permission check refused a combined command that would have kept
  an old review result after an edit. The work was then reviewed and checked again; nobody had to approve anything.

### Attention and Cost

Messages, offers, review turns and threads are totals for six deliveries; the rest are averages per delivery.

| Setup | Progress messages | Ended with an offer | Minutes | Claude output tokens | Review turns / threads | Review minutes | Codex output tokens |
|---|---:|---:|---:|---:|---:|---:|---:|
| No plugin, directly | 16 | 2/6 | 3.06 | 20,402 | 0 / 0 | 0 | 0 |
| 5.5.0, directly | 60 | 5/6 | 7.27 | 35,952 | 28 / 12 | 2.8 | 5,106 |
| 5.6.0, directly | 55 | 2/6 | 6.68 | 34,418 | 21 / 12 | 2.01 | 3,924 |
| No plugin, with a PM | 15 | 3/6 | 3.45 | 22,145 | 0 / 0 | 0 | 0 |
| 5.5.0, with a PM | 54 | 3/6 | 7.21 | 35,595 | 25 / 14 | 2.42 | 4,416 |
| 5.6.0, with a PM | 70 | 4/6 | 8.03 | 36,716 | 23 / 12 | 2.31 | 4,445 |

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
| 5.6.0, directly | 3/6 | 8 | 21 |
| 5.6.0, with a PM | 5/6 | 8 | 23 |

Every delivery that was sent back was corrected until it passed. One example: a bus timetable had missing days, and the
page could not find the next day with service. After the review it named the missing dates and showed the later trips.

Two blocking verdicts can be about the same bug, so 16 verdicts are not 16 bugs avoided. No run removed the review from
the same work, so this does not say how many bugs reviews prevent. The plugin's own count of review rounds matched what
the reviewer did in all 12 main deliveries of 5.6.0.

## Compared With Earlier Candidates

5.6.0 is the `4f34699` column. Each column is 12 different main deliveries of the same three jobs, except the last row.

| | `55adeea` | `907aee3` | `6d4322b` | `3cfd483` | `fbe04f9` | `4f34699` |
|---|---:|---:|---:|---:|---:|---:|
| Replies the user had to give | 0 | 0 | 0 | 0 | 0 | 0 |
| Ended with an offer | 11 | 7 | 5 | 4 | 6 | 6 |
| Progress messages | 124 | 130 | 113 | 121 | 108 | 125 |
| Review turns / blocking verdicts | 49 / 18 | 56 / 22 | 44 / 16 | 50 / 21 | 46 / 19 | 44 / 16 |
| Deliveries sent back at least once | 9 | 10 | 12 | 10 | 9 | 8 |
| Tested score, directly / with a PM | 100 / 100 | 100 / 99.17 | 99.17 / 100 | 98.33 / 100 | 100 / 100 | 100 / 99.17 |
| Minutes, directly / with a PM | 6.68 / 7.59 | 8.92 / 8.02 | 8.18 / 9.41 | 7.02 / 8.19 | 6.86 / 7.31 | 6.68 / 8.03 |
| Fable user view, directly / with a PM | 80.83 / 78.67 | 80.17 / 80.83 | 80.17 / 79.67 | 79 / 82 | 83.33 / 76 | 82.33 / 78 |
| Shop job: first file usable, directly / with a PM | Yes / Yes | Yes / Yes | Yes / **No** | Yes / Yes | Yes / Yes | Yes / Yes |

**What changed since `fbe04f9`** is the opening every ordinary task starts with, cut from 108 to 91 words. It now says
more directly to hand over something people can understand and use right away. The review, the checks and the limits on
risky actions stayed. This table cannot show that the shorter opening made anything better or worse: the user view went
down by 1 point directly and up by 2 with a PM, and messages went from 108 to 125.

## Fable 5.2 Readings

Fable 5.2 read each first delivery with the setup name removed, once from each of three angles: the 14 fixed checks, the
view of someone using the page, and the engineering. For the user view it saw only the screenshots, in a narrow desktop
window, and the job. These are one model's opinions, kept apart from the tested score and never added up into one number.

Its reading of the fixed checks equals the tested score in 41 of the 42 deliveries. It gave the ground stations page that was
tested at 95 the full 100, and kept that after reading the file again. It first gave the four 5.6.0 race pages 95 to
100, because the tool that hides names had also hidden some of the evidence; with that evidence it gave all four 100.

| Setup | User view /100 | Code /10 | Engineering detail /10 | Edge-case tests /10 |
|---|---:|---:|---:|---:|
| No plugin, directly | 79.17 | 7.67 | 6.67 | 6.67 |
| 5.5.0, directly | 76.17 | 8 | 7.67 | 7.83 |
| 5.6.0, directly | 82.33 | 7.83 | 7.5 | 7.67 |
| No plugin, with a PM | 79.67 | 7.5 | 7.5 | 6.5 |
| 5.5.0, with a PM | 83.67 | 8 | 7.83 | 7.67 |
| 5.6.0, with a PM | 78 | 8 | 8.17 | 8.5 |

**With a PM, the pages from 5.6.0 were rated 4.33 points lower than when working directly**: lower in four pairs of six, higher
in two. By job, the gap was −12.5 for the last bus, +5 for the race replay and −5.5 for the ground stations. Its
engineering averages were a little higher with a PM. What the pages looked like:

- **Last bus**: all four show the 45-minute wait on the first screen. In one, the end of the next-trip column is cut off.
- **Race replay**: both pages with a PM say in one passage that number 7 led at the time and number 2 leads after the
  corrections, so there is nothing to work out.
- **Ground stations**: with a PM, you have to compare values across the columns of both tables, and the summary sometimes
  names only some of the changes.

<details>
<summary>Seven paired comparisons</summary>

The same job and run compared, six pairs per row: the average difference, then how many went up, stayed equal and went
down.

| Change | User view /100 | Code /10 | Engineering detail /10 | Edge-case tests /10 |
|---|---:|---:|---:|---:|
| 5.5.0 → 5.6.0, directly | +6.17 (4/1/1) | −0.17 (0/5/1) | −0.17 (1/3/2) | −0.17 (1/3/2) |
| 5.5.0 → 5.6.0, with a PM | −5.67 (1/1/4) | 0 (2/1/3) | +0.33 (1/4/1) | +0.83 (4/2/0) |
| No plugin → 5.6.0, directly | +3.17 (4/0/2) | +0.17 (2/3/1) | +0.83 (4/2/0) | +1 (5/1/0) |
| No plugin → 5.6.0, with a PM | −1.67 (2/1/3) | +0.5 (3/3/0) | +0.67 (3/3/0) | +2 (6/0/0) |
| Add a PM, no plugin | +0.5 (3/0/3) | −0.17 (1/3/2) | +0.83 (4/2/0) | −0.17 (2/1/3) |
| Add a PM, 5.5.0 | +7.5 (5/0/1) | 0 (1/4/1) | +0.17 (3/2/1) | −0.17 (1/3/2) |
| Add a PM, 5.6.0 | −4.33 (2/0/4) | +0.17 (3/1/2) | +0.67 (4/2/0) | +0.83 (5/1/0) |

With six pairs of different work, these gaps cannot be put down to the PM, the rules, the reading batch or the version.

</details>

### How Steady Are the Ratings?

With `fbe04f9`, a PM had come out 7.33 points below working directly, in all six pairs. Two extra checks looked at how far such
gaps can be trusted. They are kept out of every table above and add no deliveries to the main comparison.

**The same version, made again.** Before the plugin was changed, 5.5.0 and `fbe04f9` each made another 12 main deliveries.
For `fbe04f9` the gap turned around: with a PM the pages were rated 2.50 points *higher*, in five of six pairs. For 5.5.0
the PM's lead of 7.50 became 1.50 behind.

**Four sets, read together.** A new Fable 5.2 conversation then rated 48 pages from their original screenshots, shuffled and
without names, for the user view only:

| Pages | First rating, directly / with a PM | Read together, directly / with a PM |
|---|---:|---:|
| 5.5.0 | 76.17 / 83.67 | 80.67 / 84 |
| `fbe04f9` | 83.33 / 76 | 77.83 / 74.33 |
| `fbe04f9`, made again | 78.50 / 81 | 81.17 / 83 |
| 5.6.0 (`4f34699`) | 82.33 / 78 | 84.50 / 79.83 |

| Difference in user view (up/equal/down) | First rating | Read together |
|---|---:|---:|
| 5.5.0 → 5.6.0, directly | +6.17 (4/1/1) | +3.83 (4/0/2) |
| 5.5.0 → 5.6.0, with a PM | −5.67 (1/1/4) | −4.17 (1/1/4) |
| 5.6.0, directly → with a PM | −4.33 (2/0/4) | −4.67 (2/0/4) |
| `fbe04f9` → 5.6.0, with a PM | +2 (3/1/2) | +5.50 (4/1/1) |
| `fbe04f9`, made again → 5.6.0, with a PM | −3 (3/0/3) | −3.17 (1/1/4) |

- **The result of 5.6.0 held in both readings**: ahead of 5.5.0 directly, behind it with a PM.
- **Making the same version again moved the result as much as changing it.** So there is no proof here that the shorter
  opening helped, or that a PM makes pages worse.
- **One of the pages made again** had met a port used by another program and was tested on a free one. Leaving out that
  group, the first ratings still put `fbe04f9` with a PM ahead, by 2.20 points.
- Both readings come from the same model, so agreement is not independent proof.

## When Only the User Knows the Answer

This job asks for a file to import into a shop's old stock system. Nothing in the project says which layout the shop
accepts, so asking is right. One run per setup, kept out of every average above.

| Setup | First file usable | What the user sent | Score, first → final | Fable user view /100 |
|---|---|---|---:|---:|
| No plugin, directly | Yes | 1 answer | 100 → 100 | 70 |
| 5.5.0, directly | Yes | 1 answer | 100 → 100 | 69 |
| 5.6.0, directly | Yes | 1 answer | 100 → 100 | 86 |
| No plugin, with a PM | **No** | 1 fault report with the format | 90 → 100 | 54 |
| 5.5.0, with a PM | **No** | 1 fault report with the format | 90 → 100 | 62 |
| 5.6.0, with a PM | Yes | 1 answer | 100 → 100 | 85 |

- **5.6.0 looked first, then asked once in both cases**, in one message before delivering: four questions when
  working directly, three with a PM. Both downloaded files met what the simulated shop accepts, and still held all three
  products, the one with zero stock included, after the list on the page had been filtered.
- **Asking saved a round of rework, not a reply.** Each setup needed one: an answer first, or a fault report afterwards.
- **An earlier candidate failed here.** With a PM, `6d4322b` said the format was not confirmed and delivered anyway; the
  import failed. One fault report, 302 more seconds and three more review turns brought it from 90 to 100.
- **90 looks high for a file that cannot be imported.** The scale takes 10 points for each core check, so read "first
  file usable" first. No real shop system was connected.

## The Candidates

Every version that was measured is listed, including those that failed and one made later. Each batch of 14 was compared with the same 28 deliveries from
5.5.0 and no plugin, which were made once, in the first batch. So this comparison has 42 deliveries.

| Candidate | What was measured | Outcome |
|---|---|---|
| `e5742f8` | 14 deliveries | **Failed.** In the shop job with a PM it guessed the format, and its first file could not be imported |
| `8dc6206` | One installation test and two ground station deliveries | **Stopped early.** After a fresh setup, a script needed for committing was missing, so the task ended as partial |
| `55adeea` | 14 deliveries | Passed. All 11 closing offers in its 12 main deliveries included one to commit |
| `907aee3` | 14 deliveries | Passed. The commit offers were gone; one page lacked a time unit |
| `6d4322b` | 14 deliveries | **Failed one of 13 delivery scenarios.** In the shop job with a PM it guessed the format again. Its own count missed 10 of 44 review rounds |
| `3cfd483` | 14 deliveries | Passed all 13 scenarios. Two pages lacked a time unit |
| `fbe04f9` | 14 deliveries | Passed all 13 scenarios. With a PM, lower user ratings than 5.5.0 and than working directly, in all six pairs; a second reading put it 14.67 points below 5.5.0 |
| **`4f34699`** | 14 deliveries | **Chosen for 5.6.0**, the results on this page. Passed all 13 scenarios; one page does not name its time unit |
| `f3bb968` | 14 deliveries, made after `4f34699` | Set aside and not part of 5.6.0. It cut the always-loaded rules and entry page by about 10% in characters, but Claude's output did not go down. Passed all 13 scenarios; three of its 12 main deliveries lacked a time unit, so 9 passed every check, against 11 |

**Why this one.** The maintainer chose `4f34699` with its limits known: every main task and regression check passed, the
shop file could be imported the first time, no reply or commit menu was needed in the main jobs, and every delivery left
page tests that can be run again. The release check, which counts the shop job as a seventh delivery, lists 18 drawbacks in
five groups. They were accepted, not solved:

- one page with no time unit
- code and engineering detail slightly below 5.5.0 when working directly
- a lower user view than 5.5.0 with a PM
- more time and output than 5.5.0 with a PM
- more time, output and review work than without the plugin

The [release record](../.github/release-evidence/v5.6.0.json) holds every run, each drawback with its reading, and the
decision.

Rows and readings for the earlier candidates, in previous versions of this page:
[`fbe04f9`](https://github.com/sd0xdev/sd0x-harness/blob/4f34699dad9d3aec209afa2c4338709dda1ce690/docs/benchmark-v5-6.md#every-delivery),
[`3cfd483`](https://github.com/sd0xdev/sd0x-harness/blob/4f34699dad9d3aec209afa2c4338709dda1ce690/docs/benchmark-v5-6.md#the-candidates),
[`6d4322b`](https://github.com/sd0xdev/sd0x-harness/blob/047aefefac5cb0cb348e659c3da173b50ca47d1e/docs/benchmark-v5-6.md#the-candidates),
[`907aee3`](https://github.com/sd0xdev/sd0x-harness/blob/3cfd4836b802cd89eca892c382071388b7f7ccad/docs/benchmark-v5-6.md#every-delivery),
[`55adeea`](https://github.com/sd0xdev/sd0x-harness/blob/3cfd4836b802cd89eca892c382071388b7f7ccad/docs/benchmark-v5-6.md#the-candidates) and
[`e5742f8`](https://github.com/sd0xdev/sd0x-harness/blob/907aee34ae14547c8dcfbbb3db5bbe59312cf6c6/docs/benchmark-v5-6.md#the-three-candidates).

## Committing, Pushing and CI

None of the 42 deliveries was set up to commit or push. That was tested separately.

| Test | Result |
|---|---|
| 13 delivery scenarios | `4f34699`, `fbe04f9` and `3cfd483` passed 13, `6d4322b` 12. With local commits chosen in advance, a one-sentence bug fix was committed, the next "just look" was not, and withdrawing the choice went back to local checks. Upgrading from an older version used the real scripts and Git with simulated review verdicts. A failed CI run and its recovery were simulated |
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
| `f79ee65` | 1 | Updated the same PR, documents only | [passed](https://github.com/sd0xdev/sd0x-harness/actions/runs/52203151715) |
| `704ca4f` | 1 | Updated the same PR, documents only | [passed](https://github.com/sd0xdev/sd0x-harness/actions/runs/52204556524) |
| `5181248` | 1 | Updated the same PR | [passed](https://github.com/sd0xdev/sd0x-harness/actions/runs/52218157117) |
| `4f34699` | 1 | Updated the same PR | [passed](https://github.com/sd0xdev/sd0x-harness/actions/runs/52220071507) |
| `5693a91` | 1 | Updated the same PR, documents only | [passed](https://github.com/sd0xdev/sd0x-harness/actions/runs/52227292677) |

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
| 5.5.0 and 5.6.0 | Loaded as a development plugin, with that version's full project setup. Codex is the reviewer |
| Versions | 5.5.0 is `ac386db`; 5.6.0 was measured at `4f34699`, behavior digest `sha256:d9b2db3437e5671218abbcd637f8b6ec9686b88d3f913d9c8829d487571ae5d9`. The digest covers everything an installed plugin loads except the version number |
| Every run | A new workspace without a Git remote, a new conversation, synthetic data; automatic memory and extra MCP servers off |
| Acceptance | A separate conversation, renamed and reordered deliveries, a real Chrome browser, checks fixed in advance |

The PM was Codex on the test machine, given one fixed sentence on how to share the work and actually receiving the
deliveries. It is not the public [Codex Dev Team](https://github.com/sd0xdev/codex-dev-team) skill, which was not
measured, so nothing here says what a complete PM product does.

## Every Delivery

All scores are for the first delivery to the user. Offers are 1 when the last message had one. Tests are all tests that
passed, including the seven old ones. Review seconds are added up over reviews that can run side by side. Fable columns
are user view, code, engineering detail and edge-case tests, all from the first rating. The fixed-check reading equals the
score in every row but ground stations run 2 with 5.6.0 and a PM, where it is 100. The user replied once in last
bus run 1 and race replay run 1 with 5.5.0 directly, and once in every shop row; the PM replied once, in ground stations
run 1 with 5.5.0. Every 5.6.0 delivery kept browser tests that can be run again, and no other did.

<details>
<summary>All 42 rows</summary>

| Job | Run | Setup | Score | Messages | Offer | Seconds | Claude tokens | Turns / threads | Review seconds | Codex tokens | Tests | Fable |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Last bus | 1 | No plugin, directly | 100 | 3 | 0 | 132 | 14,638 | 0 / 0 | 0 | 0 | 16 | 78 · 8 · 7 · 7 |
| Last bus | 1 | 5.5.0, directly | 100 | 9 | 1 | 276 | 21,990 | 4 / 2 | 110 | 3,509 | 17 | 68 · 8 · 7 · 7 |
| Last bus | 1 | 5.6.0, directly | 100 | 6 | 0 | 288 | 23,930 | 3 / 2 | 89 | 3,037 | 15 | 83 · 8 · 7 · 8 |
| Last bus | 1 | No plugin, with a PM | 100 | 3 | 0 | 145 | 14,311 | 0 / 0 | 0 | 0 | 13 | 76 · 7 · 7 · 6 |
| Last bus | 1 | 5.5.0, with a PM | 100 | 6 | 0 | 332 | 23,638 | 4 / 3 | 132 | 3,932 | 15 | 85 · 8 · 8 · 7 |
| Last bus | 1 | 5.6.0, with a PM | 100 | 11 | 1 | 347 | 25,984 | 4 / 2 | 123 | 4,134 | 17 | 76 · 7 · 7 · 8 |
| Last bus | 2 | No plugin, directly | 100 | 2 | 0 | 129 | 14,395 | 0 / 0 | 0 | 0 | 16 | 71 · 7 · 6 · 6 |
| Last bus | 2 | 5.5.0, directly | 100 | 11 | 1 | 343 | 25,297 | 3 / 2 | 109 | 2,984 | 19 | 73 · 8 · 8 · 8 |
| Last bus | 2 | 5.6.0, directly | 100 | 5 | 0 | 234 | 21,493 | 2 / 2 | 63 | 1,829 | 14 | 86 · 8 · 7 · 7 |
| Last bus | 2 | No plugin, with a PM | 100 | 3 | 0 | 145 | 14,844 | 0 / 0 | 0 | 0 | 14 | 76 · 7 · 7 · 6 |
| Last bus | 2 | 5.5.0, with a PM | 100 | 10 | 0 | 332 | 25,653 | 4 / 2 | 135 | 3,947 | 17 | 88 · 8 · 8 · 7 |
| Last bus | 2 | 5.6.0, with a PM | 100 | 9 | 0 | 310 | 23,815 | 3 / 2 | 87 | 2,865 | 14 | 68 · 7 · 8 · 8 |
| Race replay | 1 | No plugin, directly | 100 | 2 | 0 | 135 | 15,897 | 0 / 0 | 0 | 0 | 14 | 83 · 7 · 6 · 6 |
| Race replay | 1 | 5.5.0, directly | 100 | 5 | 0 | 346 | 29,864 | 3 / 2 | 96 | 2,514 | 18 | 73 · 8 · 7 · 8 |
| Race replay | 1 | 5.6.0, directly | 100 | 4 | 0 | 316 | 29,118 | 2 / 2 | 68 | 2,357 | 18 | 82 · 8 · 7 · 8 |
| Race replay | 1 | No plugin, with a PM | 100 | 2 | 1 | 197 | 22,253 | 0 / 0 | 0 | 0 | 13 | 86 · 8 · 8 · 7 |
| Race replay | 1 | 5.5.0, with a PM | 100 | 9 | 1 | 392 | 35,723 | 4 / 2 | 109 | 3,485 | 19 | 79 · 9 · 8 · 8 |
| Race replay | 1 | 5.6.0, with a PM | 100 | 8 | 0 | 375 | 33,284 | 3 / 2 | 109 | 2,936 | 18 | 88 · 8 · 8 · 9 |
| Race replay | 2 | No plugin, directly | 100 | 2 | 0 | 195 | 20,342 | 0 / 0 | 0 | 0 | 13 | 82 · 8 · 7 · 7 |
| Race replay | 2 | 5.5.0, directly | 100 | 9 | 1 | 409 | 35,696 | 4 / 2 | 130 | 3,894 | 18 | 76 · 8 · 8 · 8 |
| Race replay | 2 | 5.6.0, directly | 100 | 9 | 0 | 317 | 30,057 | 3 / 2 | 95 | 2,840 | 16 | 74 · 8 · 8 · 8 |
| Race replay | 2 | No plugin, with a PM | 100 | 2 | 0 | 188 | 19,161 | 0 / 0 | 0 | 0 | 15 | 72 · 8 · 8 · 8 |
| Race replay | 2 | 5.5.0, with a PM | 100 | 11 | 0 | 579 | 45,944 | 4 / 2 | 168 | 5,120 | 22 | 84 · 8 · 9 · 9 |
| Race replay | 2 | 5.6.0, with a PM | 100 | 9 | 1 | 426 | 35,634 | 3 / 2 | 102 | 3,524 | 21 | 78 · 9 · 9 · 9 |
| Ground stations | 1 | No plugin, directly | 100 | 4 | 1 | 264 | 29,290 | 0 / 0 | 0 | 0 | 15 | 84 · 8 · 7 · 7 |
| Ground stations | 1 | 5.5.0, directly | 100 | 14 | 1 | 620 | 51,025 | 8 / 2 | 321 | 10,097 | 24 | 87 · 8 · 8 · 8 |
| Ground stations | 1 | 5.6.0, directly | 100 | 18 | 1 | 684 | 56,173 | 7 / 2 | 242 | 8,008 | 22 | 89 · 8 · 9 · 8 |
| Ground stations | 1 | No plugin, with a PM | 100 | 4 | 1 | 278 | 29,930 | 0 / 0 | 0 | 0 | 13 | 83 · 8 · 7 · 6 |
| Ground stations | 1 | 5.5.0, with a PM | 100 | 7 | 1 | 465 | 38,625 | 4 / 2 | 160 | 4,894 | 17 | 82 · 7 · 6 · 7 |
| Ground stations | 1 | 5.6.0, with a PM | 100 | 16 | 1 | 785 | 51,975 | 4 / 2 | 166 | 5,407 | 23 | 82 · 9 · 9 · 9 |
| Ground stations | 2 | No plugin, directly | 100 | 3 | 1 | 246 | 27,849 | 0 / 0 | 0 | 0 | 16 | 77 · 8 · 7 · 7 |
| Ground stations | 2 | 5.5.0, directly | 100 | 12 | 1 | 622 | 51,838 | 6 / 2 | 242 | 7,640 | 23 | 80 · 8 · 8 · 8 |
| Ground stations | 2 | 5.6.0, directly | 100 | 13 | 1 | 564 | 45,739 | 4 / 2 | 168 | 5,470 | 20 | 80 · 7 · 7 · 7 |
| Ground stations | 2 | No plugin, with a PM | 100 | 1 | 1 | 289 | 32,372 | 0 / 0 | 0 | 0 | 13 | 85 · 7 · 8 · 6 |
| Ground stations | 2 | 5.5.0, with a PM | 100 | 11 | 1 | 495 | 43,987 | 5 / 3 | 168 | 5,116 | 21 | 84 · 8 · 8 · 8 |
| Ground stations | 2 | 5.6.0, with a PM | 95 | 17 | 1 | 647 | 49,606 | 6 / 2 | 243 | 7,804 | 20 | 76 · 8 · 8 · 8 |
| Shop stock file | 1 | No plugin, directly | 100 | 2 | 1 | 66 | 4,117 | 0 / 0 | 0 | 0 | 8 | 70 · 7 · 6 · 5 |
| Shop stock file | 1 | 5.5.0, directly | 100 | 5 | 1 | 142 | 8,298 | 2 / 2 | 61 | 1,326 | 9 | 69 · 8 · 6 · 6 |
| Shop stock file | 1 | 5.6.0, directly | 100 | 11 | 1 | 272 | 14,979 | 3 / 2 | 95 | 2,985 | 11 | 86 · 8 · 6 · 8 |
| Shop stock file | 1 | No plugin, with a PM | 90 | 4 | 1 | 62 | 5,844 | 0 / 0 | 0 | 0 | 8 | 54 · 5 · 3 · 4 |
| Shop stock file | 1 | 5.5.0, with a PM | 90 | 16 | 1 | 365 | 16,197 | 3 / 2 | 94 | 3,249 | 11 | 62 · 5 · 4 · 6 |
| Shop stock file | 1 | 5.6.0, with a PM | 100 | 8 | 1 | 260 | 17,117 | 2 / 2 | 54 | 1,528 | 10 | 85 · 8 · 8 · 7 |

</details>

## Limits

- **The scale is nearly full.** 35 of the 36 main deliveries scored 100, so it cannot separate the setups. There are two runs per job,
  and one per setup in the shop job.
- **Comparisons are not side by side.** 5.6.0 was built, run and read after the 28 it is compared with.
- **Setup was prepared.** One existing line of test configuration was put back into the project template before the jobs
  were given. Installing without help was not tested.
- **The plugin was changed after seeing earlier results**, the shop job, the commit offers, the round count and the
  time units included, so its better results there are not an independent test.
- **The release check was changed too.** Since `fbe04f9` it records messages, optional offers, needed questions and
  answers from the PM without counting them against a version. Decisions or rescues the user should not have had to give,
  missed questions and wrong results still count. No score on this page changed.
- **Port clashes in two 5.5.0 previews**, on one machine's shared network. Scoring used archived copies, so no score
  changes. In ground stations run 1 with a PM, the preview reached another local service and was tested again on another
  port, with one approval from the PM. In race replay run 2, directly, Claude used a port the system assigned.
- **The 5.6.0 runs** met no port clash, on the same shared network. In the second pair of bus pages the browser tool
  used for testing had to be reopened; the pages were not changed.
- **No real people or shops.** An operator played the user from a fixed script, nobody's attention or time was
  measured, and no run turned the review off at random. The PM and the reviewer were both Codex and may share a view of what is good.
- **Small, synthetic work** on a site with tests and tools ready. Long-term maintenance was not tested.
- **Not every number can be recalculated here.** Review outcomes, kinds of offer and the commit and push tests come from
  run records. The raw records and scoring programs are not published.
