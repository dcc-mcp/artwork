# Character candidates · round 1

**Status: superseded historical study, not released and not a character
definition.** Everything under `candidates/characters-r1/` is a proposal. The
three *dragon* designs here were drawn from a name reading that has since been
corrected: the character is a white Pomeranian dog with an existing design, so
these three are **not** the character, are not final, and are not for selection
as the character. They are kept unchanged as design history; see
[`../character-identity-r2/docs/CHARACTER-SPEC.md`](../character-identity-r2/docs/CHARACTER-SPEC.md)
for the corrected identity and the planned continuation. The approved `studio/` assets,
`studio/system.json`, `studio/ui/tokens.css`, fonts, the main manifest and all
existing archives are untouched. No logo is replaced. No 3D model or editable
model source is part of this round.

The goal of this round is reusable character *design references*: a small white
dragon that belongs beside the three existing partners, Q-version and
human-leaning portrait directions, avatar crops, five transparent status
proposals, twelve meaning-tagged expression drafts and seamless preview loops.
Enterprise-level design-system tokens, typography and shared manifests belong
to a separate workstream and are deliberately not touched here.

## Three white-dragon candidates

No pre-existing approved white-dragon design was found in this checkout or in
the read-only backup, so all three are original designs made for selection.
None is a final character.

| ID | Name | Direction | Design anchors |
| --- | --- | --- | --- |
| `a-cloud-ink` | 云砚 / Cloud Ink | long coiling body, single curled cloud horn, cyan back fins, diamond keyframe brow | echoes the boy's gold crown and cyan palette |
| `b-prism-fold` | 折光 / Prism Fold | compact folded-egg body, twin amber triangle horns, origami wing-fins, amber square pin | echoes the girl's folded tab and square pin |
| `c-star-shuttle` | 星梭 / Star Shuttle | streamlined body, twin curved horns, long whiskers, indigo fins, star-tipped tail | most distinctive, highest production cost |

[`previews/dragon-selection.png`](previews/dragon-selection.png) is the captioned
selection sheet for choosing a direction. Each candidate has four turnaround
views (`front`, `front 3/4`, `side`, `back`) in
[`svg/`](svg/) and [`png/`](png/); see
[`previews/dragon-turnarounds.png`](previews/dragon-turnarounds.png) for the
3 × 4 contact sheet. The cast studies in
[`png/cast-with-*.png`](png/) show each candidate at the same scale as the three
existing partners. These are *independent candidate drawings*, not pixel copies
of the approved cast; the dragon's identity is scaled by a spiral, a folded tab
and a paper crane so the four read as one family.

Identity rules kept intact: the boy's cyan forelock and floating gold crown;
the girl's folded cyan tab with an amber square pin on the viewer's right in
front view; the boy-with-headset's gender, forward-facing dual ear openings,
gold curls and proportions; cartoon busts for conversation vs. pet forms only
for active tool calls. No protocol enumeration or role key is changed.

## Portrait, avatar and expression directions

- [`svg/portrait-*.svg`](svg/) · [`previews/portrait-studies.png`](previews/portrait-studies.png):
  one Q-version cartoon bust and four stylized CG human-leaning portrait
  studies. All faces are **synthetic fictional characters** drawn from SVG
  primitives; no real-person likeness or third-party character is used. The
  CG direction here is a shading/material study, not a photoreal render claim.
- [`previews/avatar-crops.png`](previews/avatar-crops.png): circle, square and
  bust crops at 240 px plus a `50 × 50` icon legibility proof. The existing
  `240 × 240` / `50 × 50` targets are used only as draft sizes; official
  submission specs must be re-checked before any real submission.
- [`svg/state-*.svg`](svg/): five transparent status proposals (`idle`,
  `thinking`, `working`, `happy`, `warn`). These are design proposals, not a
  change to the current five-state pet contract.
- [`previews/expression-drafts.png`](previews/expression-drafts.png): twelve
  static drafts, each with an explicit Chinese meaning word and a stable
  semantic key (greeting, ack, thinking, start-work, success, surprised,
  hold-on, error, cheer, later, determined, thanks).
- [`loops/`](loops/): three seamless 240 × 240, 24-frame themed preview loops
  (paper / pale blue / night), ~0.96 s at 40 ms per frame. They are **candidate
  animation previews**, not WeChat sticker submission masters; the existing
  GIF albums are untouched.

## Sources and reproduction

All art is original hand-authored 2D vector geometry in
[`src/`](src/); PNG, contact sheets and GIFs are local rasterizations of those
SVG sources. Rebuild and re-verify with:

```bash
node candidates/characters-r1/src/build.mjs
node candidates/characters-r1/src/verify.mjs
```

Running `verify.mjs` after `build.mjs` restores the verification metadata in
[`docs/source-record.json`](docs/source-record.json), which the round-2
identity check (`node candidates/character-identity-r2/src/verify.mjs`)
requires. Requires the repository's locked dev dependencies (`sharp`,
`@resvg/resvg-js`, `gifenc`), and matching installed system CJK sans-serif fonts
(`Noto Sans SC`, `Microsoft YaHei`, `PingFang SC`, or `Hiragino Sans GB`) for
the 17 text-captioned PNGs; compare the rebuilt `docs/source-record.json`
against the committed record (`git diff -- candidates/characters-r1/docs/source-record.json`)
to verify byte-reproducibility. [`docs/source-record.json`](docs/source-record.json)
lists every deliverable with its SHA-256, semantic metadata, toolchain, method
and rights. [`docs/VALIDATION.md`](docs/VALIDATION.md) records local checks;
the repository suite passes 25/25 because the candidates live outside the
pinned `studio/` snapshot tree.
Rights: original candidate study; review required before
manufacture, publication or third-party use. No external image assets,
competitor branding, competitor character names, or real-person references
were used.

## Limits of this round

- No host application, 3D production, 360° orbit or real-machine capture was
  performed for this round; no such evidence is claimed here. The separate
  high-quality editable-model workstream is out of scope.
- No UI tokens, fonts, `studio/system.json`, main manifest, shared archive or
  approved bytes were modified.
- Preview quality, semantic wording and character selection are still pending
  human selection and independent review; nothing here is published, signed
  off, submitted or production-ready.
