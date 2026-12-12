"""Compile the Buddy Ink stroke library to TrueType and WOFF2."""

from pathlib import Path

import pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont

from display import display_outline
from han import HAN
from latin import LATIN, WIDE

STUDIO = Path(__file__).resolve().parents[2] / "studio"
OUTPUT = STUDIO / "font"
FAMILY = "Buddy Ink"
VERSION = "0.110"
DESIGNS = {" ": (), **LATIN, **HAN, **WIDE}
MISSING = (6, "13 13 13 87 87 87 87 13 Z|32 32 68 68|68 32 32 68")


def expand(diameter, *layers):
    """Round the ends and corners, then resolve overlaps in font coordinates."""
    ink = pathops.Path()
    for layer in layers:
        width, strokes = (diameter, layer) if isinstance(layer, str) else layer
        path = pathops.Path()
        parse_path("M" + strokes.replace("|", "M"), path.getPen())
        path = path.transform(10, 0, 0, -10, 0, 850)
        path.stroke(width * 10, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
        path.convertConicsToQuads(0.35)
        ink.addPath(path)
    original = ink.bounds
    ink.simplify(clockwise=True)
    if any(abs(a - b) > 2 for a, b in zip(original, ink.bounds)):
        raise ValueError(f"Stroke lost while merging {layers!r}")
    return ink


def glyph(char, design, display=False):
    pen = TTGlyphPen(None)
    if not design:
        return pen.glyph(), (310, 0)
    outline = display_outline(char, design, expand) if display else expand(*design)
    advance = 1000
    if char in LATIN:
        left, _, right, _ = outline.bounds
        margin = 38 if char in "AVWTYvwyx" else 54
        if char in "ijl.,:;'!\"|":
            margin = 79
        advance = round(right - left + 2 * margin)
        if char.isdigit():
            advance = 724 if display else 640
        outline = outline.transform(translateX=(advance - right - left) / 2)
    outline.draw(Cu2QuPen(pen, max_err=0.7))
    shape = pen.glyph()
    shape.recalcBounds(None)
    return shape, (advance, shape.xMin)


def write_charset():
    groups = ("".join(map(chr, range(32, 127))), "".join(HAN), "".join(WIDE))
    (OUTPUT / "charset.txt").write_text("\n".join(groups) + "\n", encoding="utf-8", newline="\n")


def build(display=False):
    family = FAMILY + (" Display" if display else "")
    stem = family.replace(" ", "")
    cmap = {ord(ch): "space" if ch == " " else f"uni{ord(ch):04X}" for ch in sorted(DESIGNS)}
    shapes, metrics = {}, {}
    shapes[".notdef"], metrics[".notdef"] = glyph(None, MISSING)
    for cp, name in cmap.items():
        shapes[name], metrics[name] = glyph(chr(cp), DESIGNS[chr(cp)], display)
    builder = FontBuilder(1000, isTTF=True)
    builder.setupGlyphOrder(list(shapes))
    builder.setupCharacterMap(cmap)
    builder.setupGlyf(shapes)
    builder.setupHorizontalMetrics(metrics)
    builder.setupHorizontalHeader(ascent=900, descent=-250, lineGap=0)
    builder.setupNameTable({
        "familyName": family, "styleName": "Regular", "fullName": family + " Regular",
        "psName": stem + "-Regular", "uniqueFontIdentifier": VERSION + ";" + stem + "-Regular",
        "version": "Version " + VERSION,
        "description": "Original hand-authored centreline display lettering. Candidate.",
        "licenseDescription": "Rights not cleared. No public license granted. See README.md.",
    })
    builder.setupOS2(version=4, sTypoAscender=900, sTypoDescender=-250, sTypoLineGap=0,
                     usWinAscent=900, usWinDescent=250, sxHeight=550, sCapHeight=750,
                     usWeightClass=650 if display else 400, fsType=0, fsSelection=0xC0)
    builder.setupPost()
    builder.setupMaxp()
    builder.font.recalcTimestamp = False
    builder.font["head"].created = builder.font["head"].modified = 3879878400
    builder.font["head"].fontRevision = float(VERSION)
    OUTPUT.mkdir(exist_ok=True)
    ttf = OUTPUT / (stem + ".ttf")
    builder.save(ttf)
    with TTFont(ttf, recalcTimestamp=False) as web:
        web.flavor = "woff2"
        web.save(ttf.with_suffix(".woff2"))
    print(f"Built {family} with {len(cmap)} characters including {len(HAN)} Han.")


if __name__ == "__main__":
    build()
    build(display=True)
    write_charset()
