# Studio design skills

Each directory named below works on its own. Keep its entry point, references, interface metadata and any scripts and assets together. The skills describe a design candidate. They grant no permission to operate an application, install software, publish or change a service.

| Need | Maintained here |
| --- | --- |
| Select a product mark or hand off an adapter illustration | [dcc-brand-lockup](dcc-brand-lockup/SKILL.md) |
| Explain a real workflow in a README or catalog | [dcc-showcase-visuals](dcc-showcase-visuals/SKILL.md) |
| Design controls, galleries and conversation portraits | [dcc-admin-ui-assets](dcc-admin-ui-assets/SKILL.md) |
| Show the participants in an explicitly dispatched MCP or CUA task | [dcc-swarm-showcase](dcc-swarm-showcase/SKILL.md) |

## Source and updates

Start with [the project README](../README.md), [theme tokens](../studio/ui/tokens.css), [Studio](../studio/system.json), [identity](../studio/brand/README.md), [UI](../studio/ui/README.md), [characters](../studio/pets/README.md), [type](../studio/font/README.md) and [3D acceptance](../studio/production/ORBIT.md). For embedded panels start with the [individual host profiles](../studio/ui/hosts/profiles.json), [shared bindings](../studio/ui/hosts/HostTheme.ts) and [scoped styles](../studio/ui/hosts/host.css). For adapter work, inspect the matching [catalog](../studio/adapters/catalog.json) and [illustration briefs](../studio/adapters/hosts.json). The adapter team owns the artwork and generator. Only Maya and Blender are in this handoff. A catalog entry alone does not certify an asset.

Edit [the shared guidance](studio.md) here. Run `python skills/prepare.py` for a read-only comparison. After reviewing the Studio inputs and rendered art, use `python skills/prepare.py --write` to refresh the portable references and pinned adapter copies under these four directories. Review the resulting diff and run `python -m unittest discover -s skills/tests`, `node --test skills/tests/hosts.test.mjs skills/tests/render.test.mjs` (Node 24) and `npm test`. The headless SVG checks cover product wordmarks from 192 px, icons from 16 px, compact cards from 240 px and the standard header at 1200, 600 and 480 px. Pixel coverage checks for empty content. Keep a separate human legibility decision. This process neither installs skills nor writes the Studio review ledger. No build downloads a branch or consults an installed copy.

For a downstream update, pin the reviewed revision and file hashes, compare local changes, back up the original bytes and merge by path. Keep existing symlinks, private customization, and explicit legacy options. Never copy a cache, old marks, local paths or approval claims into this repository. A byte change reopens visual review. Record the actual scope, minimum-size proof, color changes and outstanding checks before distribution.

## Related upstream owners

| Repository | Files to maintain there |
| --- | --- |
| `dcc-mcp/dcc-mcp-agent-plugins` | `plugins/dcc-mcp/skills/`, including the public CUA and MCP guidance and bundled StageCut recipe |
| `dcc-mcp/dcc-cua` | `skills/cua-skin-authoring` and model review in `skills/dcc-model-quality` plus its matching marketplace source. Agent Plugins takes model review only from a verified upstream main commit. |
| `dcc-mcp/agent-buddy` | `skills/agent-buddy-driver`, `skills/voxy-asset-kit` and `skills/voxy-behavior-port` |
| `dcc-mcp/stagecut` | `plugins/stagecut/skills/dcc-demo-video` and StageCut capture guidance |
| `dcc-mcp/showcase` | `skills/dcc-showcase-production` and its acceptance references |

Repository names, installed package IDs and existing commands in this table are compatibility identifiers. Display **DCC Buddy** for the product.
