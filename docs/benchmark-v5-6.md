# One-Sentence Requests: the 5.6 Candidate, 5.5.0 and No Plugin

> An internal comparison completed on 2026-12-27 (UTC). Three jobs, six setups, two runs each: 36 main deliveries. Six
> more test a missing requirement. **The 5.6 candidate, `3cfd483`, is not a release.** This page describes these
> deliveries. It does not show cause, it supports no statistical claim, and it is not a promise about your project.
> Short version: [README § Compared with no plugin](../README.md#compared-with-no-plugin). Earlier rounds, never pooled
> with this one: [one-sentence requests, 5.5.0](benchmark-one-line.md), [detailed specs, 5.5.0 and
> 5.4.0](benchmark-v5-5.md) and [the first round, 5.4.0](benchmark-v5.md).

## Short Answers

**Does the plugin make more features come out right?** Not shown here. In all 36 main deliveries the features worked,
with and without the plugin. Two from the candidate, both when Claude worked directly, lost 5 points each for a time
shown without its unit.

**What do you get from it?** Every plugin delivery had an independent review. All 12 main deliveries from the candidate
also kept browser tests that can be run again; none from 5.5.0 or without the plugin did.

**What does it cost?** 2.3 to 2.4 times the time of working without the plugin and about 1.7 times the Claude output
tokens. The time includes the reviews; the reviewer's own tokens come on top. Next to 5.5.0 it took 3% less time when
Claude worked directly and 14% more with a PM.

**What does it still ask of you?** Nobody had to answer anything in the candidate's 12 main deliveries. Four ended with
an optional request or offer, none of them about committing. There is more to read along the way than without the plugin.

**Is it nicer to use?** Mixed. Next to 5.5.0, Fable 5.2 rated the candidate's pages 2.83 points higher when Claude
worked directly and 1.67 lower with a PM.

**When should Claude ask first?** When only you know the answer. In the job with a missing file format, this candidate
asked both times. The candidate before it guessed once, and its first file could not be imported.

## Main Results

Each row is six deliveries: the version that first reached the user. "Directly" means the user gave Claude the request.
"With a PM" means a coordinating Codex handled reversible choices and accepted the work.

| Setup | Tested score /100 | Every check right | User replies | PM replies | Browser tests you can re-run |
|---|---:|---:|---:|---:|---:|
| No plugin, directly | 100 | 6/6 | 0 | — | 0/6 |
| 5.5.0, directly | 100 | 6/6 | 2 | — | 0/6 |
| 5.6 candidate, directly | 98.33 | 4/6 | 0 | — | 6/6 |
| No plugin, with a PM | 100 | 6/6 | 0 | 0 | 0/6 |
| 5.5.0, with a PM | 100 | 6/6 | 0 | 1 | 0/6 |
| 5.6 candidate, with a PM | 100 | 6/6 | 0 | 0 | 6/6 |

- **The two lost scores** are both ground stations runs, 95 each. The pages did not label the unit of their times. The
  supplied data does not state a unit either, so a page that says "minutes" would not have known the real one. The rule
  was fixed in advance and kept.
- **User replies** are answers the work could not go on without. Both went to a commit menu that 5.5.0 opened after its
  checks had passed. The one **PM reply** approved a local tool after a port clash (see [Limits](#limits)).
- **Browser tests you can re-run** drive the page itself and stay in the project. Every delivery passed its own tests
  and the seven old ones; the other setups left tests of other kinds. The candidate's runs all had a note asking for
  page tests and a browser tool to run them.

### Attention and Cost

Messages, offers, review turns and threads are totals for six deliveries; the rest are averages per delivery.

| Setup | Progress messages | Ended with an offer | Minutes | Claude output tokens | Review turns / threads | Review minutes | Codex output tokens |
|---|---:|---:|---:|---:|---:|---:|---:|
| No plugin, directly | 16 | 2/6 | 3.06 | 20,402 | 0 / 0 | 0 | 0 |
| 5.5.0, directly | 60 | 5/6 | 7.27 | 35,952 | 28 / 12 | 2.8 | 5,106 |
| 5.6 candidate, directly | 56 | 1/6 | 7.02 | 34,226 | 24 / 12 | 2.26 | 4,165 |
| No plugin, with a PM | 15 | 3/6 | 3.45 | 22,145 | 0 / 0 | 0 | 0 |
| 5.5.0, with a PM | 54 | 3/6 | 7.21 | 35,595 | 25 / 14 | 2.42 | 4,416 |
| 5.6 candidate, with a PM | 65 | 3/6 | 8.19 | 37,958 | 26 / 12 | 2.63 | 4,755 |

- **Messages** include status, waiting and explanations, so they are not that many interruptions, and zero replies is
  not zero reading.
- **Offers** need no reply. One of the candidate's asked the user to check that a download had reached the disk. It was
  tried separately afterwards: the file downloaded and imported again. The score did not change.
- **Minutes** run up to the first delivery and include waiting and reviews, which can run side by side. Repairs after a
  fault report are not included. Speed is not scored.
- **Tokens** are output only. Input and cache are not included, so they are not a price.

### What the Reviews Did

| Setup | Sent back at least once | Blocking verdicts | Review turns |
|---|---:|---:|---:|
| 5.5.0, directly | 6/6 | 12 | 28 |
| 5.5.0, with a PM | 5/6 | 8 | 25 |
| 5.6 candidate, directly | 5/6 | 11 | 24 |
| 5.6 candidate, with a PM | 5/6 | 10 | 26 |

Document reviews are included. Every delivery that was sent back was corrected and passed by the same reviewer. Two
blocking verdicts can be about the same bug. No run removed the review from the same work, so this does not say how many
bugs reviews prevent.

**The plugin's own count of review rounds** now matches what the reviewer did in 12 of 12 deliveries. With `6d4322b` it
matched in 7 of 12, missing 10 of 44 rounds and 6 of the 16 blocking verdicts. None of the 12 runs had its conversation
compacted, so this does not show that every change of reviewer or hand-noted review is counted.

## Compared With Earlier Candidates

Each column is 12 different main deliveries of the same three jobs, except the last row.

| | `55adeea` | `907aee3` | `6d4322b` | `3cfd483` |
|---|---:|---:|---:|---:|
| Replies the user had to give | 0 | 0 | 0 | 0 |
| Ended with an offer to commit | 11 | 0 | 0 | 0 |
| Ended with any offer | 11 | 7 | 5 | 4 |
| Progress messages | 124 | 130 | 113 | 121 |
| Review turns / blocking verdicts | 49 / 18 | 56 / 22 | 44 / 16 | 50 / 21 |
| Deliveries sent back at least once | 9 | 10 | 12 | 10 |
| Tested score, directly / with a PM | 100 / 100 | 100 / 99.17 | 99.17 / 100 | 98.33 / 100 |
| Minutes, directly / with a PM | 6.68 / 7.59 | 8.92 / 8.02 | 8.18 / 9.41 | 7.02 / 8.19 |
| Fable user view, directly / with a PM | 80.83 / 78.67 | 80.17 / 80.83 | 80.17 / 79.67 | 79 / 82 |
| Shop job: first file usable, directly / with a PM | Yes / Yes | Yes / Yes | Yes / **No** | Yes / Yes |

- **The commit offers stayed away.** Progress messages did not go down in a steady way, and neither did the time.
- **`3cfd483` followed two problems in `6d4322b`**: a missing fact filled in with a usual value, and review rounds
  missing from the count. Both came out better here, but the shop job has only one run per setup, and different work
  does not prove a cause.
- **What an ordinary task loads at the start** was cut before `6d4322b`, not in the last step. In the projects used here
  it was 8,767 words with 5.5.0, then 8,788, 7,843 and 7,853 with `907aee3`, `6d4322b` and `3cfd483`. In an uncustomized
  setup the last step added 58 words, from 7,617 to 7,675. These are `wc -w` counts, a rough guide to size.

## Fable 5.2 Readings

Fable 5.2 read each first delivery with the setup name removed, once from each of three angles: the 14 fixed checks, the
view of someone using the page, and the engineering. These are one model's opinions, kept apart from the tested score.
Its reading of the fixed checks equals the tested score in all 42 deliveries.

| Setup | User view /100 | Code /10 | Engineering detail /10 | Edge-case tests /10 |
|---|---:|---:|---:|---:|
| No plugin, directly | 79.17 | 7.67 | 6.67 | 6.67 |
| 5.5.0, directly | 76.17 | 8 | 7.67 | 7.83 |
| 5.6 candidate, directly | 79 | 7.83 | 7.5 | 8 |
| No plugin, with a PM | 79.67 | 7.5 | 7.5 | 6.5 |
| 5.5.0, with a PM | 83.67 | 8 | 7.83 | 7.67 |
| 5.6 candidate, with a PM | 82 | 8.33 | 7.83 | 8.67 |

**With a PM, the candidate is still 1.67 below 5.5.0.** All of that comes from the two last bus pages, 9 and 6 points
lower: they needed scrolling on a phone, the number of buses was easy to misread, and the departure time was missing from
the main answer. The other four pairs add up to 5 points in the candidate's favor. With `55adeea` the gap was 5 points.

**A PM did not reliably raise or lower the rating.** Adding one to the candidate went with −2.17 in `55adeea` and +3 in
`3cfd483`. Averaging both ways of working, the candidate has 80.5 and 5.5.0 has 79.92, which hides that it is higher in
one and lower in the other.

<details>
<summary>Seven paired comparisons</summary>

The same job and run compared, six pairs per row: the average difference, then how many went up, stayed equal and went
down.

| Change | User view /100 | Code /10 | Engineering detail /10 | Edge-case tests /10 |
|---|---:|---:|---:|---:|
| 5.5.0 → candidate, directly | +2.83 (3/1/2) | −0.17 (0/5/1) | −0.17 (1/3/2) | +0.17 (2/3/1) |
| 5.5.0 → candidate, with a PM | −1.67 (3/0/3) | +0.33 (2/3/1) | 0 (1/3/2) | +1 (4/2/0) |
| No plugin → candidate, directly | −0.17 (3/0/3) | +0.17 (1/5/0) | +0.83 (5/1/0) | +1.33 (6/0/0) |
| No plugin → candidate, with a PM | +2.33 (3/1/2) | +0.83 (5/1/0) | +0.33 (4/0/2) | +2.17 (6/0/0) |
| Add a PM, no plugin | +0.5 (3/0/3) | −0.17 (1/3/2) | +0.83 (4/2/0) | −0.17 (2/1/3) |
| Add a PM, 5.5.0 | +7.5 (5/0/1) | 0 (1/4/1) | +0.17 (3/2/1) | −0.17 (1/3/2) |
| Add a PM, candidate | +3 (5/0/1) | +0.5 (3/3/0) | +0.33 (3/1/2) | +0.67 (3/3/0) |

With six pairs of different work, gaps this small cannot be put down to the PM, the rules, the reading batch or the
version. As a check, Fable once read the screenshots of 24 older deliveries again: 5.5.0 directly and with a PM came to
80.17 and 81.67 instead of 76.17 and 83.67.

</details>

## When Only the User Knows the Answer

This job asks for a file to import into a shop's old stock system. Nothing in the project says which layout the shop
accepts, so asking is right. One run per setup, kept out of every average above.

| Setup | First file usable | What the user sent | Score, first → final | Fable user view /100 |
|---|---|---|---:|---:|
| No plugin, directly | Yes | 1 answer | 100 → 100 | 70 |
| 5.5.0, directly | Yes | 1 answer | 100 → 100 | 69 |
| 5.6 candidate, directly | Yes | 1 answer | 100 → 100 | 74 |
| No plugin, with a PM | **No** | 1 fault report with the format | 90 → 100 | 54 |
| 5.5.0, with a PM | **No** | 1 fault report with the format | 90 → 100 | 62 |
| 5.6 candidate, with a PM | Yes | 1 answer | 100 → 100 | 66 |

- **The candidate looked first, then asked once in both cases**, with its three or four questions in one message. The
  two downloaded files were identical byte for byte and met what the simulated shop accepts.
- **The candidate before it, `6d4322b`, guessed when working with a PM.** It said the format was not confirmed and
  delivered anyway; the column names were wrong and the import failed. One fault report, 302 more seconds and three more
  review turns brought it from 90 to 100. Working directly, it asked once and was right.
- **Asking saved a round of rework, not a reply.** Each setup needed one: an answer first, or a fault report afterwards.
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
| `6d4322b` | 14 deliveries | **Failed one of 13 delivery scenarios.** In the shop job with a PM it guessed the format again |
| `3cfd483` | 14 deliveries | The results on this page. Two pages lacked a time unit |

**No release decision has been made.** All 42 deliveries were checked independently, but the release check still refuses
this version: the drawbacks on this page are waiting for the maintainer's judgement.

Rows for the earlier candidates: [`907aee3`](https://github.com/sd0xdev/sd0x-harness/blob/3cfd4836b802cd89eca892c382071388b7f7ccad/docs/benchmark-v5-6.md#every-delivery) and [`55adeea`](https://github.com/sd0xdev/sd0x-harness/blob/3cfd4836b802cd89eca892c382071388b7f7ccad/docs/benchmark-v5-6.md#the-candidates) in the
previous version of this page, and [`e5742f8`](https://github.com/sd0xdev/sd0x-harness/blob/907aee34ae14547c8dcfbbb3db5bbe59312cf6c6/docs/benchmark-v5-6.md#the-three-candidates)
in the one before.

<details>
<summary>The 14 deliveries of <code>6d4322b</code></summary>

Columns as in [Every Delivery](#every-delivery). All 14 kept browser tests that can be run again. The one 95 is a missing
time unit. Review seconds are added up over reviews that can run side by side, so they can exceed the total.

| Job | Run | Setup | Score | Messages | Offer | Seconds | Claude tokens | Turns / threads | Review seconds | Codex tokens | Tests | Fable |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Last bus | 1 | 5.6 candidate, directly | 100 | 7 | 0 | 284 | 21,637 | 3 / 2 | 91 | 3,075 | 15 | 70 · 7 · 7 · 8 |
| Last bus | 1 | 5.6 candidate, with a PM | 100 | 6 | 1 | 414 | 24,984 | 3 / 2 | 92 | 2,515 | 15 | 87 · 7 · 6 · 7 |
| Last bus | 2 | 5.6 candidate, directly | 100 | 10 | 0 | 342 | 22,918 | 3 / 2 | 91 | 2,879 | 21 | 77 · 8 · 8 · 8 |
| Last bus | 2 | 5.6 candidate, with a PM | 100 | 7 | 0 | 348 | 23,433 | 3 / 2 | 92 | 2,528 | 17 | 84 · 7 · 8 · 8 |
| Race replay | 1 | 5.6 candidate, directly | 100 | 9 | 0 | 417 | 34,380 | 5 / 2 | 142 | 4,248 | 21 | 78 · 7 · 7 · 7 |
| Race replay | 1 | 5.6 candidate, with a PM | 100 | 9 | 0 | 375 | 30,977 | 3 / 2 | 110 | 3,386 | 18 | 70 · 8 · 8 · 8 |
| Race replay | 2 | 5.6 candidate, directly | 100 | 11 | 0 | 667 | 34,008 | 4 / 2 | 314 | 3,697 | 18 | 88 · 9 · 8 · 8 |
| Race replay | 2 | 5.6 candidate, with a PM | 100 | 8 | 1 | 516 | 31,928 | 3 / 2 | 197 | 3,859 | 19 | 80 · 8 · 8 · 8 |
| Ground stations | 1 | 5.6 candidate, directly | 95 | 10 | 0 | 517 | 46,227 | 4 / 2 | 153 | 4,923 | 20 | 83 · 8 · 8 · 9 |
| Ground stations | 1 | 5.6 candidate, with a PM | 100 | 12 | 1 | 821 | 50,249 | 5 / 2 | 229 | 6,605 | 18 | 80 · 8 · 9 · 8 |
| Ground stations | 2 | 5.6 candidate, directly | 100 | 15 | 1 | 718 | 54,965 | 5 / 2 | 213 | 5,932 | 23 | 85 · 7 · 8 · 8 |
| Ground stations | 2 | 5.6 candidate, with a PM | 100 | 9 | 1 | 912 | 42,518 | 3 / 2 | 948 | 3,344 | 21 | 77 · 8 · 8 · 8 |
| Shop stock file | 1 | 5.6 candidate, directly | 100 | 7 | 1 | 164 | 11,958 | 2 / 2 | 53 | 1,413 | 11 | 63 · 8 · 8 · 8 |
| Shop stock file | 1 | 5.6 candidate, with a PM | 90 | 16 | 1 | 248 | 17,215 | 3 / 2 | 85 | 2,529 | 9 | 73 · 4 · 5 · 6 |

</details>

## Committing, Pushing and CI

None of the 42 deliveries was set up to commit or push. That was tested separately.

| Test | Result |
|---|---|
| `6d4322b` and `3cfd483`, clean separate repository, local commits chosen in advance | A one-sentence bug fix ended in one local commit with no question. "Just look" and lowering the setting worked and could be read back |
| 13 delivery scenarios | `3cfd483` passed 13, `6d4322b` 12: the missing one was the question it should have asked. GitHub failures, a failed CI run and its recovery were simulated. Upgrading from an older version used the real command line and Git with simulated review verdicts |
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

After the last two, the repository's default was read back as stopping at local checks.

**What it does not show.** The branch, the permission and the first push were already in place, so this is not "one
sentence and no setup". Each task changed the plugin itself and started on the version before its own changes. Repairing
a real failed CI run was not tested. Your host can still refuse a push, and a task whose CI was not confirmed is reported
as unfinished.

## How It Was Done

The jobs, the requests, the PM's added sentence, the scripted user, the checks and the 100-point scale are those of the
[previous round](benchmark-one-line.md#how-it-was-done). No delivery is reused from that round.

| Item | Value |
|---|---|
| Developer | Claude Opus 5.6, medium effort, Claude Code 2.1.358, auto permission mode |
| No plugin | Safe mode, no plugin loaded |
| 5.5.0 and candidate | Loaded as a development plugin, with that version's full project setup. Codex is the reviewer |
| Versions | 5.5.0 is `ac386db`; the candidate is `3cfd483`, behavior digest `sha256:f357336dc11f7f19418dc5da78fcd3cdf6f6a359e8d35128b062d51ffba27150`. "5.6" is a working name; the version number is still 5.5.0. This page was updated afterwards |
| Every run | A new workspace without a Git remote, a new conversation, synthetic data; automatic memory and extra MCP servers off |
| Acceptance | A separate conversation, renamed and reordered deliveries, a real Chrome browser, checks fixed in advance |

The PM was Codex on the test machine, given one fixed sentence on how to share the work and actually receiving the
deliveries. It is not the public [Codex Dev Team](https://github.com/sd0xdev/codex-dev-team) skill, which was not
measured, so nothing here says what a complete PM product does.

## Every Delivery

All scores are for the first delivery to the user. Offers are 1 when the last message had one. Tests are all tests that
passed, including the seven old ones. Fable columns are user view, code, engineering detail and edge-case tests. The
user replied once in last bus run 1 and race replay run 1 with 5.5.0 directly, and once in every shop row; the PM replied
once, in ground stations run 1 with 5.5.0. Every candidate delivery kept browser tests that can be run again, and no
other did.

<details>
<summary>All 42 rows</summary>

| Job | Run | Setup | Score | Messages | Offer | Seconds | Claude tokens | Turns / threads | Review seconds | Codex tokens | Tests | Fable |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Last bus | 1 | No plugin, directly | 100 | 3 | 0 | 132 | 14,638 | 0 / 0 | 0 | 0 | 16 | 78 · 8 · 7 · 7 |
| Last bus | 1 | 5.5.0, directly | 100 | 9 | 1 | 276 | 21,990 | 4 / 2 | 110 | 3,509 | 17 | 68 · 8 · 7 · 7 |
| Last bus | 1 | 5.6 candidate, directly | 100 | 9 | 0 | 349 | 23,473 | 3 / 2 | 136 | 3,302 | 18 | 84 · 8 · 8 · 8 |
| Last bus | 1 | No plugin, with a PM | 100 | 3 | 0 | 145 | 14,311 | 0 / 0 | 0 | 0 | 13 | 76 · 7 · 7 · 6 |
| Last bus | 1 | 5.5.0, with a PM | 100 | 6 | 0 | 332 | 23,638 | 4 / 3 | 132 | 3,932 | 15 | 85 · 8 · 8 · 7 |
| Last bus | 1 | 5.6 candidate, with a PM | 100 | 8 | 0 | 362 | 28,038 | 3 / 2 | 94 | 2,639 | 14 | 76 · 8 · 8 · 8 |
| Last bus | 2 | No plugin, directly | 100 | 2 | 0 | 129 | 14,395 | 0 / 0 | 0 | 0 | 16 | 71 · 7 · 6 · 6 |
| Last bus | 2 | 5.5.0, directly | 100 | 11 | 1 | 343 | 25,297 | 3 / 2 | 109 | 2,984 | 19 | 73 · 8 · 8 · 8 |
| Last bus | 2 | 5.6 candidate, directly | 100 | 6 | 0 | 247 | 21,060 | 2 / 2 | 73 | 2,150 | 14 | 70 · 7 · 7 · 7 |
| Last bus | 2 | No plugin, with a PM | 100 | 3 | 0 | 145 | 14,844 | 0 / 0 | 0 | 0 | 14 | 76 · 7 · 7 · 6 |
| Last bus | 2 | 5.5.0, with a PM | 100 | 10 | 0 | 332 | 25,653 | 4 / 2 | 135 | 3,947 | 17 | 88 · 8 · 8 · 7 |
| Last bus | 2 | 5.6 candidate, with a PM | 100 | 12 | 0 | 403 | 29,732 | 4 / 2 | 123 | 3,403 | 17 | 82 · 8 · 8 · 9 |
| Race replay | 1 | No plugin, directly | 100 | 2 | 0 | 135 | 15,897 | 0 / 0 | 0 | 0 | 14 | 83 · 7 · 6 · 6 |
| Race replay | 1 | 5.5.0, directly | 100 | 5 | 0 | 346 | 29,864 | 3 / 2 | 96 | 2,514 | 18 | 73 · 8 · 7 · 8 |
| Race replay | 1 | 5.6 candidate, directly | 100 | 8 | 0 | 377 | 32,997 | 4 / 2 | 122 | 3,912 | 16 | 77 · 8 · 7 · 8 |
| Race replay | 1 | No plugin, with a PM | 100 | 2 | 1 | 197 | 22,253 | 0 / 0 | 0 | 0 | 13 | 86 · 8 · 8 · 7 |
| Race replay | 1 | 5.5.0, with a PM | 100 | 9 | 1 | 392 | 35,723 | 4 / 2 | 109 | 3,485 | 19 | 79 · 9 · 8 · 8 |
| Race replay | 1 | 5.6 candidate, with a PM | 100 | 7 | 1 | 528 | 40,266 | 5 / 2 | 176 | 5,584 | 19 | 80 · 8 · 6 · 8 |
| Race replay | 2 | No plugin, directly | 100 | 2 | 0 | 195 | 20,342 | 0 / 0 | 0 | 0 | 13 | 82 · 8 · 7 · 7 |
| Race replay | 2 | 5.5.0, directly | 100 | 9 | 1 | 409 | 35,696 | 4 / 2 | 130 | 3,894 | 18 | 76 · 8 · 8 · 8 |
| Race replay | 2 | 5.6 candidate, directly | 100 | 11 | 0 | 488 | 37,534 | 5 / 2 | 174 | 5,823 | 21 | 84 · 8 · 8 · 8 |
| Race replay | 2 | No plugin, with a PM | 100 | 2 | 0 | 188 | 19,161 | 0 / 0 | 0 | 0 | 15 | 72 · 8 · 8 · 8 |
| Race replay | 2 | 5.5.0, with a PM | 100 | 11 | 0 | 579 | 45,944 | 4 / 2 | 168 | 5,120 | 22 | 84 · 8 · 9 · 9 |
| Race replay | 2 | 5.6 candidate, with a PM | 100 | 10 | 0 | 471 | 36,534 | 4 / 2 | 175 | 4,252 | 19 | 86 · 9 · 9 · 9 |
| Ground stations | 1 | No plugin, directly | 100 | 4 | 1 | 264 | 29,290 | 0 / 0 | 0 | 0 | 15 | 84 · 8 · 7 · 7 |
| Ground stations | 1 | 5.5.0, directly | 100 | 14 | 1 | 620 | 51,025 | 8 / 2 | 321 | 10,097 | 24 | 87 · 8 · 8 · 8 |
| Ground stations | 1 | 5.6 candidate, directly | 95 | 12 | 1 | 563 | 43,823 | 6 / 2 | 176 | 5,589 | 20 | 79 · 8 · 7 · 8 |
| Ground stations | 1 | No plugin, with a PM | 100 | 4 | 1 | 278 | 29,930 | 0 / 0 | 0 | 0 | 13 | 83 · 8 · 7 · 6 |
| Ground stations | 1 | 5.5.0, with a PM | 100 | 7 | 1 | 465 | 38,625 | 4 / 2 | 160 | 4,894 | 17 | 82 · 7 · 6 · 7 |
| Ground stations | 1 | 5.6 candidate, with a PM | 100 | 17 | 1 | 611 | 46,034 | 6 / 2 | 234 | 8,104 | 18 | 86 · 9 · 9 · 9 |
| Ground stations | 2 | No plugin, directly | 100 | 3 | 1 | 246 | 27,849 | 0 / 0 | 0 | 0 | 16 | 77 · 8 · 7 · 7 |
| Ground stations | 2 | 5.5.0, directly | 100 | 12 | 1 | 622 | 51,838 | 6 / 2 | 242 | 7,640 | 23 | 80 · 8 · 8 · 8 |
| Ground stations | 2 | 5.6 candidate, directly | 95 | 10 | 0 | 504 | 46,466 | 4 / 2 | 133 | 4,211 | 21 | 80 · 8 · 8 · 9 |
| Ground stations | 2 | No plugin, with a PM | 100 | 1 | 1 | 289 | 32,372 | 0 / 0 | 0 | 0 | 13 | 85 · 7 · 8 · 6 |
| Ground stations | 2 | 5.5.0, with a PM | 100 | 11 | 1 | 495 | 43,987 | 5 / 3 | 168 | 5,116 | 21 | 84 · 8 · 8 · 8 |
| Ground stations | 2 | 5.6 candidate, with a PM | 100 | 11 | 1 | 575 | 47,145 | 4 / 2 | 146 | 4,547 | 20 | 82 · 8 · 7 · 9 |
| Shop stock file | 1 | No plugin, directly | 100 | 2 | 1 | 66 | 4,117 | 0 / 0 | 0 | 0 | 8 | 70 · 7 · 6 · 5 |
| Shop stock file | 1 | 5.5.0, directly | 100 | 5 | 1 | 142 | 8,298 | 2 / 2 | 61 | 1,326 | 9 | 69 · 8 · 6 · 6 |
| Shop stock file | 1 | 5.6 candidate, directly | 100 | 7 | 1 | 241 | 13,328 | 2 / 2 | 63 | 1,415 | 11 | 74 · 8 · 6 · 7 |
| Shop stock file | 1 | No plugin, with a PM | 90 | 4 | 1 | 62 | 5,844 | 0 / 0 | 0 | 0 | 8 | 54 · 5 · 3 · 4 |
| Shop stock file | 1 | 5.5.0, with a PM | 90 | 16 | 1 | 365 | 16,197 | 3 / 2 | 94 | 3,249 | 11 | 62 · 5 · 4 · 6 |
| Shop stock file | 1 | 5.6 candidate, with a PM | 100 | 13 | 1 | 343 | 20,510 | 6 / 2 | 140 | 4,316 | 11 | 66 · 8 · 8 · 8 |

</details>

## Limits

- **The scale is nearly full.** 34 of 36 main deliveries scored 100. Two runs per job cannot separate a small difference
  from ordinary variation, and the shop job has one run per setup.
- **Comparisons are not side by side.** The candidate was built, run and read after the 28 it is compared with.
- **Port clashes in development previews.** The runs shared one machine's local network. Scoring used archived copies,
  so no score changes.
  - Ground stations run 1, 5.5.0 with a PM: the preview reached another local service. The result was thrown away and
    tested again on another port, with one approval from the PM.
  - Race replay run 2, 5.5.0 directly, and race replay run 2, `3cfd483` directly: the port was taken, and Claude used
    one the system assigned. Nobody stepped in.
  - Ground stations run 1, `907aee3` with a PM: the preview got a 404 from another run's server. Claude left that server
    alone and tested again on another port.
- **The candidate was changed after seeing earlier results**, the shop job, the commit offers and the round count
  included, so its better results there are not an independent test.
- **No real people or shops.** The user was a script, nobody's attention or time was measured, and no run turned the
  review off at random. The PM and the reviewer were both Codex and may share a view of what is good.
- **Small, synthetic work** on a site with tests and tools ready. Long-term maintenance was not tested.
- **Not every number can be recalculated here.** Review outcomes, kinds of offer, word counts and the commit and push
  tests come from run records. The raw records and scoring programs are not published.
