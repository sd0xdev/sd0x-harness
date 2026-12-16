#!/usr/bin/env node
'use strict';

// Fake `gh` for pr-artifact tests: a tiny stateful stand-in for the GitHub REST endpoints the
// provider calls. It never touches the network. State and the call log live in files named by
// FAKE_GH_STATE and FAKE_GH_LOG. `faults` in the state inject failures per method+route.

const fs = require('fs');

const stateFile = process.env.FAKE_GH_STATE;
const logFile = process.env.FAKE_GH_LOG;
const argv = process.argv.slice(2);
const st = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const save = () => fs.writeFileSync(stateFile, JSON.stringify(st, null, 2));
let stdin = '';
try { stdin = fs.readFileSync(0, 'utf8'); } catch { stdin = ''; }
fs.appendFileSync(logFile, `${JSON.stringify({ argv, stdin: stdin ? JSON.parse(stdin) : null, env: { GH_HOST: process.env.GH_HOST || null, GH_REPO: process.env.GH_REPO || null } })}\n`);

// Throw to stop routing; the top-level handler writes and exits only after stdout drained (a
// plain process.exit() would cut a large pipe write short).
class Done { constructor(out, code) { this.out = out; this.code = code; } }
function respond(status, body, headers = {}) {
  const h = Object.entries({ 'Content-Type': 'application/json', ...headers }).map(([k, v]) => `${k}: ${v}`).join('\r\n');
  throw new Done(`HTTP/2.0 ${status} ${status < 300 ? 'OK' : 'Error'}\r\n${h}\r\n\r\n${typeof body === 'string' ? body : JSON.stringify(body)}`, status < 300 ? 0 : 1);
}
function finish(out, code) { process.stdout.write(out, () => process.exit(code)); }

try {
  if (argv[0] === 'extension' && argv[1] === 'list') { throw new Done(st.extensions || '', 0); }
  // Like real gh: GH_REPO overrides the checkout's repository for repo-scoped commands.
  if (argv[0] === 'repo' && argv[1] === 'view') { const r = process.env.GH_REPO || st.checkout_repo; const host = process.env.GH_HOST || st.checkout_host || 'github.com'; throw new Done(r ? `${r} https://${host}/${r}\n` : '\n', r ? 0 : 1); }
  if (argv[0] !== 'api') { process.stderr.write('fake gh: unsupported\n'); throw new Done('', 2); }

  const method = argv[argv.indexOf('-X') + 1];
  const path = argv.find((a, i) => i > 0 && !a.startsWith('-') && argv[i - 1] !== '-X' && argv[i - 1] !== '-H' && argv[i - 1] !== '--input' && a !== 'api');
  const route = path.split('?')[0];
  const fault = (st.faults || []).find((f) => f.method === method && new RegExp(f.route).test(route) && !(f.used && f.once));
  const art = (n) => ({ id: 7000 + n.number, number: n.number, name: n.name, type: n.type, body: n.body, commit_oid: n.commit_oid, creator: { login: n.creator }, updated_by_actor: { login: n.updated_by || n.creator }, created_at: '2026-12-16T00:00:00Z', updated_at: '2026-12-16T00:00:00Z' });

  if (fault && fault.kind !== 'after') {
    fault.used = true; save();
    if (fault.kind === 'silent') { process.stderr.write('error connecting to api.github.com\n'); throw new Done('', 1); }
    respond(fault.status, fault.body || { message: fault.message || 'fault' }, fault.headers || {});
  }

  let m;
  if (method === 'GET' && route === 'user') respond(st.user ? 200 : 403, st.user ? { login: st.user } : { message: 'Resource not accessible by integration' });
  if (method === 'GET' && (m = route.match(/^repos\/([^/]+)\/([^/]+)$/))) respond(200, { full_name: `${m[1]}/${m[2]}`, private: st.visibility !== 'public', ...(st.no_visibility ? {} : { visibility: st.visibility || 'public' }), default_branch: 'main' });
  if (method === 'GET' && (m = route.match(/^repos\/[^/]+\/[^/]+\/pulls\/(\d+)$/))) {
    const pr = st.pr;
    respond(200, { number: Number(m[1]), state: pr.state || 'open', merged: false, draft: true, html_url: 'x', head: { sha: pr.head, ref: 'feat/x', repo: { full_name: pr.head_repo || st.repo } }, base: { sha: pr.base, ref: 'main', repo: { full_name: st.repo } }, user: { login: st.user } });
  }
  if (method === 'GET' && /\/pulls\/\d+\/files$/.test(route)) respond(200, (st.files || []).map((f) => ({ filename: f, status: 'modified' })));
  if (method === 'GET' && /\/pulls\/\d+\/artifacts$/.test(route)) {
    const page = Number((path.match(/[?&]page=(\d+)/) || [])[1] || 1);
    // Like the real API: without commit_oid=all only artifacts bound to the current head are listed.
    const all = /[?&]commit_oid=all\b/.test(path);
    const items = (st.artifacts || []).filter((n) => all || n.commit_oid === st.pr.head).map(art);
    const headers = {};
    if (/[?&]per_page=1\b/.test(path) && !st.endless_pages && !st.second_page) {
      // One artifact per page, like the real API at per_page=1.
      if (page < items.length) headers.Link = `<https://api.github.com/repositories/1/pulls/1/artifacts?per_page=1&page=${page + 1}&commit_oid=all>; rel="next"`;
      respond(200, items.slice(page - 1, page), headers);
    }
    if (st.next_link) { headers.Link = `<${st.next_link}>; rel="next"`; respond(200, items, headers); }
    if (st.endless_pages) headers.Link = `<https://api.github.com/repositories/1/pulls/1/artifacts?per_page=10&page=${page + 1}>; rel="next"`;
    else if (page === 1 && st.second_page) headers.Link = '<https://api.github.com/repositories/1/pulls/1/artifacts?per_page=10&page=2>; rel="next"';
    respond(200, page === 1 ? items : (st.second_page || []).map(art), headers);
  }
  if (method === 'GET' && (m = route.match(/\/pulls\/\d+\/artifacts\/(\d+)$/))) {
    const a = [...(st.artifacts || []), ...(st.second_page || [])].find((x) => x.number === Number(m[1]));
    if (!a) respond(404, { message: 'Not Found' });
    // Every version rides along on the real endpoint; `oversize_single` makes that exceed the budget.
    respond(200, { artifact: art(a), versions: st.oversize_single ? [{ body: 'v'.repeat(2.2 * 1024 * 1024) }] : [], has_next_page: false });
  }
  if (method === 'PUT' && (m = route.match(/\/pulls\/\d+\/artifacts\/(.+)$/))) {
    const name = decodeURIComponent(m[1]);
    const p = JSON.parse(stdin);
    if (st.store_altered) p.body += '\naltered on the server'; // GitHub's copy will differ from what was sent
    st.artifacts = st.artifacts || [];
    let a = st.artifacts.find((x) => x.name === name && x.creator === st.user);
    let status = 200;
    if (a) Object.assign(a, { body: p.body, commit_oid: p.commit_oid, updated_by: st.user });
    else { a = { number: st.artifacts.reduce((x, y) => Math.max(x, y.number), 0) + 1, name, type: p.type, body: p.body, commit_oid: p.commit_oid, creator: st.user }; st.artifacts.push(a); status = 201; }
    save();
    const after = (st.faults || []).find((f) => f.method === 'PUT' && f.kind === 'after');
    if (after && after.oversize) respond(status, { ...art(a), padding: 'x'.repeat(after.oversize) }); // saved, but the answer is huge
    if (after) { process.stderr.write('error: stream closed\n'); throw new Done('', 1); }
    respond(status, art(a));
  }
  respond(404, { message: `fake gh: no route ${method} ${route}` });
} catch (e) {
  if (!(e instanceof Done)) throw e;
  finish(e.out, e.code);
}
