'use strict';

// Outbound content control. Two layers:
//   cleanText()  — applied to every free-text field a caller supplies, BEFORE rendering: strips
//                  control/ANSI bytes, replaces local paths and e-mail addresses, caps length.
//   scanOutbound() — applied to the FINAL body immediately before a preview is shown and again
//                  before a write. Any finding blocks the write; nothing is "redacted and sent".
// Findings carry a rule and a line number, never the matched text (rules/security.md). A scanner
// that throws is a block, not a pass.

const path = require('path');
const fs = require('fs');
const { ArtifactError, LIMITS } = require('./common');

function loadSecretRules() {
  // Plugin root: walk up to the directory holding scripts/lib/secret-scan.js.
  let d = __dirname;
  while (d !== path.dirname(d)) {
    const p = path.join(d, 'scripts', 'lib', 'secret-scan.js');
    if (fs.existsSync(p)) return require(p).RULES;
    d = path.dirname(d);
  }
  throw new ArtifactError('scanner-unavailable', 'secret scanner not found — refusing to send anything');
}

const SECRET_RULES = loadSecretRules();
const EXTRA_SECRET_RULES = [
  ['npm-token', /\bnpm_[A-Za-z0-9]{36}\b/],
  ['generic-high-entropy-key', /\b(?:key|secret|token)[A-Za-z0-9_-]{0,20}["']?\s*[:=]\s*["']?[A-Za-z0-9+/_-]{32,}/i],
  // Any Authorization header carrying a value — whatever the scheme (Basic, Bearer, ApiKey, AWS4-…)
  // or a bare token — is a credential.
  ['auth-header', /\b(?:proxy-)?authorization["']?\s*[:=]\s*["']?\s*(?:[A-Za-z][\w.-]*\s+\S|[A-Za-z0-9._~+/=-]{8,})/i],
  // A credential after the scheme word: base64 text that carries a digit or + / =, or — letters only,
  // unpadded — base64 that decodes to a "user:password" ("Basic configuration" does not).
  ['basic-credential', { test: (s) => [...s.matchAll(/\bbasic\s+([A-Za-z0-9+/]{4,}={0,2})(?![A-Za-z0-9+/=])/gi)].some(([, v]) => {
    if (/[0-9+/=]/.test(v)) return true;
    // RFC 7617 allows UTF-8 user-ids and passwords: any valid UTF-8 without control characters that
    // holds the ":" separator counts, not only printable ASCII.
    let decoded;
    try { decoded = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.from(v + '='.repeat((4 - (v.length % 4)) % 4), 'base64')); } catch { return false; }
    return decoded.includes(':') && !/[\u0000-\u001f\u007f]/.test(decoded);
  }) }],
  ['bearer-credential', /\bbearer\s+(?=[A-Za-z0-9._~+/-]*\d)[A-Za-z0-9._~+/-]{16,}=*/i],
  ['cookie-header', /\b(?:set-)?cookie\s*:\s*[^=\s;]+=[^\s;]+/i],
];

// Any absolute filesystem path of two or more segments (a single segment is a command such as
// /verify), a home-relative path, or a Windows drive path. URLs are not matched: their path follows
// the host, not a separator.
// Also an option argument glued to a path (-I/usr/x, --out=/srv/x) and the well-known home and temp
// prefixes wherever they appear outside a URL path.
// Segment characters: anything but whitespace, a slash and Markdown/HTML punctuation — so non-ASCII
// names (/資料/報告.txt) count as path segments too.
const SEG = String.raw`[^\s/"'\x60<>()|\[\]*]`;
const PATH_BODY = String.raw`\/(?!\/)${SEG}+\/${SEG}`;
const LOCAL_PATH = new RegExp(String.raw`(?:^|[\s"'\`(=<[,:|*_])(?:${PATH_BODY}|~\/|[A-Za-z]:\\)|(?:^|\s)-{1,2}[A-Za-z][A-Za-z0-9-]*=?${PATH_BODY}|(?<![A-Za-z0-9.~%_/-])(?:\/Users\/|\/home\/|\/root\/|\/private\/(?:tmp|var)\/|\/var\/folders\/|\/tmp\/)`);
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]/;
const CONTROL = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/;
// Not anchored to the line start: a rendered table cell puts "| " in front of whatever it carries.
const STACK = /\bat\s+(?:[\w.<>$[\] ]+\s+)?\(?(?:(?:node:|file:\/\/|\/|[A-Za-z]:\\)[^\s)]*|[\w./-]+\.(?:[cm]?js|ts|tsx|jsx|py|rb|go|java|rs|php|cs)):\d+(?::\d+)?\)?/;
const RAW_LOG = /##\[(?:group|endgroup|error|warning|notice|debug|command|section)\]|(?:^|[\s|>])::(?:error|warning|notice|debug|group|endgroup|add-mask|set-output|set-env|stop-commands)(?:\s|::)|\b\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z[ \t]+(?![|·\s])\S/i;
// ^ a timestamp followed by text on the same line is a log line, wherever it sits; a timestamp that
//   is a value on its own (a table cell, the end of a line, "· time ·") is not.
const EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
const URL_RE = /\b(?:https?|ftp|file|ssh|git):\/\/[^\s<>()"'`\]]+/gi;
const PRIVATE_HOST = /^(?:localhost$|127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|169\.254\.|0\.0\.0\.0$|\[?(?:::1|f[cd][0-9a-f]{2}:|fe80:)|.*\.(?:local|internal|corp|lan|intranet|home|localhost)$)/i;

// Links allowed in an outbound body: on github.com, THIS pull request (and its pages), this
// repository's Actions runs, and commits / blobs / trees pinned to a full commit id; plus GitHub's
// own docs. Everything else — another PR or issue, another repo, a private host, a credentialed URL,
// an arbitrary site — is a finding.
const REPO_PATH_OK = [/^actions\/runs\/\d+(?:\/(?:job|attempts)\/\d+)?\/?$/, /^commit\/[0-9a-f]{40}(?:[0-9a-f]{24})?\/?$/, /^(?:blob|tree)\/[0-9a-f]{40}(?:[0-9a-f]{24})?(?:\/.*)?$/];
function linkAllowed(raw, { owner, repo, number }) {
  let u;
  try { u = new URL(raw.replace(/[.,;:!?]+$/, '')); } catch { return 'bad-link'; }
  if (u.username || u.password) return 'url-credentials';
  if (PRIVATE_HOST.test(u.hostname)) return 'private-link';
  if (u.protocol !== 'https:') return 'non-https-link';
  if (u.hostname === 'docs.github.com') return null;
  if (u.hostname === 'github.com' && owner && repo) {
    const p = u.pathname.split('/');
    if (p[1] && p[2] && p[1].toLowerCase() === owner.toLowerCase() && p[2].toLowerCase() === repo.toLowerCase()) {
      const rest = p.slice(3).join('/');
      const pr = rest.match(/^pull\/(\d+)(?:\/.*)?$/);
      if (pr) return number === undefined || Number(pr[1]) === Number(number) ? null : 'other-pr-link';
      return REPO_PATH_OK.some((re) => re.test(rest)) ? null : 'repo-link-outside-pr';
    }
  }
  return 'foreign-link';
}

// Markdown and HTML link destinations that are not absolute http(s) URLs: protocol-relative
// (//host/…) is checked as https; a fragment and an attachment placeholder are fine; an embedded
// image data URI is fine in HTML; anything else (relative, root-relative, other schemes) is a finding.
const ATTACH_PLACEHOLDER = /^\.\/a\d+\.(?:png|gif|webp|jpeg|mp4|mov|webm)$/;
function destinationFinding(d, ctx) {
  if (!d || /^https?:/i.test(d)) return null; // absolute URLs are checked by URL_RE
  if (d.startsWith('//')) return linkAllowed(`https:${d}`, ctx) || null;
  if (d.startsWith('#') || ATTACH_PLACEHOLDER.test(d)) return null;
  if (ctx.type === 'embedded_html' && d === 'data:image') return null;
  return /^[a-z][a-z0-9+.-]*:/i.test(d) ? 'non-https-link' : 'relative-link';
}
const MD_DEST = /\]\(\s*<?([^)\s>]*)/g;
const MD_REF_DEF = /^\s{0,3}\[[^\]]+\]:\s*<?([^\s>]+)/g; // reference-style link definition
const HTML_DEST = /\b(?:href|src|action|poster|xlink:href)\s*=\s*["']?([^"'\s>]*)/gi;
const BARE_PROTO_REL = /(?:^|[\s<"'=|])(\/\/[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+[^\s<>()"'`\]]*)/g;

function cleanText(v, { max = LIMITS.TEXT_FIELD_MAX } = {}) {
  if (v === undefined || v === null) return '';
  let s = String(v);
  s = s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '');
  s = s.replace(new RegExp(String.raw`(^|[\s"'\x60(=<[,:|*_])((?:${PATH_BODY}|~\/)[^\s"'\x60)\]]*)`, 'g'), '$1<local-path>');
  s = s.replace(new RegExp(String.raw`((?:^|\s)-{1,2}[A-Za-z][A-Za-z0-9-]*=?)(${PATH_BODY}[^\s"'\x60)\]]*)`, 'g'), '$1<local-path>');
  s = s.replace(/(?<![A-Za-z0-9.~%_/-])(?:\/Users\/|\/home\/|\/root\/|\/private\/(?:tmp|var)\/|\/var\/folders\/|\/tmp\/)[^\s"'`)\]]*/g, '<local-path>');
  s = s.replace(/[A-Za-z]:\\[^\s"'`)\]]*/g, '<local-path>');
  s = s.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '<email>');
  s = s.replace(/\r\n?/g, '\n');
  if (s.length > max) s = `${s.slice(0, max - 1)}…`;
  return s;
}

// One-line variant for table cells: no newlines, pipes escaped, no HTML.
function cell(v, opts) {
  return cleanText(v, opts).replace(/\n+/g, ' ').replace(/\|/g, '\\|').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const HTML_FORBIDDEN = [
  ['html-script', /<\s*script\b/i],
  ['html-event-handler', /<[^>]*\son[a-z]+\s*=/i],
  ['html-javascript-url', /(?:(?:href|src|action|formaction)\s*=\s*["']?|\]\()\s*(?:javascript|vbscript|data:text\/html)\s*:?/i],
  ['html-active-element', /<\s*(?:iframe|object|embed|form|input|button|base|link|frame|frameset|portal|applet|svg|math)\b/i],
  ['html-meta-refresh', /<\s*meta\b[^>]*http-equiv\s*=\s*(?!["']?content-security-policy["'\s>])/i],
  ['html-remote-resource', /\b(?:src|href|action|poster|srcset|xlink:href)\s*=\s*["']?\s*(?:https?:|\/\/)/i],
  ['html-css-remote', /(?:url\(\s*["']?\s*(?:https?:|\/\/)|@import)/i],
];

function scanOutbound(body, { owner, repo, number, type = 'generic' } = {}) {
  const ctx = { owner, repo, number, type };
  const findings = [];
  try {
    const text = String(body ?? '');
    const max = type === 'embedded_html' ? LIMITS.HTML_MAX : LIMITS.BODY_MAX;
    if (Buffer.byteLength(text) > max) findings.push({ rule: 'too-large', line: 0 });
    if (!text.trim()) findings.push({ rule: 'empty', line: 0 });
    const lines = text.split('\n');
    lines.forEach((line, i) => {
      const n = i + 1;
      // Data URIs (embedded images) are not scanned as text: long base64 runs trip key heuristics.
      const scanLine = line.replace(/data:image\/(?:png|gif|webp|jpeg);base64,[A-Za-z0-9+/=]+/g, 'data:image');
      // Rendering escapes &, < and >: the text-shaped rules also see the decoded line, so an escaped
      // stack frame or credential reads as what it is.
      const decoded = scanLine.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
      const variants = decoded === scanLine ? [scanLine] : [scanLine, decoded];
      const hit = (re) => variants.some((v) => re.test(v));
      for (const [rule, re] of [...SECRET_RULES, ...EXTRA_SECRET_RULES]) if (hit(re)) findings.push({ rule, line: n });
      if (hit(LOCAL_PATH)) findings.push({ rule: 'local-path', line: n });
      if (ANSI.test(scanLine) || CONTROL.test(scanLine.replace(/\t/g, ''))) findings.push({ rule: 'control-bytes', line: n });
      if (hit(STACK)) findings.push({ rule: 'stack-trace', line: n });
      if (hit(RAW_LOG)) findings.push({ rule: 'raw-log', line: n });
      if (EMAIL.test(scanLine)) findings.push({ rule: 'email', line: n });
      for (const m of scanLine.match(URL_RE) || []) {
        const why = linkAllowed(m, ctx);
        if (why) findings.push({ rule: why, line: n });
      }
      for (const re of [MD_DEST, MD_REF_DEF, HTML_DEST, BARE_PROTO_REL]) {
        for (const m of scanLine.matchAll(re)) {
          const why = destinationFinding(m[1], ctx);
          if (why) findings.push({ rule: why, line: n });
        }
      }
      if (type === 'generic') {
        for (const [rule, re] of HTML_FORBIDDEN.slice(0, 4)) if (re.test(scanLine)) findings.push({ rule, line: n });
      }
    });
    if (type === 'embedded_html') {
      lines.forEach((line, i) => {
        const scanLine = line.replace(/data:image\/(?:png|gif|webp|jpeg);base64,[A-Za-z0-9+/=]+/g, 'data:image');
        for (const [rule, re] of HTML_FORBIDDEN) if (re.test(scanLine)) findings.push({ rule, line: i + 1 });
      });
      if (!/<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">/.test(text)) {
        findings.push({ rule: 'html-missing-csp', line: 0 });
      }
    }
  } catch {
    return { ok: false, findings: [{ rule: 'scanner-error', line: 0 }] };
  }
  const seen = new Set();
  const uniq = findings.filter((f) => { const k = `${f.rule}:${f.line}`; if (seen.has(k)) return false; seen.add(k); return true; });
  return { ok: uniq.length === 0, findings: uniq };
}

module.exports = { cleanText, cell, scanOutbound, linkAllowed };
