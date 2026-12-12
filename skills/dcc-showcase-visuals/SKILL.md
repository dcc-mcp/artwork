---
name: dcc-showcase-visuals
description: Design original workflow illustrations, capability previews and before/after visuals for DCC-MCP READMEs and marketplace listings. Use for an explanatory image, including DCC Buddy examples. Actual interface evidence needs real capture.
---

# Explain one real workflow

Before design work, follow the [Artwork source and cross-platform checks](references/studio.md).

1. Inspect the documented capability, representative input and actual output. Name the host and the operation. Decide what a reader should be able to recognize at README width.
2. Follow the [showcase contract](references/showcase-contract.md). Complete the [brief](references/prompt-template.md) for original drawing, diagram or approved local source material. Do not require a generation service, download artwork or reuse vendor marks.
3. Show the relevant change with matched framing. Use a native diagram for exact topology. For an adapter identity use the pinned Studio handoff. When documenting a real interface use a scoped capture. Never pass an illustration, rendered concept or replay off as a screenshot.
4. If a raster is needed, keep the editable source and use the local optimizer on a flattened 16:9 export with Pillow already available.

```sh
python scripts/optimize_showcase.py INPUT.png docs/images/SKILL-showcase.webp
```

5. Inspect the optimized image at destination size. Supply one relative README image, useful alt text, provenance and review status. Keep publication a separate authorized step.
