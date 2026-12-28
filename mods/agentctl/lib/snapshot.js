// One read-only status object for a coordinator (`/agentctl status --json`). Pure. Counts and words from
// closed lists only: no command, path, id, goal text or raw output. What cannot be read, is too old or
// belongs to another commit is `unknown` with a reason, never a pass.

import { unverifiedCounts } from './background.js'
import { checkProgress } from './view.js'

// The band re-reads the gates every 30 s; past this, a reading may miss an edit.
const FRESH_MS = 35 * 1000
const OID = /^[0-9a-f]{40,64}$/
const ENDPOINTS = ['verify', 'commit', 'draft-pr']
const MISSING = ['change', 'gates', 'commit', 'committed', 'head-moved', 'verified-commit', 'push', 'pr', 'ci']
const CI = ['pass', 'pending', 'fail', 'skipped', 'none', 'unknown', 'stale']
const RUNTIME = ['idle', 'model-active', 'tool-running', 'ended']
const ATTENTION = ['input', 'permission', 'policy-denied', 'rate-limit', 'suspected-stall']

const unknown = (reason) => ({ state: 'unknown', reason })

// Why the held reading cannot be used at all, or null. A tool can end the task or record a new result
// without touching a file, so one that ran since, or still runs, voids it.
function unusable(gate, state, now) {
  if (!gate || gate.failed || !gate.planes) return 'not-available'
  if (now - gate.at > FRESH_MS) return 'too-old'
  const since = (o) => o.outcome === 'running' || Math.max(o.startedAt ?? 0, o.endedAt ?? 0) >= gate.at
  return Object.values(state.ops ?? {}).some((o) => o.outcome !== 'refused' && since(o)) ? 'older-than-last-tool' : null
}

// Why it cannot speak for the files as they are now, or null.
function otherTree(gate, tree) {
  if (!gate.tree || !tree || gate.tree.coverage === 'partial' || tree.coverage === 'partial') return 'tree-not-fully-read'
  return gate.tree.value === tree.value ? null : 'tree-changed'
}

// A delivery task belongs to one branch, and another branch can hold the very same files.
function otherBranch(gate, branch) {
  if (!gate.branch || !branch) return 'branch-not-read'
  if (branch === 'HEAD') return 'no-branch' // detached: no branch to tie the task to
  return gate.branch === branch ? null : 'branch-changed'
}

// Why the recorded facts are not about the running task at this commit, or null.
function otherTask(d, head) {
  if (!d || typeof d !== 'object') return 'not-available'
  if (!head) return 'commit-not-read'
  if (d.head !== head) return 'another-commit'
  if (d.task === 'active') return null
  return { 'other-branch': 'task-on-another-branch', 'no-branch': 'task-without-branch' }[d.task] ?? 'no-running-task'
}

function deliveryOf(d) {
  const valid = ENDPOINTS.includes(d.endpoint) && Array.isArray(d.missing) && d.missing.every((x) => MISSING.includes(x)) && d.reached === (d.missing.length === 0)
  if (!valid) return unknown('not-readable')
  return { state: d.reached ? 'complete' : 'incomplete', endpoint: d.endpoint, missing: d.missing }
}

function ciOf(d) {
  if (d.ci === null || d.ci === undefined) return unknown('none-recorded-for-this-commit')
  if (!CI.includes(d.ci) || d.ci === 'unknown') return unknown('not-readable')
  return { state: d.ci }
}

export function snapshot({ now, task, state, contextAt, evidence, fingerprint, branch, gate }) {
  const bg = unverifiedCounts(state, contextAt)
  const head = OID.test(fingerprint?.head ?? '') ? fingerprint.head : null
  const old = unusable(gate, state, now)
  const why = old ?? otherTree(gate, fingerprint)
  const whyTask = old ?? otherTask(gate.delivery, head) ?? otherBranch(gate, branch)
  const whyDelivery = why ?? whyTask
  const p = checkProgress(task, evidence, fingerprint)
  const age = (at) => Math.max(0, Math.round((now - at) / 1000))
  return {
    schema: 1,
    at: new Date(now).toISOString(),
    foreground: RUNTIME.includes(state.runtime.value) ? state.runtime.value : 'unknown',
    attention: Object.keys(state.interventions ?? {}).filter((x) => ATTENTION.includes(x)),
    background: { unverified: bg.unverified, conflicting: bg.conflicting, oldest_seen_s: bg.oldestSeenAt === null ? null : age(bg.oldestSeenAt) },
    commit: head,
    uncommitted: fingerprint && !fingerprint.reasons?.some((r) => r.startsWith('status')) ? fingerprint.changedCount : null,
    checks: !task || task.recordMissing ? unknown('no-task-bound') : { state: !p.declared ? 'none-declared' : p.pending.length ? 'incomplete' : 'current', declared: p.declared, current: p.declared - p.pending.length },
    gates: why ? unknown(why) : { state: 'read', ...gate.planes, age_s: age(gate.at) },
    delivery: whyDelivery ? unknown(whyDelivery) : deliveryOf(gate.delivery),
    // Bound to the task, its branch and the commit, not to the files: an uncommitted edit does not void
    // it, and `uncommitted` says what it does not cover.
    ci: whyTask ? unknown(whyTask) : ciOf(gate.delivery),
  }
}
