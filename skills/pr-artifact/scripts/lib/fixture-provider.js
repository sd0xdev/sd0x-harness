'use strict';

// Fake provider over a local JSON fixture. Used by tests and by the offline example
// (`--provider fixture:<file>`). It models the REST semantics the engine depends on — PUT by name
// creates or updates the CALLER's artifact only, other publishers' same-name artifacts are never
// touched, the type of an existing artifact cannot change — plus injectable faults. Every report
// produced through it says `provider: fixture`; it is never evidence about GitHub.

const fs = require('fs');
const { ArtifactError } = require('./common');

function load(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {
    throw new ArtifactError('fixture', `cannot read fixture: ${e.code || 'invalid JSON'}`);
  }
}

function createFixtureProvider({ file, state: initial, write = false, persist = false } = {}) {
  const state = initial || load(file);
  state.artifacts = state.artifacts || {};
  state.faults = state.faults || {};
  const calls = [];
  let getPrCount = 0;
  let wrote = false;
  const key = (t) => `${t.owner}/${t.repo}#${t.number}`;
  const save = () => { if (persist && file) fs.writeFileSync(file, `${JSON.stringify(state, null, 2)}\n`); };
  const fault = (name) => {
    const f = state.faults[name];
    if (!f) return;
    if (typeof f === 'string' && f !== 'lost-after-write' && f !== 'server-after-write') {
      const code = { permission: 'permission', 'rate-limited': 'rate-limited', conflict: 'conflict', 'not-found': 'not-found', 'lost-before-write': 'outcome-unknown', auth: 'auth', timeout: 'timeout' }[f] || f;
      throw new ArtifactError(code, `fixture fault: ${f}`, code === 'rate-limited' ? { retry_after: 60 } : {});
    }
  };
  const pr = (t) => {
    const p = (state.prs || {})[key(t)];
    if (!p) throw new ArtifactError('not-found', 'not found (404)');
    return p;
  };
  const view = (a) => ({ id: a.id, number: a.number, name: a.name, type: a.type, commit_oid: a.commit_oid || null, creator: a.creator, updated_by: a.updated_by === undefined ? a.creator : a.updated_by /* explicit null = GitHub omitted it */, created_at: a.created_at || null, updated_at: a.updated_at || null });

  const provider = {
    kind: 'fixture',
    calls,
    async resolveRepo() { calls.push({ method: 'LOCAL', path: 'repo view' }); return state.checkout_repo || null; },
    async whoami() { calls.push({ method: 'GET', path: 'user' }); fault('whoami'); return state.user === undefined ? null : state.user; },
    async getRepo(t) {
      calls.push({ method: 'GET', path: `repos/${t.owner}/${t.repo}` });
      fault('getRepo');
      const r = (state.repos || {})[`${t.owner}/${t.repo}`] || { visibility: 'public' };
      return { full_name: `${t.owner}/${t.repo}`, visibility: r.visibility, private: r.visibility !== 'public', default_branch: r.default_branch || 'main' };
    },
    async getPr(t) {
      calls.push({ method: 'GET', path: `pulls/${t.number}` });
      fault('getPr');
      getPrCount += 1;
      const p = pr(t);
      const moveAt = state.faults.move_head_on_get_pr;
      if (moveAt && moveAt.at === getPrCount) p.head = moveAt.to;
      const moveBaseAt = state.faults.move_base_on_get_pr;
      if (moveBaseAt && moveBaseAt.at === getPrCount) p.base = moveBaseAt.to;
      return { number: t.number, state: p.state || 'open', merged: !!p.merged, draft: !!p.draft, html_url: `https://github.com/${t.owner}/${t.repo}/pull/${t.number}`, head: p.head, base: p.base, head_ref: p.head_ref || 'feature', base_ref: p.base_ref || 'main', head_repo: p.head_repo || `${t.owner}/${t.repo}`, base_repo: `${t.owner}/${t.repo}`, author: p.author || state.user };
    },
    async listArtifacts(t) {
      calls.push({ method: 'GET', path: `pulls/${t.number}/artifacts` });
      fault('list');
      const items = (state.artifacts[key(t)] || []).map(view);
      return { items, truncated: !!state.faults.list_truncated, pages: 1 };
    },
    async getArtifact(t, number) {
      calls.push({ method: 'GET', path: `pulls/${t.number}/artifacts/${number}` });
      fault('get');
      const a = (state.artifacts[key(t)] || []).find((x) => x.number === Number(number));
      if (!a) throw new ArtifactError('not-found', 'not found (404)');
      let body = a.body;
      if (state.faults.readback_body_tamper && a.creator === state.user) body = `${body}\n<!-- tampered -->`;
      const v = view(a);
      if (state.faults.readback_commit && a.creator === state.user) v.commit_oid = state.faults.readback_commit;
      if (state.faults.readback_author && a.creator === state.user) v.creator = state.faults.readback_author;
      if (state.faults.readback_number && a.creator === state.user) v.number = state.faults.readback_number;
      if (state.faults.readback_editor !== undefined && a.creator === state.user) v.updated_by = state.faults.readback_editor;
      if (state.faults.readback_upload_url && a.creator === state.user) body = body.replace(/https:\/\/github\.com\/user-attachments\/[^)\s]+/, state.faults.readback_upload_url);
      if (state.faults.get_after_write && wrote) fault('get_after_write');
      return { ...v, body };
    },
    async listPrFiles(t) {
      calls.push({ method: 'GET', path: `pulls/${t.number}/files` });
      return { files: (pr(t).files || []).map((f) => ({ filename: f })), truncated: false };
    },
  };
  if (write) {
    provider.put = async (t, name, payload) => {
      calls.push({ method: 'PUT', path: `pulls/${t.number}/artifacts/${name}`, write: true });
      const f = state.faults.put;
      if (f && f !== 'lost-after-write' && f !== 'server-after-write') fault('put');
      const list = state.artifacts[key(t)] = state.artifacts[key(t)] || [];
      const mine = list.filter((a) => a.name === name && a.creator === state.user);
      if (mine.length > 1) throw new ArtifactError('rejected', 'rejected (422): ambiguous name');
      let status; let a;
      const now = state.now || '2026-12-16T00:00:00Z';
      if (mine.length) {
        a = mine[0];
        if (a.type !== payload.type) throw new ArtifactError('rejected', 'rejected (422): type cannot change');
        Object.assign(a, { body: payload.body, commit_oid: payload.commit_oid || a.commit_oid, updated_by: state.user, updated_at: now });
        status = 200;
      } else {
        const number = list.reduce((m, x) => Math.max(m, x.number), 0) + 1;
        a = { id: 900000 + number, number, name, type: payload.type, body: payload.body, commit_oid: payload.commit_oid || null, creator: state.user, updated_by: state.user, created_at: now, updated_at: now };
        list.push(a);
        status = 201;
      }
      if (state.faults.move_head_on_put) pr(t).head = state.faults.move_head_on_put;
      wrote = true;
      save();
      if (f === 'lost-after-write') throw new ArtifactError('outcome-unknown', 'fixture fault: response lost after write');
      if (f === 'server-after-write') throw new ArtifactError('outcome-unknown', 'GitHub server error (502)');
      return { status, artifact: { ...view(a), body: a.body } };
    };
  }
  return provider;
}

module.exports = { createFixtureProvider };
