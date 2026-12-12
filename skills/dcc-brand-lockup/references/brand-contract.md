# Identity and adapter handoff

## Choose a source

Use the pinned `studio/brand/` source for the named surface. The family mark is the open D and detached keyframe. Use the companion emblem for **DCC Buddy**. Select light for light surfaces, dark for dark surfaces, mono for one ink and the app tile for an unknown background. Never stretch, trim, tint, embellish or replace a wordmark with title lettering.

Allow at least one eighth of the symbol width around it. Below 16 px use a text label. Test family lockups at 144 px and product lockups at 192 px. If the space is smaller, use the appropriate symbol and adjacent system text. Prove the actual rendered size too.

## Adapter handoff

`studio/adapters/catalog.json` identifies adapters. `studio/adapters/hosts.json` holds the display names and original workflow briefs. A slug or repository name alone cannot prove artwork is ready. This package consumes the Maya and Blender variants selected in [the provenance file](../assets/studio.json). The copy command checks the pinned SHA-256 before writing. It never downloads, traces, re-renders or modifies the source.

| Placement | Variant | Studio canvas |
| --- | --- | --- |
| Desktop or README at 480 px and up, ideally 600 px | `lockup` | 1200 × 560 |
| Mobile or narrow card at 240–479 px | `compact` | 640 × 464 |
| Standalone illustration with adjacent host label | `workflow` | 560 × 460 |
| Small tile with adjacent host label | `icon` | 32 × 32 |

Select with `--variant`. Below 240 px use a workflow icon and host text. Below 16 px use text alone. For responsive READMEs use `picture` with the stable light asset as fallback. Preserve a 44 px touch target around a smaller icon. Verify an icon at 16, 32 and 48 px. Keep a narrow card legible instead of shrinking the wide header into a button. The product-only `--type dcc-buddy` copies the companion wordmark in either theme. For the historical host renderer, omit `--variant`.

- **Maya** shows a paper crane wing with a joint chain and control rings. Keep the name Maya legible.
- **Blender** shows the editable quad cage and the mirrored, subdivided gamepad. Keep the name Blender legible.
- For a capability without a named host use its own name, the correct family asset and at most one original operation diagram. Never pass off that arrangement as an adapter master.

Preserve the destination README path and one clear alt description. Compare light and dark, full width, a 600 px README example and the smallest target. Record version, source, license or outstanding clearance, modification scope, color differences, proof and reviewer decision by hash. Keep required runtime assets in packages and avoid adding documentation images to Python sdists.

## Compatibility

Retain `--type`, `--theme` and `--out`. Standard Studio calls omit legacy switches. `--require-host` is an explicit compatibility request. An upgraded installation with its preserved legacy renderer delegates that request to the original implementation, which may use old host marks. Check the existing host policy and authorization first. A standalone bundle contains no vendor library and requires a matching pinned host instead. Unknown types fail closed.

`--approved-raster` accepts an explicitly approved PNG or JPEG for archival wrapping. Preserve its original source, scope and digest. Label the result as embedded raster. This option does not authorize artwork generation or distribution. Never fall back to legacy art on an ordinary request.
