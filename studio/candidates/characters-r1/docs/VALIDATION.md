# Local validation · round 1

| Check | Command | Result |
| --- | --- | --- |
| Candidate deliverables | `node studio/candidates/characters-r1/src/verify.mjs` | 45 checks, 0 failures |
| All 87 deliverable SHA-256 values | included in the verifier | 0 mismatches; 32 editable SVG sources |
| GIF phase closure, 24 frames, 240 × 240, < 500 KB | included in the verifier | 3/3 pass |
| Transparent five-state PNG color type | included in the verifier | 5/5 RGBA |
| 50 × 50 icon legibility proof | included in the verifier | pass |
| Independent rebuild | `node studio/candidates/characters-r1/src/build.mjs` | byte-reproducible |
| Repository suite | `npm test` | 24/25 pass; one known failure |

**Known failure, unchanged baseline:** `review manifest covers every studio asset`
in `tools/studio.test.mjs` compares `snapshot('studio')` to the pinned
`studio.sha256`. Adding this candidate directory under `studio/` adds 96 files
to that snapshot by construction. Rewriting `studio.sha256` would update the
main studio manifest — explicitly out of scope for this round and forbidden by
the instruction not to write UI tokens, fonts or the main manifest. The failure
is therefore a scope boundary, not a corrupted asset: the recorded 1350
original entries are all still present and byte-identical, and the candidate
files have their own independent [`source-record.json`](source-record.json)
with per-file hashes and a candidate snapshot digest. Once a candidate moves
into the main studio set, the owner of the shared snapshot can regenerate it
with `node tools/snapshot.mjs --write` after human review, as `AGENTS.md`
requires.

**Not performed this round:** any host application operation, 3D production,
360° orbit capture, real-machine evidence, WeChat submission, publishing or
production sign-off. No such claim is made in any artifact here. The separate
Blender / PC8 model workstream is out of scope and should keep testing against
existing approved assets until a dragon design is selected.
