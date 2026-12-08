# Design collections

Find a source file by the product or character family, not by its file extension. A public copy is an archival record, **not** an announcement that the design is the current product default. Importing an asset here does not remove its original or change any application.

| Persona Lab: the studio cast | Foldbook: the next visual study | Desktop: the product identity |
| --- | --- | --- |
| [![Five studio specialists](personas/persona-lab/specialist-squad-sheet.webp)](personas/README.md) | [![Fold Tab character design](personas/foldbook/origin.webp)](personas/foldbook/) | [![DCC-MCP Desktop lockup preview](identity-kits/desktop/dcc-mcp-desktop-lockup-preview.png)](identity-kits/README.md) |

| Collection | What to open |
| --- | --- |
| [Persona Lab and companions](personas/README.md) | Agent Buddy's character cast, visual sheets and Foldbook experiments. Distinct from both the website crew and the six rejected app-logo mascots. |
| [Website Agent Crew](agent-crew/README.md) | Planner, Maker, Lookdev, Reviewer and Producer: source geometry, still PNGs, animated GIFs and original licensing. |
| [Product identities and original kits](identity-kits/README.md) | Canonical Buddy wordmarks, DCC-MCP Desktop and CueMesh cross-platform ZIPs including press and mobile, neutral showcase core masters and website dark-mode originals. |
| [Platform and distribution artwork](platforms/README.md) | Shipped visual assets grouped by product and surface. Use the collection record to distinguish a native packaging derivative from its editable master or a third-party compatibility icon. |
| [Adapter and software families](adapters/README.md) | Source-backed project lockups and adapter references. Entries marked reference-only point to the pinned upstream instead of republishing a vendor mark. |
| [Campaign and workflow plates](campaigns/README.md) | Five expressly licensed film illustrations with their attribution, plus the distinct fictional frontier explorer look-development source and web export. |
| [Historical fold studies](../history/README.md) | Earlier horizontal marks, hexagon and mascot explorations, and the channel-derived Mitre/Return proposals. |

## Provenance and completeness

Each intake records immutable upstream revisions, file paths, integrity information and retained notices. The identity-kit manifest also identifies byte-identical aliases and the contents of the two original packages. This is a snapshot of identifiable project assets, not a promise to contain private files, deleted drafts from every commit, or an entire external design account. If an original is missing, open an issue with its source, owner, revision and reuse terms. Do not substitute another character based on a similar name.

Follow the [intake checklist](INTAKE.md) for the next platform or character family. Validate imported bytes with `node tools/collections.mjs` from the repository root. After a reviewed intake, run `node tools/collections.mjs --write`, inspect the ledger change and commit it with the provenance. See [notices](../NOTICES.md) and [stewardship](../STEWARDSHIP.md) for reuse and production approval.
