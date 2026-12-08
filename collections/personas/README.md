# Persona Lab and Voxy character artwork

The named character drafts are **two published Persona Lab sheets for six fictional CG/VFX studio artisans**. The lead sheet depicts Shu in studio workwear alongside the CNC/OLED hardware concept; the second sheet shows the five specialists. The [Persona Lab](https://github.com/dcc-mcp/agent-buddy/blob/64d925b7eeeae98a6e16405ce20948e47e1f8ece/docs/agent-buddy-persona-lab.html) calls this its **archived Volume 04 atelier exploration**, and points to the **Fold Tab** study as its current proposal. That is a change of art direction, not a cast rename or a claim that the Fold Tab design is the shipping default. No reviewed primary source calls an individual character “Alberta” or establishes a separate project officially titled “Persona Agent.”

| Shu: lead sheet | Specialist squad: five studio roles |
| --- | --- |
| ![Shu, hardware and gesture studies](persona-lab/voxie-lead-sheet.webp) | ![Topo, Kine, Chroma, Frame and Patch](persona-lab/specialist-squad-sheet.webp) |

| Named Persona Lab design | Source key | Studio role and visual cue |
| --- | --- | --- |
| [Shu (Voxy Director)](persona-lab/voxie-lead-sheet.webp) | `voxie` | Lead studio director; flip-down loupe visor and bomber jacket |
| [Topo](persona-lab/specialist-squad-sheet.webp) | `poly` | Sculpt and subdivision artist; corduroy cap, apron, calipers |
| Kine | `rigi` | Rig technical director; gimbal hair ring and jointed mannequin |
| Chroma | `lumi` | Look development and lighting; exposure probe and color chart |
| Frame | `keya` | Keyframe animator; timing gear and clapperboard |
| Patch | `nody` | Procedural pipeline artist; headphones and patch cables |

The five specialists appear left to right in the order above. Table names and keys come from the [published roster](https://github.com/dcc-mcp/agent-buddy/blob/64d925b7eeeae98a6e16405ce20948e47e1f8ece/docs/assets/persona/chibi-rig.js#L37-L106), read as text. The historical filename `voxie-lead-sheet.webp` is not evidence of a different lead. Patch's key `nody` is not the adjacent companion named **Nody (Bezier Node-Drop)**.

## Design lines kept separate

| Line | Material in this collection | Interpretation |
| --- | --- | --- |
| [Persona Lab](persona-lab/) | 2 original WebP sheets | Six named studio artisans; not the website's five Agent Crew bots. |
| [Voxy Foldbook](foldbook/) | 6 original WebP plates: [origin](foldbook/origin.webp), [desk](foldbook/desk.webp), [split](foldbook/split.webp), [shape](foldbook/shape.webp), [craft](foldbook/craft.webp), [perch](foldbook/perch.webp) | Lead seed and pocket-artisan turnaround, desk gestures, dispatch key poses, three silhouette specialists, four craft specialists, and a plush material study. These are design plates, not six more named people or a manufactured toy. |
| [Voxy family](voxy/) | [Classic desk pose](voxy/desk-pose-study.webp), [Classic/Fold engineering plate](voxy/voxy-family-plates.svg), [sprites](voxy/sprites/), [FX](voxy/fx/), and [six Fold Model PNG exports](voxy/fold-model/) | Classic (default) and Fold (opt-in) share eight functional roles: lead, model, rig, skin, anim, param, lookdev, code. The 80 pose previews plus 80 four-frame strips depict 320 sprite frames; 24 separate FX images bring the upstream total to **344 frames**, not 344 files. |
| [Adjacent companion definitions](companions/definitions/) | 8 unchanged, data-only JSON records tagged `author: DCC-MCP`: Hexie, Nody, Orb, Prism, and four Voxy variants (default, Blueprint CAD, Ember Forge, Hyper Violet) | Parametric silhouettes, color families and motion constants, not named atelier artists. These are not standalone portraits of Hexie or Nody; none was verified. Stored as references outside a skin discovery path; no scripts, URLs, image payloads or activation machinery. |

The publisher introduced the sheets and the six-plate study in [the merged artwork revision](https://github.com/dcc-mcp/agent-buddy/commit/1e275b36e6a769ae4f50983c565c10b28bf36959). All copies here come from the later [published default-branch snapshot](https://github.com/dcc-mcp/agent-buddy/tree/64d925b7eeeae98a6e16405ce20948e47e1f8ece), after the repository rename. No local draft, retired experiment, scraped page drawing, or generated substitute is presented as the definitive source.

## Provenance and exclusions

[Source manifest](source-manifest.json) lists each copied file's collection-relative path, source repository, commit, source path, immutable upstream URL, Git blob ID, byte length and SHA-256. It also includes the English Fold silhouette/role palette, design evidence, and pinned reference-only exclusions. Totals: **200 image files** (9 WebP, 185 SVG, 6 PNG), **8 declarative design records**, and **1 original upstream notice**. The catalog, this guide, and the byte-preservation attributes are collection metadata, not artwork.

Sources were selected from the complete public Git tree at the pinned commit. Exact Git blobs or selected members of the GitHub commit archive were compared to their tree object IDs; the copied bytes were then checked by SHA-256. No SVG needs a script, external resource or external link. Source art lettering is left as drawn; catalog descriptions are in English. No file in the source tree exceeds the 25 MiB per-source limit.

- **Reference only:** [Studio Mint](https://github.com/dcc-mcp/agent-buddy/blob/64d925b7eeeae98a6e16405ce20948e47e1f8ece/assets/skins/voxy-studio-mint.skin.json) explicitly credits “Community Example”; [Kitsune Bot](https://github.com/dcc-mcp/agent-buddy/blob/64d925b7eeeae98a6e16405ce20948e47e1f8ece/assets/skins/custom-agent-sprite.skin.json) credits “Community Starter” and embeds a sprite. Neither is presented as DCC-MCP artwork. No community pet, fan art, imported atlas, or external avatar renderer output was collected.
- **Not an asset:** live artbook pages, character engines, skin loaders, effects programs, fixtures, golden cases, execution logs, showcase recordings, workbench screenshots and integration documents. See the [original handbook](https://github.com/dcc-mcp/agent-buddy/blob/64d925b7eeeae98a6e16405ce20948e47e1f8ece/docs/design/README.md) for bilingual specifications and upstream tooling; do not infer new cast identities from role IDs or preset names.
- **Other collections:** [Agent Crew](https://github.com/dcc-mcp/dcc-mcp.github.io/tree/ede6b96757b24fe67949754b047c2ace9e8bd133/docs/public/brand/agent-crew), [the Buddy branding kit](https://github.com/dcc-mcp/agent-buddy/tree/64d925b7eeeae98a6e16405ce20948e47e1f8ece/brand) and [the CUA companion emblem](https://github.com/dcc-mcp/dcc-cua/blob/06bbc21dae28fc13018c87d86e1ad8ed8378f800/assets/brand/SOURCES.md) are not duplicated here. No human identity, private assistant profile or conversation was used.

**Rights:** the [upstream MIT notice](notices/agent-buddy-LICENSE.txt) is reproduced verbatim. Its inclusion does not grant new rights, resolve trademarks or provide a separate character clearance. The Persona Lab itself describes its originality comparison as design-stage review, not a legal determination.
