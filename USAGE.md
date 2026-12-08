# Using the fold family

Use **Mitre / Socket** to identify a running DCC-MCP server and **Return / Sweep** to identify a client. The square-cut socket and curved return distinguish them without relying on color. Use the horizontal family lockup for the project as a whole. Never put a Server or Client icon on a mixed catalog merely because it is available.

## SVG contract

| Parameter | Value / behavior |
| --- | --- |
| Coordinate system | `viewBox="0 0 96 96"`, 1:1. Uniform scaling (`xMidYMid meet`), no distortion or rotation. |
| Editable geometry | Two closed, filled paths, `body` and `insert`. The diagonal gaps are negative space, not extra outlines or white strokes. No font, filter, bitmap or external resource is needed. |
| Size | Set the same CSS width and height. Use the supplied 16 px app tile for tiny system surfaces, 32–48 px for menus, SVG for larger displays. Below 16 px prefer a text label. |
| Clear space | The master includes optical padding. For separate compositions keep at least 12/96 of the rendered box (one eighth) between the box and surrounding text, edges or other marks. Do not trim the transparent canvas. |
| Background | Transparent `mark-light.svg` for light backgrounds, `mark-dark.svg` for dark backgrounds. For unknown/busy backgrounds use the self-contained `app.svg` tile. |
| Mono | `mark-mono.svg` uses a single fill on light ground. For a reversed one-ink proof, make **both** paths the same light ink on a dark ground; preserve both gaps. |
| Accessibility | For external SVGs use `alt="DCC-MCP Server"` or `alt="DCC-MCP Client"` when the icon identifies the product. If adjacent text already names it, use `alt=""`. For inline copies give `title`/`aria-labelledby` unique IDs, or mark decorative copies `aria-hidden="true"`. |

```html
<img src="./exports/server/mark-light.svg" width="32" height="32" alt="DCC-MCP Server">
<img src="./exports/client/mark-dark.svg" width="48" height="48" alt="DCC-MCP Client">
```

CSS outside an `<img>` does not recolor the two paths. Choose an export rather than relying on inherited CSS variables, `currentColor`, browser-specific masks or the host theme. Inline only when the platform supports SVG; scope or remove the path IDs on repeated inline instances.

## Colors

[palette.json](palette.json) is the sRGB source for renderers, UI themes and derivative artwork. The values below are design colors, not color samples claimed from the compressed channel screenshot.

| Token | sRGB hex | Usage |
| --- | --- | --- |
| `ink` | `#102544` | Structural body on a light surface; single-ink mark |
| `process` | `#0AABCE` | Insert on a light surface |
| `signal` | `#16B9E6` | Brighter insert on a dark surface; link to the earlier cyan palette |
| `ice` | `#EDF6F8` | Structural body on a dark surface |
| `ground` | `#101F3B` | App tile or avatar field |
| `paper` | `#FFFFFF` | Neutral light proof surface |
| `heritageNavy`, `heritageBlue`, `heritageTeal` | `#0B1F45`, `#0A74DA`, `#149C9C` | Historical lockups and supporting artwork, not extra colors inside the role marks |

For print or embroidery, give the fabricator the one-ink SVG first. For color production supply the sRGB file and request a physical proof for the actual paper, fabric and ink profile. No universal CMYK, Pantone, thread number or minimum stitch size has been approved.

## Platform handoff

| Target | Preferred asset | Boundary |
| --- | --- | --- |
| Windows EXE | `exports/<role>/app.ico` | Multi-frame 16/24/32/48/64/128/256. Embed the role's icon before signing; icon/CompanyName do not establish a verified publisher. |
| Web / favicon | `mark-light.svg` or `mark-dark.svg` in content; `app.svg` or `app.ico` for the browser tab | Supply raster PNG fallbacks for hosts that discard SVG. Do not replace a family favicon with a role icon on a mixed site. |
| macOS / iOS / Android | `app-1024.png` for design interchange; use the master SVG and native platform templates for final packaging | The rounded app tile is a desktop preview, **not** a ready-made iOS or Android adaptive icon. For iOS use a full-bleed opaque background and let the OS mask it. For Android separate foreground/background layers and test adaptive safe areas. Generate `.icns`/asset catalogs in the consuming app; none is claimed here. |
| Linux | `app.svg` for scalable icons; sized PNGs for `hicolor` | Install under the consuming app's own desktop ID, not a generic `dcc-mcp` filename shared by both roles. |
| Channel / community avatar | `avatar.svg` / `avatar-800.png` | Use the role avatar only for an account representing that role. The central channel retains its existing avatar unless separately approved. |
| QR / pairing | Transparent high-contrast role mark on a small, white backing | Prefer outside the code when scan reliability is critical. If centered, start with error correction H, keep quiet zone ≥4 modules and avoid finder/alignment patterns. Test the actual payload with a decoder and a phone at final print/screen size. No code or scan was generated as part of this kit. |
| Stickers / screen print / etching | `mark-mono.svg`, or a reviewed two-color vector | The original paths are cut geometry; avoid bridges across the diagonal gaps. Proof machining and print tolerances at the physical size. |

For the current role tiles, the 96-unit app canvas has a 20-unit corner radius. The avatar uses a radius-48 disc with the mark scaled to 75% around its center (`translate(12 12) scale(.75)`). Prefer the supplied exports to rebuilding these masks in another app.

For a new avatar, character or merchandise line, reuse tokens, the cut foot or the diagonal seam in a **new derivative**. Do not turn the official SVG itself into a character or imply an integration already adopted it. Record its parent, owner and permission as described in [stewardship](STEWARDSHIP.md).
