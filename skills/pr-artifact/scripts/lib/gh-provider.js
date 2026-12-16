'use strict';

// GitHub provider over the user's existing `gh` CLI (no new dependency). Every call is argv-only
// (spawn without a shell), so no PR-derived value ever reaches shell syntax. Bodies travel as JSON
// on stdin. Responses are byte-capped: an overflow is reported, never silently truncated into a
// "complete" answer.
//
// The provider exposes `put` only when constructed with { write: true }: preview/list/read build a
// read-only provider, so a code path that tries to write from them fails instead of writing.

const { spawn } = require('child_process');
const { API_VERSION, ArtifactError, LIMITS } = require('./common');

const SAFE_ENV_DROP = ['GH_DEBUG', 'DEBUG', 'GH_PAGER', 'PAGER'];

function ghEnv(drop = []) {
  const env = { ...process.env, GH_PROMPT_DISABLED: '1', NO_COLOR: '1', GH_NO_UPDATE_NOTIFIER: '1', CLICOLOR: '0' };
  for (const k of [...SAFE_ENV_DROP, ...drop]) delete env[k];
  return env;
}

function runGh(args, { input, timeoutMs = 60000, maxBytes = LIMITS.READ_MAX_BYTES, bin = 'gh', dropEnv = [] } = {}) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(bin, args, { env: ghEnv(dropEnv), stdio: ['pipe', 'pipe', 'pipe'], shell: false });
    } catch (e) {
      resolve({ code: null, stdout: '', stderr: String(e && e.code), spawnError: true });
      return;
    }
    const out = [];
    let size = 0;
    let overflow = false;
    let err = '';
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, timeoutMs);
    child.stdout.on('data', (b) => {
      size += b.length;
      if (size > maxBytes + 64 * 1024) { overflow = true; child.kill('SIGKILL'); return; }
      out.push(b);
    });
    child.stderr.on('data', (b) => { if (err.length < 8192) err += b.toString('utf8'); });
    // gh exiting before it read all of stdin (EPIPE) must not crash the process: the close handler
    // still settles the result, and an unreadable answer to a write goes to readback.
    child.stdin.on('error', () => {});
    child.on('error', (e) => { clearTimeout(timer); resolve({ code: null, stdout: '', stderr: String(e && e.code), spawnError: true }); });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout: Buffer.concat(out).toString('utf8'), stderr: err, overflow, timedOut });
    });
    if (input !== undefined) child.stdin.end(input); else child.stdin.end();
  });
}

// `gh api -i` prints the status line and headers, a blank line, then the body — also on HTTP errors.
function parseIncluded(stdout) {
  const m = stdout.match(/^HTTP\/[\d.]+ (\d{3})[^\n]*\r?\n([\s\S]*?)\r?\n\r?\n([\s\S]*)$/);
  if (!m) return null;
  const headers = {};
  for (const line of m[2].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) headers[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
  }
  return { status: Number(m[1]), headers, body: m[3] };
}

function apiMessage(body) {
  try { const j = JSON.parse(body); return String(j.message || '').slice(0, 200); } catch { return ''; }
}

// Map an HTTP failure to a stable code. `write` marks calls whose outcome is unknown on a lost
// response or server error: callers must read back before deciding anything.
function classifyHttp(status, headers, body, { write = false } = {}) {
  const msg = apiMessage(body);
  if (status === 429 || (status === 403 && (headers['x-ratelimit-remaining'] === '0' || /rate limit/i.test(msg)))) {
    const ra = Number(headers['retry-after']);
    const reset = Number(headers['x-ratelimit-reset']);
    return new ArtifactError('rate-limited', `GitHub rate limit (${status})`, { status, retry_after: Number.isFinite(ra) ? ra : undefined, reset_at: Number.isFinite(reset) ? new Date(reset * 1000).toISOString() : undefined });
  }
  if (status === 401) return new ArtifactError('auth', 'GitHub CLI is not authenticated for this host (401)', { status });
  if (status === 403) return new ArtifactError('permission', `forbidden (403)${msg ? `: ${msg}` : ''}`, { status });
  if (status === 404) return new ArtifactError('not-found', `not found (404) — the PR does not exist, you cannot read it, or PR artifacts are unavailable for it${msg ? `: ${msg}` : ''}`, { status });
  if (status === 409) return new ArtifactError('conflict', `conflict (409)${msg ? `: ${msg}` : ''}`, { status });
  if (status === 422) return new ArtifactError('rejected', `rejected (422)${msg ? `: ${msg}` : ''}`, { status });
  if (status >= 500) return new ArtifactError(write ? 'outcome-unknown' : 'server', `GitHub server error (${status})`, { status });
  return new ArtifactError('http', `unexpected HTTP ${status}${msg ? `: ${msg}` : ''}`, { status });
}

function nextLink(headers) {
  const link = headers.link || '';
  const m = link.match(/<([^>]+)>;\s*rel="next"/);
  return m ? m[1] : null;
}

// The next page's API path, or null on the last page; a next link off api.github.com is refused.
function nextPagePath(headers) {
  const next = nextLink(headers);
  if (next && !/^https:\/\/api\.github\.com\//.test(next)) throw new ArtifactError('bad-link', 'pagination link left api.github.com');
  return next ? next.replace(/^https:\/\/api\.github\.com\//, '') : null;
}

function createGhProvider({ write = false, bin = 'gh', timeoutMs = 60000 } = {}) {
  const H = ['-H', 'Accept: application/vnd.github+json', '-H', `X-GitHub-Api-Version: ${API_VERSION}`];
  const calls = [];

  // Every API call is pinned to github.com — the only host this skill supports — and GH_HOST /
  // GH_REPO are removed from its environment, so no override can move a read or a write elsewhere.
  async function api(method, path, { input, maxBytes, isWrite = false } = {}) {
    const args = ['api', '-i', '-X', method, ...H, path, '--hostname', 'github.com'];
    if (input !== undefined) args.push('--input', '-');
    calls.push({ method, path });
    const r = await runGh(args, { input, maxBytes, timeoutMs, bin, dropEnv: ['GH_HOST', 'GH_REPO'] });
    if (r.spawnError) throw new ArtifactError('gh-missing', 'GitHub CLI (gh) could not be started');
    if (r.overflow) {
      // A write whose answer was too large to read may still have been saved: readback decides.
      if (isWrite) throw new ArtifactError('outcome-unknown', 'the write response exceeded the byte budget (the write may or may not have happened)');
      throw new ArtifactError('too-large', `response for ${method} ${path.split('?')[0]} exceeded the byte budget`);
    }
    if (r.timedOut) throw new ArtifactError(isWrite ? 'outcome-unknown' : 'timeout', `gh timed out after ${timeoutMs} ms`);
    const p = parseIncluded(r.stdout);
    if (!p) {
      if (isWrite) throw new ArtifactError('outcome-unknown', 'no readable response from gh (the write may or may not have happened)');
      if (/auth login|not logged/i.test(r.stderr)) throw new ArtifactError('auth', 'GitHub CLI is not authenticated');
      throw new ArtifactError('transport', 'no readable response from gh');
    }
    if (p.status >= 300) throw classifyHttp(p.status, p.headers, p.body, { write: isWrite });
    let json;
    try { json = p.body.trim() ? JSON.parse(p.body) : null; } catch {
      throw new ArtifactError(isWrite ? 'outcome-unknown' : 'bad-json', 'unparseable JSON from GitHub');
    }
    return { status: p.status, headers: p.headers, json, bytes: Buffer.byteLength(p.body) };
  }

  const repoPath = (t) => `repos/${encodeURIComponent(t.owner)}/${encodeURIComponent(t.repo)}`;

  const provider = {
    kind: 'github',
    calls,
    // The checkout's own repository (its git remotes), never an environment override — GH_REPO /
    // GH_HOST can point anywhere — and only when it lives on github.com.
    //   Every caller uses this form: a bare PR number and the policy check both mean "this checkout",
    //   and the API calls are pinned to github.com, so any other answer would pick a different repo.
    async resolveRepo() {
      const r = await runGh(['repo', 'view', '--json', 'nameWithOwner,url', '--jq', '.nameWithOwner + " " + .url'], { bin, timeoutMs, dropEnv: ['GH_REPO', 'GH_HOST'] });
      if (r.code !== 0) return null;
      const [name, url] = r.stdout.trim().split(/\s+/);
      return /^https:\/\/github\.com\//.test(url || '') ? name || null : null;
    },
    async whoami() {
      try { return (await api('GET', 'user', { maxBytes: 256 * 1024 })).json.login || null; } catch (e) {
        if (['permission', 'not-found', 'auth'].includes(e.code)) return null;
        throw e;
      }
    },
    async getRepo(t) {
      const j = (await api('GET', repoPath(t), { maxBytes: 1024 * 1024 })).json;
      // The audience is only what GitHub states: no `visibility` field means unknown (never inferred
      // from `private`, which cannot tell an enterprise-internal repository from a private one).
      const vis = ['public', 'private', 'internal'].includes(j.visibility) ? j.visibility : null;
      return { full_name: j.full_name, visibility: vis, private: !!j.private, default_branch: j.default_branch };
    },
    async getPr(t) {
      const j = (await api('GET', `${repoPath(t)}/pulls/${t.number}`, { maxBytes: 2 * 1024 * 1024 })).json;
      return {
        number: j.number, state: j.state, merged: !!j.merged, draft: !!j.draft, html_url: j.html_url,
        head: j.head && j.head.sha, base: j.base && j.base.sha, head_ref: j.head && j.head.ref, base_ref: j.base && j.base.ref,
        head_repo: j.head && j.head.repo ? j.head.repo.full_name : null, base_repo: j.base && j.base.repo ? j.base.repo.full_name : null,
        author: j.user && j.user.login,
      };
    },
    // Bounded pagination. Bodies are dropped here — list never exposes content.
    async listArtifacts(t, { perPage = LIMITS.LIST_PER_PAGE, maxPages = LIMITS.LIST_MAX_PAGES, maxBytes = LIMITS.LIST_MAX_BYTES } = {}) {
      const items = [];
      // commit_oid=all: the API lists only artifacts bound to the current head by default, and an
      // artifact of ours bound to an earlier head must still be seen (hand-edit and owner checks).
      let path = `${repoPath(t)}/pulls/${t.number}/artifacts?per_page=${perPage}&page=1&commit_oid=all`;
      let pages = 0; let bytes = 0; let truncated = false;
      while (path) {
        if (pages >= maxPages) { truncated = true; break; }
        const left = maxBytes - bytes;
        if (left <= 0) return provider.listArtifactsOneByOne(t);
        let r;
        try { r = await api('GET', path, { maxBytes: left }); } catch (e) {
          // A page too large for the budget (one large visual diff is enough): list again one
          // artifact per page, each page allowed the largest supported artifact.
          if (e.code === 'too-large') return provider.listArtifactsOneByOne(t);
          throw e;
        }
        pages += 1; bytes += r.bytes;
        if (!Array.isArray(r.json)) throw new ArtifactError('bad-json', 'artifact list was not an array');
        for (const a of r.json) items.push(stripItem(a));
        path = nextPagePath(r.headers);
      }
      return { items, truncated, pages };
    },
    async listArtifactsOneByOne(t, { maxItems = LIMITS.LIST_PER_PAGE * LIMITS.LIST_MAX_PAGES, maxBytes = LIMITS.LIST_FALLBACK_MAX_BYTES } = {}) {
      const items = [];
      let path = `${repoPath(t)}/pulls/${t.number}/artifacts?per_page=1&page=1&commit_oid=all`;
      let bytes = 0; let truncated = false; let pages = 0;
      while (path) {
        if (pages >= maxItems || bytes >= maxBytes) { truncated = true; break; }
        let r;
        try { r = await api('GET', path, { maxBytes: Math.min(LIMITS.WRITE_RESPONSE_MAX, maxBytes - bytes) }); } catch (e) {
          if (e.code === 'too-large') { truncated = true; break; }
          throw e;
        }
        pages += 1; bytes += r.bytes;
        if (!Array.isArray(r.json)) throw new ArtifactError('bad-json', 'artifact list was not an array');
        for (const a of r.json) items.push(stripItem(a));
        path = nextPagePath(r.headers);
      }
      return { items, truncated, pages, one_by_one: true };
    },
    async getArtifact(t, number, { maxBytes = LIMITS.READ_MAX_BYTES } = {}) {
      let j;
      try {
        j = (await api('GET', `${repoPath(t)}/pulls/${t.number}/artifacts/${Number(number)}`, { maxBytes })).json;
      } catch (e) {
        if (e.code !== 'too-large') throw e;
        // The single GET carries every version. Fall back to the current version from the list,
        // one artifact per page, under the same kind of byte cap.
        return provider.getArtifactFromList(t, number, { maxBytes: LIMITS.WRITE_RESPONSE_MAX });
      }
      const a = j && j.artifact ? j.artifact : j;
      return a ? withBody(a) : null;
    },
    async getArtifactFromList(t, number, { maxBytes }) {
      let path = `${repoPath(t)}/pulls/${t.number}/artifacts?per_page=1&page=1&commit_oid=all`;
      let bytes = 0; let pages = 0;
      while (path && pages < 100) {
        const r = await api('GET', path, { maxBytes: Math.max(0, maxBytes - bytes) });
        bytes += r.bytes; pages += 1;
        const hit = (Array.isArray(r.json) ? r.json : []).find((a) => a.number === Number(number));
        if (hit) return { ...withBody(hit), via: 'list' };
        path = nextPagePath(r.headers);
      }
      throw new ArtifactError('not-found', `artifact ${Number(number)} not found within the read budget`);
    },
    async listPrFiles(t, { maxPages = LIMITS.FILES_MAX_PAGES } = {}) {
      const files = []; let page = 1; let truncated = false;
      for (;;) {
        if (page > maxPages) { truncated = true; break; }
        const r = await api('GET', `${repoPath(t)}/pulls/${t.number}/files?per_page=100&page=${page}`, { maxBytes: 4 * 1024 * 1024 });
        for (const f of r.json || []) files.push({ filename: f.filename, status: f.status, previous_filename: f.previous_filename });
        if (!nextLink(r.headers)) break;
        page += 1;
      }
      return { files, truncated };
    },
  };
  if (write) {
    provider.put = async (t, name, payload) => {
      const r = await api('PUT', `${repoPath(t)}/pulls/${t.number}/artifacts/${encodeURIComponent(name)}`, { input: JSON.stringify(payload), maxBytes: LIMITS.WRITE_RESPONSE_MAX, isWrite: true });
      const a = r.json && r.json.artifact ? r.json.artifact : r.json;
      return { status: r.status, artifact: a ? withBody(a) : null };
    };
  }
  return provider;
}

function stripItem(a) {
  return {
    id: a.id, number: a.number, name: a.name, type: a.type, commit_oid: a.commit_oid || null,
    creator: a.creator ? a.creator.login : null, updated_by: a.updated_by_actor ? a.updated_by_actor.login : null,
    created_at: a.created_at || null, updated_at: a.updated_at || null,
  };
}

function withBody(a) {
  return { ...stripItem(a), body: typeof a.body === 'string' ? a.body : null };
}

module.exports = { createGhProvider, runGh, parseIncluded, classifyHttp, nextLink, stripItem, ghEnv };
