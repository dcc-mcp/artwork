# Continuation plan · after commercial authorization

The identity correction and source hash verification are complete;
character-art stages are **not** started. The remaining gate is commercial
authorization and mainline integration. Until that is recorded, the verified
package is the single reference and no stage below produces pixels.

| Stage | Deliverable | Entry condition | Acceptance |
| --- | --- | --- | --- |
| 0 · Source | ZIP digest, 47 file hashes and provenance in `docs/source-receipt.json` | Package received and verified locally | **Done**: 47/47 SHA-256 checks pass; ZIP digest matches |
| 0b · Gate | Commercial authorization and mainline integration decision | Rights holder / owner confirmation | Recorded explicitly; no local environment details disclosed |
| 1 · Character spec | Design-anchor sign-off against the canonical reference | Stage 0b | Silhouette, face, ears, fur, tail and styling match the source; no dragon traits |
| 2 · Four views | Front, front 3/4, side, back turnaround aligned with the eight-direction turn sequence | Stage 1 | Anchors stay on consistent anatomical sides; no mirrored or invented features |
| 3 · Expressions | Meaning-tagged static expression drafts from the five runtime states | Stage 1 | One explicit meaning per draft; face and ears stay in canon |
| 4 · Portrait studies | Q-version cartoon and stylized CG studies | Stage 1 | Synthetic vector art only; no real-person likeness or third-party IP |
| 5 · Derivatives | Avatar crops, transparent states, loops (run / jump / wait / greeting), themed previews and derivative directions | Stages 2–4 | Small-size legibility proof, editable sources, per-file source record |

Every stage keeps its own editable source, generation record and per-file
SHA-256 record, following the round-1 practice but in a separate directory.
Official submission specs must be re-checked before any real submission;
existing draft sizes (240 × 240, 50 × 50) are convenience targets only.

## Standing constraints

- Preserve round-1 history; do not promote the three dragon candidates as the
  character or merge [PR #5](https://github.com/dcc-mcp/artwork/pull/5) into the
  main line-up.
- Do not overwrite existing assets or approved bytes; do not change shared UI
  tokens, fonts, `studio/system.json`, the main manifest or protocol enumerations.
- No concurrent token work, no new logo replacing an old one, and no fabricated
  3D, host, 360° or submission evidence.
- Human/independent review and acceptance are separate from local validation.
