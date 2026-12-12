"""Check actual copy, exported outlines, and small-size rendering."""

import unittest
from io import BytesIO

import pathops
from fontTools.ttLib import TTFont
from PIL import Image, ImageColor, ImageFont

from build import DESIGNS, OUTPUT, VERSION
from han import HAN
from proof import BRAND, COLORS, PUNCTUATION, caption_tile, captions, code_lines, font


class BuddyInkTest(unittest.TestCase):
    display = False

    def setUp(self):
        self.family = "Buddy Ink Display" if self.display else "Buddy Ink"
        stem = OUTPUT / self.family.replace(" ", "")
        self.ttf = TTFont(stem.with_suffix(".ttf"), checkChecksums=2)
        self.web = TTFont(stem.with_suffix(".woff2"))
        self.addCleanup(self.ttf.close)
        self.addCleanup(self.web.close)

    def test_repertoire(self):
        pm, crew, code = (captions(pack) for pack in ("pm", "crew", "code"))
        self.assertEqual((len(pm), len(crew), len(code)), (16, 8, 16))
        legacy = set(range(32, 127)) | set(map(ord, "".join(pm + crew) + BRAND + PUNCTUATION))
        self.assertEqual(len(legacy), 195)
        required = legacy | set(map(ord, "".join(code)))
        self.assertEqual((len(required), len(HAN)), (229, 130))
        for face in (self.ttf, self.web):
            cmap = face.getBestCmap()
            self.assertEqual(face["name"].getDebugName(1), self.family)
            self.assertEqual(face["OS/2"].usWeightClass, 650 if self.display else 400)
            self.assertEqual(face["name"].getDebugName(5), "Version " + VERSION)
            self.assertAlmostEqual(face["head"].fontRevision, float(VERSION), places=4)
            self.assertEqual(required, set(cmap))
            self.assertEqual(set(cmap), set(map(ord, DESIGNS)))
            self.assertEqual(len(set(cmap.values())), len(cmap))

    def test_character_list(self):
        groups = (OUTPUT / "charset.txt").read_text(encoding="utf-8").splitlines()
        self.assertEqual([len(group) for group in groups], [95, 130, 4])
        self.assertEqual(groups[0], "".join(map(chr, range(32, 127))))
        self.assertEqual(groups[1], "".join(HAN))
        self.assertEqual(groups[2], PUNCTUATION)
        self.assertEqual(set(map(ord, "".join(groups))), set(self.ttf.getBestCmap()))

    def test_code_captions(self):
        for number, copy in enumerate(captions("code"), 1):
            with self.subTest(number=number, text=copy):
                lines = code_lines(number, copy)
                self.assertIn(copy, ("".join(lines), " ".join(lines)))
                self.assertTrue(all(line and line[0] not in PUNCTUATION for line in lines))
                tile, size = caption_tile(lines, self.display)
                self.assertGreaterEqual(size, 32)
                self.assertEqual(tile.size, (240, 108))
                left, top, right, bottom = tile.getbbox()
                self.assertGreaterEqual(min(left, 240-right), 8)
                self.assertGreaterEqual(min(top, 108-bottom), 2)
                if len(lines) == 2:
                    self.assertIsNone(tile.crop((0, 53, 240, 55)).getbbox(), copy)
                for bg in ("black", "white"):
                    page = Image.new("RGB", tile.size, bg)
                    page.paste(tile, mask=tile)
                    pixels = set(page.get_flattened_data())
                    self.assertIn(ImageColor.getrgb(COLORS["ink"]), pixels)
                    if bg == "black":
                        self.assertIn((255, 255, 255), pixels)

    def test_code_proofs(self):
        for name, expected in (("code.png", (1100, 1260)), ("atlas.png", (1740, 2472))):
            with Image.open(OUTPUT / name) as page:
                self.assertEqual(page.size, expected)
                page.verify()

    def test_geometry(self):
        self.assertEqual(self.ttf.getBestCmap(), self.web.getBestCmap())
        self.assertEqual(self.ttf["hmtx"].metrics, self.web["hmtx"].metrics)
        for cp, name in self.ttf.getBestCmap().items():
            with self.subTest(char=chr(cp)):
                glyph = self.ttf["glyf"][name]
                if cp == 32:
                    self.assertEqual(glyph.numberOfContours, 0)
                    continue
                self.assertGreater(glyph.numberOfContours, 0)
                width, left = self.ttf["hmtx"][name]
                self.assertEqual(left, glyph.xMin)
                self.assertGreater(left, 0)
                self.assertLess(glyph.xMax, width)
                self.assertGreaterEqual(glyph.yMin, self.ttf["hhea"].descent)
                self.assertLessEqual(glyph.yMax, self.ttf["hhea"].ascent)
                self.assertEqual(glyph.coordinates, self.web["glyf"][name].coordinates)
                self.assertEqual(glyph.endPtsOfContours, self.web["glyf"][name].endPtsOfContours)
                if cp > 127:
                    self.assertEqual(width, 1000)

    def test_small_raster(self):
        # Round-trip the web format through the decoder before loading in FreeType.
        self.web.flavor = None
        buf = BytesIO()
        self.web.save(buf)
        for size in (20, 28, 38):
            web = ImageFont.truetype(BytesIO(buf.getvalue()), size, layout_engine=ImageFont.Layout.BASIC)
            for char in DESIGNS:
                if char == " ":
                    continue
                mask = font(size, self.display).getmask(char)
                self.assertIsNotNone(mask.getbbox(), char)
                self.assertEqual(bytes(mask), bytes(web.getmask(char)), char)

    def test_enclosures(self):
        # A collapsed outer contour would change 团 into 才.
        mask = font(100, self.display).getmask("团")
        x, y, w, h = mask.getbbox()
        self.assertGreater(w - x, 78)
        self.assertGreater(h - y, 78)

    def test_dense_han(self):
        # Check disconnected strokes and counters separately. The rain radical
        # in Display detaches the top bar. Both cuts need four distinct dots.
        structures = {"需": (7 if self.display else 6, 0), "候": (3, 0),
                      "算": (3, 4), "期": (4, 5),
                      "能": (4, 2), "跑": (2, 2), "就": (6 if self.display else 7, 1),
                      "行": (4, 0), "退": (3, 2), "出": (1, 0), "仨": (4, 0),
                      "崩": (3, 4), "编": (5, 4), "译": (3 if self.display else 4, 1),
                      "谁": (4, 3), "写": (3, 0), "的": (3, 2)}
        for char, expected in structures.items():
            path = pathops.Path()
            self.ttf.getGlyphSet()[self.ttf.getBestCmap()[ord(char)]].draw(path.getPen())
            contours = list(path.contours)
            solids = sum(c.clockwise for c in contours)
            self.assertEqual((solids, len(contours)-solids), expected, char)

    def test_specimen(self):
        with Image.open(OUTPUT / ("print.png" if self.display else "specimen.png")) as page:
            self.assertEqual(page.size, (2480, 3508) if self.display else (1600, 1740))
            if self.display:
                self.assertAlmostEqual(page.info["dpi"][0], 300, places=1)
            page.verify()


class BuddyInkDisplayTest(BuddyInkTest):
    display = True


if __name__ == "__main__":
    unittest.main(verbosity=2)
