'use strict';

// Media: per-file approved attachments for Markdown artifacts, and a self-contained
// `embedded_html` visual diff. Rules:
//   - a file is sent only if the caller passed its exact SHA-256 as the approval for THAT file
//     (`--approve-file <sha256>`), so a swapped or unlisted file is never sent;
//   - formats are checked by magic bytes, not extension; SVG is refused (it can carry script);
//     JPEG with EXIF/XMP (APP1) is refused (location, device and author metadata);
//   - the visual diff embeds images as data: URIs under a CSP that forbids scripts, remote loads
//     and navigation — nothing in it executes or reaches the network.

const fs = require('fs');
const path = require('path');
const { ArtifactError, sha256 } = require('./common');
const { cleanText } = require('./sanitize');

const IMAGE_MAX = 5 * 1024 * 1024;
const VIDEO_MAX = 50 * 1024 * 1024;

function sniff(buf) {
  if (buf.length >= 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length >= 6 && /^GIF8[79]a$/.test(buf.slice(0, 6).toString('latin1'))) return 'gif';
  if (buf.length >= 12 && buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WEBP') return 'webp';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.length >= 12 && buf.slice(4, 8).toString('latin1') === 'ftyp') return /^qt/.test(buf.slice(8, 12).toString('latin1')) ? 'mov' : 'mp4';
  if (buf.length >= 4 && buf.readUInt32BE(0) === 0x1a45dfa3) return 'webm';
  return null;
}

function jpegHasMetadata(buf) {
  // Walk JPEG segments until SOS; APP1 (0xFFE1) carries EXIF/XMP, COM (0xFFFE) free text.
  let i = 2;
  while (i + 4 <= buf.length && buf[i] === 0xff) {
    const marker = buf[i + 1];
    if (marker === 0xda) return false;
    if (marker === 0xe1 || marker === 0xfe) return true;
    const len = buf.readUInt16BE(i + 2);
    if (len < 2) return true;
    i += 2 + len;
  }
  return false;
}

// Validate one approved file. `approvals` is the set of SHA-256 digests the user approved.
function checkFile(file, approvals, { readFile = fs.readFileSync, allowVideo = true } = {}) {
  let buf;
  try { buf = readFile(file); } catch (e) { throw new ArtifactError('media-unreadable', `cannot read media file (${e.code || 'error'})`); }
  const digest = sha256(buf);
  if (!approvals.has(digest)) throw new ArtifactError('media-not-approved', `media file ${path.basename(file)} is not approved (pass --approve-file ${digest} after reviewing it)`, { digest });
  const kind = sniff(buf);
  if (!kind) throw new ArtifactError('media-format', `${path.basename(file)}: not a PNG, JPEG, GIF, WebP, MP4, MOV or WebM file (SVG is refused)`);
  const video = ['mp4', 'mov', 'webm'].includes(kind);
  if (video && !allowVideo) throw new ArtifactError('media-format', 'video is not allowed here');
  if (buf.length > (video ? VIDEO_MAX : IMAGE_MAX)) throw new ArtifactError('media-too-large', `${path.basename(file)} exceeds ${video ? '50' : '5'} MB`);
  if (kind === 'jpeg' && jpegHasMetadata(buf)) throw new ArtifactError('media-metadata', `${path.basename(file)} carries EXIF/XMP or comment metadata — strip it before sharing`);
  return { file, name: path.basename(file), kind, video, bytes: buf.length, digest, buf };
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Self-contained before/after page. Images only (no video): it must render with every remote
// load blocked.
function buildVisualDiff({ before, after, title, caption }) {
  for (const m of [before, after]) if (m.video) throw new ArtifactError('media-format', 'the visual diff takes images only');
  const uri = (m) => `data:image/${m.kind};base64,${m.buf.toString('base64')}`;
  const t = esc(cleanText(title || 'Visual diff', { max: 120 }));
  const c = esc(cleanText(caption || '', { max: 400 }));
  return [
    '<!DOCTYPE html>',
    '<html lang="en"><head><meta charset="utf-8">',
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'">',
    '<meta name="referrer" content="no-referrer">',
    `<title>${t}</title>`,
    '<style>body{font:14px/1.5 system-ui,sans-serif;margin:16px;color:#1f2328;background:#fff}h1{font-size:18px}figure{margin:0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px}img{max-width:100%;border:1px solid #d0d7de}figcaption{font-weight:600;margin-bottom:4px}@media (prefers-color-scheme:dark){body{background:#0d1117;color:#e6edf3}img{border-color:#30363d}}</style>',
    '</head><body>',
    `<h1>${t}</h1>`,
    c ? `<p>${c}</p>` : '',
    '<div class="grid">',
    `<figure><figcaption>Before</figcaption><img alt="Before" src="${uri(before)}"></figure>`,
    `<figure><figcaption>After</figcaption><img alt="After" src="${uri(after)}"></figure>`,
    '</div>',
    '<p><small>Self-contained page from sd0x-dev-flow /pr-artifact: no scripts, no remote loads. Text fallback: two screenshots, labelled Before and After.</small></p>',
    '</body></html>',
  ].filter((l) => l !== '').join('\n');
}

module.exports = { sniff, jpegHasMetadata, checkFile, buildVisualDiff, IMAGE_MAX, VIDEO_MAX };
