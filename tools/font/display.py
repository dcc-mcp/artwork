"""Display alternates and a folded, pressure-flared nib for exposed stroke tips."""

from math import hypot

import pathops
from fontTools.svgLib.path import parse_path

from han import HAN
from latin import BOWL, LATIN

# Optical alternates. Keep thin internal bars, strengthen outer silhouettes.
ALTERNATES = {
    "需": (6.6, "19 9 Q48 11 81 8|10 39 11 23 91 21 89 37|50 23 50 44",
           (5.6, "23 32 37 34|23 43 37 45|63 32 77 33|63 43 77 44"),
           "7 56 92 54|47 55 41 68|15 69 15 92|15 69 86 67 86 89 Q86 96 76 91|39 69 39 91|62 68 62 89"),
    "候": (7.2, "26 9 Q21 31 7 44|16 33 16 91", (6.7, "31 31 31 82"),
           "46 15 81 13 78 32|43 34 92 31|55 39 Q52 48 43 56|52 47 86 45"
           "|42 66 92 63|68 47 Q68 80 42 92|68 65 Q78 84 92 89"),
    "算": (6.5, "24 7 10 24|20 14 42 12|31 13 36 21|60 7 51 22|56 14 91 12|71 13 76 20"
           "|21 31 21 64 78 63 78 35 72 29 Z", (5.8, "22 42 77 41|22 53 77 52"),
           (7.1, "8 78 92 75|36 65 Q37 84 20 93|65 64 65 92")),
    "期": (7.1, "8 23 49 22|17 9 17 66|40 8 40 65|7 66 48 65|21 76 9 89|36 76 44 85",
           (6.5, "18 37 40 36|18 51 40 50"),
           "52 91 Q62 78 62 51 L62 14 89 12 89 86 Q89 95 78 90|63 38 88 37|62 61 88 60"),
    "团": (8.4, "12 14 12 84 Q12 91 19 91 L88 88 88 24 74 10 Z"
           "|25 41 Q53 40 75 37|58 24 58 68 Q58 80 46 74|56 41 Q42 60 24 67"),
    "方": (9, "42 8 54 19|10 32 Q52 32 90 27|41 32 Q41 72 11 91"
           "|40 52 80 48 Q78 72 74 82 Q70 95 51 86"),
    "小": (9.6, "49 9 Q53 54 50 80 Q49 95 30 85|26 32 Q22 53 9 67|72 30 Q84 43 91 64"),
    "一": (11, "9 55 Q48 55 91 45"),
    "了": (9.6, "14 18 Q44 18 84 12 Q67 31 46 43 Q56 65 50 82 Q45 95 26 85"),
    "个": (9.7, "48 10 Q35 35 9 48|49 10 Q68 32 91 42|50 43 48 91"),
    "B": (10.6, "0 80 0 17 Q41 6 41 28 Q41 43 19 46 L1 48|20 46 C61 41 61 88 0 80"),
    "I": (10.5, "0 17 33 14|16 16 16 79|0 81 34 78"),
    "q": (10, BOWL, "42 36 42 98"),
    "y": (10.1, "0 37 Q8 60 21 78|40 36 18 84 Q11 102 0 97"),
}

# Bounces in design units, fixed across platforms and line breaks.
HIGH = "么候我个要你又期超进剩天上会下节版别改再对收过交听好住调亮方团催伙鹤代绑画跑是传五试出仨谁BInkacefijoprtvw"
LOW = "时给这求久怎预度还今能拉看细小先就点来验通于付搭稳起漂折角伴纸场艺定桌行特崩祖突线鸭退编全写Udxbygq"


def nib(x, y, dx, dy, width):
    """A rounded heel widening to an oblique cut, in a local tangent frame."""
    length = hypot(dx, dy)
    u, v = width * dx / length, width * dy / length
    tip = pathops.Path()
    tip.moveTo(-0.62, -0.36)
    tip.quadTo(-0.45, -0.5, 0.01, -0.69)
    tip.quadTo(0.25, -0.79, 0.38, -0.54)
    tip.lineTo(0.77, 0.28)
    tip.quadTo(0.92, 0.70, 0.42, 0.66)
    tip.quadTo(-0.39, 0.49, -0.62, 0.36)
    tip.close()
    if not tip.clockwise:
        tip.reverse()
    return tip.transform(u, v, -v, u, x, y)


def stroke_tips(strokes, weight, is_latin):
    """Select long, free terminals. Skip short dots, closed bowls and internal joins."""
    paths = []
    for stroke in strokes.split("|"):
        path = pathops.Path()
        parse_path("M" + stroke, path.getPen())
        paths.append(path.transform(10, 0, 0, -10, 0, 850))
    for path in paths:
        segments = list(path.segments)
        if segments[-1][0] == "closePath":
            continue
        points = path.points
        for end, before in ((-1, -2), (0, 1)):
            x, y = points[end]
            px, py = points[before]
            dx, dy = x - px, y - py
            if hypot(dx, dy) < weight * (1.2 if is_latin else 2.25):
                continue
            # One cut per stroke, keeping a round shoulder at the opposite end.
            if end == 0 and (len(points) == 2 or is_latin):
                continue
            yield x, y, dx, dy


def display_outline(char, design, expand):
    latin = char in LATIN
    diameter, *layers = ALTERNATES.get(char, design)
    # Ink compensation for stacked horizontals and narrow counters.
    gain = 1.29 if latin else min(1.30, 1.09 + (diameter - 6.2) * 0.068)
    if char in "给这多怎超度还拉会就来对验终交在好接稳住起记糖和伴剧码绑定宠跑特性传线试救退修绿谁的":
        gain = min(gain, 1.125)
    weighted = []
    for layer in layers:
        width, strokes = (diameter, layer) if isinstance(layer, str) else layer
        weighted.append((width * gain, strokes))
    ink = pathops.Path()
    for width, strokes in weighted:
        for stroke in strokes.split("|"):
            segment = expand(width, stroke)
            ink = pathops.op(ink, segment, pathops.PathOp.UNION, clockwise=True)
    accents = pathops.Path()
    for width, strokes in weighted:
        w = width * 10
        for x, y, dx, dy in stroke_tips(strokes, w, latin):
            radius = w / hypot(dx, dy)
            # There must be air beyond the tip and on both sides of the flare.
            if any(ink.contains((x + (a*dx - b*dy)*radius, y + (a*dy + b*dx)*radius))
                   for a in (0, 0.6, 1.1)
                   for b in (-1, 0, 1) if a or b):
                continue
            accents.addPath(nib(x, y, dx, dy, w))
    if accents.points:
        accents.simplify(clockwise=True)
        ink = pathops.op(ink, accents, pathops.PathOp.UNION, clockwise=True)
    bounce = 15 if char in HIGH else -13 if char in LOW else 0
    if latin:
        return ink.transform(1, 0.012, 0.073, 1, -25, bounce * 0.65)
    # A little lift to the brush. Keep side bearings within the full-width cell.
    lean = 0.029 if char in HAN and diameter < 7.3 else 0.052
    ink = ink.transform(0.966, 0.027, lean, 0.99, 17 - lean*350, bounce - 10)
    left, _, right, _ = ink.bounds
    scale = min(1, 942 / (right - left))
    shift = max(29 - left*scale, min(971 - right*scale, 500*(1-scale)))
    return ink.transform(scaleX=scale, translateX=shift)
