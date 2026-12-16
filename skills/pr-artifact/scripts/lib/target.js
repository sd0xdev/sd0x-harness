'use strict';

// PR target resolution. Only a bare PR number (with an explicit or checkout-derived repo) or an
// https://github.com/<owner>/<repo>/pull/<n> URL is accepted. Anything else — another host, a
// credentialed URL, a port, a query that changes meaning, a lookalike domain — is refused before
// any request is made.

const { ArtifactError } = require('./common');

const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO = /^[A-Za-z0-9._-]{1,100}$/;

function parseRepo(s) {
  const parts = String(s || '').split('/');
  if (parts.length !== 2 || !OWNER.test(parts[0]) || !REPO.test(parts[1]) || parts[1] === '.' || parts[1] === '..') {
    throw new ArtifactError('bad-repo', `invalid repository "${String(s).slice(0, 80)}" — expected owner/repo`);
  }
  return { owner: parts[0], repo: parts[1] };
}

function parsePrUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { throw new ArtifactError('untrusted-pr-url', 'not a URL'); }
  if (u.protocol !== 'https:') throw new ArtifactError('untrusted-pr-url', 'PR URL must use https');
  if (u.username || u.password || u.port) throw new ArtifactError('untrusted-pr-url', 'PR URL must not carry credentials or a port');
  if (u.hostname.toLowerCase() !== 'github.com') {
    throw new ArtifactError('unsupported-host', `host "${u.hostname}" is not github.com — PR artifacts are a github.com public preview; other hosts are not supported`);
  }
  if (u.search) throw new ArtifactError('untrusted-pr-url', 'PR URL must not carry a query string');
  const m = u.pathname.match(/^\/([^/]+)\/([^/]+)\/pull\/(\d{1,9})(?:\/(?:files|commits|checks|artifacts(?:\/\d{1,9})?))?\/?$/);
  if (!m) throw new ArtifactError('untrusted-pr-url', 'expected https://github.com/<owner>/<repo>/pull/<number>');
  const { owner, repo } = parseRepo(`${m[1]}/${m[2]}`);
  return { owner, repo, number: Number(m[3]) };
}

// resolveRepo: async () => "owner/repo" from the checkout (gh repo view); only called for a bare number.
async function resolveTarget(ref, { repo, resolveRepo } = {}) {
  const s = String(ref ?? '').trim();
  if (!s) throw new ArtifactError('no-pr', 'a PR number or https://github.com/<owner>/<repo>/pull/<n> URL is required');
  if (/^#?\d{1,9}$/.test(s)) {
    const number = Number(s.replace('#', ''));
    if (number < 1) throw new ArtifactError('no-pr', 'PR number must be positive');
    let r = repo;
    if (!r && resolveRepo) r = await resolveRepo();
    if (!r) throw new ArtifactError('no-repo', 'a bare PR number needs --repo owner/repo or a checkout whose repository is on github.com (GH_REPO / GH_HOST are not used)');
    return { ...parseRepo(r), number };
  }
  const t = parsePrUrl(s);
  if (repo) {
    const r = parseRepo(repo);
    if (r.owner.toLowerCase() !== t.owner.toLowerCase() || r.repo.toLowerCase() !== t.repo.toLowerCase()) {
      throw new ArtifactError('repo-mismatch', `--repo ${repo} does not match the URL's repository ${t.owner}/${t.repo}`);
    }
  }
  return t;
}

const slug = (t) => `${t.owner}/${t.repo}#${t.number}`;
const prUrl = (t) => `https://github.com/${t.owner}/${t.repo}/pull/${t.number}`;
const artifactUrl = (t, number) => `${prUrl(t)}/artifacts/${number}`;

module.exports = { parseRepo, parsePrUrl, resolveTarget, slug, prUrl, artifactUrl };
