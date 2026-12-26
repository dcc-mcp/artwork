# Local validation · round 1

| Check | Command | Result |
| --- | --- | --- |
| Candidate deliverables | `node candidates/characters-r1/src/verify.mjs` | 48 checks, 0 failures |
| All 97 deliverable SHA-256 values | included in the verifier | 0 mismatches; 32 editable SVG sources |
| Captioned selection sheet readable PNG | included in the verifier | pass |
| GIF phase closure, 24 frames, 240 × 240, < 500 KB | included in the verifier | 3/3 pass |
| Transparent five-state PNG color type | included in the verifier | 5/5 RGBA |
| 50 × 50 icon legibility proof | included in the verifier | pass |
| Independent rebuild | `node candidates/characters-r1/src/build.mjs` | byte-reproducible |
| Repository suite | `npm test` | 25/25 pass |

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
separate editable-model workstream is out of scope and should keep testing against
existing approved assets until a dragon design is selected.
