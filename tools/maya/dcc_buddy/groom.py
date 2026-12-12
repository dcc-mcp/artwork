"""Curved locks and physical accessories, designed from the 2D expression sheet."""

from math import sin, cos, pi
import numpy as np
from .forms import Form, TAU
from .portrait import dims


def base(key):
    f = Form("HairCap")
    z = dims(key)[3]
    f.oval("midnight", (0, 18, z + 4), (101, 84, 84), n=56)
    f.loft(
        "navy",
        [
            (z + 16, 90, 76),
            (z + 29, 94, 80),
            (z + 49, 88, 78),
            (z + 65, 78, 68),
            (z + 80, 57, 52),
            (z + 88, 31, 32),
            (z + 90, 9, 9),
        ],
        (0, -7, 0),
        0.85,
        58,
    )
    return f


def nape(key):
    f = Form("Nape")
    soft = key == "X"
    z = dims(key)[3]
    for i in range(-7, 8):
        a = i * pi / 12
        u, v = sin(a), cos(a)
        high = 4 * sin(i * 1.6)
        end = z - (83 if soft else 67) + high
        f.sweep(
            "indigo" if (i + 1) % 3 else "navy",
            [
                (u * 4, v * 6 + 1, z + 86, 5),
                (59 * u, 54 * v + 8, z + 67, 19),
                (94 * u, 86 * v + 12, z + 17, 23),
                ((95 if soft else 89) * u, (87 if soft else 78) * v + 11, z - 28, 24),
                (u * (84 if soft else 74), v * 74 + 13, end + 13, 14),
                (u * 69, v * 69 + 11, end, 0.75),
            ],
            depth=0.70,
            n=20,
            steps=5,
            axis=(u, v, 0),
        )
        if not soft:
            # Shorter shaped overlapping tips create a second line of action.
            r = 1 if i >= 0 else -1
            f.sweep(
                "navy" if i % 2 else "indigo",
                [
                    (u * 24, v * 26 + 2, z + 78, 6),
                    (u * 77, v * 66 + 11, z + 57, 23),
                    (u * 103, v * 92 + 14, z + 19 + 4 * (i % 2), 19),
                    (
                        u * 109 + v * r * 10,
                        v * 100 + 12 - u * r * 10,
                        z + 9 + high + 4 * (i % 3),
                        9,
                    ),
                    (
                        u * 113 + v * r * 25,
                        v * 102 + 13 - u * r * 25,
                        z + (16 if key == "L" else 23) + high + 4 * (i % 3),
                        0.45,
                    ),
                ],
                depth=0.71,
                n=18,
                steps=5,
                axis=(u, v, 0),
            )
    return f


def fringe(key):
    f = Form("Forelock")

    def lock(c, pts, d=0.75):
        f.sweep(c, pts, depth=d, n=20, steps=6)

    for s in (-1, 1):
        if key == "X":
            lock(
                "navy",
                [
                    (0, -5, 387, 5),
                    (s * 63, -33, 361, 22),
                    (s * 91, -38, 309, 22),
                    (s * 92, -39, 250, 21),
                    (s * 67, -44, 220, 0.5),
                ],
                0.95,
            )
            lock(
                "indigo",
                [
                    (s * 37, -35, 367, 8),
                    (s * 76, -57, 336, 19),
                    (s * 86, -59, 283, 17),
                    (s * 79, -60, 252, 12),
                    (s * 63, -61, 242, 0.3),
                ],
                0.9,
            )
            lock(
                "navy",
                [
                    (s * 63, -7, 354, 6),
                    (s * 94, -4, 312, 14),
                    (s * 111, -9, 273, 11),
                    (s * 100, -21, 236, 6),
                    (s * 88, -23, 229, 0.55),
                ],
            )
        else:
            for i in range(3):
                top = 376 - i * 39
                lock(
                    ["navy", "indigo", "midnight"][i],
                    [
                        (s * (16 + 26 * i), -18, top - 7, 6),
                        (s * (65 + 12 * i), -26, top - 23, 21),
                        (s * (96 + i * 5), -15, top - 42, 15),
                        (s * (115 + 4 * i), 1, top - (30 + 10 * i), 0.35),
                    ],
                    1.16,
                )
            lock(
                "navy",
                [
                    (s * 54, -36, 350, 8),
                    (s * 81, -47, 314, 18),
                    (s * 81, -49, 270, 14),
                    (s * 69, -55, 248, 0.3),
                ],
                1.04,
            )
            lock(
                "indigo",
                [
                    (s * 26, -38, 353, 9),
                    (s * 65, -62, 341, 22),
                    (s * 78, -64, 302, 17),
                    (s * 66, -65, 274, 0.9),
                ],
                0.90,
            )
    if key == "X":
        for i, (x, m, c) in enumerate(
            [
                (-64, -58, "navy"),
                (-48, -40, "milk"),
                (68, 51, "navy"),
                (43, 28, "indigo"),
                (20, 0, "milk"),
                (2, -18, "milk"),
            ]
        ):
            lock(
                c,
                [
                    (4, -21, 383, 6),
                    (m * 0.56, -64, 368, 16),
                    (m, -83, 339, 18),
                    ((m + x) / 2, -85, 322, 12),
                    (x, -86, 303 + (6 - i) * 1.4, 0.38),
                ],
                0.77,
            )
        lock(
            "indigo",
            [
                (16, -37, 376, 6),
                (62, -43, 352, 18),
                (94, -34, 330, 14),
                (110, -20, 343, 0.4),
            ],
            0.87,
        )
    elif key == "L":
        lock(
            "indigo",
            [
                (14, -32, 369, 8),
                (41, -33, 390, 8),
                (62, -35, 384, 10),
                (66, -36, 363, 9),
                (51, -40, 352, 0.35),
            ],
            0.91,
        )
        lock(
            "navy",
            [
                (35, -34, 372, 9),
                (-10, -43, 379, 16),
                (-48, -35, 379, 13),
                (-55, -25, 393, 0.5),
            ],
        )
        lock(
            "navy",
            [
                (25, -44, 363, 9),
                (-11, -71, 340, 26),
                (-43, -76, 315, 18),
                (-58, -74, 296, 0.45),
            ],
            0.95,
        )
        lock(
            "midnight",
            [
                (28, -52, 360, 11),
                (21, -77, 339, 24),
                (8, -85, 310, 14),
                (-13, -86, 295, 0.5),
            ],
            0.78,
        )
        lock(
            "indigo",
            [
                (26, -43, 371, 10),
                (-8, -73, 361, 23),
                (-38, -87, 332, 22),
                (-59, -84, 322, 10),
                (-72, -79, 338, 0.6),
            ],
            0.9,
        )
        lock(
            "sky",
            [
                (20, -73, 366, 7),
                (23, -89, 344, 16),
                (16, -96, 328, 12),
                (-4, -98, 318, 0.45),
            ],
            0.56,
        )
        lock(
            "sky",
            [
                (20, -73, 367, 5),
                (35, -87, 342, 16),
                (35, -94, 319, 14),
                (23, -101, 302, 9),
                (6, -101, 289, 0.35),
            ],
            0.69,
        )
        lock(
            "ice",
            [(28, -97, 353, 0.3), (31, -99, 347, 1.5), (33, -101, 337, 0.35)],
            0.2,
        )
    else:
        for s in (-1, 1):
            for i in (0, 1):
                x = s * (30 + i * 39)
                lock(
                    "indigo" if i == 0 else "navy",
                    [
                        (0, -33, 379, 5),
                        (x * 0.65, -68, 358 - i * 12, 21),
                        (x, -81 + i * 8, 326 - i * 11, 19),
                        (x + s * 17, -76 + i * 7, 323 - i * 9, 10),
                        (x + s * 25, -71, 334 - 10 * i, 0.5),
                    ],
                    0.89,
                )
        lock(
            "midnight",
            [
                (-13, -64, 355, 4),
                (-19, -81, 323, 21),
                (-5, -87, 308, 13),
                (12, -86, 309, 0.7),
            ],
        )
        lock(
            "yellow",
            [
                (0, -30, 390, 6),
                (2, -59, 385, 11),
                (-6, -80, 373, 13),
                (-9, -96, 353, 13),
                (1, -100, 340, 10),
                (16, -96, 347, 0.5),
            ],
        )
        lock(
            "yellow",
            [
                (0, -51, 378, 11),
                (13, -48, 399, 13),
                (7, -43, 413, 11),
                (-11, -42, 415, 10),
                (-20, -42, 404, 8),
                (-12, -44, 396, 6),
                (-6, -44, 401, 0.35),
            ],
        )
    return f


def crown():
    f = Form("Crown")
    f.place((0, -13, 404), (0, -5, 0))
    # Three unequal points, one pointing toward the audience.
    rows = []
    for r, h in [(20, 0), (22, 1), (23, 9), (27, 20), (24.5, 20), (20, 9), (19, 3)]:
        row = []
        for i in range(96):
            a = TAU * i / 96
            rise = abs(1 - 2 * ((a * 3 / TAU) % 1))
            high = 10 + rise * (14 + 9 * max(0, cos(a)) ** 6)
            row.append((r * sin(a), -r * cos(a), high if h == 20 else h))
        rows.append(row)
    f.rings("brass", rows)
    for i in range(3):
        a = TAU * i / 3
        f.oval(
            "gold",
            (25 * sin(a), -25 * cos(a), 24 + 9 * max(0, cos(a))),
            (4, 4, 4),
            n=18,
        )
    f.loft("gold", [(0, 20, 20), (2, 23, 23), (4, 23, 23), (5, 21, 21)])
    return f


def tab():
    f = Form("Tab")
    f.place((74, -84, 349), (0, -38, 15))
    f.box("cobalt", (7, 6, -26), (19, 7, 47), 2, (0, -23, 0))
    f.box("tabBack", (-8, 9, -21), (16, 7, 38), 3)
    bend = [(-29, 0, 0), (10, 0, 0)]
    bend += [(17 + 13 * sin(a), 13 - 13 * cos(a), a) for a in np.linspace(0, pi, 23)]
    bend += [(6, 26, pi), (-19, 26, pi)]
    edges = [
        (3.5, -15),
        (3.5, 15),
        (2, 18),
        (-2, 18),
        (-3.5, 15),
        (-3.5, -15),
        (-2, -18),
        (2, -18),
    ]
    f.rings(
        "tab",
        [[(x - w * sin(a), y + w * cos(a), h) for w, h in edges] for x, y, a in bend],
    )
    f.box("tabBack", (-7, 14, 0), (23, 18, 26), 3)
    for s in (-1, 1):
        f.stitch([(i, -3.55, 14 * s) for i in range(-24, 19, 4)], 0.6)
    for pt, w in [((-13, -6, 0), 15), ((-11, -2, -31), 11)]:
        f.box("brass", pt, (w, 7, w), 2)
    return f


def phones():
    f = Form("Headphones")
    path = [
        (115 * sin(a), -18, 291 + 106 * cos(a), 9) for a in np.linspace(-1.64, 1.64, 20)
    ]
    f.sweep("slate", path, depth=1.6, steps=3, n=18)
    # R/L are built in proper rotations. The opening follows local -Y (front)
    # on each ear, producing opposing curves in the front view.
    for s in (-1, 1):
        f.oval("midnight", (105 * s, -19, 283), (22, 31, 34), e=0.74, n=36)
        f.place((117 * s, -33, 283), angles=(0, 0, -43 * s))
        f.oval("indigo", (0, 0, 0), (12, 26, 29), e=0.57, n=40)
        arc = [
            (s * 10.55, -17.8 * cos(t), 19.7 * sin(t), 2.35)
            for t in np.linspace(0.82, 2 * pi - 0.82, 21)
        ]
        f.sweep("sage", arc, axis=(s, 0, 0), n=16)
        for pt in (arc[0], arc[-1]):
            f.oval("sage", pt[:3], (2.35, 2.35, 2.35), n=16)
        f.place()
    return f


def accessory(key):
    return {"L": crown, "X": tab, "C": phones}[key]()
