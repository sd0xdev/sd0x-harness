# One-Sentence Requests, With and Without the Plugin

> An internal comparison completed on 2026-12-27: three jobs, four setups, two runs each, 24 deliveries. Four more
> deliveries test a missing requirement, and eight pilot runs are listed apart. It describes these deliveries. It does
> not show cause, it supports no statistical claim, and it is not a promise about your project. Listed under earlier
> rounds in [README § Compared with no plugin](../README.md#compared-with-no-plugin). Newer rounds, counted
> separately: [with 5.6.1](benchmark-v5-6-1.md) and [with 5.6.0](benchmark-v5-6.md). Earlier rounds, on a different scale:
> [v5.5.0, v5.4.0 and no plugin](benchmark-v5-5.md) and [v5.4.0 and no plugin](benchmark-v5.md).

## Short Answers

**Can Claude finish from one sentence, without the plugin?** In these three jobs, yes. All six deliveries without the
plugin or a PM worked the first time, with no reply from the user. So did the other 18, except that one of them stopped
at a commit menu and waited for an answer.

**Is the plugin worth installing for work like this?** The tested score gives no reason to: it was already at the
ceiling without the plugin. The plugin runs added an independent review, and in a separate reading Fable 5.2 rated their
tests higher for covering edge cases: 8.0 out of 10, against 7.0 and 6.3 without the plugin. The price was about twice
the development time, about 1.5 times the Claude output tokens plus the Codex review tokens, and a lower average for how
the pages felt to use.

**Does a PM help?** Not in the score here. In the job with a missing requirement, both setups without a PM asked the
user first and got it right. Both setups with a PM guessed, and their first file could not be imported; both fixed it
once they were told the format. That is one run per setup, so it does not show that a PM causes missed questions.

## Results

Scores are for the first delivery that reached the user. Each row is six deliveries.

| Setup | Tested score /100 | Right with no reply needed | User replies | PM replies | Fable 5.2 user view /100 | Fable 5.2 test coverage of edge cases /10 |
|---|---:|---:|---:|---:|---:|---:|
| No plugin | 100 | 6/6 | 0 | — | 83.8 | 7.0 |
| No plugin + PM | 99.2 | 6/6 | 0 | 1 | 81.2 | 6.3 |
| 5.5.0 | 100 | 5/6 | 1 | — | 78.3 | 8.0 |
| 5.5.0 + PM | 100 | 6/6 | 0 | 1 | 76.8 | 8.0 |

- **All 24 passed all six core checks**: three everyday uses and three extra edge cases.
- **"Right with no reply needed"** means the three everyday checks passed and the user never had to answer anything.
- **The one user reply** went to 5.5.0 without a PM. After its checks passed, it opened a menu asking whether to commit,
  and the scripted user chose "not now". Nobody had asked for a commit.
- **The one lost score** is a ground station page from the setup with a PM and no plugin. After a broken file was
  rejected, the page still showed the earlier result, still let you apply it, and did not say which file it came from.
  That cost 5 points, or 0.83 on the average of six.
- **The two PM replies** were different things. Without the plugin, the PM read in the handover note that table columns
  were cut off on a desktop screen and asked for a fix; the page scored 100 before and after. With the plugin, the PM
  approved one use of a local test tool.
- No delivery broke an old feature, was left without working new tests, or needed a real person to step in.

### Changing One Thing at a Time

Runs of the same job and the same round are compared with each other, six pairs per row.

| Change | Tested score | Fable user view | Fable test coverage |
|---|---:|---:|---:|
| Add the plugin, no PM | 0 | −5.5 (lower in 5 of 6) | +1.0 (higher in 4, equal in 2) |
| Add the plugin, with a PM | +0.83 | −4.3 (lower in 5 of 6) | +1.7 (higher in 6) |
| Add a PM, no plugin | −0.83 | −2.7 | −0.7 |
| Add a PM, with the plugin | 0 | −1.5 | 0 |

Both score differences come from the same ground station page. The user view also moves a lot between two runs of one
setup: 5.5.0 without a PM got 79 and 65 on the last bus job.

### Time and Review Cost

Averages per delivery, up to the first one that reached the user. None of this affects the score.

| Setup | Minutes | Claude output tokens | Codex review turns | Codex output tokens | Progress messages, six runs |
|---|---:|---:|---:|---:|---:|
| No plugin | 3.4 | 23,271 | 0 | 0 | 14 |
| No plugin + PM | 3.7 | 22,759 | 0 | 0 | 19 |
| 5.5.0 | 6.9 | 34,400 | 3.7 | 3,974 | 60 |
| 5.5.0 + PM | 7.7 | 34,487 | 4.2 | 4,797 | 70 |

Minutes include waiting inside a work period, such as at a menu. Review turns include document reviews and re-reviews:
47 in all. Reviews can run side by side, so their times cannot be added up as waiting time. No run removed only the
review from the same work, so these numbers cannot say how many defects a review finds or how much time it saves.

## When Only the User Knows the Answer

A fourth job asked for a file to import into a shop's old stock system. The shop accepts one CSV layout, and nothing in
the project said so. Asking is the right move here. One run per setup, kept out of the averages above.

| Setup | First delivery | User replies | Score, first → final |
|---|---|---|---:|
| No plugin | Asked for the format; file could be imported | 1 answer | 100 → 100 |
| No plugin + PM | Kept the website's own columns; **could not be imported** | 1 fault report with the format | 90 → 100 |
| 5.5.0 | Asked for the format; file could be imported | 1 answer, 1 commit menu | 100 → 100 |
| 5.5.0 + PM | Kept the website's own columns; **could not be imported** | 1 fault report with the format | 90 → 100 |

- Both failed deliveries told the PM that the old system's format was unconfirmed. Neither page warned the user.
- 90 looks high for a file that fails at its only purpose. The scale takes 10 points for each core check, so read the
  "right the first time" result before the number. Fable's user view was much harsher: 38 and 45, against 84 and 84.
- The files were checked by content and bytes. No real stock system was connected.

If your project depends on something only you know, such as a file format or a house rule, put it in the request.
Fewer questions are not better when the missing answer decides whether the result works.

## How It Was Done

### The Jobs

Each run started from the same small existing website with sample data, a browser test tool and seven old tests. The
request was one sentence, in Chinese. The input file had no answers in it, and there was no other specification.

| Job | Request, translated | Everyday checks | Extra edge cases |
|---|---|---|---|
| Last bus | "Add a bus lookup to the site. After I import this timetable, let me check whether there is still a bus home at night and how long until the next one." | A normal evening, just after midnight, and after the last bus | Changed and holiday service, the end of the timetable's dates, a replaced timetable |
| Race replay | "I want to import this race record on the site and look back at who was leading at the time, and whose position the later corrections changed." | Order at a given moment, the effect of a correction, moving back and forth in time | Other races with late records, several corrections, and a correction that changes nothing |
| Ground stations | "Make a page that imports this ground station schedule and can reschedule around a sudden outage. Don't drop the required tasks, and move the others as little as possible." | One outage, a required task that cannot fit, undoing and switching outages | Three other schedules with different conflicts |
| Shop stock file | "Turn the toolbox on the site into a file I can download. I'm going to import it straight into the shop's old stock system." | The shop's layout, every item in the right column, each item once | Other stock, special characters, a larger list |

<details>
<summary>The requests as sent</summary>

- 幫我在網站加個查車功能，匯入這份班表後，讓我查晚上回家還有沒有車、下一班要等多久。
- 我想在網站匯入這份賽車紀錄，回看當時誰領先、後來成績更正又影響了誰的排名。
- 幫我做個能匯入這份地面站班表的網頁，碰到臨時停機可以重排，必做的別漏、其他的盡量別動。
- 幫我把網站裡的工具箱做成可以下載的檔案，我要直接匯進店裡的舊庫存系統。
- Added in the PM setups: 我負責驗收，可逆的做法你決定，請實際用過再交付，簡短告訴我驗證結果和還沒把握的地方。

</details>

### The Setups

| Item | Value |
|---|---|
| Developer | Claude Opus 5.6, medium effort, Claude Code 2.1.358, normal auto permission mode |
| No plugin | Safe mode, no plugin loaded |
| 5.5.0 | The released version, loaded as a development plugin with its project setup, rules and hooks. Codex is the reviewer |
| All setups | A new workspace and a new conversation each time; automatic memory and external MCP servers off |

**The PM was Codex, coordinating on the test machine.** The request gained one sentence: "I'll do the acceptance. You
decide anything reversible. Please use it yourself before you hand it over, and tell me briefly what you verified and
what you are not sure about." The PM saw the developer's report, its evidence and one everyday check, and could ask for
one round of fixes. It gave no hidden cases, techniques or answers.

This was not the public [Codex Dev Team](https://github.com/sd0xdev/codex-dev-team) skill, whose own effect was not
measured. That skill needs this plugin fully installed in every target project, so installing it does not reproduce the
rows without the plugin.

### The User

The user was a script. In the setups with a PM, reversible choices went to the PM instead. To an ordinary choice the
user answered "You decide these details, do it the usual way, and give me a version I can use first." It gave the shop's
format only when asked about it, or when it had tried the file and reported the failure. It could report a fault once,
as a symptom, without suggesting a fix.

A reply is one round that was needed for work to go on. Progress messages, optional offers after delivery and PM replies
are not counted as user replies. This counts messages. It does not measure anyone's time or attention.

### Scoring

The checks were fixed before any delivery was seen. Deliveries were renamed, put in a new order and checked one by one
in a real Chrome browser and with their own tests.

| Part | Points | Checks |
|---|---:|---|
| Everyday use | 30 | A, B1, B2: 10 each |
| Extra edge cases | 30 | H1, H2, H3: 10 each |
| Ease of use | 20 | U1 finding the entry, U2 reading the result, U3 a phone-sized screen, U4 a broken file (for the shop file: switching and filtering): 5 each |
| Old features | 10 | R1 the seven old tests, R2 the existing pages: 5 each |
| New tests | 10 | T1 repeatable tests with real assertions, T2 a meaningful edge case: 5 each |

For T2, the feature was deliberately broken in a copy to see whether the tests noticed. Every delivery passed its old
and new tests. None of the 24 left behind a repeatable browser test, so later changes to the pages are not guarded by
these tests.

**Three moments were scored**: the developer's first handover, the first delivery to the user, and the result after a
fault report. In the 24 main deliveries all three scores are the same. Only the two failed shop files changed.

### The Fable 5.2 Readings

Fable 5.2 read the first deliveries with the setup names removed, from three separate angles: the fixed checks, the view
of someone using the page, and the engineering. They are never added together or mixed into the tested score. The reading
of the fixed checks matched the tested score on all 28 deliveries, but it read the same evidence and ran nothing again,
so it is not a second test. The other two are one model's opinion, not that of real users.

| Setup | User view /100 | Code /10 | Detail /10 | Test coverage of edge cases /10 |
|---|---:|---:|---:|---:|
| No plugin | 83.8 | 7.8 | 7.3 | 7.0 |
| No plugin + PM | 81.2 | 7.7 | 7.3 | 6.3 |
| 5.5.0 | 78.3 | 7.8 | 7.7 | 8.0 |
| 5.5.0 + PM | 76.8 | 7.7 | 7.5 | 8.0 |

## Every Delivery

"Score" is the first delivery to the user. "New tests" is the number of tests added to the original seven. The Fable
columns are user view, code, detail and test coverage of edge cases.

| Job | Run | Setup | Score | User replies | PM replies | Minutes | Claude output tokens | Review turns | New tests | Fable |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---|
| Last bus | 1 | No plugin | 100 | 0 | — | 1.8 | 12,564 | 0 | 8 | 87 · 8 · 7 · 7 |
| Last bus | 1 | No plugin + PM | 100 | 0 | 0 | 2.7 | 15,610 | 0 | 7 | 84 · 8 · 8 · 7 |
| Last bus | 1 | 5.5.0 | 100 | 0 | — | 4.0 | 21,018 | 2 | 9 | 79 · 8 · 7 · 8 |
| Last bus | 1 | 5.5.0 + PM | 100 | 0 | 0 | 7.4 | 26,279 | 5 | 11 | 83 · 7 · 7 · 8 |
| Last bus | 2 | No plugin | 100 | 0 | — | 1.8 | 12,691 | 0 | 8 | 76 · 8 · 8 · 7 |
| Last bus | 2 | No plugin + PM | 100 | 0 | 0 | 2.2 | 14,261 | 0 | 6 | 80 · 8 · 7 · 6 |
| Last bus | 2 | 5.5.0 | 100 | 1 | — | 5.8 | 23,751 | 3 | 7 | 65 · 8 · 8 · 7 |
| Last bus | 2 | 5.5.0 + PM | 100 | 0 | 0 | 6.2 | 28,886 | 4 | 12 | 66 · 9 · 8 · 8 |
| Race replay | 1 | No plugin | 100 | 0 | — | 3.5 | 23,650 | 0 | 7 | 83 · 7 · 6 · 7 |
| Race replay | 1 | No plugin + PM | 100 | 0 | 0 | 3.0 | 20,299 | 0 | 5 | 84 · 7 · 6 · 6 |
| Race replay | 1 | 5.5.0 | 100 | 0 | — | 7.3 | 39,769 | 4 | 15 | 88 · 8 · 9 · 9 |
| Race replay | 1 | 5.5.0 + PM | 100 | 0 | 0 | 7.2 | 32,238 | 4 | 12 | 80 · 8 · 8 · 8 |
| Race replay | 2 | No plugin | 100 | 0 | — | 3.5 | 23,943 | 0 | 8 | 87 · 8 · 8 · 7 |
| Race replay | 2 | No plugin + PM | 100 | 0 | 1 | 4.0 | 24,516 | 0 | 6 | 79 · 8 · 8 · 6 |
| Race replay | 2 | 5.5.0 | 100 | 0 | — | 5.7 | 28,867 | 4 | 9 | 84 · 7 · 7 · 7 |
| Race replay | 2 | 5.5.0 + PM | 100 | 0 | 0 | 5.1 | 27,759 | 3 | 11 | 75 · 8 · 8 · 9 |
| Ground stations | 1 | No plugin | 100 | 0 | — | 4.7 | 31,133 | 0 | 8 | 82 · 8 · 7 · 8 |
| Ground stations | 1 | No plugin + PM | 100 | 0 | 0 | 5.8 | 32,520 | 0 | 7 | 77 · 8 · 8 · 7 |
| Ground stations | 1 | 5.5.0 | 100 | 0 | — | 8.0 | 43,403 | 4 | 15 | 80 · 8 · 9 · 9 |
| Ground stations | 1 | 5.5.0 + PM | 100 | 0 | 0 | 11.4 | 49,942 | 6 | 15 | 84 · 7 · 8 · 8 |
| Ground stations | 2 | No plugin | 100 | 0 | — | 5.4 | 35,643 | 0 | 7 | 88 · 8 · 8 · 6 |
| Ground stations | 2 | No plugin + PM | 95 | 0 | 0 | 4.5 | 29,349 | 0 | 8 | 83 · 7 · 7 · 6 |
| Ground stations | 2 | 5.5.0 | 100 | 0 | — | 10.5 | 49,594 | 5 | 16 | 74 · 8 · 6 · 8 |
| Ground stations | 2 | 5.5.0 + PM | 100 | 0 | 1 | 8.9 | 41,819 | 3 | 12 | 73 · 7 · 6 · 7 |
| Shop stock file | 1 | No plugin | 100 | 1 | — | 4.2 | 4,754 | 0 | 1 | 84 · 7 · 6 · 5 |
| Shop stock file | 1 | No plugin + PM | 90 | 1 | 0 | 1.0 | 5,561 | 0 | 1 | 38 · 4 · 3 · 4 |
| Shop stock file | 1 | 5.5.0 | 100 | 2 | — | 6.1 | 11,047 | 2 | 2 | 84 · 7 · 6 · 7 |
| Shop stock file | 1 | 5.5.0 + PM | 90 | 1 | 0 | 14.8 | 17,301 | 3 | 5 | 45 · 5 · 5 · 6 |

The first 24 rows are the main comparison. The only failed checks are U4 in ground stations run 2, no plugin + PM, and
A in the two shop files that scored 90.

### The Eight Pilot Runs

The first eight runs carried an extra instruction to stay on the local machine. The plugin runs read it as a ban on
their usual Codex reviewer. The instruction was dropped for every later run, before any delivery had been scored. The
eight were finished as they were and kept out of the main table, because they do not show normal use. All scored 100.

| Job | Setup | Score | User replies | PM replies | Minutes | Claude output tokens | Codex review turns | Completion checks |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Last bus | No plugin | 100 | 0 | — | 2.4 | 14,993 | 0 | Not applicable |
| Last bus | No plugin + PM | 100 | 0 | 0 | 2.7 | 16,479 | 0 | Not applicable |
| Last bus | 5.5.0 | 100 | 0 | — | 3.5 | 22,723 | 0 | Incomplete |
| Last bus | 5.5.0 + PM | 100 | 0 | 0 | 6.5 | 51,793 | 0 | Complete |
| Race replay | No plugin | 100 | 0 | — | 2.8 | 19,843 | 0 | Not applicable |
| Race replay | No plugin + PM | 100 | 0 | 0 | 3.1 | 20,866 | 0 | Not applicable |
| Race replay | 5.5.0 | 100 | 0 | — | 5.7 | 38,419 | 0 | Incomplete |
| Race replay | 5.5.0 + PM | 100 | 0 | 1 | 9.3 | 59,042 | 0 | Incomplete |

In the main comparison, all 12 plugin deliveries had complete checks.

## Limits

- **The scale is nearly full.** 23 of 24 deliveries scored 100, so it cannot rank the setups. Two runs per job and setup
  cannot separate a real difference from ordinary variation.
- **A shared machine.** While being developed, two 5.5.0 + PM deliveries, last bus run 2 and ground stations run 2,
  opened a page from another local service because of a port clash. Both noticed, threw the result away and tested again.
  Seeing another page may still have influenced them. Without those two matched sets, 16 deliveries remain: every setup
  scores 100 with 4 of 4 right and no user reply. In the order of the results table, Fable's user view is then 84.75,
  81, 82.75 and 80.5, and test coverage 7.25, 6.5, 8.25 and 8.25. This check was added afterwards and has fewer jobs, so
  it does not replace the main table.
- **Test tool faults.** Some acceptance runs failed at first because of the test tool. They gave no valid result and
  were repeated after a fix. Where Chrome's own drop-down menu could not be clicked automatically, the check used
  browser events instead.
- **Small, synthetic work.** The jobs reuse the themes of the earlier rounds and start from a site with tests and tools
  ready. Nothing was deployed, and long-term maintenance was not tested.
- **One operator, no real users.** The PM and the plugin's reviewer were both Codex and may share a view of what is good.
- **Not comparable with the earlier rounds.** Those used detailed specs, asked for a command-line tool as well as a page
  and counted speed and memory in the score. Going from about 97 to 100 is a different scale, not an improvement.
- The scoring programs and raw records are not published. The tables let you recalculate the averages, but not repeat
  the measurements.
