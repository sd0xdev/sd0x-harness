# Codex Transport (canonical)

**This file is the authority on how a Codex dispatch is carried**: the operational command lines,
the scratch-file lifecycle, and the completion state machine as a whole — the full mapping of every
exit code and non-exit outcome. On any disagreement, this file wins.

Three earlier drafts of this paragraph each claimed something stronger and each was false, so the
claim is now split by what actually holds it up:

| | What is true of it |
|---|---|
| **Mechanically enforced** | Exactly one property, and it is now closed: no operational `codex exec` invocation appears in any file under `skills/`, `agents/` or `rules/` except this one. Guard 1 in `test/rules/codex-transport-guards.test.js` fails if one does. It carried a whole-file exemption for `agents/codex-implementer.md` until work item 4 made that agent an explicit `/codex-implement` router; `GUARD1_PENDING` is now empty and equality-checked, so a new exemption cannot be added silently. That, and only that, is what a test guarantees about exclusivity |
| **Required elsewhere, by another guard** | A fallback-policy site must *name* the trigger — `codex_fail`, adapter **exit 1** on `start`/`resume` — and Guard 5 fails it otherwise. Guard 5's inventory holds seven such sites; the ones a reader meets first are `rules/auto-loop.md` § Review Dispatch, `SKILL.md` § Step 3.5 and `review-common.md` § Degradation Matrix. **Only the trigger identity is pinned.** Each also carries a short list of outcomes that do *not* reach a fallback; those lists are subordinate summaries and nothing checks them, so read them against this file, never instead of it |
| **Convention, unchecked** | Everything else — that call sites cite rather than restate the file lifecycle. `plan-review` is the standing exception (§ Files): it names *that* the prompt is written by heredoc rather than by Write, because its own workflow turns on that, and restates no other lifecycle guarantee |

The reason for any of it is drift: the same predicate restated in thirty call sites loses a copy per
review round (`docs/features/codex-exec-transport/2-tech-spec.md` § 3.4).

The prompt contract is elsewhere and unchanged: `@rules/codex-invocation.md` decides what a prompt
may contain (metadata only on a first dispatch, no fed conclusions, no cumulative attack lists).
This file decides only *how* the prompt is carried.

## Locator

The adapter is `scripts/codex-exec.js`, installed as a core script. Resolve it in this order and
stop at the first hit:

| # | Path | Meaning |
|---|------|---------|
| 1 | `.claude/scripts/codex-exec.js` | Installed copy — the normal path in a consuming project |
| 2 | the plugin's own copy: `~/.claude/plugins/**/sd0x-dev-flow/**/scripts/codex-exec.js`, then `${REPO_ROOT}/node_modules/sd0x-dev-flow/scripts/codex-exec.js`, then plugin-relative `@scripts/codex-exec.js`. **The second `**` is not decoration** — a marketplace cache installs each version separately as `cache/<marketplace>/<plugin>/<version>/scripts/…`, so the one-sided form `plugins/**/sd0x-dev-flow/scripts/…` that `precommit-fast` § Step 1 uses matches the `marketplaces/…/plugins/<plugin>/` and `data/<plugin>/` layouts and misses the versioned one entirely (measured with `fs.globSync`: two of the three layouts match, the versioned path returns `[]`). If it matches **more than one** installed version, that is an ambiguity this cascade cannot resolve — take step 4 and tell the operator to run `/sd0x-dev-flow:install-scripts codex-exec.js`, rather than guessing which version is current | Copy it to `.claude/scripts/` **only when the destination is missing**, then use it. Same auto-install shape as `skills/precommit-fast/SKILL.md` § Step 1 "NOT found → Auto-install attempt", including its skip-on-conflict rule |
| 3 | `scripts/codex-exec.js` | This repository only, developing the plugin itself |
| 4 | — | `setup-required`: surface it to the operator. **Not** `codex_fail`, and no fallback reviewer is dispatched |

Every invocation passes `--protocol 1`. A `[CODEX_EXEC_CONFIG] code=protocol_mismatch` answer means
the installed adapter is incompatible with this contract — older or newer, since the adapter only
compares the supplied protocol against its own constant: tell the operator to run
`/sd0x-dev-flow:install-scripts codex-exec.js --force` and stop. **Never overwrite a conflicting
installed adapter automatically** — a mismatch proves incompatibility, not that the file is an
unmodified plugin artifact (`precommit-fast`'s auto-installer skips on conflict for the same reason).

Locator resolution and any auto-install happen **before** the scope baseline is frozen, so an
install cannot move the digest under a review that has already started.

## Files

One `alloc` per dispatch, and the whole lifecycle repeats for every round — a `resume` gets a
**fresh** directory, never the previous one (preflight refuses an existing report):

```
alloc → Write the prompt → start | resume → Read the report → cleanup
```

`alloc` returns a `0700` directory under the OS temp dir with the four paths inside it — `prompt.md`,
`report.md`, and the two § Progress files `progress.json` / `events.jsonl`; the prompt is
written with the **Write tool** (never a shell heredoc — `skills/smart-commit/SKILL.md` § Step 5c,
execute-mode branch, is the precedent).

**One caller is exempt, structurally**: `plan-review` runs *before* `ExitPlanMode`, and plan mode
blocks the Write tool until the plan is approved — so "use Write" is not advice it can take, and a
contract stating it would be unexecutable rather than strict. It materializes `prompt.md` through the
randomized-delimiter heredoc its own § Redaction already specifies and already had reviewed (a fresh
≥8-hex `PLAN_EOF_<suffix>` per dispatch), under the `Bash(bash:*)` grant it already holds. Nothing
about the transport moves: no new grant is issued, the scratch lifecycle stays the adapter's, and
preflight still `lstat`s the file and chmods it `0600`, so the caller never sets a mode. The general
rule stands for every other caller, and the reason it can: they have a Write tool to use, and no
delimiter discipline of their own.

The recipe lives **here**, not in the skill: INV-001 puts every operational command line in this
document, and a call site spelling one is what Guard 1 exists to catch (measured — it went red the
moment the recipe was drafted into `plan-review/SKILL.md`).

```bash
# 1. Alloc as usual, then read `promptFile` out of the JSON and carry it in the conversation.
node <locator> --protocol 1 alloc

# 2. Write the rendered prompt there. The heredoc belongs to the OUTER shell and `bash -c` only
#    consumes stdin; the path travels as an argument ($0 is the placeholder `_`). The prompt body
#    therefore never sits inside a quoted string, which is the whole point — see below.
bash -c 'cat > "$1"' _ '<promptFile>' <<'PLAN_EOF_<fresh-suffix>'
<the rendered prompt>
PLAN_EOF_<fresh-suffix>
```

**Never nest the heredoc inside the `bash -c` argument.** Writing
`bash -c 'cat > "…" <<'\''DELIM'\'' … DELIM'` puts the rendered prompt inside a single-quoted
string, so the first ASCII apostrophe in the body closes that quote. Measured on bash 3.2.57 with
the stock `plan-review/references/codex-prompt-plan.md`, which contains `Claude's` and needs no
hostile input: the file was written **truncated** at the apostrophe (`Line with Claudes`), and the
words after it were handed to the shell as commands (`PLAN_EOF_…: command not found`) — prompt text
executing as shell, which is the exact risk `plan-review` § Redaction's randomized delimiter exists
to close. The shape above is immune because nothing quotes the body: verified byte-identical output
for a payload carrying an apostrophe, `$VAR`, a backtick and double quotes.

`<locator>` is the cascade at § Locator, never a hardcoded path — `.claude/scripts/codex-exec.js`
does not exist in this development checkout, where the same cascade resolves `scripts/codex-exec.js`.
The delimiter is collision-checked against the **fully rendered prompt body**, not the plan text
alone: the template's own sections travel in the same heredoc, so a suffix absent from the plan can
still occur in what is written. No prompt or report artifact is written inside the repository, so review
artifacts never move the tree digest. (The locator may install the adapter itself at
`.claude/scripts/codex-exec.js` — that is a one-time setup write, not a review artifact.) `cleanup <dir>` runs after that dispatch's report has been
read — for a background call, only after its completion notification has been consumed.

**Confidentiality is layered, and the layers are worth stating exactly** — an earlier draft promised
an unconditional file mode that no adapter at this privilege level can deliver:

| Layer | What it guarantees | Limit |
|-------|--------------------|-------|
| The `0700` directory | Another user cannot traverse into it, whatever the files inside are set to. This is the boundary that actually holds | The adapter creates it; it does not police it afterwards |
| Atomic creation of the **report** | The adapter creates `report.md` itself with `O_CREAT\|O_EXCL` — refusing any squatter at the path, a dangling symlink included — then `fchmod`s that descriptor to exactly `0600`. The `fchmod` is not decoration: a create-mode argument is masked by the ambient umask (measured: `umask 277` yields `0400`), which the success check below would then reject | Protects the inode it created, not the pathname forever |
| Preflight on the **prompt** | The caller writes `prompt.md` with the Write tool — except `plan-review`, whose exemption is stated above; preflight then requires a regular, readable, non-empty file at that exact path inside the alloc dir (`lstat`, so a symlink is refused) and chmods it `0600` | It validates a file it did not create, so it cannot claim the report's creation-time guarantee |
| The success check | A run that would report success re-reads the mode and fails instead if it is not `0600` | Refuses to *call* a widened report a success; it cannot un-widen one |

What is deliberately **not** claimed: an absolute guarantee against the child itself. `codex` runs as
the same user and could chmod or replace the file; defending against that needs privilege or
ownership isolation, not a mode bit, and `codex` is the tool we chose to run, not an adversary. What
was tried and removed: a process-wide `umask(077)` before spawn — it did constrain a replacement
report, but the child inherits it for **everything**, so under `--class implement` every workspace
file Codex generated would have come out `0600` and every directory `0700` instead of the caller's
own defaults. A report-scoped control may not reach outside the report.

No dedicated `mktemp`, `chmod` or `rm` command grant is needed or added, and the choreography
documented here invokes none of those utilities: `alloc` and `cleanup` are the adapter's. That is a
statement about what this contract requires, not a capability bound — a caller holding
`Bash(bash:*)` could run any of them, as § Permission says of every broad grant.

## Alloc

```bash
node <locator> --protocol 1 alloc
```

Prints one line: `{"protocol":1,"dir":…,"promptFile":…,"reportFile":…,"progressFile":…,"eventsFile":…}` —
the last two are the § Progress files, named here so a caller never derives a path by hand.

**Before it creates anything, `alloc` reaps its own stale siblings** (2026-09-05): every
`codex-exec-*` entry under the temp root that is this user's `0700` directory — `lstat`, so a
symlink is never followed — whose directory mtime is more than **24 h** old, **and whose owner
is not alive**, is removed, best-effort. The mtime is a heartbeat, and a heartbeat can stop while
its owner lives — a machine asleep for a day, a snapshot that failed — so the sweep also asks for
positive liveness: the adapter writes its own `pid` into `progress.json` at preflight (a guaranteed
write that precedes the child, not the best-effort heartbeat; every later snapshot carries it too),
and the sweep reads the **first 96 bytes** of that one file — the only thing it reads inside a
candidate, opened `O_NONBLOCK|O_NOFOLLOW` and judged by `fstat` on the descriptor rather than by
its name, so a FIFO swapped in at that path cannot park the open and hang the `alloc` (a review
measured the blocking form doing exactly that) — matching the fixed prefix every adapter snapshot begins with,
`{"protocol":1,"status":"…","pid":N`, anchored at byte 0 (a snapshot can be large, since the
child's command text is unbounded, so a whole-file parse under a size cap would call a live owner
dead exactly when its snapshot grew; and the anchor is what keeps a `pid` nested deeper in the
document from counting), and skips any directory whose owner process still exists (`kill(pid, 0)`;
`EPERM` counts as alive). A reused pid keeps a dead directory a little longer, never the reverse. **Never by a name after the identity check**: the candidate
is first renamed to a random `.reap-*` quarantine name in the same root, re-`lstat`ed, and deleted
only if `{dev, ino}` still match what was validated — a directory a same-user neighbour swapped
under the checked name in that window is renamed back, not erased. The deletion itself is bound
to that inode rather than to the quarantine name: the adapter `chdir`s into the directory, compares
`stat('.')` to the validated identity, and removes each entry by relative name (which the kernel
resolves from its cwd reference, so renaming the quarantine name away cannot redirect them — Node
has no `unlinkat`) under the same ordering rule one level down — rename to a random inner
`.reap-*` name, re-`lstat`, compare `{dev, ino}`, unlink by that random name, never a directory
(`scripts/skills/necessity-audit/cleanup.js` `unlinkVerified` is the precedent, and its limit is
this one's: the final unlink still resolves a name, Node having no unlink-by-descriptor, so what
guards the last microseconds is that the name is unpredictable, not that the call is atomic — a
known limit the adapter's tests state rather than hide) — and closes with a
**non-recursive** `rmdir`, which refuses anything that still has contents. So a substitute swapped
in at the quarantine name — before or after the pin — keeps its files and stays quarantined, a file
swapped under an entry name is parked under its inner quarantine name rather than unlinked, a stale
directory holding a nested directory stays quarantined with it, and an entry whose re-check,
restore, `cwd`, listing or unlink failed likewise stays — the evidence trail rather than debris
(`docs/features/workflow-orchestration/4-implementation.md` § 1.1 is the pattern: relocation is
recoverable, deletion is not, and `rmSync(name, {recursive})` after an identity check is exactly
what it rejects). Every one of those failures is inside the sweep's own boundary, `process.cwd()`
included: none reaches `alloc`. The mtime is the right clock because a live dispatch
renames `progress.json` into its directory on every event and every tick (§ Progress), so a
running dispatch — however long — is never a day stale; only a directory nobody `cleanup`ed can be.
2180 such directories had accumulated in 29 hours before this clause (measured): a lost completion
notification, a killed session, or a compaction that dropped the alloc record each leaves one, and
no caller-side discipline reaches a caller that is gone. A sweep that fails leaves `alloc`
untouched — it is bookkeeping around the next dispatch, never a condition on it — and a directory
younger than a day is never touched, so an unread report waits out the day for its reader.

## Start

```bash
node <locator> --protocol 1 start --class review \
  --prompt-file <dir>/prompt.md --report-file <dir>/report.md [--profile <name>]
```

Use `start` for a first dispatch and for a thread rotation. `--class implement` exists for exactly
one caller — `skills/codex-implement/` — and gives Codex `workspace-write`; every other skill,
review or conversation, passes `--class review` (`read-only`). Guard 3 pins that ownership.

Both classes pin `approval_policy="never"`, and that is a deliberate, stated delta from the MCP era's
`on-failure`: `codex exec` is non-interactive, so nobody can answer an approval prompt — `on-failure`
could only hang or fail. For `codex-implement` the human control is unchanged and lives in the skill:
its Step 3b displays the complete changeset by its own procedure and asks the user to accept, reject or modify each item. The command belongs to the skill, not here — naming it in both places is what let this file keep saying `git diff` after the skill had corrected it.

## Resume

```bash
node <locator> --protocol 1 resume --thread-id <uuid> --class <the caller's class> \
  --prompt-file <dir>/prompt.md --report-file <dir>/report.md [--profile <name>]
```

**The class is the caller's, exactly as on § Start, and it does not change across a thread**: a
`codex-implement` continuation resumes with `--class implement` or Codex cannot make the edits the
reply asks for; every other caller resumes with `--class review`. Naming one class here would have
silently downgraded write-capable continuations to `read-only`.

`resume` continues the thread the previous dispatch returned. Keep the term `threadId` in skills and
reports; it is what `--continue <threadId>` has always meant. The orchestrator
remembers it in conversation; the round history (§ Gate rounds) keeps it only to tell document batches apart.

Rotation is unchanged and stays behaviour-layer: at the R-a threshold or on judged context overrun
(`review-common.md` § Review Loop — Thread Rotation), the next dispatch is a **`start`** on a new
thread with the family's first-dispatch template, and `[THREAD_ROTATED]` is recorded. The adapter
knows nothing about rounds or rotation.

## Gate rounds

A code or document **gate** review is started and resumed through the plugin's own state script, which runs the
dispatch above unchanged and files the finished round in the review-loop history:

```bash
node <plugin root>/scripts/review-state.js round code_review:new <locator> --protocol 1 start …   # the request's first gate review; `start` without `:new` for a rotated thread
node <plugin root>/scripts/review-state.js round code_review <locator> --protocol 1 resume …      # later ones on the same thread
```

`doc_review` likewise. `:new` belongs on the `start` of a request's very first gate review, code or document. It
starts both planes at zero, and a review still out for the request before is not counted. Where that first review is
a document plan of several batches, each batch's `start` writes `doc_review:new=<alloc dir of the first batch>`, the
same one for all. The other plane's first review, a rotated thread and every `resume` leave `:new` out; a later `start` with it
drops this request's rounds. A running task keeps its history either way. Where a fallback reviewer gives the request's very
first review and no dispatch went through this prefix, run `review-state.js loop new` once before its note instead. Everything else, background launch and
exit codes included, is as stated here.

`[REVIEW_ROUND]` lines on stderr say what was filed, or why nothing was. Only a finished review with exactly one verdict
of its own family counts, for the request it was started for; anything else files nothing and never costs the review. One
whose content could not be read or registered still counts and gives no pass. A round is history, not a gate: § Completion state machine still reads the verdict from the report, and a
filed pass ends no run of failures until `review-state.js note` confirms it. `note … --report <report file>` names the
Codex review it speaks for; a fallback reviewer has no such file, so leave it out there. A note refuses a pass while the
latest code dispatch, or any batch of the document plan, is unfinished, unclear, or was sent other content than the work
tree now holds; it does not see a change to the index alone. A batch that ended without a verdict is sent again with the same prompt text or on its own thread, which is how it is
recognised. A new dispatch withdraws the plane's earlier pass, on unchanged content too. A fallback reviewer's verdict, and a dispatch without this prefix on a plane that has
none with it, are counted by the note alone and bound to the content at that moment: check that nothing changed since
that review began.

## Cleanup

```bash
node <locator> --protocol 1 cleanup <dir>
```

Refuses any path that is not an `alloc`-shaped directory under the OS temp dir. It stays the
caller's step and the only *prompt* removal; what a caller forgets is reaped by the next `alloc`
after a day (§ Alloc) — a backstop for the caller that is gone, not licence for the one that is
not, since a directory left behind holds a report and an event log until then.

## Completion state machine

**This section governs `start` and `resume` only.**

| Outcome | Reading |
|---------|---------|
| Launched, not yet finished | `pending` — a launch is **not** a verdict. No gate verdict, no probe result, no `review-state.js` note exists yet |
| Exit 0 | `codex_ok`. Requires **all** of: the child exited 0, a valid `threadId`, a non-empty report **that is still a regular file at exactly `0600`** (the adapter checks the final file's type, size and mode, not whether it is the file it created — § Files' last layer) — **and the whole prompt written without a write error** (the stdin stream reached `finish`). Not pedantry: a child that dies mid-write on a 2 MiB prompt still emits a valid thread event and writes a valid report, so without this conjunct the adapter reports a completed review of a prompt the reviewer only half received (measured; `test/scripts/codex-exec.test.js`). **Its limit, stated because the honest claim is narrower than it looks**: `finish` proves the bytes entered the pipe, never that the child read them. A prompt small enough to fit the pipe buffer is fully written even if the child reads one line and exits — that run exits 0 and nothing here can tell. Proving *consumption* needs an acknowledgement in the child's own protocol, which `codex exec` does not offer; the residual is accepted and characterized in that suite rather than papered over. One control record on stdout: `{"protocol":1,"threadId":…,"reportFile":…,"requestedProfile":…,"class":…}`; the report is at `reportFile` |
| Exit 1 | `codex_fail` — `[CODEX_EXEC_ERROR] reason=…` on stderr. **What follows depends on what the dispatch carries.** A gate family with a carrier (`code`, `doc`, `plan`, `test:*`) routes through `scripts/lib/review-dispatch.js` with `probe:'codex_fail'`, records `[REVIEWER_FALLBACK]`, and stays on the fallback path for the rest of this change — sticky means Codex is not re-probed, **not** that one carrier is fixed: a failed validation advances to the next carrier in the family's list. The next change probes afresh. **`necessity` is a gate with no carrier** — its Codex debate pipeline is constitutive, so `review-dispatch.js` defines none and it degrades terminally in place (`@rules/auto-loop.md` § Review Dispatch excludes it from fallback and rotation); an earlier draft of this row listed it with the others, which the dispatcher contradicts. A **non-gate conversation** dispatch — brainstorm, explain, implement, recap, verdict — has no contract in that table at all: it degrades in place, says so in its own output, and notes nothing. Sending one through `review-dispatch.js` is not a stricter reading, it is an unexecutable instruction |
| Exit 2 | Configuration or usage — `[CODEX_EXEC_CONFIG]` / `[CODEX_EXEC_USAGE]` with a `code=`. Fix the setup; **no reviewer was dispatched**, so no fallback and no note |
| Completion status unknown | The gate **stays open**. No fallback, no note, no verdict |

An `alloc` or `cleanup` failure is a lifecycle error surfaced to the operator: it never calls
`review-dispatch.js`, never sets the probe, and never counts as a Codex outcome.

Every `start` and `resume` is launched with `Bash(run_in_background: true)` and awaited by its completion
notification (§ Progress). The adapter owns no timeout and never retries.

Remediation by diagnostic code:

| Diagnostic | Action |
|------------|--------|
| adapter not found at any locator step | `/sd0x-dev-flow:install-scripts codex-exec.js` |
| `protocol_mismatch`, or exit 2 with no recognizable code from an old adapter | `/sd0x-dev-flow:install-scripts codex-exec.js --force` |
| `profile_missing` | Fix `## Codex Profile`, or create `$CODEX_HOME/<name>.config.toml` |
| `invalid_class`, `invalid_profile_name`, `invalid_prompt_file`, `invalid_report_file`, `invalid_progress_file`, `invalid_thread_id`, `invalid_dir`, `no_git_toplevel` | Correct this invocation — a choreography defect; do not dispatch a fallback. `invalid_progress_file` means something already sat at `<alloc>/events.jsonl` or `<alloc>/progress.json`: a reused directory (one `alloc` per dispatch) or a squatter |

## Progress

**A run is observable while it runs, and nothing observable is a verdict.** Until 2026-09-05 the
adapter held the child's whole stream in memory, parsed it on `close`, and left the pre-created
report empty until the end — so for a background dispatch every artifact anyone could look at was
empty until it was over, and a healthy run read as a hang. Three channels now carry facts the stream
actually has (measured on codex-cli 0.149.0: `thread.started` comes first; `command_execution`
items open and close with a `command` and a `status`; `usage` arrives only on `turn.completed`;
nothing carries a `model`, an `effort` or a timestamp). None of them touches stdout, which stays
exactly one control record on success:

| Channel | Where | What it says |
|---------|-------|--------------|
| `events.jsonl` | `<alloc dir>`, `0600`, named in the § Alloc record | Every **non-empty** raw JSONL line, appended as it arrives (best-effort — below; a blank or whitespace-only line is dropped, exactly as the § 3.2 JSONL contract already reads the stream) — the diagnostic record; the adapter no longer holds the stream, only the one incomplete line until its newline arrives |
| `progress.json` | `<alloc dir>`, `0600`, atomically rewritten on every event and every tick | `status` (`starting` / `running` / `done` / `failed`), `threadId`, `elapsed_s`, `events`, `tool` (the open command or `null`), `tools_completed`, `last_event_s_ago`, `usage` (the last `turn.completed` payload verbatim, else `null` — never zero, never a percentage), `errors` (`item.type=error` items, counted and never acted on: exit decides), `updated` |
| stderr | the adapter's own, tagged `[CODEX_EXEC_PROGRESS]` | `started thread=… class=… profile=…` the moment `thread.started` arrives; every 60 s `t=MM:SS events=N tools_completed=N tool=<cmd\|none> last_event=<Ns ago\|none> tokens=<in:X/out:Y\|unreported>`, with ` — no event for Ns, check` appended after two silent ticks; `done elapsed=MM:SS report=<path>` on success |

**Heartbeat is not progress**: a line every 60 s proves the adapter is alive, and only the
`last_event=` field says whether Codex is. The advisory is exactly that — the adapter still owns no
timeout and kills nothing (INV-003, INV-005); a hard limit would be a second knob and is not part of
this contract. Both files are created exclusively at preflight (`invalid_progress_file` otherwise)
and removed by `cleanup`; `events.jsonl` carries tool output and code, so § Files' confidentiality
layers apply to it as they do to the report.

**Reading a failure**: the `[CODEX_EXEC_ERROR]` / `_USAGE` / `_CONFIG` diagnostic is identified by
its tag, not by being the first byte of stderr — progress lines may precede it, and every line before
it is tagged. A reader that anchored on `startsWith` was reading a contract this section replaced.

**The artifacts are best-effort; the verdict is not.** Every `events.jsonl` append and every
`progress.json` rewrite swallows its own failure — a full disk, a squatter that survives the retry —
because observability must never be able to fail a run that Codex completed. What is authoritative
is unchanged: the exit code and the single stdout control record (§ Completion state machine). A
reader who finds `progress.json` behind the stderr lines, or `events.jsonl` short, has found the
best-effort channel degrading, not a verdict changing. Nor is memory use zero: the adapter no longer
holds the *stream*, but it buffers the one incomplete line until its newline arrives.

**Waiting for a dispatch.** It runs in the background, and one notification says when it ended:

1. **Launch** with `Bash(run_in_background: true)` and **redirect nothing**. stderr left attached
   is what the task's output panel shows, so the 60 s lines appear there live; stdout stays the one
   control record the task output ends with. Do **not** mirror stderr into a file of the caller's
   choosing: `2> "$DIR/adapter.err"` leaves the panel reading *No output yet* for the whole run
   (measured 2026-09-05), and `2> >(tee "$DIR/adapter.err" >&2)` — the first form this section
   shipped with — opens a predictable pathname with a tool that follows symlinks, which is the
   overwrite class the adapter's exclusive creation exists to refuse (a review caught it the same
   day). Everything the observer needs is already in a file the adapter created exclusively.
   This step is **guarded as well as stated** — for the launch shapes `docs/hooks.md` lists, within
   the boundary it names: `hooks/pre-bash-codex-launch-guard.sh` (PreToolUse on `Bash`) rejects a `start`/`resume` launch that is not `run_in_background: true`, or that redirects or
   pipes stdout or stderr, wraps in `nohup`/`setsid`, or backgrounds with a trailing `&` — exit 2,
   with this step's shape on stderr — because the
   adapter itself cannot tell the harness's task file from a caller's redirection (fd 1 and fd 2 are
   the same regular file either way, measured 2026-09-23). `alloc` and `cleanup` are not guarded, and
   a locator held in a variable an earlier tool call assigned is outside the guard's reach.
2. **Wait** for the background task's completion notification. Go on with work that does not depend on the
   review; do not poll or arm a watcher. When the user asks, or the run
   is taking far longer than its earlier rounds, read `progressFile` once: `status`, `elapsed_s`,
   `last_event_s_ago`, `tool`. A long silence is a reason to look again later, not proof of a hang; a run that
   is really stuck is a blocker to report, and ending it leaves the gate **open** (completion status unknown).
   A progress line, whatever it reports, is never a verdict, a probe result or a
   `review-state.js` note.
3. **Finish** on that notification, which carries the exit code: read the report, then `cleanup`.

`CODEX_EXEC_TICK_MS` shortens the cadence for the fixture tests, whose runs finish in milliseconds.
It is a test seam, not a configuration knob — § Profile is the one knob (INV-006), because it changes
what a dispatch *does*; this changes only how often it is described.

## Profile

`rules/auto-loop-project.md ## Codex Profile` names one Codex profile for every dispatch; unset means
no `-p` and Codex's own default configuration. The adapter fail-closes when
`$CODEX_HOME/<name>.config.toml` does not exist, because `codex exec` otherwise runs an unknown
profile **silently** (measured 2026-09-03, codex-cli 0.149.0).

**Profile selection is not tier-dependent in v1.** `## Codex Profile` selects one user-defined
profile for all Codex `start` and `resume` dispatches. The auto-loop tier continues to govern review
scope, blocking severity and round caps. A tier-to-profile map is a future setting and must not be
inferred from profile names.

The profile is *project-selected, user-defined* configuration: the name lives here, the definition
lives in the operator's `$CODEX_HOME`, so two machines can resolve it differently. The
`requestedProfile` field in the control record is the audit trail.

## Permission

A skill that dispatches Codex itself declares `Bash(node:*)`, `Write` and `Read` — `plan-review` is
the one exemption, and § Files says why. A skill that only routes to another skill carries no
dispatch instruction in its body and is issued no **transport** grant — no `Bash(node:*)`, no
`Write`.

That is narrower than "no Bash grant", deliberately: a router keeps whatever `Bash(git:*)` or
`Bash(bash:*)` its own steps already needed (`codex-review-fast` and `codex-review-branch` hold both,
`codex-review-doc` holds the first). **What that retention states is ownership, not enforcement.**
`Bash(bash:*)` can run node, this adapter, or `codex` itself, so no grant string prevents a dispatch
and none is claimed to — the boundary is that the router's documented workflow contains no dispatch
and it receives nothing extra with which to perform one. `Bash(node:*)` is no different: it is
equivalent in effective authority to `Bash(bash:*)`, so the real boundary is the adapter's pinned
safety flags and its class sandbox, never the grant string.
`test/rules/codex-transport-guards.test.js` Guard 4 pins the router pair in both directions.
