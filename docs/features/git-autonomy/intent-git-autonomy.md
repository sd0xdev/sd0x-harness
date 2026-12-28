# Intent — git-autonomy

> **Doc class**: Intent (ancillary — Design record). Written by the planner, checked by the
> implementer. Work that contradicts an Invariant or Non-goal stops and asks — amending this
> file is a re-decision, not a sync.

## North star

On a feature branch, once a change has passed its gates, the model offers commit and push from a
menu and the user picks — no typed or copy-pasted commands, which on a phone is the whole pain — while every
credential that authorizes a mutating git operation stays what it is today, plus one: a goal the user
set lets the model commit on its own (`INV-008`). Projects that
release their own way get a user-owned `rules/git-workflow-project.md` to say so.

## Non-goals

- Adding any Register #4 workflow other than `/deploy-flow`, or any credential other than the
  goal-mode commit one (`INV-008`) — maintainer decisions 2026-09-24.
- Any loosening on protected branches for pushes the **harness** issues (`main`, `master`,
  `develop`, `release/*`, plus project additions): pre-approval, `/dev/tty` gate, force-form abort.
  The one boundary the project may cross is its own opted-in `run` script — allowed only under
  `Run Steps: execute`, per step, with the run-script risk (tech spec § 3.3 step 3) stated.
- Weakening the attribution guard, the one-line `--ai-co-author` whitelist, or PR sanitization.
- Letting an override *remove* a default protected branch, or grant anything other than running
  its declared deploy steps — scripts only where it opts in (maintainer decision 2026-09-24).
- Running a declared step without its own per-use approval, or any step the override does not declare.
- Offering `stash`, `reset --hard`, a rebase outside `/epic-merge`, or any other operation from a menu.

## Invariants

- `INV-001`: A menu selection routes to `/smart-commit --execute`, `/push-ci` or `/deploy-flow`; the
  workflow's own plan and AskUserQuestion remain the per-use approval (sole exception: `INV-008`).
- `INV-002`: Every commit the **harness** creates on a menu path is guarded: `/smart-commit` via
  `smart-commit-execute.sh commit`; `/deploy-flow` merges carry a fixed template message checked
  by the same `commit-msg-guard.sh` first. A commit made inside an opted-in `run` script falls under
  the run-script risk (tech spec § 3.3 step 3). `ALLOW_AI_COAUTHOR` never comes from the environment.
- `INV-003`: No unsolicited push offer on a protected branch; no offer on a detached HEAD. A
  suggested git workflow is always an option to pick, never text to copy.
- `INV-004`: `git-workflow-project.md` resolves Anchor-first under the same four steps as the two
  existing override files; an Anchor-hitting heading is reported as a conflict and ignored. The
  one grant it can carry — the declared deploy steps — exists only as a Register #4 entry, and
  each run needs a per-use approval naming the step.
- `INV-005`: A project-declared protected set can only widen the default set, and every mutating
  workflow (`pre-push-gate.sh`, `/push-ci`, `/epic-merge`, `/gh-stack`) reads the widened set.
- `INV-006`: Removing `disable-model-invocation` from `/push-ci` changes who may invoke it, not
  what authorizes the push — "Push REQUIRES explicit user approval via AskUserQuestion — no
  exceptions" stays pinned.
- `INV-007`: One offer per passing digest; `not now` silences it until a new gate pass.
- `INV-008`: While a goal the **user** set or approved is active, `/smart-commit --execute` may run
  unasked once the gates pass, through the same guarded commit path — on a protected branch only
  after the user, asked once, declined a feature branch and allowed it. Commit only.

## Acceptance sketch

On `feat/x` with all planes `pass`: one offer menu → "commit and push" → `/smart-commit --execute`
shows its plan and asks → commits pass the guard → `/push-ci` shows its plan and asks → push →
`/watch-ci`. The user typed nothing. Repeat after new commits: a second `/push-ci`, fresh approval.
Same session on `main`: a commit-only menu; `/push-ci` still asks the protected pre-approval. A
commit body carrying `Co-Authored-By: Claude …` is rejected with exit 4 on the menu path. Under a
user-typed `/goal` on `feat/x` the commit runs unasked through the same guard; push still asks.

## Re-decision 2026-11-16 (R8)

The user widened the credentials (recorded here; the text above is kept as the 2026-09-24 decision):
`/smart-commit --execute` may also commit a task without its per-use question under the task-autonomy
policy the user adopted, and `/push-ci` may make the plain push of a task's non-protected branch —
followed by a Draft PR and a CI readback — while a goal the user set is active under that policy. The
first Non-goal and `INV-001`, `INV-006` and `INV-008` read with that exception. Unchanged: protected
branches, force forms, merges, releases, deploys and every guard; nothing widens without the user's
adoption, and a repository with no evidence of it keeps the 2026-09-24 behaviour.

## Re-decision 2026-12-27 (R9)

The user decided that an ordinary request delivers itself, and separated *how far a task goes* from
*whether a goal is tracked*. Each task has an endpoint — local verification, local commit, or Draft PR
with CI — chosen by the user's own words for the task or for the repository's later tasks. `draft-pr`
adds one credential, Task publish: Goal publish's plain push and Draft PR on the same checks, authorized by
that choice instead of an active goal, and bound to the destination and base it was made for.

- `INV-001`, `INV-007`: the menu becomes one line in the final report. The user's reply asking for
  the commit is Register #4's existing user-authorized execution, so the commit is not asked for twice;
  `/push-ci` keeps its own approval, and an AskUserQuestion selection still routes only.
- `INV-007`: the line is off unless the project turns `## Offer Mode` on; when on, a running task is also
  offered only once, outside the deferred push line (user directions 2026-12-27).
- `INV-003`: its second sentence goes with the menu; no unsolicited push offer on a protected branch and none
  on a detached HEAD both stay.
- `INV-006`, `INV-008`: read with Task publish as a further exception.
- With nothing chosen a task ends verified in the work tree. Old adoptions keep exactly what they
  allowed; repository text, a goal and an upgrade never set or widen an endpoint.
- The Jira question at task start (R8) is withdrawn: a key is used when given, an issue is created when asked.

Unchanged: protected branches, force forms, ready-for-review, merges, releases, deploys and every gate.
