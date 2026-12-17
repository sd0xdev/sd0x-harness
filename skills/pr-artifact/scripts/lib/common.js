'use strict';

// Shared constants and small helpers for the pr-artifact data plane. Nothing here touches the
// network or the filesystem.

const crypto = require('crypto');

const API_VERSION = '2026-03-10';
const OID = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/;
// GitHub's artifact-name rule (letters, numbers, combining marks, spaces, periods, hyphens,
// underscores; starts and ends with a letter or number). We only ever publish our own fixed names.
const NAME = /^[\p{L}\p{N}](?:[\p{L}\p{N}\p{M} ._-]{0,98}[\p{L}\p{N}])?$/u;
const KINDS = {
  verification: { name: 'sd0x-verification', type: 'generic' },
  walkthrough: { name: 'sd0x-walkthrough', type: 'generic' },
  review: { name: 'sd0x-review', type: 'generic' },
  'visual-diff': { name: 'sd0x-visual-diff', type: 'embedded_html' },
};
const MARKER_PREFIX = '<!-- sd0x-pr-artifact:v1 ';

// Limits. A body above BODY_MAX is never sent; list/read budgets keep a hostile or simply large
// PR from flooding the session (the official sample PR returned ~1.08 MB in one list page).
const LIMITS = {
  BODY_MAX: 256 * 1024,
  HTML_MAX: 8 * 1024 * 1024,
  LIST_PER_PAGE: 10,
  LIST_MAX_PAGES: 10,
  LIST_MAX_BYTES: 6 * 1024 * 1024,
  READ_MAX_BYTES: 2 * 1024 * 1024,
  // When a list page overflows LIST_MAX_BYTES, the list is read again one artifact per page: each
  // page may be as large as the largest artifact, the whole pass at most this many bytes.
  LIST_FALLBACK_MAX_BYTES: 64 * 1024 * 1024,
  // A write response and its readback carry the whole body JSON-escaped: room for the largest
  // visual diff even when escaping doubles it.
  WRITE_RESPONSE_MAX: 2 * 8 * 1024 * 1024 + 1024 * 1024,
  READ_EXCERPT_CHARS: 8000,
  READ_MAX_SELECT: 3,
  FILES_MAX_PAGES: 10,
  TEXT_FIELD_MAX: 600,
  LIST_ITEMS_MAX: 40,
  GATE_NAME_MAX: 39, // kept whole by the normalizer (cleanText max 40 shortens at 40+)
  REVIEWS_STORE_MAX: 1000, // distinct review gates kept per head; collect refuses more rather than drop any
};

class ArtifactError extends Error {
  constructor(code, message, extra = {}) {
    super(message || code);
    this.code = code;
    Object.assign(this, extra);
  }
}

const sha256 = (s) => crypto.createHash('sha256').update(typeof s === 'string' ? Buffer.from(s, 'utf8') : s).digest('hex');

// Canonical JSON (sorted keys) so digests do not depend on key order.
function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  }
  return JSON.stringify(v === undefined ? null : v);
}

const short = (oid) => (typeof oid === 'string' ? oid.slice(0, 12) : '?');

module.exports = { API_VERSION, OID, NAME, KINDS, MARKER_PREFIX, LIMITS, ArtifactError, sha256, canonical, short };
