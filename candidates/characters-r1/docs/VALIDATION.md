# Local validation · round 1

| Check | Command | Result |
| --- | --- | --- |
| Candidate deliverables | `node candidates/characters-r1/src/verify.mjs` | 53 checks, 0 failures |
| All 97 deliverable SHA-256 values | included in the verifier | 0 mismatches; 32 editable SVG sources |
| Captioned selection sheet readable PNG | included in the verifier | pass |
| GIF phase closure, 24 frames, 240 × 240, < 500 KB | included in the verifier | 3/3 pass |
| Transparent five-state PNG color type and alpha | included in the verifier | 5/5 RGBA with transparent pixels |
| 50 × 50 icon legibility proof | included in the verifier | pass |
| Independent rebuild | `node candidates/characters-r1/src/build.mjs && node candidates/characters-r1/src/verify.mjs` | byte-reproducible for 80 non-text files; 17 captioned PNGs require matching system CJK font (compare against committed `source-record.json`) |
| Repository suite | `npm test` | 25/25 pass |

**Rebuild and font requirement:** `src/lib.mjs` rasterizes non-text SVGs with
`loadSystemFonts: false`, so all 80 non-text deliverables (SVGs, uncaptioned
PNGs, GIF loops, docs and scripts) reproduce byte-for-byte across hosts. The 17
text-captioned PNGs (`previews/dragon-selection.png`, `png/cast-with-*.png`,
`png/expr-*.png`, and `previews/expression-drafts.png`) render `<text>` using
`@resvg/resvg-js` `loadSystemFonts: true` with the fallback list
`Noto Sans SC, Microsoft YaHei, PingFang SC, Hiragino Sans GB, sans-serif`
(the committed reference outputs were rasterized with `Microsoft YaHei` when
`Noto Sans SC` is absent). Environments without a matching installed CJK
sans-serif font will produce different hashes or omit caption glyphs. Because
`build.mjs` overwrites `docs/source-record.json` and drops its `verification`
block, always run `node candidates/characters-r1/src/verify.mjs` after
rebuilding and compare the rebuilt hashes against the committed
`docs/source-record.json` (for example via
`git diff -- candidates/characters-r1/docs/source-record.json`) rather than
relying solely on the newly written record.

**Snapshot boundary:** the study lives in `candidates/characters-r1/`, outside
the pinned `studio/` tree. The `review manifest covers every studio asset` check
in `tools/studio.test.mjs` therefore stays green against the untouched
`studio.sha256` (1350 recorded entries, all byte-identical). Candidate files
have their own independent [`source-record.json`](source-record.json) with
per-file hashes and a candidate snapshot digest; the main manifest is not
rewritten. If a candidate is approved for the main studio set later, the owner
of the shared snapshot can regenerate it with `node tools/snapshot.mjs --write`
after human review, as `AGENTS.md` requires.

**Not performed this round:** any host application operation, 3D production,
360° orbit capture, real-machine evidence, WeChat submission, publishing or
production sign-off. No such claim is made in any artifact here. The separate
editable-model workstream is out of scope and should keep testing against
existing approved assets; the round-1 dragon designs are superseded design
history and are not candidates for selection (see
[`../../character-identity-r2/docs/CONTINUATION-PLAN.md`](../../character-identity-r2/docs/CONTINUATION-PLAN.md)).
