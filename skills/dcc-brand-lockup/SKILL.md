---
name: dcc-brand-lockup
description: Select the Studio master for DCC Buddy or DCC-MCP and package original, host-named adapter art for READMEs, integration cards and service or package listings. Use for identity choice, theme variants and lockup review.
---

# Choose the identity before the artwork

Before design work, follow the [Artwork source and cross-platform checks](references/studio.md).

1. Identify the subject. Use **DCC Buddy** for the product, DCC-MCP for the organization or protocol, and the actual host name for an adapter. Preserve existing package and repository identifiers. Read the [handoff contract](references/brand-contract.md).
2. For product identity, take the reviewed companion emblem and wordmark from the named Studio surface. Preserve its paths, proportions, clear space and intended background. Do not compose a new product mark from a character or old template.
3. For an adapter, choose a plain-text host name with one original workflow illustration. **No vendor logo by default.** Maya shows wing rig controls. Blender shows a mirrored gamepad cage and its smoothed surface. Use the matching pinned handoff and record its hash. Choose the wide version from 480 px, compact at 240–479 px and icon with text below that.
4. For an unsupported host, return a brief with the verified name, real operation, view, required sizes and themes. Keep the host in accessible text while the original artwork is pending. Never silently substitute another host, old logo or generic badge.
5. Check the candidate at the actual destination size on the intended backgrounds. Preserve the existing path and distinguish proposed, reviewed and approved bytes. Obtain approval for the exact hashes before publication.

From this skill directory, select the exact handoff. Preserve established repository paths. Use the product slug for new filenames.

```sh
python scripts/make_lockup.py --type dcc-buddy --theme light --out dcc-buddy.svg
python scripts/make_lockup.py --type maya --theme light --out dcc-buddy-maya.svg
python scripts/make_lockup.py --type blender --variant compact --theme dark --out dcc-buddy-blender.svg
```

For an explicit legacy request only, see [compatibility](references/brand-contract.md#compatibility).
