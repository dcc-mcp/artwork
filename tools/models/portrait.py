"""Sculpted locks, inlaid faces and profile insignia."""

from math import cos, pi, sin

from forms import SCALE, TAU, Form


def fit_face(form, start, z, plane, depth, lift=0):
    """Project relief onto the same superellipsoid used by the head."""
    power = 2 / 0.81
    for p in form.vertices[start:]:
        x, y, h = p / SCALE
        remaining = 1 - abs(x / 90) ** power - abs((h - z) / 83) ** power
        surface = -7 - 77 * max(0.01, remaining) ** (1 / power)
        p.y = SCALE * (surface + depth * (y - plane(x, h - z)) + lift)


def face(x):
    f = Form("Portrait")
    z = 294 + 5 * x
    f.oval("skin", (0, -7, z), (90, 77, 83), e=0.81, n=64)
    for s in (-1, 1):
        f.oval("skin", (s * 80, -29, z - 45), (20, 14, 20))
        f.oval("inner", (s * 83, -40, z - 45), (12, 5, 13))
        f.oval("skin", (s * 81, -44, z - 47), (7, 3, 8))
        cheek = len(f.vertices)
        f.oval("blush", (s * 49, -71, z - 54), (13, 4, 8), (19, 0, 16 * s))
        for i in (-1, 1):
            f.line("rouge", [(s * 48 + i * 3 - 1, -75.9, z - 56), (s * 48 + i * 3 + 1, -77, z - 52)], 0.58)
        fit_face(f, cheek, z, lambda x, h: -71, 0.43)
    start = len(f.vertices)
    f.oval("nose", (0, -79, z - 47), (2.2, 1.9, 1.7), n=14)
    fit_face(f, start, z, lambda x, h: -79, 0.86)
    start = len(f.vertices)
    if x:
        f.oval("mouth", (0, -76, z - 57), (15.5, 4, 12), (22, 0, 0), 0.85)
        f.oval("tongue", (0, -78, z - 61), (12, 2, 7), (24, 0, 0))
        fit_face(f, start, z, lambda x, h: -76 - (h + 57) * 0.4, 0.56)
    else:
        f.line(
            "coffee",
            [(-11, -77, z - 54), (-8, -76, z - 58), (0, -75, z - 60), (8, -76, z - 58), (11, -77, z - 54)],
            1.85,
            n=12,
        )
        fit_face(f, start, z, lambda x, h: -77 - (h + 54) * 0.33, 0.94, -0.32)
        for s in (-1, 1):
            start = len(f.vertices)
            f.oval("coffee", (s * 11, -77, z - 54), (1.85, 1.85, 1.85), n=12)
            fit_face(f, start, z, lambda x, h: -77, 0.94, -0.32)
            start = len(f.vertices)
            f.box("night", (s * 34, -82, z - 6), (29, 6, 8), 3, (0, -s * 19, s * 9))
            fit_face(f, start, z, lambda x, h: -82 + (abs(x) - 34) * 0.16, 0.91, -0.85)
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
    center = 36 if x else 33
    fit_face(
        eyes,
        0,
        z,
        lambda px, h: -80 + (abs(px) - center) * 0.176 - (h + 31) * 0.176,
        0.56,
        0.55 if x else 1.9,
    )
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
                (u * (97 if x else 89), v * (88 if x else 80) + 10, z - 32, 22),
                (u * (70 if x else 69), v * 67 + 15, z - (79 if x else 67) + (i % 3) * 4, 1),
            ],
            0.77,
            n=18,
            steps=6,
            axis=(u, v, 0),
        )
    if not x:
        # A shorter second tier, swept away from the part in both directions.
        for i in range(-4, 5):
            a = i * 0.35
            sign = 1 if i >= 0 else -1
            u, v = sin(a), cos(a)
            f.sweep(
                "navy" if i % 2 else "indigo",
                [
                    (u * 14, v * 14 + 4, z + 82, 7),
                    (u * 68, v * 64 + 15, z + 63, 22),
                    (u * 99, v * 94 + 12, z + 27 + (i % 2) * 6, 26),
                    (u * 111 + v * sign * 12, v * 104 + 11 - u * sign * 12, z + 6 + (i % 2) * 8, 16),
                    (u * 118 + v * sign * 28, v * 112 + 13 - u * sign * 28, z + 10 + (i % 2) * 8, 0.6),
                ],
                0.63,
                6,
                20,
                axis=(u, v, 0),
            )
        # Lift the signature reverse curl clear of the cap.
        f.sweep(
            "indigo",
            [
                (20, -35, 366, 5),
                (36, -32, 383, 8),
                (56, -32, 386, 9),
                (69, -32, 375, 10),
                (66, -33, 357, 8),
                (52, -34, 347, 2),
            ],
            0.95,
            6,
            18,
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
                        (s * (68 + 12 * j), -25, h - 15, 21),
                        (s * (97 + 4 * j), -13, h - 34, 14),
                        (s * (117 + 3 * j), 15, h - 23 - 12 * j, 0.5),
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
        # Keep the temple continuous. An extra radial spike here reads as a bead in profile.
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
        f.box("tabBack", (-12, 7, -20), (17, 7, 38), 3)
        # Bent textile with a real return and an open core, visible in profile.
        bend = [(-30, 0, 0), (10, 0, 0)]
        bend += [(17 + 13 * sin(a * pi / 20), 13 - 13 * cos(a * pi / 20), a * pi / 20) for a in range(21)]
        bend += [(4, 26, pi), (-20, 26, pi)]
        edge = [(3.5, -15), (3.5, 15), (2, 18), (-2, 18), (-3.5, 15), (-3.5, -15), (-2, -18), (2, -18)]
        f.rings("tab", [[(px - w * sin(a), py + w * cos(a), h) for w, h in edge] for px, py, a in bend])
        f.box("tabBack", (-6, 14, 0), (22, 18, 26), 3)
        for s in (-1, 1):
            f.stitch([(i, -3.6, 14 * s) for i in range(-25, 20, 5)], 0.65)
        for p, w in [((-15, -5, 0), 15), ((-14, 2, -30), 11)]:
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
