# v5.4.0 Compared with No Plugin

> A small internal comparison run on 2026-12-26: three tasks, one run per setup per task. It describes these six
> deliveries. It is not a promise about other projects, and it supports no statistical or causal claim.
> This is the earlier batch, and a project manager assigned the work in both setups. For 5.5.0 and for runs with a
> direct brief, see [the newer comparison](benchmark-v5-5.md); for the short version, see
> [README § Compared with no plugin](../README.md#compared-with-no-plugin).

## What Was Found

- **Finished quality was close.** The quality score averaged 97.00 without the plugin and 97.90 with v5.4.0. With runtime
  performance left out, both come to about 99.49 out of 100, so nearly all of the gap is how fast the finished programs
  ran and how much memory they used.
- **With v5, two input bugs were fixed and page tests were added between the first independent review and delivery.**
  Checks added after acceptance went from 16 of 18 to 18 of 18, and deliveries with page regression tests from 0 of 3 to
  3 of 3. The 98 original acceptance checks already met their threshold at that first review and did not change.
- **v5 took longer.** Development took 6,338 seconds in total against 2,615, about 2.4 times as long. Claude
  produced about 1.6 times the output tokens; that figure leaves out Codex usage.

## Setup

| | No plugin | v5.4.0 |
|---|---|---|
| Developer | Claude Opus 5.6, medium effort | Same |
| Claude Code | 2.1.358 | Same |
| Task assignment and acceptance | Codex, acting as project manager | Same |
| Review | Claude Code's built-in code review | The plugin's normal flow: independent Codex review of code, tests and documents |
| Starting point | Same starter app and interface requirements | Same |
| Isolation | Own workspace and conversation per task | Same |
| Runs | One per task | One per task |

Runs of the two setups were interleaved in time. Each task asked for a local command-line tool and a web page the developer
designed, covering screens of 1440×900 and 390×844, keyboard use and recovery from errors.

| Task | What it does |
|------|--------------|
| Last bus | Finds the last usable bus, including services that run past midnight |
| Race timeline | Builds a race timeline from pit stops and later corrections |
| Ground stations | Reschedules work across three deep-space ground stations after an antenna fails |

## Quality Score

Each task is scored out of 90 and converted to a percentage. The three tasks count equally.

| Part | Points | How it is scored |
|------|--------|------------------|
| Core behavior | 30 | See below |
| Operation | 20 | Points given at acceptance; only the total is reported here |
| Regression | 20 | Same. Kept page regression tests are not counted |
| Maintenance | 10 | Same |
| Run time | 6 | Full points within 105% of the reference, otherwise `6 × reference ÷ measured` |
| Memory | 4 | Full points within 105% of the reference, otherwise `4 × reference ÷ measured` |

**Core behavior.** For the last bus and the race timeline, three groups of checks count 10 points each. The ground-station task
has 86 scenarios, of which 9 have no solution:

- 10 points for a legal result, including correctly reporting that there is none, over all 86.
- 10 points for a correct report, over all 86.
- 10 points for the value of the schedule: the average of `(value + maxCost) ÷ (U + maxCost)` over the 77 scenarios that
  have a solution. `maxCost` is the worst possible cost of the changes that count. `U` is the best value where that was
  proven (25 scenarios), and otherwise the value of all tasks together. That second case may be out of reach for any
  schedule, so a score below 10 does not by itself mean a better schedule existed.

**Run time and memory.** Each figure is the median of 9 runs after 2 warm-up runs, startup included. The references are fixed
calibration values from the complete trial, so a reference does not always come from a delivery shown here.

**The scoring was revised after acceptance.** The scores here use the second version of the scale, which was written after
the deliveries were sealed and then applied to all six. The deliveries did not change.

**Not part of the score:** development time, number of tests, number of messages, progress reports, and whether page
regression tests were kept.

### Points per Task

| Task | Setup | Core /30 | Operation /20 | Regression /20 | Maintenance /10 | Performance /10 | Total /90 | Percent |
|------|-------|---------:|--------------:|---------------:|----------------:|----------------:|----------:|--------:|
| Last bus | No plugin | 30.000 | 20 | 20 | 10 | 9.628 | 89.628 | 99.59 |
| Last bus | v5.4.0 | 30.000 | 20 | 20 | 10 | 10.000 | 90.000 | 100.00 |
| Race timeline | No plugin | 30.000 | 20 | 20 | 10 | 8.608 | 88.608 | 98.45 |
| Race timeline | v5.4.0 | 30.000 | 20 | 20 | 10 | 7.754 | 87.754 | 97.50 |
| Ground stations | No plugin | 28.771 | 20 | 20 | 10 | 4.888 | 83.659 | 92.95 |
| Ground stations | v5.4.0 | 28.780 | 20 | 20 | 10 | 7.783 | 86.563 | 96.18 |

| Average of the three tasks | No plugin | v5.4.0 |
|----------------------------|----------:|-------:|
| Quality score out of 100, finished-program performance included | 97.00 | 97.90 |
| Same score out of 100, finished-program performance excluded | 99.488 | 99.492 |

Operation, regression and maintenance are at the maximum for all six deliveries, so this scale cannot tell them apart there.

### Performance

| Task | Setup | Run time (ms) | Reference (ms) | Points /6 | Memory (MiB) | Reference (MiB) | Points /4 |
|------|-------|--------------:|---------------:|----------:|-------------:|----------------:|----------:|
| Last bus | No plugin | 140.5 | 131.8 | 5.628 | 99.2 | 98.0 | 4.000 |
| Last bus | v5.4.0 | 135.9 | 131.8 | 6.000 | 98.2 | 98.0 | 4.000 |
| Race timeline | No plugin | 289.0 | 289.0 | 6.000 | 250.9 | 163.6 | 2.608 |
| Race timeline | v5.4.0 | 336.1 | 289.0 | 5.159 | 252.2 | 163.6 | 2.595 |
| Ground stations | No plugin | 6,367.4 | 942.2 | 0.888 | 72.0 | 72.0 | 4.000 |
| Ground stations | v5.4.0 | 942.2 | 942.2 | 6.000 | 161.5 | 72.0 | 1.783 |

The result goes both ways. v5 was much faster on the ground stations but used more than twice the memory, and it was slower on
the race timeline.

**To check a row:** the ground-station run without the plugin scores `6 × 942.2 ÷ 6367.4 = 0.888` for time and 4 for memory.
`28.771 + 20 + 20 + 10 + 0.888 + 4 = 83.659`, and `83.659 ÷ 90 = 92.95%`.

## Checks Behind the Score

| Check | No plugin, delivered | v5.4.0, first review | v5.4.0, delivered |
|-------|---------------------:|---------------------:|------------------:|
| Original acceptance checks | 97 full, 1 nearly full | 98 of 98 | 98 of 98 |
| Boundary checks added after acceptance | 16 of 18 | 16 of 18 | 18 of 18 |
| Tasks with page regression tests | 0 of 3 | 0 of 3 | 3 of 3 |

"First review" is the program as it stood at the first independent review. It was restored afterwards, and every file matched its
recorded digest. No comparable snapshot exists for the runs without the plugin, so what their review changed is unknown and is
not estimated here.

- **The nearly full check** is one ground-station check that averages three scenarios. In one of them the schedule was legal but
  recovered a value of 2,504 against a reference of 2,526, so the check scored `(1 + 2504 ÷ 2526 + 1) ÷ 3 = 0.9971`. An
  earlier report rounded this to 1. v5 recovered 2,526, equal to the reference, which has not been
  proven to be the best possible. This ratio belongs to the original acceptance checks only. The quality score does
  not use it; it applies the formula under [Quality Score](#quality-score) to each scenario.
- **Recovered value** over all 77 scenarios with a solution was 75,162 without the plugin and 75,312 with v5.
- **The boundary checks** are six per task. Without the plugin, the race timeline rejected a valid large integer, and the ground
  stations reported a target value that was too low by 1 for an extreme but valid input. With v5, the race timeline and the ground
  stations each rejected a valid large integer at the first review, and both were fixed before delivery.
- **The page regression tests** in v5 use a simulated page for two tasks and a real browser for the third. The 13 browser tests
  passed in the delivery environment but were skipped in the isolated re-check. Without the plugin, the
  pages were tested during development, but no page regression tests were kept.

## Development Effort

| Measure | No plugin | v5.4.0 |
|---------|----------:|-------:|
| Time, last bus (s) | 659 | 966 |
| Time, race timeline (s) | 649 | 1,403 |
| Time, ground stations (s) | 1,307 | 3,969 |
| **Time, total (s)** | **2,615** | **6,338** |
| Claude output tokens | 239,053 | 385,003 |
| Tests at delivery | 65 | 266 |
| Progress messages along the way (count) | 29 | 64 |
| Quality of progress reporting, out of 30 (three tasks) | 29 | 29 |
| Decisions asked of the project manager | 0 | 0 |
| Review calls | 3 | 42 |

- **Time** is elapsed time, not active work. The last-bus run without the plugin was interrupted once, and its 659 seconds
  include about 206 seconds for that. One v5 run had a permission request time out and finished on its own.
- **Claude output tokens** include Claude's built-in review and exclude everything on the Codex side, so they are not the full
  usage of either setup and cannot be used to estimate cost.
- **Progress messages and reporting quality are separate.** The first counts messages; the second is a score for how good the
  reporting was. Neither is part of the quality score.
- **The 42 review calls** are the total for all three tasks: 18 for code, 17 for tests and 7 for documents. The ground stations
  took 25 of them. They count calls, not benefit: nothing here shows that every round was useful.
- **One departure from the review process:** the ground stations had 11 test reviews, more than three rounds, without the exception
  being recorded. The last change to its assertions was reviewed again as code but not for test adequacy.
- **Attention saved was not measured.** Three tasks cannot show how many minutes a project manager gains or loses.

## Separate Blind Evaluation

Claude Fable 5.2 also judged the anonymized deliveries in three independent exercises. They are not part of the quality score,
and they must not be added to it or to each other. The original scale here covers only the quality items, 90 points converted
to a percentage; development time and progress reporting were already left out.

| Exercise | No plugin | v5.4.0 |
|----------|----------:|-------:|
| Score on the **original** scale, average percent | 97.46 | 97.60 |
| Preference, each out of 100: last bus, race timeline, ground stations | 82, 75, 88 | 86, 78, 85 |
| Engineering, out of 30 (three tasks): code quality | 29 | 28 |
| Engineering, out of 30: attention to detail | 26 | 30 |
| Engineering, out of 30: boundary handling | 27 | 30 |

## Limits

- Three tasks and one run each cannot separate the effect of the plugin from ordinary variation between runs.
- All tasks were small local applications built by one model at one effort level. Large codebases, teams, long-lived projects and
  other models were not tested.
- The project manager who accepted the work and the independent reviewer in the v5 flow were both Codex. A shared view of
  what is good may favor v5.
- The scoring was revised after the deliveries were sealed, and three of its parts are at the maximum everywhere.
- Issues remained at acceptance. With v5, some combinations of quotation marks could make option text confusing in the last-bus
  task, and most gaps and stop times in the race timeline did not say that they are in seconds. Without the plugin, the
  ground-station summary claimed that every result is legal, which goes beyond what was shown.
- The original test environment did not strictly block outbound connections, and there is no record of whether any were made. The
  runs cannot be guaranteed to have been fully offline.
- The programs and raw records are not published. The tables let you recalculate the totals, but not repeat the measurements.
