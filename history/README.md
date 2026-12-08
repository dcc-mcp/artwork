# DCC-MCP artwork history

**Art revision `0.1.0-rc.1` · pending artwork approval.** The archived [Mitre](05-folds/mitre.svg) and [Return](05-folds/return.svg) are role-neutral design studies. The proposed assignment is **angular Mitre for `dcc-mcp-server`** and **rounded Return for `dcc-mcp-cli` (client)**. The original [comparison](05-folds/comparison.png) predates that assignment. Keep these originals intact; make role-specific changes outside `history/`.

## Design record

The numbered folders follow the design discussion, not the unknown creation date of the channel avatar. Repository paths below identify sources in `dcc-mcp-core`; the December 8, 2026 session paths identify recovered originals, not external dependencies.

| Stage | What was retained and why |
| --- | --- |
| [00 · Repository identity](00-repository/) | The March 28 docs navigation [badge](00-repository/docs-nav-original.svg) was the purple text-only predecessor, not the later square master. The June 2 horizontal PNG at `docs/assets/brand/dcc-mcp-logo.png` survives at three distinct revisions: [first](00-repository/dcc-mcp-logo-first.png), `9e0ca5644`; [refresh](00-repository/dcc-mcp-logo-refresh.png), `fa3a3916a`; and the [lockup used for the December comparisons](00-repository/dcc-mcp-logo.png), `17ea50919`. The [light](00-repository/dcc-mcp-logo-admin-light.png) and [dark](00-repository/dcc-mcp-logo-admin-dark.png) Admin variants came from `admin-ui/src/assets/brand/`. These were project-wide identity assets, not server/client marks. |
| [01 · First square icon](01-square/) | The worktree's [detailed master](01-square/dcc-mcp-icon.svg) and [small-size drawing](01-square/dcc-mcp-icon-small.svg) came from `docs/assets/brand/`, not a tagged release. The square translated the horizontal lockup's hexagon, spline, nodes and pixels into a common app icon; the small drawing drops the pixels and node rings. The [original review board](01-square/brand_icon_preview.png) shows the relationship to the lockup and the small-size tests. |
| [02 · Mascot exploration](02-mascots/) | Six unretouched, independently generated 1024 × 1024 JPEGs from `ip_logo/`: A1/A2 turtles (protocol shell), B1/B2 octopuses (one agent, multiple DCCs), C1/C2 beavers (bridge builders). The [contact sheet](02-mascots/sheet.png) reads A1, A2, B1 / B2, C1, C2; the [32 px test](02-mascots/small32.png) is a review strip, not another original. The mascot direction was rejected for the tool logo; none was chosen. |
| [03 · Geometric tool marks](03-tool-marks/) | `scratch/tool_logo/` first tested six silhouettes ([first board](03-tool-marks/numbered/sheet.png)), then added faceted cube, hub, vertices and rounded node path ([second board](03-tool-marks/numbered/b.png)). `d1`–`d10` are the dark-background SVGs. The [A–E shortlist](03-tool-marks/shortlist/final.png) shows cube, caret, bracket, terminal prompt and hex nut; `dk_A`–`dk_E` are its dark variants. The [family board](03-tool-marks/shortlist/family.png) places the A/B tiles beside the lockup. D's `>_` was dropped over resemblance to coding-tool marks. A advanced for exploration, not for production. |
| [04 · Channel reference and cube refinements](04-channel/) | The user supplied the existing [channel avatar](04-channel/channel-avatar.png) to reconnect the candidates to the navy disc, pale fold and cyan insert. [Round 3](04-channel/cube-refinements/round3.png) compares node, ribbon, chevron and top-edge forms; [round 4](04-channel/cube-refinements/round4.png) varies where the cyan lands on the cube. The [P1/P2/P3 board](04-channel/cube-refinements/final6.png) compares protocol-first, box-first and solid-face versions in circles and tiles. The cube direction was rejected as the final identity. The avatar itself is a reference, not a rejected concept or a role mark. |
| [05 · Two fold studies](05-folds/) | The [rough comparison](05-folds/rough.png) sets the avatar beside both new drawings. **Mitre** keeps the angular fold and a detached insert; **Return** replaces the arrow-like joint with two curved pieces that read as a D. The original 96-unit SVGs and [final comparison](05-folds/comparison.png) come from `mark-studies/`. The two `*-tile.svg` files and the base [board layout](05-folds/board.svg) come from `scratch/splice-study/`; the finished comparison adds the avatar and native 48/32/16 px tiles. Both studies were requested for retention. That is not approval of either production mark. |

## Sources, privacy and rights

- **Repository lineage:** the old nav badge is the `de540ddd9:docs/public/logo.svg` Git blob. The two earlier horizontal revisions are Git blobs too. The later lockup and both Admin PNGs match the repository snapshot at `f4872c53b`. The two square SVGs are local worktree inputs. No raster source has been presented as an editable vector.
- **Design lineage:** the project's December 8, 2026 review supplied the square-icon board, six mascot originals, geometric tool studies and both fold designs. The project owner supplied the channel avatar as a visual reference. Apart from the descriptive names noted above, the study files retain their original basenames. `A_cube.svg` repeats `7_cube_facet.svg`, and `E_nut.svg` repeats `1_hexnut.svg` byte-for-byte; both historical names are kept so the shortlist can be read without relabelling.
- **Avatar privacy:** only the 182 × 182 crop of the DCC-MCP channel avatar is archived, as `channel-avatar.png`. It retains the original pixels. The full screenshot, channel/account details and surrounding interface are excluded. The two fold comparison boards show only the avatar.
- **Rights:** the repository images, user-supplied reference, generated mascot outputs and subsequent SVG studies have different origins. This archive records those origins; it does not establish ownership, grant a license, clear trademarks, or authorize publication, merchandise or reuse of the avatar. Confirm applicable permissions and obtain artwork approval before external distribution.

## Scope and integrity

Only completed review boards or useful checkpoints are kept. Excluded: individual size renders and enlargements, per-theme board halves, intermediate composites superseded by the finished boards (including the unlabelled P1–P3 board), regenerated docs/ICO outputs, generators, transcripts, dependencies and personal UI. The historic boards are the actual review images, not reconstructions. No downloads are needed to open them.

[SHA256SUMS](SHA256SUMS) covers every archived SVG, PNG and JPEG, in their original bytes, not this README or the checksum list itself. Paths start at the **artwork root**, use `/`, and remain valid when that directory is moved. From that root, run `sha256sum -c history/SHA256SUMS` (or `shasum -a 256 -c history/SHA256SUMS`). On PowerShell:

```powershell
Get-Content -LiteralPath history/SHA256SUMS | ForEach-Object {
    if ($_ -cnotmatch '^([a-f0-9]{64}) \*(history/.+)$') { throw "Invalid checksum row: $_" }
    $expected, $path = $Matches[1], $Matches[2]
    if ((Get-FileHash -LiteralPath $path -Algorithm SHA256 -ErrorAction Stop).Hash -ne $expected) {
        throw "Checksum mismatch: $path"
    }
}
```
