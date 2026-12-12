"""Tailored clothing, articulated limbs and two exchangeable palm props."""

import itertools
from math import cos, pi, sin

from forms import TAU, Form, V


def coat(x):
    f = Form("Quilt" if x else "Jacket")
    f.oval("skin", (0, 0, 211), (21, 21, 25))
    if x:
        profile = [
            (87, 76, 48),
            (90, 78, 50),
            (105, 73, 48),
            (145, 55, 39),
            (180, 47, 34),
            (196, 40, 30),
            (207, 24, 22),
        ]
        f.loft("mint", profile, n=72)
        for i in range(16):
            a = i * TAU / 16
            f.oval("mint", (64 * sin(a), -41 * cos(a), 90), (16, 10, 11), (0, 0, 360 * i / 16))
        for i in range(-6, 6):
            for d in (-1, 1):
                path = []
                for j in range(27):
                    h = 91 + 4 * j
                    for a0, a1 in itertools.pairwise(profile):
                        if a0[0] <= h <= a1[0]:
                            _, r, b = V(a0).lerp(V(a1), (h - a0[0]) / (a1[0] - a0[0]))
                            break
                    a = (i + d * j / 12) * TAU / 12
                    path.append(((r + 0.45) * sin(a), -(b + 0.48) * cos(a), h))
                f.stitch(path, 0.61, "embroidery")
        f.loft("sage", [(196, 29, 25), (201, 35, 30), (211, 34, 28), (216, 26, 24)])
        f.line("sage", [(0, -51, 88), (0, -41, 140), (0, -34, 190), (0, -30, 211)], 1.1)
        for h, b in [(120, 45), (153, 39), (184, 34)]:
            for d in (-1, 1):
                f.oval("coral", (0, -b - 4 + (d * 1.4), h), (15, 3.9, 3.7), (0, 41 * d, 0), 0.76)
            f.oval("gold", (0, -b - 9, h), (2, 1.3, 2), n=12)
        # The quilt folds down into a V yoke at the back.
        for s in (-1, 1):
            f.line("sage", [(0, 39, 153), (s * 16, 35, 164), (s * 30, 27, 175), (s * 39, 18, 183)], 2.1)
            f.stitch([(s * i * 4, 38 - 0.36 * i * i, 157 + i * 3) for i in range(8)], 0.56)
        f.place((42, -42, 114), (8, -6, 19))
        f.box("wine", (0, 0, 0), (42, 10, 37), 5)
        f.line("berry", [(-20, -5, 13), (-2, -7, -2), (20, -5, 13)], 2)
        f.oval("brass", (0, -8, -1), (2.6, 1.7, 2.6), n=16)
        for d in (-1, 1):
            f.stitch([(d * (5 + i * 3), -5.2, -3 - i * 2.5) for i in range(5)])
    else:
        f.loft("teal", [(104, 60, 39), (107, 61, 40), (162, 49, 34), (186, 47, 31), (204, 26, 23)])
        f.oval("milk", (0, -30, 156), (17, 10, 49), e=0.55)
        for s in (-1, 1):
            f.line(
                "piping",
                [(17 * s, -39, 105), (13 * s, -39, 147), (10 * s, -37, 181), (17 * s, -29, 202)],
                2.6,
            )
            f.stitch([((21 - i * 0.46) * s, -39 + i * 0.23, 108 + i * 5) for i in range(16)], 0.64)
            f.line("silver", [(s * 15, -36, 191), (s * 8, -42, 177), (0, -45, 167)], 1.65)
            f.place((s * 36, -31, 133), (7, 0, 24 * s))
            f.box("piping", (0, 0, 0), (25, 6, 31), 3)
            f.box("teal", (0, -3, 0), (23, 4, 28), 2)
            f.box("piping", (0, -6, 10), (24, 3, 10), 1.5)
            f.oval("gold", (0, -8, 8), (1.6, 1, 1.6), n=12)
            f.place()
            f.sweep(
                "cobalt",
                [
                    (s * 5, -37, 180, 1),
                    (s * 20, -36, 198, 10),
                    (s * 40, -29, 192, 9),
                    (s * 45, -24, 183, 0.6),
                ],
                0.5,
                5,
            )
            f.stitch([((12 + i * 4) * s, -42 + i * 1.5, 188 + 6 * sin(i * pi / 7)) for i in range(8)])
        f.loft("cobalt", [(193, 37, 30), (200, 35, 30), (210, 27, 25)])
        f.loft("piping", [(172, 49, 34), (175, 50, 35), (178, 49, 34)])
        f.loft("piping", [(105, 61, 40), (109, 62, 41), (112, 61, 40)])
        f.box("seam", (0, -43, 151), (14, 3, 14), 2)
        f.oval("brass", (0, -46, 162), (4, 3, 9))
        for s in (-1, 1):
            f.stitch([(s * 49 * sin(i * 0.1), 35 * cos(i * 0.1), 175) for i in range(14)], 0.72)
            f.line("piping", [(0, 39, 106), (s * 3, 37, 131), (0, 33, 167)], 1.1)
        for d in (-1, 1):
            f.box("coral", (8 * d, -50, 151), (5, 7, 20), 2)
            f.box("coral", (0, -50, 151 + d * 8), (16, 6, 5), 2)
    return f


def leg(s, x):
    upper, lower, boot = Form("Shorts"), Form("Shin"), Form("Boot")
    upper.place((s * 28, 0, 0))
    lower.place((s * 30, 0, 0))
    boot.place((s * 33, 0, 0), (0, 0, 8 * s))
    r = 20 if x else 30
    upper.loft("denim", [(58, r, r), (63, r + 1, r + 2), (105, 26, 27), (118, 24, 25)], exponent=0.78)
    lower.loft(
        "denim", [(48, r, r + 2), (50, r + 1, r + 3), (59, r + 1, r + 3), (72, r - 2, r)], exponent=0.8
    )
    lower.oval("skin", (0, 0, 42), (18, 18, 24))
    if not x:
        upper.place((s * 52, -19, 78), (0, 0, s * 34))
        upper.box("seam", (0, 0, 0), (26, 10, 32), 3)
        upper.box("denim", (0, -6, 9), (26, 4, 13), 2)
        upper.oval("brass", (0, -9, 6), (2, 1.4, 2), n=14)
        for d in (-1, 1):
            upper.stitch([(d * 11, -5.2, -12 + i * 4) for i in range(5)])
    boot.loft("leather", [(7, 24, 27), (28, 23, 24), (41, 23, 23), (44, 21, 21)], exponent=0.72)
    boot.loft("amber", [(35, 23, 24), (38, 24, 25), (44, 24, 24), (46, 22, 22)], exponent=0.72)
    boot.oval("leather", (0, -15, 17), (28, 33, 16), e=0.78, n=32)
    boot.loft("sole", [(0, 27, 36), (2, 28, 37), (8, 29, 38), (10, 28, 37)], (0, -11, 0), 0.7)
    boot.loft("amber", [(8, 29, 38), (10, 29.5, 38.5), (12, 28, 37)], (0, -11, 0), 0.7)
    boot.stitch([(27 * sin(a * 0.13), -15 - 33 * cos(a * 0.13), 13) for a in range(-12, 13)], 0.7)
    boot.box("leather", (0, 22, 31), (12, 6, 28), 2)
    for side in (-1, 1):
        boot.stitch([(5 * side, 25, 22 + 4 * i) for i in range(6)], 0.58)
    for h in (27, 32):
        boot.line("thread", [(-10, -25, h), (0, -27, h + 1), (10, -25, h)], 1.2)
    return upper, lower, boot


def arms(s, x):
    active = s == (-1 if x else 1)
    shoulder = V((39 * s, 0, 175))
    elbow = V((68 * s, -8, 146))
    palm = V((81 * s, -57, 137) if active else (88 * s, -17, 112))
    wrist = palm.lerp(elbow, 0.25)
    upper, fore, hand = Form("Sleeve"), Form("Cuff"), Form("Palm")
    c = "mint" if x else "teal"
    upper.sweep(
        c,
        [
            (*shoulder.lerp(elbow, -0.33), 9),
            (*shoulder, 20),
            (*shoulder.lerp(elbow, 0.63), 22),
            (*elbow, 21),
        ],
        n=24,
    )
    upper.oval(c, elbow, (21, 21, 21))
    fore.sweep(c, [(*elbow, 21), (*elbow.lerp(wrist, 0.53), 23), (*wrist, 18)], n=24)
    cuff = "sage" if x else "cobalt"

    axis = (wrist - elbow).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    # Monotone axial rings prevent a spline reversal at the wrist edge.
    # Roll the cloth inwards, leaving the palm outside the turned lip.
    profile = [
        (0.46, 21),
        (0.48, 23),
        (0.56, 25),
        (0.88, 25),
        (0.96, 24.6),
        (1, 23),
        (1.015, 19),
        (0.98, 16),
        (0.93, 13),
    ]
    fore.rings(
        cuff,
        [
            [elbow.lerp(wrist, k) + r * (u * cos(i * TAU / 32) + v * sin(i * TAU / 32)) for i in range(32)]
            for k, r in profile
        ],
    )
    for k in (0.62, 0.88):
        fore.stitch(
            [
                elbow.lerp(wrist, k) + 25.3 * (u * sin(i * TAU / 27) + v * cos(i * TAU / 27))
                for i in range(28)
            ],
            0.6,
        )
    hand.oval("skin", palm, (16, 18, 17))
    if not active:
        hand.oval("skin", palm + V((s * 1, 0, -6)), (14, 16, 12))
    hand.oval("skin", palm + V((-s * 12, -5, 4 if active else -4)), (8, 10, 10))
    if active:
        for i in range(3):
            hand.oval("skin", palm + V((s * 4, -13, 9 - i * 8)), (13, 8, 6), n=16)
    return (upper, fore, hand), (shoulder, elbow, wrist, palm)


def keyboard():
    f = Form("Prop_Keyboard")
    f.place((-11, -16, 14), (-12, 31, 2))
    f.box("seam", (0, 0, 0), (52, 14, 100), 5)
    for s in (-1, 1):
        for end in (-1, 1):
            f.oval("slate", (18 * s, 7, 42 * end), (3, 1.3, 3), n=14)
    f.line("tab", [(-5, 7, 26), (-12, 7, 20), (-5, 7, 14)], 1.45)
    f.line("tab", [(5, 7, 26), (12, 7, 20), (5, 7, 14)], 1.45)
    f.line("tab", [(3, 7, 31), (-3, 7, 9)], 1.4)
    f.box("slate", (0, -6, 0), (50, 5, 98), 2)
    for i in range(4):
        for j in range(8):
            if i == 3 and j in (3, 4):
                continue
            space = i == 3 and j == 2
            color = (
                "coral"
                if (i, j) == (3, 7)
                else "amber"
                if (i, j) == (0, 0)
                else "paper"
                if i != 0
                else "sand"
            )
            f.box(color, ((i - 1.5) * 11, -11, (j - 3.5 + space) * 11), (10, 8, 32 if space else 10), 1.7)
    return f


def pencil():
    f = Form("Prop_Pencil")
    f.place((0, -9, 0), (0, -13, 0))
    f.loft("ochre", [(-56, 8, 8), (49, 8, 8)], n=8)
    f.loft("sand", [(-73, 2, 2), (-55, 8, 8)], n=8)
    f.loft("plum", [(-81, 0.6, 0.6), (-72, 3, 3)], n=8)
    f.loft("silver", [(48, 8, 8), (50, 9, 9), (62, 9, 9), (64, 8, 8)])
    for h in (50, 55, 60):
        f.loft("brass", [(h, 9, 9), (h + 1, 9.5, 9.5), (h + 2, 9, 9)])
    f.loft("coral", [(63, 8, 8), (74, 8, 8), (76, 7, 7)])
    return f
