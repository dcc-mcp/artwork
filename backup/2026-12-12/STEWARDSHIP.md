# Stewardship and release

## What can ship?

| State | Examples | Distribution rule |
| --- | --- | --- |
| Historical reference | Channel avatar crop, prior masters, unselected mascot and cube directions | Preserve provenance and original bytes. Inclusion in the archive is not a license or an endorsement. Do not package history into clients. |
| Candidate | Both role SVGs and exports at `0.1.0-rc.1` | Public design review and test builds; not a production brand release. A digest identifies exact bytes, not approval. |
| Approved snapshot | Future tag/commit plus explicitly accepted master and export hashes | A named consumer pins a version and digests. Keep rollback pins. |
| Derivative | Future avatars, badges, motion, stickers, merchandise | New file/ID and link to a parent; request separate review and rights clearance for its distribution/use. |

Record the origin, date, owner or source contact, original file, SHA-256, allowed uses and decision for each intake. If terms are unknown, mark them **review required**. Do not assume that the core repository's software license grants trademark, third-party image or commercial merchandise rights. Preserve existing license notices. The owner authorized publication of the DCC-MCP design archive. For new intake, retain upstream notices, distinguish first-party work from third-party references, and keep uncleared material out of Git history. Do not include account dashboards, screenshots with private metadata or credentials in a public asset release.

## Promote a candidate

1. Review the parent study and the role variants on white and navy, as one ink, at 16/32/48 px, and under a circular crop. Confirm both role assignments, not just the palette.
2. For a material change to geometry, colors or the export contract, update the art revision, catalog and decision record together. Generate and verify a candidate snapshot. Do not overwrite a previous approved release.
3. Record who approved the exact master and release-export SHA-256s, when, and for which surfaces. For a stable art revision set `status: approved` and an `approval` object (`by`, `date`, `evidence`) in the catalog; the evidence should link to that review record. Do not infer approval from a version number or a successful test. If a public tag is proposed, confirm remote owner, visibility, asset rights and naming before publishing it.
4. When explicitly authorized, create an immutable release with the checked files and manifest (and optionally an archive checksum). Use the artwork version, **not the core crate version**. Store the actual resolved release/commit and expected digests in consumer changes. Never use a floating `latest` URL, a screenshot or an image search result as a build dependency.
5. In a consumer change, verify the exported bytes against that snapshot, vendor **only** the chosen files, and test the final packaged binary/asset, including the role identity. To roll back, restore the previous pin and its matching bytes. Rebuilding a binary must not regenerate art.

## Ownership and downstream handoff

This public archive records design history and role exports. The original core, desktop and integration repositories retain their runtime asset paths. Archive intake does not remove upstream files, rewrite their releases, or approve a candidate. Consumers should move to a pinned art revision in a separate reviewed change; never fetch this repository during a product build.

## Future lines

Start with the [intake template](templates/derivative.json), choose the actual family or role parent, and remove the sample values. Add a derivative under `derivatives/<line>/<asset>/` only when it actually exists. Each entry needs a stable ID, parent role/family and revision, editable source, owner, permission/status, intended surface, palette deviations, proof at target size, and export hashes. Review marks in monochrome as well as in color. Do not invent an owner for a legacy reference.

If a prior persona, avatar or campaign is known only by a nickname, request the original file or canonical repository before adding it. A superficially similar mascot is not evidence that the two are the same design.
