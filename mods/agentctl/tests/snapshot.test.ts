import { expect, test } from 'claude-code/testing'
import { initialState, reduce } from '../lib/reducer.js'
import { snapshot } from '../lib/snapshot.js'
import { bandText, gateReading } from '../lib/view.js'

const HEAD = 'a'.repeat(40)
const OLD = 'b'.repeat(40)
const plane = { passed: false, owed: false, noted: false, digest_match: false, verdict: null }
const passed = { passed: true, owed: false, noted: true, digest_match: true, verdict: 'pass' }
const tree = { value: 'v', head: HEAD, coverage: 'git-hybrid', changedCount: 0, reasons: [] }
const reading = (delivery: unknown, code: unknown = passed) => ({ ...gateReading({ exitCode: 0, stdout: JSON.stringify({ code_review: code, doc_review: plane, precommit: { ...plane, owed: true }, delivery }) }, 1000), tree, branch: 'refs/heads/x' })
const active = { head: HEAD, task: 'active', endpoint: 'draft-pr', reached: false, missing: ['ci'], ci: 'pending' }
const snap = (over = {}) => snapshot({ now: 2000, task: null, state: initialState(0), contextAt: 0, evidence: {}, fingerprint: tree, branch: 'refs/heads/x', gate: reading(active), ...over })

test('snapshot: the delivery judgement and the CI word are passed on for the commit they were read at', () => {
  const s = snap()
  expect(s.gates).toEqual({ state: 'read', code_review: 'passed', doc_review: 'not-owed', precommit: 'owed', age_s: 1 })
  expect(s.delivery).toEqual({ state: 'incomplete', endpoint: 'draft-pr', missing: ['ci'] })
  expect(s.ci).toEqual({ state: 'pending' })
  const done = snap({ gate: reading({ ...active, reached: true, missing: [], ci: 'pass' }) })
  expect([done.delivery.state, done.ci.state]).toEqual(['complete', 'pass'])
})

test('snapshot: another commit, another branch, no task, old, contradictory or missing facts are unknown, never a pass', () => {
  const pass = { ...active, reached: true, missing: [], ci: 'pass' }
  for (const [over, delivery, ci] of [
    [{ gate: reading({ ...pass, head: OLD }) }, 'another-commit', 'another-commit'],
    [{ fingerprint: null }, 'tree-not-fully-read', 'commit-not-read'],
    [{ gate: reading({ head: HEAD, task: 'other-branch', ci: 'pass' }) }, 'task-on-another-branch', 'task-on-another-branch'],
    [{ gate: reading({ head: HEAD, task: 'none', ci: 'pass' }) }, 'no-running-task', 'no-running-task'],
    [{ gate: reading({ ...pass, missing: ['ci'] }) }, 'not-readable', undefined],
    [{ gate: reading({ ...pass, endpoint: '/Users/x', ci: 'rm -rf' }) }, 'not-readable', 'not-readable'],
    [{ gate: reading(undefined) }, 'not-available', 'not-available'],
    [{ gate: { failed: 'no review-state.js here', at: 1000 } }, 'not-available', 'not-available'],
    [{ gate: null }, 'not-available', 'not-available'],
    [{ now: 60000, gate: reading(pass) }, 'too-old', 'too-old'],
    [{ fingerprint: { ...tree, value: 'w', head: OLD }, gate: reading(pass) }, 'tree-changed', 'another-commit'],
    [{ fingerprint: { ...tree, coverage: 'partial' }, gate: reading(pass) }, 'tree-not-fully-read', undefined],
    [{ branch: 'refs/heads/y', gate: reading(pass) }, 'branch-changed', 'branch-changed'],
    [{ branch: null, gate: reading(pass) }, 'branch-not-read', 'branch-not-read'],
    [{ branch: 'HEAD', gate: { ...reading(pass), branch: 'HEAD' } }, 'no-branch', 'no-branch'],
    [{ gate: reading({ head: HEAD, task: 'no-branch', ci: 'pass' }) }, 'task-without-branch', 'task-without-branch'],
  ] as const) {
    const s = snap(over)
    expect(s.delivery).toEqual({ state: 'unknown', reason: delivery })
    if (ci) expect(s.ci).toEqual({ state: 'unknown', reason: ci })
  }
  // A tool that ran since, or still runs, may have ended the task or recorded a new result; one before the reading has not.
  const start = (at: number) => reduce(initialState(0), { type: 'tool.start', id: 'x', tool: 'Bash', requested: 'a', at })
  const end = (state: unknown, at: number) => reduce(state, { type: 'tool.end', id: 'x', outcome: 'completed', at })
  for (const state of [start(900), end(start(900), 1500), end(start(1200), 1500)]) {
    const s = snap({ state, gate: reading(pass) })
    expect([s.gates.reason, s.delivery.reason, s.ci.reason]).toEqual(Array(3).fill('older-than-last-tool'))
  }
  expect(snap({ state: end(start(800), 900), gate: reading(pass) }).delivery.state).toBe('complete')
  // An edit on the same commit, by anyone, voids the gates and the delivery; CI stays with its task, branch and commit.
  const edited = snap({ fingerprint: { ...tree, value: 'w', changedCount: 1 }, gate: reading(pass) })
  expect([edited.gates.reason, edited.delivery.reason, edited.ci.state, edited.uncommitted]).toEqual(['tree-changed', 'tree-changed', 'pass', 1])
  for (const code of [null, { passed: 'false' }, { ...passed, owed: true }, { ...passed, verdict: 'fail' }]) expect(snap({ gate: reading(pass, code) }).gates.code_review).toBe('unknown')
})

test('band and snapshot: an idle foreground shows what has no observed end; an observed end clears it', () => {
  const line = (state: unknown) => bandText({ task: null, state, now: 2000, health: 'ok', gate: null, contextAt: 0 })
  let state = reduce(initialState(0), { type: 'background.inflight', ids: ['secret-id'], at: 1000 })
  expect(line(state)).toMatch(/idle 2s · 1 background unverified · /)
  expect(line(state)).not.toMatch(/no attention needed|running|done/)
  const s = snap({ state })
  expect(s.background).toEqual({ unverified: 1, conflicting: 0, oldest_seen_s: 1 })
  expect(JSON.stringify(s)).not.toMatch(/secret-id/)
  // Absent from a later list is still not an end; a busy foreground keeps the band as it was.
  state = reduce(state, { type: 'background.inflight', ids: [], at: 1200 })
  expect(line(state)).toMatch(/1 background unverified/)
  expect(line(reduce(state, { type: 'turn.start', turnId: 't', at: 1300 }))).not.toMatch(/background/)
  state = reduce(state, { type: 'background.terminal', id: 'secret-id', status: 'completed', at: 1400 })
  expect(line(state)).toMatch(/no attention needed/)
  expect(snap({ state }).background.unverified).toBe(0)
})
