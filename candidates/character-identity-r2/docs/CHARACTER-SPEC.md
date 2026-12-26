# Character specification · Shay Belle Long

**Status: corrected identity canon with a hash-verified source package. No
canonical art is included here and no new character art is produced.**

## Identity

| Field | Value |
| --- | --- |
| English name | Shay Belle Long |
| Chinese name | 小白龙 |
| Character ID | `shay-belle-long` |
| Skin ID | `dcc-mcp.shay-belle-long` |
| Species | White Pomeranian dog |
| Name policy | Fixed bilingual names, no aliases |
| Existing design | Yes; the canonical sprite package is the only reference |

The name is a name, not a species description. The character is a **dog**, not
a dragon. The canonical package supplies five static runtime states, an
eight-direction turn sequence, and run / jump / wait / greeting motion, all as
256 × 256 transparent PNG frames plus side-run and greeting GIF / WebP clips.
The ZIP digest and all 47 in-package file hashes were verified locally;
[`source-receipt.json`](source-receipt.json) records the package digest,
per-file SHA-256 values and provenance revisions. The package stays a private
reference artifact; it is not committed here.

## Anchors that must be preserved

Any later drawing, turnaround, expression, avatar, CG study or derivative must
follow the real existing design rather than inventing a new one from the name:

1. **Silhouette and proportions** — compact fluffy dog body, large head and
   short legs.
2. **Face** — small muzzle, round dark eyes, dark nose and the existing facial
   proportions.
3. **Ears** — small upright triangular ears with pink inner shading.
4. **Fur and tail** — white / cream fluffy fur, ruff around the face, and the
   signature curled plume tail.
5. **Styling** — cream / ivory body (`#FFF6E5` family), coral blush (`#F19D90`
   family), cyan accent (`#16B9E6` family), aubergine ink contour, flat cel
   shading, no mirroring.
6. **Motion language** — five states, eight-direction turn, side run, jump,
   wait and greeting clips at 120 ms per frame; no dragon horns, wings, fins or
   long whiskers.

Changing any anchor requires explicit confirmation against the canonical
source, not a stylistic preference. Attributes not stated by the source are
left unspecified rather than invented.

## Relationship to round 1

`../characters-r1/` contains three original *dragon* candidates made before
this correction. They remain in the repository as **design history**:

- They are not Shay Belle Long / 小白龙.
- They are not a final character and are not offered for selection as the
  character.
- No file in that directory is deleted, overwritten or silently repurposed;
  its source record keeps its own per-file hashes.
- [PR #5](https://github.com/dcc-mcp/artwork/pull/5) therefore must not be
  treated as the formal character delivery or merged into the main studio
  line-up. It is marked as a historical candidate study.

## Rights gate

The source origin and file hashes are now verified; **commercial authorization
and mainline integration are still pending**. The verified package may be used
as the single visual reference for candidate work, but it is not licensed,
cleared or distribution-ready. This round therefore produces no character
artwork, no turnaround, no expression sheet, no avatar crop, no CG portrait and
no derivative design. Inventing those from the corrected name rather than the
source would repeat the round-1 mistake with a different subject. The ordered
continuation after the rights decision is in
[`CONTINUATION-PLAN.md`](CONTINUATION-PLAN.md).

## Boundaries

No shared studio asset, `studio/system.json`, UI token, font, main
snapshot/manifest, archive, approved byte or protocol enumeration is changed.
No logo, UI token or enterprise design-token work is part of this round. No
3D model, host application operation, 360° capture, submission, publication or
production sign-off is claimed.
