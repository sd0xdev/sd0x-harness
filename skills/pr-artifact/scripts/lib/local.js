'use strict';

// Local-only helpers: project policy, the pending-evidence store (CI finished before the PR
// existed), and the optional official `gh pr-artifact` extension for Markdown attachments.
// Nothing here installs software or changes a setting.

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { ArtifactError, OID, KINDS } = require('./common');
const { runGh } = require('./gh-provider');
const { prUrl } = require('./target');

function repoRoot(cwd = process.cwd()) {
  try { return execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; }
}

// Project policy: `.claude/pr-artifact.json`, tracked with the repository.
//   { "version": 1, "publish": { "verification": "auto" } }
// "auto" lets the delivery flow publish that kind without asking, once a PR exists and the
// evidence binds to its head. Anything else, a missing file or an unreadable one, means "ask".
// Media (attachments, visual diff) is never auto. `committed` is true only when the file is tracked
// and has no uncommitted change — a local, unshared edit is not the project's policy.
function readPolicy(root = repoRoot()) {
  const empty = { source: 'none', publish: {} };
  if (!root) return empty;
  const file = path.join(root, '.claude', 'pr-artifact.json');
  let raw;
  try {
    if (fs.lstatSync(file).isSymbolicLink()) return { source: 'invalid', publish: {}, error: 'the policy file is a symlink — only a regular committed file counts' };
    raw = fs.readFileSync(file, 'utf8');
  } catch { return empty; }
  let j;
  try { j = JSON.parse(raw); } catch { return { source: 'invalid', publish: {}, error: 'invalid JSON' }; }
  if (!j || j.version !== 1 || typeof j.publish !== 'object' || !j.publish) return { source: 'invalid', publish: {}, error: 'expected { "version": 1, "publish": { … } }' };
  const publish = {};
  for (const k of ['verification', 'walkthrough', 'review']) if (j.publish[k] === 'auto') publish[k] = 'auto';
  return { source: '.claude/pr-artifact.json', publish, committed: isCommitted(root, '.claude/pr-artifact.json', raw) };
}

// Committed means: HEAD holds a regular file (not a symlink) at that path, and its bytes are exactly
// the ones read — so the policy that authorizes is the committed one, not a local edit.
function isCommitted(root, rel, raw) {
  const out = (args) => { try { return execFileSync('git', args, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
  const tree = out(['ls-tree', 'HEAD', '--', rel]);
  if (!tree || !/^100(?:644|755) blob /.test(tree.toString('utf8'))) return false;
  const blob = out(['show', `HEAD:${rel}`]);
  return blob !== null && blob.equals(Buffer.from(raw, 'utf8'));
}

function stateDir(root = repoRoot()) {
  if (process.env.SD0X_PR_ARTIFACT_STATE) return process.env.SD0X_PR_ARTIFACT_STATE;
  const real = root ? fs.realpathSync(root) : 'no-repo';
  const key = `${path.basename(real)}-${crypto.createHash('sha256').update(real).digest('hex').slice(0, 12)}`;
  return path.join(os.homedir(), '.cache', 'sd0x-dev-flow', 'pr-artifact', key);
}

function savePending(ev, root) {
  if (!OID.test(ev.head || '')) throw new ArtifactError('evidence-unbound', 'evidence needs a full head OID (--head) to be stored');
  const dir = stateDir(root);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const file = path.join(dir, `${ev.head}.json`);
  fs.writeFileSync(file, `${JSON.stringify(ev, null, 2)}\n`, { mode: 0o600 });
  return file;
}

function loadPending(head, root) {
  if (!OID.test(head || '')) return null;
  try { return JSON.parse(fs.readFileSync(path.join(stateDir(root), `${head}.json`), 'utf8')); } catch { return null; }
}

// ── Official extension (optional) ─────────────────────────────────────────
async function extensionInstalled({ bin = 'gh' } = {}) {
  const r = await runGh(['extension', 'list'], { bin, timeoutMs: 20000, maxBytes: 64 * 1024 });
  if (r.code !== 0) return false;
  return /(^|\s)github\/gh-pr-artifact(\s|$)/m.test(r.stdout);
}

// Publish a Markdown artifact with attachments through `gh pr-artifact publish`. Files are copied
// into a private temporary directory under fixed names (a1.png …) so no local path reaches the
// body, and the directory is removed whatever happens.
function createExtensionPublisher({ bin = 'gh', run = runGh } = {}) {
  return {
    async publishWithAttachments({ target, name, body, attachments, head }) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pr-artifact-'));
      try {
        fs.chmodSync(dir, 0o700);
        const bodyFile = path.join(dir, 'body.md');
        fs.writeFileSync(bodyFile, body, { mode: 0o600 });
        const args = ['pr-artifact', 'publish', prUrl(target), '--name', name, '--type', KINDS.verification.type, '--body-file', bodyFile, '--commit', head];
        attachments.forEach((a, i) => {
          const f = path.join(dir, `a${i + 1}.${a.kind}`);
          fs.writeFileSync(f, a.buf, { mode: 0o600 });
          args.push('--attach', f);
        });
        const r = await run(args, { bin, timeoutMs: 300000, maxBytes: 256 * 1024 });
        const line = (r.stdout || '').split('\n').find((l) => l.includes('\t')) || '';
        const [status, number, , , reason] = line.split('\t');
        const saved = ['created', 'updated', 'skipped'].includes(status);
        if (r.timedOut) return { saved: false, code: 'outcome-unknown', reason: 'extension timed out' };
        return {
          saved,
          number: Number(number),
          status,
          partial: saved && r.code !== 0,
          reason: (reason || (r.code !== 0 ? 'extension exited non-zero' : '')).slice(0, 200),
          code: saved ? undefined : 'outcome-unknown',
          attachments: attachments.map((a) => ({ name: a.name, sent: saved && r.code === 0 })),
        };
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    },
  };
}

module.exports = { repoRoot, readPolicy, stateDir, savePending, loadPending, extensionInstalled, createExtensionPublisher };
