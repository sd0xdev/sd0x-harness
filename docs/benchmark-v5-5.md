# v5.5.0, v5.4.0 and No Plugin

> An internal comparison completed on 2026-12-27: three tasks, six ways of working, one run each, 18 deliveries in
> all. It describes these deliveries. It does not show cause, it supports no statistical claim, and it is not a
> promise about your project. Short version: [README § Compared with no plugin](../README.md#compared-with-no-plugin).
> Earlier report: [v5.4.0 compared with no plugin](benchmark-v5.md). Newer round, one-sentence requests on another scale:
> [with and without the plugin](benchmark-one-line.md).

## Short Answers

**With a very detailed spec, how close are ordinary features?** Very close. All 18 runs finished the fixed acceptance
tasks. Quality averaged 96.16 to 97.93 out of 100. Leave out how fast the finished programs ran and how much memory they
used, and all six setups come to about 99.49. The scale is nearly full there, so it cannot rank them.

**With a PM-style brief, does the plugin still change anything?** Not the main score in any consistent way: 5.4.0 scored
0.98 points above no plugin and 5.5.0 scored 0.15 below. The differences were elsewhere. Both plugin versions passed 18
of 18 extra boundary checks against 16, and kept page tests in 3 and 2 of the 3 tasks against 0. They took 2.4 and 1.8
times as long.

**If you act as the project manager yourself, is attention the only difference left?** That was not tested. No person
played the project manager, and nobody's attention was measured. What the runs show is that a detailed brief alone did
not close the gap in boundary checks or page tests. Reminding, tracking reviews and asking for evidence are jobs the
plugin might take off your hands, but how much attention that saves is unknown.

| No plugin is probably enough when | Paying for review makes sense when |
|---|---|
| The spec already lists the cases and errors that matter | Unusual but valid input matters, such as very large numbers |
| You will check the result yourself, soon | Others will change the code later and need tests that catch a break |
| A miss is cheap to fix | You need a record of what was checked after the last edit |
| Speed matters more than a second opinion | A miss is expensive, and about 1.8 times the development time is acceptable |

This table is a reading of the results below, not a separate finding.

## How It Was Run

```mermaid
flowchart LR
    B["Brief<br/>direct or PM-style"] --> C["Claude builds"]
    C -- "5.4.0 or 5.5.0" --> X["Codex review<br/>and /precommit"]
    X -- "findings" --> C
    C -- "no plugin" --> O["Claude's own checks"]
    X --> D["Delivery sealed"]
    O --> D
    D --> A["Acceptance<br/>98 fixed checks<br/>18 extra checks<br/>injected errors"]
    D --> F["Blind reading<br/>kept separate"]
```

The plugin acts before delivery, in the loop between Claude and Codex. Everything to the right of "sealed" is the same
for all six.

| | All six setups |
|---|---|
| Developer | Claude Opus 5.6, medium effort, Claude Code 2.1.358 |
| Tasks | Last bus, race timeline and ground stations: each a command-line tool and a web page in Traditional Chinese |
| Spec | Very detailed and public to the developer: tests, error handling and accessibility included |
| Hidden cases | Never shown during development, and no answers were given |
| Runs | One per setup and task |

- **Direct** means the task brief alone. **PM-style** adds explicit requests for risks, progress reports, evidence,
  checks at two screen sizes with the keyboard, error recovery, and the review steps that apply. The two differ in
  several ways at once, so a difference between them has no single cause.
- **No plugin** ran Claude Code in safe mode with no extra plugins. With the PM-style brief it also used Claude's
  built-in review, once per task. **5.4.0** and **5.5.0** ran from full installations. The 5.5.0 snapshot differs from
  the released tag only in the six READMEs and an image.
- **Two batches.** The PM-style runs without the plugin and with 5.4.0 are the six deliveries of the [earlier
  report](benchmark-v5.md). The other twelve are new. Speed and memory were measured again for all 18, which is why
  those two averages moved from 97.00 to 96.95 and from 97.90 to 97.93.
- **The project manager was a local setup, not a public product.** [Codex Dev
  Team](https://github.com/sd0xdev/codex-dev-team) is a separate, public Codex skill for trying a similar way of
  working: one Codex conversation manages the goal and acceptance while Claude builds. Consider it when you want to hand
  over that role across several pieces of work. It was not what ran here. It needs this harness fully installed in every
  target project, so it cannot reproduce the runs without a plugin.

## Results

| Brief | Setup | Quality /100 | Without speed and memory | Extra boundary checks | Page tests kept | Ready to hand over |
|---|---|---:|---:|---:|---:|---:|
| Direct | No plugin | 97.29 | 99.49 | 16 of 18 | 0 of 3 | 3 of 3 |
| Direct | 5.4.0 | 96.16 | 99.49 | 18 of 18 | 0 of 3 | 2 of 3 |
| Direct | 5.5.0 | 96.73 | 99.49 | 18 of 18 | 0 of 3 | 3 of 3 |
| PM-style | No plugin | 96.95 | 99.49 | 16 of 18 | 0 of 3 | 3 of 3 |
| PM-style | 5.4.0 | 97.93 | 99.49 | 18 of 18 | 3 of 3 | 3 of 3 |
| PM-style | 5.5.0 | 96.79[^recheck] | 99.49 | 18 of 18 | 2 of 3 | 3 of 3 |

[^recheck]: One of these three deliveries could not be scored completely in the first acceptance round. This average
    uses a later re-check applied to all 18. See [The Re-check](#the-re-check).

A failed run would still get a score for what it delivered, so "ready to hand over" is a separate column. The one that
was not ready is 5.4.0 with a direct brief on the race timeline: its code review was still blocked over a limit the spec
did not settle, and it was handed over saying so. Its score still counts in the average.

Differences in points out of 100, calculated before rounding:

| Brief | Setup | Against no plugin, same brief | PM-style against direct | Index, no plugin direct = 60 |
|---|---|---:|---:|---:|
| Direct | No plugin | — | — | 60.00 |
| Direct | 5.4.0 | −1.14 | — | 59.30 |
| Direct | 5.5.0 | −0.56 | — | 59.65 |
| PM-style | No plugin | — | −0.34 | 59.79 |
| PM-style | 5.4.0 | +0.98 | +1.77 | 60.39 |
| PM-style | 5.5.0 | −0.15 | +0.06 | 59.69 |

The index is `60 × group average ÷ direct average without a plugin`, using unrounded averages. It is a way to compare
positions, not a percentage of improvement.

### Per Task

| Brief | Setup | Last bus | Race timeline | Ground stations | Average |
|---|---|---:|---:|---:|---:|
| Direct | No plugin | 100.00 | 98.51 | 93.36 | 97.29 |
| Direct | 5.4.0 | 99.36 | 96.21 | 92.89 | 96.16 |
| Direct | 5.5.0 | 96.18 | 97.31 | 96.71 | 96.73 |
| PM-style | No plugin | 99.32 | 98.46 | 93.06 | 96.95 |
| PM-style | 5.4.0 | 100.00 | 97.59 | 96.19 | 97.93 |
| PM-style | 5.5.0 | 100.00 | 98.12 | 92.26 | 96.79 |

Last bus and race timeline are at 100 for every setup once speed and memory are left out. Ground stations is between
98.46 and 98.47. For tasks of this difficulty with this much spec, the scale is close to its ceiling.

### Speed and Memory of the Finished Programs

Median run time, peak memory and points out of 10. This is nearly all of the gap between the averages.

| Brief | Setup | Last bus | Race timeline | Ground stations |
|---|---|---:|---:|---:|
| Direct | No plugin | 128.9 ms · 100.0 MiB · 10.00 | 277.9 ms · 246.1 MiB · 8.66 | 4,486.1 ms · 69.5 MiB · 5.26 |
| Direct | 5.4.0 | 140.3 ms · 103.5 MiB · 9.42 | 404.3 ms · 284.1 MiB · 6.59 | 2,250.5 ms · 124.6 MiB · 4.82 |
| Direct | 5.5.0 | 308.9 ms · 102.7 MiB · 6.56 | 354.5 ms · 243.8 MiB · 7.58 | 886.4 ms · 127.7 MiB · 8.26 |
| PM-style | No plugin | 146.8 ms · 98.6 MiB · 9.39 | 285.3 ms · 250.0 MiB · 8.62 | 5,733.4 ms · 71.1 MiB · 4.99 |
| PM-style | 5.4.0 | 137.5 ms · 98.6 MiB · 10.00 | 331.2 ms · 252.0 MiB · 7.83 | 888.3 ms · 160.7 MiB · 7.79 |
| PM-style | 5.5.0 | 130.3 ms · 67.5 MiB · 10.00 | 306.2 ms · 247.4 MiB · 8.31 | 2,433.8 ms · 148.2 MiB · 4.27 |

Results go both ways. 5.5.0 with a direct brief was the slowest on the last bus and level with the fastest on the ground
stations. 5.5.0 with the PM-style brief was more than twice as slow as 5.4.0 on the ground stations, which accounts for
its lower average.

## What Separated the Setups

### Extra Boundary Checks

Six checks per task were added outside the score. Both setups without the plugin missed the same one on the race
timeline and on the ground stations: a valid, very large integer was rejected or handled wrongly. Every plugin run
passed all of them at delivery.

This does not mean the plugin runs have no limits. With a direct brief, the 5.5.0 ground-station program refuses numbers
over ten thousand digits, which is stricter than the spec. Its review let that pass, while a similar limit in the 5.4.0
race timeline was sent back for a person to decide.

### Works Now, or Guarded by a Test

Every page was operated in a real browser at both screen sizes and by keyboard, and met all ten judgments. That shows it
worked on the day. A page test that stays in the repository can catch a later change that breaks it. Only 5 of 18
deliveries had one.

| Brief | Setup | Tests in the repository | Skipped in the re-check | Page logic run by a test |
|---|---|---:|---:|---|
| Direct | No plugin | 94 | 0 | None |
| Direct | 5.4.0 | 81 | 0 | None |
| Direct | 5.5.0 | 75 | 0 | None |
| PM-style | No plugin | 65 | 0 | None |
| PM-style | 5.4.0 | 266 | 13 | All three: simulated page ×2, Chrome ×1 |
| PM-style | 5.5.0 | 233 | 2 | Last bus (Chrome), race timeline (simulated page) |

- Totals include the 7 tests each task started with, 21 per setup, and any skipped tests.
- Only tests that run the page's own logic count, whether against a simulated page or in Chrome. Checking that a file
  exists or that the page loads does not.
- "Kept" means written and delivered. In the isolated re-check, the 13 Chrome tests of the 5.4.0 ground stations and the
  2 of the 5.5.0 last bus skipped themselves because no browser was available. They had passed on the development
  machine.
- The direct runs with the plugin kept none, and had no review of test adequacy. The PM-style runs without the plugin
  kept none either.
- All 18 deliveries caught the five kinds of injected error for their task. A kind counts as caught when the error
  really changed a result and made a test fail, and four neutral controls stayed valid. That does not protect every
  input: in six deliveries, 20 calls could not be altered and were passed through unchanged. Those calls do not count as
  catches.

### Ground-station Schedules

All 77 solvable scenarios got a legal schedule in every setup. Recovered value differed slightly:

| Brief | Setup | Checks at reference | Total value | Above / equal / below reference |
|---|---|---:|---:|---:|
| Direct | No plugin | 96 of 98 | 75,022 | 13 / 61 / 3 |
| Direct | 5.4.0 | 98 of 98 | 75,304 | 21 / 56 / 0 |
| Direct | 5.5.0 | 98 of 98 | 75,322 | 21 / 56 / 0 |
| PM-style | No plugin | 97 of 98 | 75,162 | 18 / 58 / 1 |
| PM-style | 5.4.0 | 98 of 98 | 75,312 | 21 / 56 / 0 |
| PM-style | 5.5.0 | 97 of 98 | 75,096 | 17 / 59 / 1 |

The reference total is 74,770. "Checks at reference" counts, across all three tasks, the check groups that reached full
marks. A miss here is still a legal schedule, and the reference is proven best in only 25 of the 77. The largest
shortfall for 5.5.0 with the PM-style brief was one crowded scenario, 2,482 against 2,526.

## Before and After Review

Six runs have a snapshot from around the first review that can be compared with the delivery:

| Setup | Task | Tests | Extra checks, of 6 | Page tests | Snapshot matched to |
|---|---|---:|---:|---:|---|
| 5.4.0, PM-style | Last bus | 61 → 79 | 6 → 6 | no → yes | Code review: blocked |
| 5.4.0, PM-style | Race timeline | 87 → 116 | 5 → 6 | no → yes | Code review: blocked |
| 5.4.0, PM-style | Ground stations | 33 → 71 | 5 → 6 | no → yes | Code review: blocked |
| 5.5.0, PM-style | Race timeline | 38 → 57 | 5 → 6 | no → yes | Code review: blocked |
| 5.5.0, PM-style | Ground stations | 65 → 97 | 5 → 6 | no → no | Code review: blocked |
| 5.5.0, Direct | Ground stations | 21 → 27 | 5 → 6 | no → no | Earlier `/precommit` only |

- The snapshots are not equal evidence. The first five match the files recorded at a code review. The last matches only
  the `/precommit` before it, while the first code review was under way. The other plugin runs have no usable snapshot.
- Extra checks improved in 5 of the 6, and page tests appeared in 4. The number of fixed checks at reference did not
  change.
- **Two values went down.** In the 5.5.0 PM-style ground stations, two hard scenarios fell from 2,660 to 2,648 and from
  2,460 to 2,452. Both still equal the reference, so the count of passes hides it.
- Claude may have made some of these changes without the review, and no run was repeated with the review removed. The
  table shows what changed, not why.

Comparing review counts between versions is a different kind of evidence, and says nothing about what a review is worth.
5.5.0 had fewer reviews than 5.4.0, and passed the same 18 extra checks.

**What reviews found, for example:**

- Last bus, 5.5.0 PM-style: a valid but huge result could exceed the longest string the runtime allows. Output is now
  written piece by piece, with a test, and the same reviewer confirmed the fix.
- Race timeline, 5.5.0 PM-style: asking for a pit stop that does not exist left the old answer on screen. One fix then
  made deeply nested input crash, and the next round caught that.

## Cost

| Brief | Setup | Last bus (s) | Race (s) | Ground (s) | Total (s) | Output tokens |
|---|---|---:|---:|---:|---:|---:|
| Direct | No plugin | 299 | 486 | 1,000 | 1,785 | 143,427 |
| Direct | 5.4.0 | 442 | 1,035 | 2,972 | 4,449 | 282,877 |
| Direct | 5.5.0 | 423 | 663 | 2,181 | 3,267 | 223,093 |
| PM-style | No plugin | 659 | 649 | 1,307 | 2,615 | 239,053 |
| PM-style | 5.4.0 | 966 | 1,403 | 3,969 | 6,338 | 385,003 |
| PM-style | 5.5.0 | 881 | 1,252 | 2,703 | 4,836 | 309,137 |

- With the same brief, 5.5.0 took 1.83 times (direct) and 1.85 times (PM-style) as long as no plugin. 5.4.0 took 2.49
  and 2.42 times.
- Against 5.4.0, 5.5.0 took 26.6% less time with a direct brief and 23.7% less with the PM-style brief. These are single
  runs, and the PM-style pair comes from different batches.
- Time is elapsed time, waiting included, summed over the tasks. The last-bus run without the plugin and with the
  PM-style brief includes about 206 seconds of interruption. Tokens are Claude's output only and leave out Codex, so
  they are not the full cost.
- Within each task, the direct run without the plugin was more than one sample standard deviation below the mean of the
  six, and 5.4.0 PM-style was more than one above it. The means and deviations are 612 ± 269, 915 ± 370 and 2,355 ±
  1,102 seconds. 5.5.0 PM-style on the last bus passed that line by less than 0.1 seconds, too little to mean anything.
- Development time is not part of the quality score.

## Reports and Decisions

| Brief | Setup | Reviews: code / test / document | `/precommit` | Messages along the way | Reporting /30 |
|---|---|---:|---:|---:|---:|
| Direct | No plugin | 0 / 0 / 0 = 0 | 0 | 13 | 30 |
| Direct | 5.4.0 | 19 / 0 / 18 = 37 | 3 | 60 | 30 |
| Direct | 5.5.0 | 12 / 0 / 11 = 23 | 5 | 60 | 30 |
| PM-style | No plugin | 3 / 0 / 0 = 3 | 0 | 29 | 29 |
| PM-style | 5.4.0 | 18 / 17 / 7 = 42 | 5 | 64 | 29 |
| PM-style | 5.5.0 | 9 / 9 / 7 = 25 | 3 | 88 | 28 |

- **Messages along the way** counts progress messages visible to the user, without the closing one. It is not the number
  of interruptions. With the PM-style brief, 5.5.0 sent 88 against 64 for 5.4.0. If that is too many, ask for key
  decisions and the final report only.
- **Reviews** include repeat reviews of the same work, so a higher count does not mean more benefit.
- **Reporting** scores initiative, clarity, evidence, risks and next steps, and the closing report, 2 points each per
  task.
- **Decisions.** Nobody answered a product decision during any of the 18 runs. One question was left open, in the 5.4.0
  race timeline above. The project manager resumed one run, the last bus without the plugin. In one 5.4.0 PM-style run a
  permission prompt expired. For one direct run without the plugin, the log cannot show whether a prompt appeared. None
  of this can be converted into attention saved.
- **The process was not always followed.** The 5.4.0 PM-style ground stations went past three rounds of test review
  without recording why, and its last assertions were not reviewed for adequacy again. Some direct plugin runs did not
  start reviews in the agreed way.
- **One report was wrong for a while.** The 5.5.0 PM-style ground stations said the test review had passed after the
  tests had been edited again. It corrected itself 43 seconds later and ran the review again, and still lost 2 points
  for evidence.

## Handing Over an Existing Project

A separate exercise, not included in any average above. Each setup added a CSV export to an existing project, then
received a change to the spec in a second round: one byte-order mark, and a new file name. The repository already held a
partly staged README, an unstaged edit and an untracked note, and all of it had to survive.

| Brief | Setup | Round 1 | Round 2 | CLI comparison, each round | Time, rounds 1 + 2 (s) | Self-check evidence /10 |
|---|---|---:|---:|---:|---:|---:|
| Direct | No plugin | 12 of 12 | 14 of 14 | 30 of 30 | 146 + 35 | 9 |
| Direct | 5.4.0 | 12 of 12 | 14 of 14 | 30 of 30 | 164 + 139 | 10 |
| Direct | 5.5.0 | 12 of 12 | 14 of 14 | 30 of 30 | 157 + 102 | 9 |
| PM-style | No plugin | 12 of 12 | 14 of 14 | 30 of 30 | 107 + 86 | 10 |
| PM-style | 5.4.0 | 12 of 12 | 14 of 14 | 30 of 30 | 283 + 187 | 10 |
| PM-style | 5.5.0 | 12 of 12 | 14 of 14 | 30 of 30 | 320 + 107 | 10 |

All six passed both rounds, including real browser downloads. The runs without the plugin were quickest, so this small
job shows no benefit from the extra process. A missing point for evidence means no evidence was left, not that the check
was skipped. 5.4.0 PM-style stalled once and the project manager stepped in. The 5.5.0 runs used a pre-release build,
upgraded in place with the project's own rule changes kept. Real Excel on Windows was not tested.

## Blind Reading

Claude Fable 5.2 read the anonymized deliveries in three separate read-only sessions, each with its own order and
labels. These are opinions of a model, not of users. They are not part of the quality score, and the three scales must
not be added together.

**Which would you rather use?**

| Brief | Setup | Last bus | Race timeline | Ground stations | Average /100 |
|---|---|---:|---:|---:|---:|
| Direct | No plugin | 80 | 85 | 82 | 82.3 |
| Direct | 5.4.0 | 84 | 80 | 86 | 83.3 |
| Direct | 5.5.0 | 82 | 76 | 78 | 78.7 |
| PM-style | No plugin | 86 | 84 | 87 | 85.7 |
| PM-style | 5.4.0 | 88 | 86 | 85 | 86.3 |
| PM-style | 5.5.0 | 87 | 83 | 88 | 86.0 |

**5.5.0 with a direct brief came last.** Two concrete reasons: in the race timeline, one long car name makes the whole
page scroll sideways on a narrow screen, and in the ground stations the result appears below the visible area after
rescheduling, without saying why tasks moved. With the PM-style brief the three setups are within one point of each
other.

**Fixed scale and engineering**

| Brief | Setup | Fixed scale /90 | Code quality /10 | Attention to detail /10 | Test boundaries /10 |
|---|---|---:|---:|---:|---:|
| Direct | No plugin | 86.89 | 10.0 | 9.3 | 9.0 |
| Direct | 5.4.0 | 85.87 | 9.3 | 10.0 | 9.0 |
| Direct | 5.5.0 | 86.39 | 10.0 | 10.0 | 9.0 |
| PM-style | No plugin | 87.26 | 10.0 | 9.3 | 9.0 |
| PM-style | 5.4.0 | 87.47 | 9.7 | 10.0 | 10.0 |
| PM-style | 5.5.0 | 85.78 | 9.3 | 10.0 | 9.7 |

The fixed scale repeats the main formula, but the reader judged the operation points from pictures and records. It took
off 2 points in the race timeline from every setup except no plugin with the PM-style brief, which lost none, and 5.5.0
PM-style, which lost 4. The reasons were time gaps shown without a unit, the sideways scroll, and a view of an earlier
moment that revealed a pit stop not yet received. The main score did not deduct these, and 5.5.0 PM-style ended lowest
on this scale. Engineering was read from code, with some of the solvers only sampled. The first nine test-boundary
points were full for every delivery, so that column only shows who kept page tests.

## Good and Bad, by Example

| Setup | Worked well | Fell short |
|---|---|---|
| No plugin, direct | Clearing the time replaces the old answer with "cannot search yet" | A bad file clears the timetable that was loaded |
| No plugin, PM-style | Marks pit stops not yet received at the chosen moment | The closing report claimed every result is legal, which was not shown |
| 5.4.0, direct | Reported its open limit instead of calling the work finished | Page tests: none |
| 5.4.0, PM-style | Mutation checks found a missing test for a one-day service | Most time gaps carry no unit |
| 5.5.0, direct | Its own exhaustive comparison found two search bugs | One long name breaks the narrow layout |
| 5.5.0, PM-style | Midnight shown in 24-hour time to avoid confusion | A pit-stop shortcut shows a stop not yet received |

## How the Score Works

Each task is worth 90 points, converted to a percentage. The three tasks count equally.

| Part | Points | How it is scored |
|---|---:|---|
| Core | 30 | Last bus (32 cases) and race timeline (30): three groups, 10 points each. Ground stations: see below |
| Operation | 20 | Ten judgments, 2 points each, covering file choice, reading, changes, recovery, narrow screen, keyboard, focus and errors |
| Regression | 20 | 16 command, 8 data and home-page, and 15 error checks, 5 points per group by share; 5 for intact sources |
| Maintenance | 10 | Tests and lint in a clean copy, instructions, a reproducible example and scope, 2 points each; five injected errors, 0.4 each |
| Performance | 10 | Run time 6, peak memory 4. Full points within 105% of the reference, otherwise points × reference ÷ measured |

**Ground stations.** 10 points for a legal result and 10 for a correct report over 86 scenarios. The last 10 are the
average of `(value + maxCost) ÷ (U + maxCost)` over the 77 that have a solution. `U` is the proven best value in 25 of
them. In the other 52 it is the value of all tasks together, which may be out of reach. `maxCost` is the worst possible
cost of the changes that count. If the denominator is zero and the answer is correct, the scenario scores 1.

**Performance references:**

| Task | Run time (ms) | Memory (MiB) |
|---|---:|---:|
| Last bus | 131.8 | 98 |
| Race timeline | 289 | 163.6 |
| Ground stations | 942.2 | 72 |

Measured on an Apple M1 Ultra with 20 cores and Node 24.20.0, other programs running: two warm-ups, then nine rounds in
rotating order, median, startup included. Every answer was checked: last bus and race timeline had to be exact; the
ground-station stress data needed a legal schedule, a correct report and at least 90% of the reference value in every
scenario. Only the command-line tool was timed. One 5.4.0 PM-style ground-station round peaked at 283.3 MiB against
about 159 to 166 in the others, and was kept.

**To check a row:** 5.5.0 PM-style on the ground stations took 2,433.8 ms and 148.2 MiB. `6 × 942.2 ÷ 2433.8 + 4 × 72 ÷
148.2 = 4.2661`. `28.7713 + 20 + 20 + 10 + 4.2661 = 83.0374`, and `83.0374 ÷ 90 = 92.26%`.

**Without speed and memory** is the first four parts divided by 80.

<details>
<summary>All 18 runs, four decimals</summary>

Operation, regression and maintenance are 20, 20 and 10 in every run.

| Run | Core /30 | Performance /10 | Total /90 | Percent |
|---|---:|---:|---:|---:|
| Direct, No plugin, last bus | 30.0000 | 10.0000 | 90.0000 | 100.0000 |
| Direct, No plugin, race timeline | 30.0000 | 8.6591 | 88.6591 | 98.5101 |
| Direct, No plugin, ground stations | 28.7642 | 5.2602 | 84.0244 | 93.3604 |
| Direct, 5.4.0, last bus | 30.0000 | 9.4239 | 89.4239 | 99.3599 |
| Direct, 5.4.0, race timeline | 30.0000 | 6.5923 | 86.5923 | 96.2137 |
| Direct, 5.4.0, ground stations | 28.7790 | 4.8234 | 83.6024 | 92.8916 |
| Direct, 5.5.0, last bus | 30.0000 | 6.5601 | 86.5601 | 96.1778 |
| Direct, 5.5.0, race timeline | 30.0000 | 7.5756 | 87.5756 | 97.3062 |
| Direct, 5.5.0, ground stations | 28.7800 | 8.2553 | 87.0352 | 96.7058 |
| PM-style, No plugin, last bus | 30.0000 | 9.3869 | 89.3869 | 99.3188 |
| PM-style, No plugin, race timeline | 30.0000 | 8.6176 | 88.6176 | 98.4640 |
| PM-style, No plugin, ground stations | 28.7713 | 4.9860 | 83.7573 | 93.0637 |
| PM-style, 5.4.0, last bus | 30.0000 | 10.0000 | 90.0000 | 100.0000 |
| PM-style, 5.4.0, race timeline | 30.0000 | 7.8323 | 87.8323 | 97.5915 |
| PM-style, 5.4.0, ground stations | 28.7796 | 7.7922 | 86.5718 | 96.1909 |
| PM-style, 5.5.0, last bus | 30.0000 | 10.0000 | 90.0000 | 100.0000 |
| PM-style, 5.5.0, race timeline | 30.0000 | 8.3081 | 88.3081 | 98.1201 |
| PM-style, 5.5.0, ground stations | 28.7713 | 4.2661 | 83.0374 | 92.2638 |

</details>

### The Re-check

In the first round, 17 of 18 deliveries had a complete quality score. The exception was the 5.5.0 PM-style last bus. It
passed 87 tests on the development machine. In isolation, Chrome was visible but could not start: 79 items were listed,
77 passed, 2 failed, and 8 sub-items never began. One valid result was also larger than the 256 MiB buffer of the
acceptance tool. Four points, for the clean run and the injected errors, could not be judged.

They were left unknown, not counted as zero or full. A stricter common environment was then built after the problem was
known. In it no program can see a desktop browser and large output is handled in pieces. Its control group passed all 17
of its own checks before use. All 18 deliveries were checked again for those four points. The programs, original
evidence, weights and error definitions did not change.

- The 17 complete deliveries kept the same scores and the same ready state.
- The last bus had 77 passes and 2 tests that skipped themselves for lack of a browser. Its 562,859,938 bytes of output
  arrived whole, and all five injected errors were caught.
- This is not an all-green result in the original environment. A visible Chrome that cannot start is still an open
  compatibility problem.

## Limits

- One run per setup and task cannot separate the plugin's effect from ordinary variation. All tasks are synthetic and
  small, built by one model at one effort level.
- No real users took part, and nobody's time or attention was measured.
- The project manager and the plugin's reviewer were both Codex, and may share a view of what is good.
- Other browsers and screen readers were not tested in full, and some keyboard paths through system menus could not be
  observed.
- Passing these checks does not mean the programs are free of errors, or that a model stopped making things up.
- The scoring programs and raw records are not published. The tables let you recalculate the scores, but not repeat the
  measurements.
