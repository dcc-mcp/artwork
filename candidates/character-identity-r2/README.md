# Character identity · round 2

**Status: identity correction and continuation plan only. No new character art
is produced in this round.**

Round 1 (`../characters-r1/`) explored three original *dragon* designs based on
a reading of the character's name. That reading was corrected: the character is
a white Pomeranian dog with an existing design. The round-1 files are preserved
as design history and are **not** the character, not a final design, and not a
selection pool for the main character.

This round records the corrected identity, a locally hash-verified source
receipt, the design anchors that any future art must follow, and the staged
continuation plan. It deliberately stops at the commercial-rights gate: the
canonical package is the single visual reference, but commercial authorization
and mainline integration are not confirmed, so no turnaround, expression sheet,
avatar, CG portrait or derivative design is fabricated from guesswork.

| File | Purpose |
| --- | --- |
| `character.json` | Machine-readable canonical identity, source verification and gate status |
| `docs/CHARACTER-SPEC.md` | Identity canon and design anchors to preserve |
| `docs/CONTINUATION-PLAN.md` | Ordered stages, entry conditions, acceptance |
| `docs/source-receipt.json` | Package digest, 47 per-file SHA-256 values and provenance |
| `src/verify.mjs` | Local integrity and disclosure check |

Scope: an independent candidate directory. Shared studio assets,
`studio/system.json`, UI tokens, fonts, the main snapshot/manifest, archives,
protocol enumerations and approved bytes are untouched. No UI token or
enterprise design-token work happens here, and no 3D model or model source is
included. Run the local check from the repository root:

```bash
node candidates/character-identity-r2/src/verify.mjs
```
