# Buddy Ink

Two independently selectable, static display faces for the DCC Buddy sticker set. Both files in each row carry the same TrueType outlines and advances.

| Family | CSS weight | Desktop | Web |
| --- | ---: | --- | --- |
| Buddy Ink | 400 | [BuddyInk.ttf](BuddyInk.ttf) | [BuddyInk.woff2](BuddyInk.woff2) |
| Buddy Ink Display | 650 | [BuddyInkDisplay.ttf](BuddyInkDisplay.ttf) | [BuddyInkDisplay.woff2](BuddyInkDisplay.woff2) |

Both families use the Regular subfamily so they can be selected by name. Use Buddy Ink for small or crowded captions. Buddy Ink Display has cut, flared ends, round shoulders, a slight lift across strokes and small changes in baseline. Start at 28 px or above for Display. Check line breaks when switching faces because the Latin advances differ.

- [Programmer captions](code.png) shows all 16 new captions in both weights. Each white or black strip is 240 × 108 px at actual size. The numbers are the Regular and Display pixel sizes, in that order. A two-pixel white outline protects the dark strokes.
- [Regular specimen](specimen.png) includes the 24 PM and crew captions plus 28 px and 20 px samples.
- [Han atlas](atlas.png) pairs each Regular glyph in ink with Display in blue. The first four pairs are 需、候、算、期.
- [A4 print sheet](print.png) is an RGB proof at 2480 × 3508 px, 300 dpi. Print at actual size. The four enlarged pairs are approximately 40 pt.

## Scope and origin

Version 0.110 is an AI-assisted design candidate for DCC Buddy, derived from Buddy Ink 0.100 in Studio 0.2.0-rc.1. Both faces retain the original 195 characters with unchanged contours and advances. The drawing sources were authored for this project as numeric centreline paths from scratch. No tracing, external font files, sampled contours, font conversion inputs or imported glyph outlines were used. The build expands the paths using Skia PathOps, converts curves and assembles the fonts with FontTools, and encodes WOFF2 with Brotli. Pillow renders proofs using the newly built faces. The colour palette comes from `studio/system.json`.

**Rights not cleared.** This delivery grants no public licence. Ownership, name availability, similarity to other work and distribution rights have not been independently reviewed. Document approval for any external use and its distribution terms.

Each face covers **229 Unicode characters** plus a separate missing-glyph symbol. [The UTF-8 inventory](charset.txt) lists 95 printable ASCII characters (including the initial space), 130 simplified Chinese characters and `！？。，` on three lines. The copy comes from the `画面文案` column of [PM](../wechat/pm/meanings.csv), [crew](../wechat/crew/meanings.csv) and [code](../wechat/code/meanings.csv) (column two for code). It also covers these original names and terms.

> 方糖 折角团 小L 小X 小C 团团催进度 和伙伴 纸鹤剧场 代码 艺术 绑定 动画 桌宠

### Programmer captions

The 34 additions follow the order in which they appear in the 16 captions.

> 跑行不是特性崩片祖传冲突周五线重启试黄鸭救退出编译最修仨测全绿谁写的

The paired sheet uses one or two lines at 36–48 px Regular and 33–48 px Display. Break English at word boundaries, keep both shortcut chords intact and keep the suffix `_final_v8` on one line. Leave room below the Latin baseline for underscores and descenders. Align lines on the visible ink of the whole phrase, including the white outline. Commas and stops occupy full cells even when the ink is on the left. Keep placement fixed during playback.

For the two 月 components in 崩, the crossbars are lighter than the frame. In 退 the left stem of 艮 is a separate path so expanding the return stroke cannot cancel it. The four tests for small-size rendering, contour structure, caption fit and character coverage use only the supplied fonts. The paired sheet is a typography proof. Sticker motion and palette quantization need a separate check.

This is a caption subset. Configure a fallback for other text. There is no manual hinting or pair kerning. Proofs use FreeType. Device rasterizers and physical print output still need checking before release.

## Rebuild or verify

Run from the repository root with uv. The script declares its pinned dependencies and uses an isolated environment.

```sh
uv run tools/font/run.py
uv run tools/font/run.py --test-only
```

The first command builds both faces, writes the character inventory and all four proofs and runs the tests. The second checks the existing files. No system font installation or sticker generation is involved.

## Add lettering

1. Edit [han.py](../../tools/font/han.py) for CJK or [latin.py](../../tools/font/latin.py) for Latin and punctuation. Each glyph starts with its stroke diameter, followed by one or more path strings. A pair of diameter and path overrides the width for one layer.
2. Draw on a 100-unit square, with y increasing downwards and the Latin baseline at 85. Each path starts with x and y. Subsequent coordinate pairs form lines. Use `Q` for quadratic curves, `C` for cubic curves, `Z` to close and `|` to lift the brush. The shared radicals at the top of the Han source can be reused.
3. Inspect the automatic Display cut. Add an optical alternate in [display.py](../../tools/font/display.py) when a character needs extra clearance or a different silhouette. Keep the shared character inventory intact.
4. Rebuild and check [the paired atlas](atlas.png) and complete phrases. [test_font.py](../../tools/font/test_font.py) checks copy coverage, naming, extents, dense glyph structure and decoded webfont parity at three sizes. Update the line breaks and proof layout in [proof.py](../../tools/font/proof.py) if the copy changes. After review, refresh the pinned font digest for the host and adapter manifests and the Studio review ledger in the release workspace.
