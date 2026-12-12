# DCC-MCP Artwork

**Public design archive of the [DCC-MCP organization](https://github.com/dcc-mcp).** The role-mark snapshot is `0.1.0-rc.1`, not a stable product release. The original Mitre and Return studies are retained. Their Server and Client adaptations below are proposals, not approved replacements for the channel avatar or the horizontal DCC-MCP lockup.

**[Browse all design collections](collections/README.md)** · [Persona Lab and Foldbook](collections/personas/README.md) · [Design history](history/README.md) · [Palette](palette.json)

![Server and Client role proof](proofs/role-pair.png)

| Need | Start here |
| --- | --- |
| Edit the role geometry | [Server: Mitre / Socket](marks/server.svg) · [Client: Return / Sweep](marks/client.svg) |
| Browse cross-platform and character designs | [Collection index](collections/README.md) · [Persona Lab](collections/personas/) · [Website Agent Crew](collections/agent-crew/) · [Product press kits](collections/identity-kits/) |
| Find the parent artwork and reasons for each iteration | [Design history](history/README.md) · [unaltered Mitre](history/05-folds/mitre.svg) · [unaltered Return](history/05-folds/return.svg) |
| Use SVGs, avatars, icons, QR badges or one-ink artwork | [Usage guide](USAGE.md) |
| Consume colors or find a role programmatically | [sRGB tokens](palette.json) · [role catalog](catalog.json) |
| Take a portable asset without installing design tools | [Server exports](exports/server/) · [Client exports](exports/client/) · [snapshot digests](exports/manifest.json) |
| Propose a new derivative or promote a version | [Stewardship and release process](STEWARDSHIP.md) |

## Why a separate repository?

The horizontal lockup, channel identity, two role marks and future merchandise outlive any particular Rust or desktop release. This repository keeps their editable files, visual decisions and upstream provenance together. The role-mark catalog preserves its original candidate snapshot. Public archiving does not promote a design to production or transfer third-party trademarks. See [notices and reuse](NOTICES.md).

The upstream holds editable art and proof sheets. A product takes only its pinned, reviewed exports. It must not fetch `main`, render artwork, or download a logo during a release build. The core docs and channel identity remain family marks; they do not automatically adopt either role. A future Desktop client may adopt the Client mark without changing the Server.

## Build the kit

From this directory, verify the checked-in snapshot with `node tools/export.mjs --check`. Use `node tools/export.mjs` to re-export after an intentional source edit (ImageMagick 7 required). Then run `node proofs/render.mjs` to update the review sheet from the archived parent drawings and the actual native app pixels. Use the validation output and the pair proof for review before updating any consumer pin. The read-only CI workflow verifies the snapshot and archived bytes; it cannot publish a release or approve an artwork change. See the usage guide for file formats; a background, size or theme is an export, not a new source of geometry.
