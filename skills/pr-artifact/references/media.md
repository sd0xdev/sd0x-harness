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
| PNG, GIF, WebP, JPEG without EXIF/XMP (APP1) or comment (COM) segments | 5 MiB | SVG (can carry script), JPEG with APP1 or COM metadata, anything else |
| MP4, MOV, WebM (attachments only) | 50 MiB | — |
| A visual diff page as a whole | 8 MiB after base64 (about 6 MiB of images in total, raw) | larger pages are refused (`too-large`) — resize or compress the images and preview again |

Limits are binary units (1 MiB = 1,048,576 bytes), the same values `scripts/lib/media.js` and
`scripts/lib/common.js` enforce.

## Try it (offline, nothing sent)

`examples/media/before.png` and `after.png` are synthetic 240×120 PNGs with no metadata. Run
everything from the **plugin root** (in plugin-dev mode, this repository's root), where
`scripts/run-skill.sh` lives. With the fixture provider nothing leaves the machine, and the fixture
is a private copy (it records writes, so never point it at the original).

| Step | Writes | Authorizes |
|------|--------|------------|
| 1. `media-check` prints each file's SHA-256 and kind | none | nothing |
| 2. Open both images yourself — the scanners read bytes, not pixels | none | nothing |
| 3. `preview` with one `--approve-file <sha>` per file you looked at | `visual-diff.html` locally | nothing — the file approvals only let those exact bytes into the preview; without them it stops at `media-not-approved` and names the digest |
| 4. `publish` with the same arguments plus `--approve <plan digest printed by step 3>` | one artifact (here: the fixture copy) | exactly that page to that PR and audience; any change → `plan-changed` |

Steps 1 and 3, with each `<sha of …>` replaced by the digest step 1 printed for that file:

```bash
X=skills/pr-artifact/examples
FX="$(mktemp -d)/fixture.json" && cp "$X/fixture.json" "$FX"
bash scripts/run-skill.sh pr-artifact pr-artifact.js media-check "$X/media/before.png" "$X/media/after.png"
bash scripts/run-skill.sh pr-artifact pr-artifact.js preview https://github.com/example-org/widget/pull/42 --kind visual-diff --before "$X/media/before.png" --after "$X/media/after.png" --approve-file '<sha of before.png>' --approve-file '<sha of after.png>' --out visual-diff.html --provider "fixture:$FX"
bash scripts/run-skill.sh pr-artifact pr-artifact.js preview https://github.com/example-org/widget/pull/42 --evidence "$X/evidence.json" --attach "$X/media/after.png" --approve-file '<sha of after.png>' --provider "fixture:$FX"
```

Open `visual-diff.html` in a browser: it is the exact page step 4 would send, marker included. The
last command previews an attachment on a Markdown report, which takes the same two approvals — per
file, then the plan digest. Without the official extension that preview lists the image as not
published (`media-not-sent`); the fixture provider can stand in for the extension with
`--ext fake-installed`, which shows the `![after.png](./a1.png)` placeholder the upload would
replace, and `--ext` has no effect with the real `gh` provider.

Media is never published without `--approve`. Which refusal you see depends on the credential, and
`publish` checks in this order:

1. no credential → `not-authorized`;
2. `--policy` only: `.claude/pr-artifact.json` as it is in the working tree does not mark this kind
   `"auto"` (or is missing or invalid) → `policy-off`;
3. `--policy` only: that file differs from the committed one, or is not committed → `policy-untrusted`;
4. `--task-authorized`, or a policy that passed 2 and 3 → `media-needs-approval`.

A task credential therefore gets `media-needs-approval`. `--policy` usually stops earlier:

- A visual diff always stops at `policy-off`, because the policy can mark only `verification`,
  `walkthrough` and `review` as `"auto"`.
- An attachment on one of those kinds reaches `media-needs-approval` only when the working-tree
  policy marks the kind `"auto"` and is byte-identical to the committed file.

Nothing is written in any of these cases.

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
the same content and files again, while the PR head and base are unchanged, is `unchanged` —
provided the stored report still carries one uploaded link per attachment and no `./aN`
placeholder, otherwise it is refused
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
