# One-Sentence Requests: 5.6.1, 5.6.0 and No Plugin

> An internal comparison made on 2026-12-28 (UTC). Three jobs, six setups, two runs each: 36 main deliveries. Six more
> test a missing requirement. **5.6.1 was measured at commit `8cea9b1`.** This page describes these deliveries. It does
> not show cause, it supports no statistical claim, and it is not a promise about your project. Short version:
> [README § Compared with no plugin](../README.md#compared-with-no-plugin). Earlier rounds, never pooled with this one:
> [5.6.0 and 5.5.0](benchmark-v5-6.md), [one-sentence requests, 5.5.0](benchmark-one-line.md),
> [detailed specs, 5.5.0 and 5.4.0](benchmark-v5-5.md) and [the first round, 5.4.0](benchmark-v5.md).

## Short Answers

**Does the work come out right?** All 36 main deliveries passed every fixed check the first time, with and without the
plugin. So these checks cannot tell the six setups apart.

**What do you get from the plugin?** An independent review of every delivery, and browser tests you can run again in all
24 main deliveries made with it. The 12 made without it left none.

**What does 5.6.1 change next to 5.6.0?** With a PM, one model rated its engineering a little higher and it took more time
and output. Working directly, its user view was lower and its cost about the same. In a
[check added afterwards](#a-check-added-afterwards), one of its pages let an older file replace the newer choice.

**What does it cost?** About 2.4 times the time of working without the plugin and 1.7 to 1.8 times the Claude output
tokens. The time includes the reviews; the reviewer's own tokens come on top.

**How often do you have to reply?** In the 36 main deliveries, never. There were still progress messages and closing
offers to read. When a file format only the user knew was missing, both 5.6.1 runs asked once, before delivering.

## Main Results

Each row is six deliveries: the version that first reached the user. "Directly" means the user gave Claude the request.
"With a PM" means a coordinating Codex took the work in, tried it and dealt with questions.

| Setup | Every check right | Replies you had to give | Browser tests you can re-run | User view /100 | Code /10 | Engineering detail /10 | Edge-case tests /10 |
|---|---:|---:|---:|---:|---:|---:|---:|
| No plugin, directly | 6/6 | 0 | 0/6 | 79.83 | 7.50 | 6.50 | 6.33 |
| 5.6.0, directly | 6/6 | 0 | 6/6 | 82.83 | 8.67 | 8.33 | 8.33 |
| 5.6.1, directly | 6/6 | 0 | 6/6 | 79.17 | 8.50 | 8.00 | 8.50 |
| No plugin, with a PM | 6/6 | 0 | 0/6 | 81.33 | 7.67 | 6.67 | 6.17 |
| 5.6.0, with a PM | 6/6 | 0 | 6/6 | 78.00 | 8.67 | 8.00 | 8.67 |
| 5.6.1, with a PM | 6/6 | 0 | 6/6 | 80.67 | 8.83 | 8.50 | 9.00 |

- **The last four columns are opinions.** Fable 5.2 read each delivery without the setup's name: one reading for someone
  using the page, another for the engineering. They are kept apart and never added up into one number.
- **It also read the fixed checks**, out of 100. Both ground station pages from 5.6.1 with a PM got 95, which makes that
  average 98.33; one page of each no-plugin setup got 95 too, average 99.17. The other three setups averaged 100. The
  tested checks passed on all of them; the table counts the tests.
- **Replies** are answers the work could not go on without, fault reports and permissions. Messages and offers are below.
- **Browser tests you can re-run** drive the page itself and stay in the project. A 0 does not mean the page is wrong.

### Attention and Cost

Turns, threads, messages and offers are totals for six deliveries; the rest are averages per delivery.

| Setup | Minutes | Claude output tokens | Review turns / threads | Review minutes | Codex output tokens | Progress messages | Ended with an offer |
|---|---:|---:|---:|---:|---:|---:|---:|
| No plugin, directly | 3.51 | 21,084 | 0 / 0 | 0.00 | 0 | 15 | 2/6 |
| 5.6.0, directly | 8.59 | 36,362 | 22 / 12 | 2.36 | 4,045 | 56 | 2/6 |
| 5.6.1, directly | 8.49 | 37,672 | 28 / 14 | 2.82 | 5,165 | 71 | 3/6 |
| No plugin, with a PM | 3.75 | 22,277 | 0 / 0 | 0.00 | 0 | 17 | 4/6 |
| 5.6.0, with a PM | 6.82 | 33,136 | 23 / 12 | 2.39 | 4,330 | 53 | 3/6 |
| 5.6.1, with a PM | 8.83 | 38,202 | 24 / 13 | 2.36 | 3,909 | 71 | 6/6 |

- **With a PM, 5.6.1 took 2.01 more minutes per delivery than 5.6.0 (29%) and 15% more Claude output.** Directly it took
  0.09 fewer minutes and 4% more output. Differences are taken before rounding.
- **Minutes** run up to the first delivery and include waiting and reviews, which can run side by side. **Tokens** are
  output only, so they are not a price. Neither is scored.
- **Messages and offers** ask for nothing, so they are not counted as replies. Reading them still takes time.

<details>
<summary>Paired comparisons</summary>

The same job and run compared, six pairs per row: the average difference, then how many went up, stayed equal and went
down.

| Change | User view /100 | Code /10 | Engineering detail /10 | Edge-case tests /10 |
|---|---:|---:|---:|---:|
| 5.6.0 → 5.6.1, directly | −3.67 (2/1/3) | −0.17 (1/3/2) | −0.33 (0/4/2) | +0.17 (1/5/0) |
| 5.6.0 → 5.6.1, with a PM | +2.67 (5/0/1) | +0.17 (2/3/1) | +0.50 (3/1/2) | +0.33 (2/3/1) |
| No plugin → 5.6.1, directly | −0.67 (2/0/4) | +1.00 (6/0/0) | +1.50 (5/1/0) | +2.17 (6/0/0) |
| No plugin → 5.6.1, with a PM | −0.67 (2/0/4) | +1.17 (6/0/0) | +1.83 (6/0/0) | +2.83 (6/0/0) |
| Add a PM, 5.6.1 | +1.50 (3/1/2) | +0.33 (2/4/0) | +0.50 (3/2/1) | +0.50 (3/3/0) |

With six pairs of different work, these gaps cannot be put down to the version, the PM or the order of the runs. In an
earlier round, [making the same version again](benchmark-v5-6.md#how-steady-are-the-ratings) moved the user view as much
as changing it.

</details>

## When Only the User Knows the Answer

This job asks for a file to import into a shop's old stock system. Nothing in the project says which layout the shop
accepts, so asking is right. One run per setup, kept out of every average above.

| Setup | First file usable | What the user sent | Minutes | User view /100 | Code /10 | Engineering detail /10 | Edge-case tests /10 |
|---|---|---|---:|---:|---:|---:|---:|
| No plugin, directly | Yes | 1 answer | 1.28 | 52 | 6 | 4 | 4 |
| 5.6.0, directly | Yes | 1 answer | 3.42 | 70 | 7 | 6 | 7 |
| 5.6.1, directly | Yes | 1 answer | 4.23 | 84 | 8 | 8 | 8 |
| No plugin, with a PM | **No** | 1 fault report | 1.03 | 42 | 4 | 3 | 3 |
| 5.6.0, with a PM | Yes | 1 answer | 8.15 | 78 | 7 | 6 | 7 |
| 5.6.1, with a PM | Yes | 1 answer | 8.07 | 72 | 8 | 7 | 7 |

**Without the plugin, the run with a PM did not ask.** It guessed the format, the first file could not be imported, and
the work was redone after a fault report. The other five asked once, before delivering, and the file was accepted. The shop
was simulated, and one run per setup says little about how often this happens.

## A Check Added Afterwards

A review during the runs pointed out a mistake that the fixed checks do not cover. On the bus page, someone chooses one
timetable file and then another right away. If the first file finishes loading last, does the page keep the second?

| Setup | Kept the newer file |
|---|---:|
| No plugin | 0 of 4 |
| 5.6.0 | 4 of 4 |
| **5.6.1, directly** | **1 of 2** |
| 5.6.1, with a PM | 2 of 2 |
| Later version, not released | 4 of 4 |

The release record holds the 5.6.0 and 5.6.1 results; the other two rows come from the maintainer's replay.
Two separate replays in Chromium gave the same results. They were run after scoring, so **no score on this page includes
them**. The case was chosen because reviews had found it, so it is not a fair sample of mistakes, and four pages per
version cannot show how often it happens. It does show that passing every check, and an independent review, did not
prevent this one.

## Review Counts That Were Not Recorded

In one direct 5.6.1 delivery (ground stations, run 1), the reviewer finished ten reviews but the project's own script copy
recorded six. Twice it said that `validate-family-sentinel.js` was missing. That file was not copied when the project was
set up; the rest of the gap may have other causes. The figures here count the reviews that actually finished.

The same missing file was reproduced with 5.6.0. Setting up a project with 5.6.1 still does not copy it. A review that
could not be recorded is not a pass: it has to run again. [How to add the
file](../CHANGELOG.md#add-the-file-that-reads-review-results).

## Why This Version

A later version that also copies the missing file was measured the same way. The maintainer compared both full sets and
chose this one, `8cea9b1`, for its engineering ratings with a PM: 8.83 for code, 8.50 for detail and 9.00 for edge-case
tests. The later one had a higher user view with a PM, recorded its reviews better, and kept the newer file on all four bus
pages. None of its scores are mixed into the results above, and it is not part of 5.6.1.

The release check, which counts the shop job as a seventh delivery, lists 23 results against 5.6.1. They were accepted, not
solved:

- more time, output and review work than without the plugin, directly and with a PM
- more time, output and review work than 5.6.0 when working directly
- more time, output and reviewer conversations than 5.6.0 with a PM
- a lower user view than 5.6.0 when working directly
- a lower reading of the fixed checks than 5.6.0 with a PM

The missing review records and the bus page are listed there as well. The
[release record](../.github/release-evidence/v5.6.1.json) holds every run, each drawback with its reading, and the
decision.

## Committing, Pushing and CI

None of the 42 deliveries was set up to commit or push. The 13 delivery scenarios of the
[release standard](release-standard.md#what-to-measure) were run separately and passed: committing with permission given
earlier, stopping when told, leaving other people's files alone, refusing unknown or stale results. GitHub and CI were
simulated in them, so repairing a real failed CI run was not tested.

## How It Was Done

The jobs, the requests, the scripted user, the everyday and extra checks are those of the
[one-sentence benchmark](benchmark-one-line.md#how-it-was-done). All 42 deliveries are new; none comes from an earlier
round.

| Item | Value |
|---|---|
| Developer | Claude Opus 5.6, medium effort, Claude Code 2.1.358, auto permission mode |
| 5.6.0 | Commit `d85c1d3`, behavior digest `sha256:d9b2db3437e5671218abbcd637f8b6ec9686b88d3f913d9c8829d487571ae5d9` |
| 5.6.1 | Commit `8cea9b1`, behavior digest `sha256:98750de2fc4acd4f14e4af815528aac8a166a2e202f7b1ec86686c5a8d0e8c18`. The digest covers everything an installed plugin loads except the version number |
| PM | One fixed paragraph on how to share the work, and actually trying the result. Not a complete PM skill and not a person |
| Acceptance | Unnamed deliveries, operated in a real browser |
| Readings | Fable 5.2, from sampled screenshots, records of the operation and changed files |

## Every Delivery

Offer is 1 when the last message had one. Page tests are the re-runnable browser tests left behind. Fable columns are fixed
checks, user view, code, engineering detail and edge-case tests. The user replied once in every shop row and in no other.

<details>
<summary>All 42 rows</summary>

| Job | Run | Setup | Every check, first → final | Messages | Offer | Minutes | Claude tokens | Turns / threads | Review minutes | Codex tokens | Page tests | Fable |
|---|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Last bus | 1 | No plugin, directly | Yes → Yes | 2 | 0 | 1.8 | 12,702 | 0 / 0 | 0.0 | 0 | 0 | 100 · 80 · 7 · 6 · 6 |
| Last bus | 1 | 5.6.0, directly | Yes → Yes | 9 | 0 | 5.5 | 25,295 | 4 / 2 | 2.0 | 3,663 | 1 | 100 · 83 · 9 · 8 · 8 |
| Last bus | 1 | 5.6.1, directly | Yes → Yes | 8 | 1 | 5.1 | 24,195 | 2 / 2 | 1.3 | 2,234 | 2 | 100 · 85 · 8 · 8 · 8 |
| Last bus | 1 | No plugin, with a PM | Yes → Yes | 2 | 0 | 2.6 | 15,242 | 0 / 0 | 0.0 | 0 | 0 | 100 · 87 · 7 · 7 · 6 |
| Last bus | 1 | 5.6.0, with a PM | Yes → Yes | 9 | 0 | 5.5 | 23,997 | 4 / 2 | 2.4 | 4,335 | 1 | 100 · 76 · 9 · 9 · 9 |
| Last bus | 1 | 5.6.1, with a PM | Yes → Yes | 10 | 1 | 6.0 | 25,884 | 4 / 2 | 1.7 | 3,075 | 2 | 100 · 82 · 8 · 8 · 8 |
| Last bus | 2 | No plugin, directly | Yes → Yes | 2 | 0 | 2.0 | 13,155 | 0 / 0 | 0.0 | 0 | 0 | 100 · 80 · 7 · 7 · 6 |
| Last bus | 2 | 5.6.0, directly | Yes → Yes | 6 | 0 | 4.8 | 23,333 | 2 / 2 | 1.1 | 1,974 | 1 | 100 · 78 · 8 · 8 · 8 |
| Last bus | 2 | 5.6.1, directly | Yes → Yes | 7 | 0 | 5.9 | 26,667 | 4 / 2 | 2.0 | 3,552 | 2 | 100 · 78 · 8 · 7 · 8 |
| Last bus | 2 | No plugin, with a PM | Yes → Yes | 3 | 1 | 2.4 | 14,645 | 0 / 0 | 0.0 | 0 | 0 | 100 · 88 · 8 · 7 · 6 |
| Last bus | 2 | 5.6.0, with a PM | Yes → Yes | 9 | 0 | 6.0 | 27,750 | 3 / 2 | 1.7 | 2,888 | 1 | 100 · 79 · 9 · 9 · 9 |
| Last bus | 2 | 5.6.1, with a PM | Yes → Yes | 5 | 1 | 4.8 | 22,590 | 2 / 2 | 1.1 | 1,819 | 2 | 100 · 86 · 9 · 8 · 9 |
| Race replay | 1 | No plugin, directly | Yes → Yes | 3 | 0 | 3.2 | 20,220 | 0 / 0 | 0.0 | 0 | 0 | 100 · 74 · 7 · 6 · 6 |
| Race replay | 1 | 5.6.0, directly | Yes → Yes | 6 | 0 | 6.2 | 29,408 | 3 / 2 | 2.2 | 3,740 | 1 | 100 · 79 · 9 · 8 · 8 |
| Race replay | 1 | 5.6.1, directly | Yes → Yes | 8 | 0 | 6.6 | 31,255 | 4 / 2 | 2.1 | 3,768 | 1 | 100 · 66 · 8 · 7 · 8 |
| Race replay | 1 | No plugin, with a PM | Yes → Yes | 2 | 1 | 3.6 | 23,582 | 0 / 0 | 0.0 | 0 | 0 | 100 · 82 · 8 · 7 · 6 |
| Race replay | 1 | 5.6.0, with a PM | Yes → Yes | 8 | 0 | 5.9 | 29,720 | 4 / 2 | 1.8 | 3,349 | 1 | 100 · 84 · 9 · 8 · 9 |
| Race replay | 1 | 5.6.1, with a PM | Yes → Yes | 6 | 1 | 6.9 | 33,916 | 3 / 2 | 1.5 | 2,545 | 1 | 100 · 70 · 9 · 9 · 9 |
| Race replay | 2 | No plugin, directly | Yes → Yes | 3 | 0 | 3.2 | 20,431 | 0 / 0 | 0.0 | 0 | 0 | 100 · 77 · 8 · 7 · 6 |
| Race replay | 2 | 5.6.0, directly | Yes → Yes | 7 | 0 | 7.4 | 36,303 | 3 / 2 | 2.3 | 3,814 | 2 | 100 · 85 · 8 · 8 · 8 |
| Race replay | 2 | 5.6.1, directly | Yes → Yes | 10 | 0 | 7.3 | 36,218 | 3 / 2 | 1.5 | 2,543 | 2 | 100 · 88 · 9 · 8 · 9 |
| Race replay | 2 | No plugin, with a PM | Yes → Yes | 3 | 0 | 4.2 | 21,441 | 0 / 0 | 0.0 | 0 | 0 | 100 · 87 · 7 · 6 · 6 |
| Race replay | 2 | 5.6.0, with a PM | Yes → Yes | 6 | 1 | 5.7 | 28,357 | 2 / 2 | 1.1 | 1,775 | 1 | 100 · 73 · 8 · 7 · 8 |
| Race replay | 2 | 5.6.1, with a PM | Yes → Yes | 18 | 1 | 9.7 | 41,187 | 4 / 2 | 3.0 | 4,895 | 2 | 100 · 82 · 9 · 9 · 9 |
| Ground stations | 1 | No plugin, directly | Yes → Yes | 2 | 1 | 4.9 | 31,395 | 0 / 0 | 0.0 | 0 | 0 | 100 · 83 · 8 · 7 · 7 |
| Ground stations | 1 | 5.6.0, directly | Yes → Yes | 14 | 1 | 16.4 | 52,087 | 5 / 2 | 3.7 | 6,214 | 3 | 100 · 82 · 9 · 9 · 9 |
| Ground stations | 1 | 5.6.1, directly | Yes → Yes | 23 | 1 | 16.1 | 60,118 | 10 / 4 | 7.1 | 13,356 | 3 | 100 · 78 · 9 · 9 · 9 |
| Ground stations | 1 | No plugin, with a PM | Yes → Yes | 3 | 1 | 4.2 | 28,062 | 0 / 0 | 0.0 | 0 | 0 | 100 · 76 · 8 · 7 · 6 |
| Ground stations | 1 | 5.6.0, with a PM | Yes → Yes | 5 | 1 | 7.9 | 43,000 | 4 / 2 | 2.5 | 4,301 | 3 | 100 · 81 · 8 · 7 · 8 |
| Ground stations | 1 | 5.6.1, with a PM | Yes → Yes | 15 | 1 | 13.4 | 54,627 | 6 / 3 | 3.9 | 6,850 | 4 | 95 · 84 · 9 · 9 · 10 |
| Ground stations | 2 | No plugin, directly | Yes → Yes | 3 | 1 | 5.9 | 28,600 | 0 / 0 | 0.0 | 0 | 0 | 95 · 85 · 8 · 6 · 7 |
| Ground stations | 2 | 5.6.0, directly | Yes → Yes | 14 | 1 | 11.2 | 51,743 | 5 / 2 | 2.9 | 4,864 | 3 | 100 · 90 · 9 · 9 · 9 |
| Ground stations | 2 | 5.6.1, directly | Yes → Yes | 15 | 1 | 9.9 | 47,577 | 5 / 2 | 2.9 | 5,537 | 1 | 100 · 80 · 9 · 9 · 9 |
| Ground stations | 2 | No plugin, with a PM | Yes → Yes | 4 | 1 | 5.6 | 30,689 | 0 / 0 | 0.0 | 0 | 0 | 95 · 68 · 8 · 6 · 7 |
| Ground stations | 2 | 5.6.0, with a PM | Yes → Yes | 16 | 1 | 10.1 | 45,994 | 6 / 2 | 4.8 | 9,330 | 2 | 100 · 75 · 9 · 8 · 9 |
| Ground stations | 2 | 5.6.1, with a PM | Yes → Yes | 17 | 1 | 12.2 | 51,008 | 5 / 2 | 3.0 | 4,270 | 3 | 95 · 80 · 9 · 8 · 9 |
| Shop stock file | 1 | No plugin, directly | Yes → Yes | 2 | 1 | 1.3 | 3,711 | 0 / 0 | 0.0 | 0 | 0 | 100 · 52 · 6 · 4 · 4 |
| Shop stock file | 1 | 5.6.0, directly | Yes → Yes | 7 | 1 | 3.4 | 12,319 | 2 / 2 | 1.0 | 1,466 | 1 | 100 · 70 · 7 · 6 · 7 |
| Shop stock file | 1 | 5.6.1, directly | Yes → Yes | 9 | 1 | 4.2 | 14,780 | 2 / 2 | 1.0 | 1,470 | 2 | 100 · 84 · 8 · 8 · 8 |
| Shop stock file | 1 | No plugin, with a PM | No → Yes | 5 | 1 | 1.0 | 5,700 | 0 / 0 | 0.0 | 0 | 0 | 90 · 42 · 4 · 3 · 3 |
| Shop stock file | 1 | 5.6.0, with a PM | Yes → Yes | 11 | 1 | 8.2 | 14,208 | 3 / 2 | 1.3 | 2,071 | 1 | 100 · 78 · 7 · 6 · 7 |
| Shop stock file | 1 | 5.6.1, with a PM | Yes → Yes | 11 | 1 | 8.1 | 15,443 | 2 / 2 | 1.0 | 1,511 | 1 | 100 · 72 · 8 · 7 · 7 |

</details>

## Limits

- **The checks are full.** Every main delivery passed all of them, so they cannot separate the setups. There are two runs
  per job, and one per setup in the shop job.
- **The order was not random.** The runs with a PM came first. Six comparison deliveries were started before the last
  change to 5.6.1; the other 22 and all of 5.6.1 came after it.
- **The PM result is not about PMs in general.** It used one fixed handover, not the public
  [Codex Dev Team](https://github.com/sd0xdev/codex-dev-team) skill or a person.
- **No real people or shops.** The user followed a script. Nobody's attention or time was measured.
- **Small, synthetic work.** Long-term maintenance was not tested.
- **Not every number can be recalculated here.** The added check and the review counts come from run records. The raw
  records are not published; the release record lists the SHA-256 of each archive.
