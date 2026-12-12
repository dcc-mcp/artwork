"""Sculpted locks, inlaid faces and profile insignia."""

from math import cos, pi, sin

from forms import TAU, Form


def face(x):
    f = Form("Portrait")
    z = 294 + 5 * x
    f.oval("skin", (0, -7, z), (90, 77, 83), e=0.81, n=64)
    for s in (-1, 1):
        f.oval("skin", (s * 80, -29, z - 45), (20, 14, 20))
        f.oval("inner", (s * 83, -40, z - 45), (12, 5, 13))
        f.oval("skin", (s * 81, -44, z - 47), (7, 3, 8))
        f.oval("blush", (s * 49, -71, z - 54), (13, 4, 8), (19, 0, 16 * s))
        for i in (-1, 1):
            f.line("rouge", [(s * 48 + i * 3 - 1, -75.9, z - 56), (s * 48 + i * 3 + 1, -77, z - 52)], 0.58)
    f.oval("nose", (0, -79, z - 47), (2.2, 1.9, 1.7), n=14)
    if x:
        f.oval("mouth", (0, -76, z - 57), (15.5, 4, 12), (22, 0, 0), 0.85)
        f.oval("tongue", (0, -78, z - 61), (12, 2, 7), (24, 0, 0))
    else:
        f.line(
            "coffee",
            [(-11, -77, z - 54), (-8, -76, z - 58), (0, -75, z - 60), (8, -76, z - 58), (11, -77, z - 54)],
            1.85,
            n=12,
        )
        for s in (-1, 1):
            f.oval("coffee", (s * 11, -77, z - 54), (1.85, 1.85, 1.85), n=12)
            f.box("night", (s * 34, -82, z - 6), (29, 6, 8), 3, (0, -s * 19, s * 9))
    eyes = Form("Gaze")
    for s in (-1, 1):
        eyes.place((s * (36 if x else 33), -80, z - 31), (10, 0, s * 10))
        if x:
            eyes.oval("coffee", (2 * s, 0, 1), (19, 5, 23))
            eyes.oval("paper", (2 * s, -2, -1), (18, 5, 21.5))
            eyes.sweep("coffee", [(s * 9, -3, 18, 2), (s * 18, -2, 12, 2.2), (s * 23, -2, 14, 0.35)])
        eyes.oval("coffee", (0, -4, 0), (13.6 if x else 12, 5, 19.6 if x else 18), e=0.9, n=32)
        eyes.oval("eye", (0, -5, 1), (13 if x else 11.4, 5, 18 if x else 16), n=32)
        eyes.oval("honey", (0, -8, -8), (9, 1.9, 7))
        eyes.oval("glint", (-4, -9.8, 8), (4, 1.9, 5))
        eyes.oval("glint", (5, -9.6, -7), (1.65, 1, 1.65), n=12)
    return f, eyes


def hair(x):
    f = Form("SilkBob" if x else "StormTufts")
    z = 294 + 5 * x
    f.oval("night", (0, 22, z + 1), (105, 86, 83 + 4 * x), n=48)
    # A continuous fitted hairline under the part keeps scalp covered in high angles.
    f.loft(
        "night",
        [
            (z + 24, 89, 76),
            (z + 37, 92, 80),
            (z + 52, 86, 74),
            (z + 66, 75, 65),
            (z + 77, 58, 51),
            (z + 84, 37, 34),
            (z + 87, 14, 14),
        ],
        (0, -7, 0),
        0.86,
        64,
    )
    # Locks fan from the part to the nape, wrapping the back of the cranium.
    for i in range(-7, 8):
        a = i * pi / 12
        u, v = sin(a), cos(a)
        f.sweep(
            "indigo" if i % 3 else "navy",
            [
                (u * 5, v * 6 + 3, z + 81, 5),
                (u * 58, v * 54 + 9, z + 65, 20),
                (u * 93, v * 89 + 10, z + 14, 24),
                (u * 97, v * 88 + 10, z - 32, 22),
                (u * (70 if x else 75), v * 67 + 15, z - 79 + (i % 3) * 4, 1),
            ],
            0.77,
            n=18,
            steps=6,
            axis=(u, v, 0),
        )
    for s in (-1, 1):
        if x:
            f.sweep(
                "navy",
                [
                    (0, -8, 385, 6),
                    (s * 60, -35, 359, 21),
                    (s * 89, -35, 307, 21),
                    (s * 91, -36, 251, 19),
                    (s * 65, -41, 220, 0.6),
                ],
                0.85,
                6,
                20,
            )
            f.sweep(
                "indigo",
                [
                    (s * 37, -37, 367, 7),
                    (s * 77, -57, 335, 17),
                    (s * 86, -59, 278, 16),
                    (s * 79, -62, 254, 12),
                    (s * 60, -65, 244, 0.6),
                ],
                0.86,
                6,
                20,
            )
            f.sweep(
                "indigo",
                [
                    (s * 65, -3, 354, 6),
                    (s * 93, -3, 303, 13),
                    (s * 115, -10, 271, 10),
                    (s * 115, -12, 248, 0.5),
                ],
            )
        else:
            for j in range(3):
                h = 370 - 43 * j
                f.sweep(
                    ("navy", "indigo", "night")[j],
                    [
                        (s * (17 + 26 * j), -17, h, 5),
                        (s * (68 + 12 * j), -21, h - 15, 24),
                        (s * (99 + 4 * j), -15, h - 37, 16),
                        (s * (114 + 5 * j), -6, h - 30 - 11 * j, 0.5),
                    ],
                    1.24,
                    6,
                    20,
                )
            f.sweep(
                "night",
                [
                    (s * 56, -36, 347, 9),
                    (s * 80, -43, 312, 17),
                    (s * 82, -49, 270, 13),
                    (s * 67, -54, 246, 0.6),
                ],
                1.1,
                6,
                18,
            )
            f.sweep(
                "indigo",
                [
                    (s * 26, -29, 356, 9),
                    (s * 64, -56, 344, 21),
                    (s * 80, -64, 304, 17),
                    (s * 66, -66, 271, 0.7),
                ],
                0.93,
                6,
                18,
            )
    if x:
        f.sweep("navy", [(-8, 1, 383, 2), (-59, -12, 362, 14), (-95, -19, 329, 12), (-119, -15, 335, 0.5)])
        for i, (end, mid, c) in enumerate(
            [
                (-65, -55, "navy"),
                (-48, -40, "milk"),
                (65, 44, "navy"),
                (40, 29, "indigo"),
                (21, 3, "milk"),
                (1, -19, "milk"),
            ]
        ):
            f.sweep(
                c,
                [
                    (5, -19, 382, 4),
                    (mid * 0.55, -63, 367, 15),
                    (mid, -81, 336, 17),
                    (mid * 0.5 + end * 0.5, -83, 318, 11),
                    (end, -85, 298 + (6 - i), 0.5),
                ],
                0.83,
                6,
                20,
            )
    else:
        f.sweep("navy", [(24, -19, 361, 8), (-22, -28, 372, 14), (-48, -27, 377, 11), (-56, -25, 390, 0.6)])
        f.sweep(
            "indigo",
            [
                (24, -36, 351, 5),
                (51, -32, 372, 9),
                (68, -32, 367, 10),
                (73, -32, 353, 9),
                (61, -36, 338, 3),
            ],
        )
        f.sweep(
            "navy",
            [(27, -42, 357, 11), (-11, -70, 340, 24), (-52, -74, 319, 18), (-58, -72, 291, 0.5)],
            0.95,
            6,
            20,
        )
        f.sweep(
            "night",
            [(28, -52, 358, 11), (21, -75, 339, 23), (9, -84, 305, 12), (-14, -87, 289, 0.5)],
            0.78,
            6,
            22,
        )
        f.sweep(
            "indigo",
            [
                (22, -39, 366, 12),
                (-7, -74, 357, 24),
                (-39, -86, 327, 20),
                (-60, -82, 324, 9),
                (-73, -75, 334, 0.6),
            ],
            0.86,
            6,
            24,
        )
        f.sweep(
            "sky",
            [(20, -73, 364, 7), (23, -89, 344, 16), (16, -96, 328, 12), (-5, -98, 320, 0.5)],
            0.55,
            6,
            20,
        )
        f.sweep(
            "sky",
            [
                (20, -73, 364, 5),
                (34, -87, 342, 16),
                (34, -94, 317, 15),
                (23, -101, 299, 9),
                (3, -100, 284, 0.6),
            ],
            0.69,
            6,
            20,
        )
    return f


def insignia(x):
    f = Form("FoldTab" if x else "Crown")
    if x:
        f.place((79, -77, 348), (0, -39, 13))
        f.box("cobalt", (5, 5, -26), (18, 7, 49), 2, (0, -20, 0))
        f.box("tabBack", (2, 8, 0), (57, 17, 34), 6)
        f.box("tab", (0, 0, 0), (60, 9, 37), 4)
        for s in (-1, 1):
            f.stitch([(i, -4.6, 14 * s) for i in range(-25, 27, 5)], 0.65)
        for p, w in [((-15, -7, 0), 15), ((-14, 0, -30), 11)]:
            f.box("brass", p, (w, 6, w), 1.6)
    else:
        f.place((0, -8, 398), (0, -5, 0))
        rows = []
        for r, h in [(20, 0), (22, 1), (23, 10), (28, 21), (25, 21), (20, 10), (19, 1), (19, 0)]:
            row = []
            for i in range(72):
                a = i * TAU / 72
                rise = abs(1 - 2 * ((a * 4 / TAU) % 1))
                top = 11 + rise * (12 + 10 * max(0, cos(a)) ** 10)
                row.append((r * sin(a), -r * cos(a), h if h < 20 else top))
            rows.append(row)
        # Annular crown wall with a solid lower disc.
        f.rings("brass", rows[:-1])
        for i in range(4):
            a = i * TAU / 4
            f.oval("gold", (26.5 * sin(a), -26.5 * cos(a), 23 + 10 * max(0, cos(a)) ** 10), (4, 4, 4), n=16)
        f.loft("brass", [(0, 21, 21), (2, 23, 23), (5, 22, 22)])
    return f
