# Platform artwork

This collection preserves the images actually shipped by DCC-MCP projects: desktop and tray icons, browser-extension and store art, mobile web icons, selected website concepts, and four organization team badges. It does not mirror application UI, adapter logos or persona collections.

| Collection | Unique files here | What to look for |
|---|---:|---|
| [DCC Buddy](assets/buddy/) | 27 | Windows ICO, macOS ICNS, Tauri bundle PNGs, tray silhouettes, web/touch icons and bright-tile variants. Common exports from Agent Buddy and Desktop are stored once. |
| [CueMesh](assets/cuemesh/) | 6 | Windows executable icon, browser favicon and Apple touch icon, and the 192/512 px maskable PWA icons declared by CueMesh Chat. |
| [DCC-CUA](assets/cua/) | 11 | Native vector hero and companion emblem, PNG source renders, four packaged extension sizes and two store graphics. These are original promotional assets, not proof of store approval. |
| [Agent Plugins](assets/plugins/) | 7 | All three documented design-source PNGs, the composer icon, light/dark marketplace assets, and the standalone light PNG-in-SVG wrapper. |
| [Website](assets/website/) | 18 | Atmosphere, Stellar Gate and Portal hero designs, social preview composition, and original game, VFX, architecture, material and modular-world concepts. These are illustrations, not evidence of software execution. |
| [Organization squad badges](assets/squads/) | 4 | CI/release, Core, Docs and UI team badges. These identify functions, not people or Persona Lab characters. |

**Inventory:** 73 distinct artworks (80 upstream paths, including 7 equal-byte aliases), plus 10 distinct [legal notices](rights/) from 13 source paths. The shared [DCC Buddy app-icon SVG](../identity-kits/desktop/dcc-buddy-app-icon.svg) represents 3 more source paths without a duplicate here.

[Provenance and omissions](provenance.json) contains pinned sources for every copied file and alias, SHA-256, Git blob ID, exact size, applicable notice paths and the 17-repository review. Paths are relative and portable. Upstream names, acknowledgments and marks retain their existing terms. No license is granted by this index.

## Boundaries and gaps

- [Primary logos and packaged kits](../identity-kits/) are separate. So are host lockups, creative crew characters and Persona Lab artwork. The [website explorer concept](../campaigns/README.md) is archived separately as a fictional marketing character, not a personal avatar or a named agent.
- Desktop's [web install manifest](https://github.com/dcc-mcp/dcc-mcp-desktop/blob/a3c805ac4a601290f7b4b139649f580af0e069ef/public/manifest.webmanifest) uses an OpenUSD icon owned by a third party; it is not archived as an original mobile icon. The Desktop Apple touch mark and the CueMesh PWA marks are independent first-party files. No native iOS/Android package icon or standalone DCC Assistant/DCC MCP CLI icon was found in the reviewed pinned trees.
- The [Nexus source](https://github.com/dcc-mcp/dcc-mcp.github.io/blob/ede6b96757b24fe67949754b047c2ace9e8bd133/docs/public/brand/dcc-mcp-hero-nexus-source.png) and its WebP lack a specific origin record. The [organization pipeline banner](https://github.com/dcc-mcp/.github/blob/447bc0af5ee97173426c62b4a80c10497ad08eca/profile/dcc-mcp-pipeline-banner.png) contains a montage of workflow panels. Both are reference-only here. The [particle overlay](https://github.com/dcc-mcp/dcc-mcp.github.io/blob/ede6b96757b24fe67949754b047c2ace9e8bd133/docs/public/brand/dcc-mcp-hero-particles.webm) was byte-verified but could not be decoded for visual review; the [Stellar Gate modeling-board index](https://github.com/dcc-mcp/dcc-mcp.github.io/blob/ede6b96757b24fe67949754b047c2ace9e8bd133/videos/dcc-mcp-hero-particles/dcc-source/reference/README.md) names four absent PNGs. Nothing was reconstructed.
- Vendor/agent logos, reference screenshots, case assets and community content stay at their pinned sources. The five reference-derived interface illustrations themselves are archived in the [campaign collection](../campaigns/README.md) under the upstream's explicit CC BY-SA 4.0 terms; they are not platform identity assets. No generator scripts, prompt or configuration dumps, runtime pages, private operation details or live UI captures are included. No selected candidate crossed the 25 MiB per-file limit.

## Verification and reuse

Source files came from GitHub's documented repository tree and Git blob/contents APIs at the immutable revisions in the manifest. Every imported byte sequence was checked using Git's blob framing, then independently hashed with SHA-256. Standalone SVGs use only reviewed static elements and internal references; the one embedded PNG is byte-identical to the separate marketplace light logo. Raster and native icon contents were inspected without modifying the originals. Where present, original content credentials and legal notices remain intact; copyright notices are not new trademark clearances.
