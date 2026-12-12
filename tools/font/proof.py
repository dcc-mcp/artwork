"""Proof the shipped TTF by itself. Pillow has no fallback face here."""

import csv
import json
import string
from functools import lru_cache

from PIL import Image, ImageDraw, ImageFont

from build import OUTPUT, STUDIO, VERSION
from han import HAN

SYSTEM = json.loads((STUDIO / "system.json").read_text(encoding="utf-8"))
COLORS = SYSTEM["color"]
BRAND = "方糖 折角团 小L 小X 小C 团团催进度 和伙伴 纸鹤剧场 代码 艺术 绑定 动画 桌宠"
PUNCTUATION = "！？。，"


def captions(pack):
    with (STUDIO / "wechat" / pack / "meanings.csv").open(encoding="utf-8-sig", newline="") as f:
        return [row["画面文案"] for row in csv.DictReader(f)]


@lru_cache
def font(size, display=False):
    name = "BuddyInkDisplay.ttf" if display else "BuddyInk.ttf"
    return ImageFont.truetype(str(OUTPUT / name), size, layout_engine=ImageFont.Layout.BASIC)


def proof():
    ink, paper, blue, gold, cyan, coral = (COLORS[k] for k in
                                          ("ink", "paper", "cobalt", "gold", "signal", "coral"))
    width, height = 1600, 1740
    page = Image.new("RGB", (width, height), paper)
    draw = ImageDraw.Draw(page)

    def line(x, y, text, size, fill=ink, align="ls", limit=None):
        face = font(size)
        box = draw.textbbox((x, y), text, font=face, anchor=align)
        if min(box[:2]) < 0 or box[2] > width or box[3] > height or (limit and box[2] > limit):
            raise ValueError((text, box))
        draw.text((x, y), text, font=face, anchor=align, fill=fill)

    draw.rectangle((0, 0, width, 322), fill=ink)
    line(72, 67, "DCC-MCP   /   DCC BUDDY", 27, cyan)
    line(1528, 67, "TYPE PROOF   /   " + VERSION, 27, paper, "rs")
    line(62, 233, "Buddy Ink", 151, paper, limit=931)
    line(1528, 229, "小L   小X   小C", 82, gold, "rs")
    line(72, 440, "团团催进度", 84)
    line(1528, 437, "方糖   折角团   和伙伴   纸鹤剧场", 52, blue, "rs")
    line(75, 516, "代码  /  艺术  /  绑定  /  动画  /  桌宠", 37)
    line(1528, 516, PUNCTUATION, 48, coral, "rs")

    def section(y, title, tag):
        draw.line((74, y, 1526, y), fill=ink, width=3)
        line(73, y+46, title, 27, blue)
        line(1526, y+46, tag, 24, blue, "rs")

    def grid(pack, start):
        for i, text in enumerate(captions(pack)):
            x, y = 74 + (i % 4) * 370, start + (i // 4) * 76
            line(x, y-4, f"{i+1:02}", 22, blue)
            line(x+46, y, text, 38, limit=x+356)

    section(570, "01   /   PM", "16 CAPTIONS    +    38 PX")
    grid("pm", 693)
    section(966, "02   /   CREW", "08 CAPTIONS    +    38 PX")
    grid("crew", 1089)
    section(1212, "03   /   LATIN  +  FIGURES", "A-Z    /    a-z    /    0-9")
    line(72, 1342, string.ascii_uppercase, 69)
    line(72, 1426, string.ascii_lowercase, 69)
    line(72, 1513, string.digits, 65, blue)
    line(1528, 1513, string.punctuation, 51, ink, "rs")
    draw.rectangle((0, 1575, width, height), fill=ink)
    for i, size in enumerate((28, 20)):
        y = 1645 + i * 54
        line(74, y, f"{size} PX", 21, gold)
        line(208, y, "这个需求需要多久   还剩多少   搭好了   好漂亮   方糖   纸鹤剧场   Buddy Ink   01 Il / 0O", size, paper)
    page.save(OUTPUT / "specimen.png")



def print_proof():
    """A4 sheet with a quiet border for printers without edge-to-edge support."""
    navy, blue, gold, white = (COLORS[k] for k in ("ink", "cobalt", "gold", "ivory"))
    page = Image.new("RGB", (2480, 3508), "white")
    d = ImageDraw.Draw(page)

    def line(x, y, text, size, color=navy, *, display=True, anchor="ls", limit=2350):
        face = font(size, display)
        box = d.textbbox((x, y), text, font=face, anchor=anchor)
        if box[0] < 118 or box[2] > limit or box[3] > 3390:
            raise ValueError((text, box))
        d.text((x, y), text, font=face, fill=color, anchor=anchor)

    def label(y, left, right):
        d.line((145, y, 2335, y), navy, 4)
        line(144, y+76, left, 46, blue, display=False)
        line(2335, y+76, right, 40, blue, display=False, anchor="rs")

    line(145, 192, "DCC-MCP    /    DCC BUDDY", 46, blue, display=False)
    line(2335, 192, "A4    /    300 DPI    /    " + VERSION, 41, blue, display=False, anchor="rs")
    line(132, 463, "Buddy Ink Display", 215)
    d.rounded_rectangle((142, 565, 2338, 1110), 52, navy)
    line(227, 822, "什么时候给我？", 225, white)
    line(227, 1010, "方糖   /   折角团   /   小L   小X   小C   /   纸鹤剧场", 87, gold)
    label(1210, "01    /    REGULAR  +  DISPLAY", "40 PT")
    for pos, char in enumerate("需候算期"):
        x = 166 + pos*561
        line(x, 1508, char, 167, display=False)
        line(x+204, 1508, char, 167, blue)
    label(1615, "02    /    STICKER COPY", "PM  01-16    /    CREW  01-08")
    for i, copy in enumerate(captions("pm")+captions("crew")):
        x = 143 + (i % 3)*748
        line(x, 1823 + (i//3)*114, copy, 76, limit=x+698)
    label(2720, "03    /    LATIN  +  FIGURES", "DISPLAY")
    line(138, 2940, string.ascii_uppercase, 94)
    line(138, 3070, string.ascii_lowercase, 98)
    line(140, 3202, string.digits, 98, blue, limit=980)
    line(996, 3202, string.punctuation, 65)
    d.line((145, 3280, 2335, 3280), navy, 4)
    line(145, 3350, "团团催进度    和伙伴    代码    艺术    绑定    动画    桌宠", 48)
    line(2335, 3350, "BUDDY INK    /    01", 37, blue, display=False, anchor="rs")
    page.save(OUTPUT / "print.png", dpi=(300, 300))


# Break only on semantic boundaries. Preserve the CSV text, including spaces
# between Latin words. A break can consume the visual width of a space.
CODE_BREAKS = {2: 11, 3: 7, 4: 4, 5: 5, 12: 3, 13: 5, 15: 6, 16: 4}


def code_lines(number, copy):
    cut = CODE_BREAKS.get(number)
    if cut is None:
        return (copy,)
    return copy[:cut].rstrip(), copy[cut:].lstrip()


def caption_tile(lines, display):
    """Measure actual ink, including low underscores and hanging punctuation."""
    width, height = 240, 108
    for size in range(42 if len(lines) == 2 else 48, 27, -1):
        face = font(size, display)
        if any(face.getlength(line) > 222 for line in lines):
            continue
        tile = Image.new("RGBA", (width, height))
        draw = ImageDraw.Draw(tile)
        for i, line in enumerate(lines):
            # FreeType's logical advance includes the unused part of a full
            # punctuation cell. Centre on the visible letters instead.
            mask, (dx, dy) = face.getmask2(line, anchor="ls")
            left, top, right, bottom = mask.getbbox()
            x = (width - left - right) // 2 - dx
            y = (height // len(lines) * (2*i + 1) - top - bottom) // 2 - dy
            draw.text((x, y), line, COLORS["ink"], face, anchor="ls",
                      stroke_width=2, stroke_fill="white")
        return tile, size
    raise ValueError(f"Caption needs another break: {lines}")


def code_proof():
    """Show the two actual 240 px caption strips at 1:1 scale."""
    ink, blue, paper = (COLORS[k] for k in ("ink", "cobalt", "paper"))
    page = Image.new("RGB", (1100, 1260), SYSTEM["theme"]["light"]["inset"])
    d = ImageDraw.Draw(page)
    d.rectangle((0, 0, 1100, 126), fill=ink)
    d.text((40, 58), "Buddy Ink   /   CODE", paper, font(44, True), anchor="ls")
    d.text((1060, 55), f"240 PX    /    {VERSION}", COLORS["gold"], font(23), anchor="rs")
    d.text((40, 100), "01-16     Regular 400  /  Display 650     +     2 PX", paper, font(23), anchor="ls")
    for i, copy in enumerate(captions("code")):
        x, y = 40 + (i % 4) * 260, 178 + (i // 4) * 277
        sizes = []
        for j, bg in enumerate(("white", "black")):
            tile, size = caption_tile(code_lines(i + 1, copy), bool(j))
            sizes.append(size)
            pos = (x, y + j * tile.height)
            d.rectangle((*pos, x + tile.width - 1, pos[1] + tile.height - 1), fill=bg)
            page.paste(tile, pos, tile)
        d.text((x, y-11), f"{i+1:02}", blue, font(21, True), anchor="ls")
        d.text((x+240, y-11), f"{sizes[0]} / {sizes[1]} PX", ink, font(19), anchor="rs")
    page.save(OUTPUT / "code.png")


def atlas():
    ink, blue = COLORS["ink"], COLORS["cobalt"]
    chars = list(dict.fromkeys("需候算期" + "".join(HAN)))
    page = Image.new("RGB", (1740, 160+136*((len(chars)+7)//8)), "white")
    d = ImageDraw.Draw(page)
    d.text((36, 25), "Buddy Ink   /   Regular", ink, font(41))
    d.text((890, 25), "Buddy Ink Display   /   " + VERSION, blue, font(41, True))
    for i, char in enumerate(chars):
        x, y = 32 + (i%8)*211, 124 + (i//8)*136
        d.line((x, y-18, x+184, y-18), SYSTEM["theme"]["light"]["line"], 2)
        for j, fill in enumerate((ink, blue)):
            d.text((x+j*94, y+78), char, fill, font(90, bool(j)), anchor="ls")
    page.save(OUTPUT / "atlas.png")


if __name__ == "__main__":
    proof()
    atlas()
    print_proof()
    code_proof()
