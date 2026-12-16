# PR Artifact Media

> Optional. The core reports work with `gh` alone; media never blocks them.

## Approval is per file

Run `media-check <file>…`, show the user each file (open it), and pass each approved file's SHA-256
as `--approve-file <sha256>`. A file whose digest is not listed is refused, so a swapped or extra
file is never sent. Media always needs `--approve <plan digest>` on publish — never a policy or task
credential.

The scanners read bytes and text, not pixels: before approving, look at each image or recording for
what the outbound scan cannot see — tokens or passwords on screen, customer data, internal hostnames
or dashboards, other people's names, notifications. Metadata is checked for JPEG only, and only
EXIF/XMP (APP1) and comments (COM): other segments such as IPTC (APP13) are not detected, so strip
metadata (re-export) before approving any photo; crop or re-export anything else you are unsure of.

| Accepted (magic bytes, not extension) | Limit | Refused |
|---------------------------------------|-------|---------|
| PNG, GIF, WebP, JPEG without EXIF/XMP (APP1) or comment (COM) segments | 5 MB | SVG (can carry script), JPEG with APP1 or COM metadata, anything else |
| MP4, MOV, WebM (attachments only) | 50 MB | — |
| A visual diff page as a whole | 8 MiB after base64 (two images ≈ 6 MB raw) | larger pages are refused (`too-large`) — resize or compress the images and preview again |

## Markdown attachments

Uploading needs the official `github/gh-pr-artifact` extension; the skill only detects it:

```bash
gh extension list
```

| Extension | Behaviour |
|-----------|-----------|
| installed | files copied to a private temp dir as `a1.png …`, `gh pr-artifact publish … --attach`, temp dir removed; then the same REST readback |
| absent | the report is still previewed and publishable; the Media section lists each file as not published and the result carries `media-not-sent` — nothing is installed and no permission changed |

Readback compares each attachment link with the URL the uploader reported. The official extension's
output names no upload URL, so through it the links are checked for form only and the result says
`media_links: unconfirmed` — never "verified".

A saved report whose attachment the extension reports as failed is a **partial** result only when
readback still confirms every link it carries; a report left with a missing link or a `./aN`
placeholder fails readback and is reported as `mismatch` (readback-attachments), with the report
link. Either way the report is not deleted or retried.

A report carrying uploaded media records the attachment bytes in its marker (`media=`). Publishing
the same content and files again is `unchanged` — provided the stored report still carries one
uploaded link per attachment and no `./aN` placeholder, otherwise it is refused
(`media-links-broken`) and left as it is; anything else is refused (`media-artifact`) rather
than updated in place, because the uploaded links sit outside the content digest and a hand edit to
one could not be told apart. Publish the new version under a fresh preview after removing the old
artifact by hand, or keep it as it is.

## Visual diff (`--kind visual-diff`)

`--before <image> --after <image>` builds one self-contained `embedded_html` page: images as
`data:` URIs, a CSP of `default-src 'none'; img-src data:; style-src 'unsafe-inline'`, no script,
no link, no remote resource, and a text fallback line. The outbound scan blocks any script, event
handler, active element, remote URL or missing CSP. GitHub requires the type to be passed on every
update; the script always sends it.
