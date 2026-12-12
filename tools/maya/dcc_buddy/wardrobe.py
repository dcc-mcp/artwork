"""Garments, hands and props. All garment components are authored at joint rest."""

from math import cos, sin, pi
import numpy as np
from .forms import Form, TAU, normal

SIDE = {1: "L", -1: "R"}


def arms(s, key):
    # Deliberate bend for each limb. The chest and the elbow clear one another.
    reach = key in ("X", "L") and s == (-1 if key == "X" else 1)
    a = np.array((s * (45 if key == "C" else 39), 0, 176.0), dtype=float)
    b = np.array((s * (80 if key == "C" else 72), -4.0, 150.0))
    wrist = (
        np.array((s * 88.0, -46.0, 139.0))
        if reach
        else np.array((s * 96.0, -18.0, 120.0))
    )
    hand = wrist + normal(wrist - b) * 14
    return a, b, wrist, hand


def legs(s):
    return (
        (s * 28, 0, 104),
        (s * 31, -5, 65),
        (s * 33, 0, 31),
        (s * 33, -33, 13),
        (s * 33, -44, 11),
    )


def upper_body(key):
    f = Form("Tunic")
    f.oval("skin", (0, 0, 212), (20, 21, 24))
    if key == "X":
        skirt(f)
    elif key == "C":
        overalls(f)
    else:
        jacket(f)
    return f


def jacket(f):
    f.loft(
        "teal",
        [(104, 59, 39), (110, 61, 40), (161, 49, 34), (187, 46, 31), (203, 24, 22)],
    )
    f.oval("milk", (0, -31, 155), (17, 10, 48), e=0.53)
    for s in (-1, 1):
        f.line(
            "edge",
            [
                (17 * s, -39, 105),
                (13 * s, -40, 148),
                (10 * s, -39, 181),
                (17 * s, -29, 201),
            ],
            2.5,
        )
        f.stitch(
            [((21 - i * 0.46) * s, -39 + i * 0.22, 109 + i * 5) for i in range(16)],
            0.64,
        )
        f.line("silver", [(s * 15, -36, 191), (s * 8, -42, 178), (0, -46, 167)], 1.5)
        f.place((s * 36, -32, 133), (7, 0, s * 24))
        f.box("edge", (0, 0, 0), (25, 6, 31), 3)
        f.box("teal", (0, -3, 0), (23, 4, 29), 1.9)
        f.box("edge", (0, -6, 10), (24, 3.5, 9), 1.6)
        f.oval("gold", (0, -8, 8), (1.8, 1, 1.6), n=12)
        f.place()
        f.sweep(
            "cobalt",
            [
                (s * 5, -37, 180, 1),
                (s * 20, -36, 198, 11),
                (s * 40, -29, 193, 9),
                (s * 45, -24, 182, 0.6),
            ],
            0.62,
            5,
        )
        f.stitch(
            [
                ((12 + i * 4) * s, -42 + i * 1.4, 188 + 6 * sin(i * pi / 7))
                for i in range(8)
            ],
            0.7,
        )
        f.line("edge", [(0, 39, 108), (s * 3, 37, 131), (0, 33, 171)], 1.35)
        f.line("edge", [(0, 34.1, 177), (s * 22, 30, 174), (s * 36, 22.8, 171)], 1.55)
    f.loft("cobalt", [(193, 37, 30), (200, 35, 28), (210, 27, 24)])
    f.loft("edge", [(105, 61, 40), (108, 62, 41), (112, 61, 40)])
    f.box("navy", (0, -43, 153), (15, 4, 14), 2)
    f.oval("brass", (0, -46, 163), (4, 3, 9))
    for d in (-1, 1):
        f.box("coral", (8 * d, -49, 151), (5, 7, 20), 2)
        f.box("coral", (0, -49, 151 + d * 8), (16, 7, 5), 2)


def skirt(f):
    p = [
        (86, 75, 48),
        (92, 78, 50),
        (105, 73, 48),
        (145, 55, 39),
        (180, 47, 34),
        (196, 40, 30),
        (208, 24, 22),
    ]
    f.loft("mint", p, n=64)
    for i in range(16):
        a = i * TAU / 16
        f.oval(
            "mint",
            (64 * sin(a), -41 * cos(a), 91),
            (16, 10, 11),
            (0, 0, 360 * i / 16),
            n=16,
        )
    # Quilting follows the actual varying radius, not a flat graphic.
    for i in range(12):
        for sign in (-1, 1):
            pts = []
            for j, h in enumerate(range(92, 194, 4)):
                a = (i + sign * j / 12) * TAU / 12
                r, b = [np.interp(h, *np.asarray(p)[:, [0, idx]].T) for idx in (1, 2)]
                pts.append(((r + 0.38) * sin(a), -(b + 0.48) * cos(a), h))
            f.stitch(pts, 0.6, "stitch")
    f.loft("sage", [(196, 29, 25), (202, 35, 30), (211, 34, 29), (216, 25, 24)])
    f.line("sage", [(0, -51, 90), (0, -42, 142), (0, -34, 190), (0, -31, 211)], 1.2)
    for h, b in [(120, 45), (153, 39), (184, 34)]:
        for d in (-1, 1):
            f.oval(
                "coral",
                (0, -b - 4 + d * 1.2, h),
                (15, 3.9, 3.7),
                (0, 41 * d, 0),
                e=0.78,
            )
        f.oval("brass", (0, -b - 9, h), (2, 1.4, 2), n=14)
    for s in (-1, 1):
        f.line(
            "sage",
            [(0, 39, 154), (s * 18, 35, 165), (s * 32, 26, 177), (s * 40, 18, 182)],
            1.9,
        )
    f.place((43, -43, 115), (8, -6, 18))
    f.box("wine", (0, 0, 0), (42, 10, 37), 4.8)
    f.line("berry", [(-20, -5, 13), (-1, -7, -2), (20, -5, 13)], 2)
    f.oval("brass", (0, -8, -1), (2.65, 1.7, 2.65), n=16)
    for s in (-1, 1):
        f.stitch([(s * (5 + 3 * i), -5.3, -3 - i * 2.6) for i in range(6)], 0.57)


def overalls(f):
    f.oval("yellow", (0, 0, 141), (62, 45, 64), e=0.87, n=40)
    f.oval("denim", (0, -0.5, 108), (66, 49, 44), e=0.86, n=40)
    f.oval("darkYellow", (0, 33, 184), (48, 29, 28), e=0.8, n=32)
    f.sweep(
        "yellow",
        [
            (-39, 9, 191, 12),
            (-38, 27, 179, 15),
            (0, 45, 175, 14),
            (38, 27, 179, 15),
            (39, 9, 191, 12),
        ],
        0.86,
        5,
        18,
    )
    f.box("denim", (0, -39, 137), (67, 15, 57), 7, (-9, 0, 0))
    f.box("indigo", (0, -46.7, 129), (43, 6, 32), 2.7)
    f.stitch([(-18 + 3 * i, -50.2, 139) for i in range(13)], 0.6)
    for s in (-1, 1):
        f.line(
            "yellow",
            [(s * 36, 21, 193), (s * 40, 1, 201), (s * 23, -25, 198), (0, -35, 189)],
            11,
        )
        f.line(
            "orange", [(s * 13, -36, 190), (s * 15, -43, 175), (s * 14, -47, 166)], 2
        )
        f.box("orange", (s * 14, -47, 163), (8, 8, 13), 3.6)
        f.sweep(
            "denim",
            [
                (s * 24, -48, 156, 8),
                (s * 29, -32, 181, 8),
                (s * 32, -8, 194, 8),
                (s * 33, 17, 181, 8),
                (s * 28, 39.2, 168, 8),
                (s * 26, 44.6, 146, 8),
                (s * 24, 47.2, 126, 8),
            ],
            0.48,
            5,
            12,
        )
        f.oval("brass", (s * 26, -50, 158), (6, 2.6, 6), n=18)
        f.oval("gold", (s * 26, -52, 159), (4, 1.5, 4), n=16)
        f.place((s * 29, 46, 105), (0, 0, -19 * s))
        f.box("indigo", (0, 0, 0), (27, 8, 27), 3.9)
        f.stitch([(-10 + 2.5 * i, 4.1, 10) for i in range(9)], 0.55)
        f.stitch([(-10 + 2.5 * i, 4.1, -10) for i in range(9)], 0.55)
        f.place()
        f.line("thread", [(s * 13, -48, 119), (s * 2, -49, 117)], 0.72)


def leg_parts(s, key):
    suffix = "_" + SIDE[s]
    thigh, shin, boot = [Form(part + suffix) for part in ["Short", "Shin", "Boot"]]
    thin = key == "X"
    thigh.place((s * 28, 0, 0))
    shin.place((s * 31, 0, 0))
    r = 20 if thin else 27
    thigh.loft(
        "denim",
        [(59, r, r), (63, r + 1, r + 2), (101, 26, 27), (115, 24, 25)],
        exponent=0.77,
    )
    shin.loft(
        "denim",
        [(48, r, r + 1), (51, r + 1, r + 3), (59, r + 1, r + 3), (74, r - 2, r)],
        exponent=0.8,
    )
    shin.oval("skin", (0, 0, 42), (18, 18, 24))
    if not thin:
        thigh.place((s * 50, -18, 78), (0, 0, s * 38))
        thigh.box("navy", (0, 0, 0), (25, 10, 31), 3)
        thigh.box("slate", (0, -6, 9), (25, 4, 12), 2)
        thigh.oval("brass", (0, -9, 6), (2, 1, 2), n=12)
        for d in (-1, 1):
            thigh.stitch([(11 * d, -5.2, -11 + i * 4) for i in range(6)])
    boot.place((s * 33, 0, 0), (0, 0, s * 8))
    boot.loft(
        "leather",
        [(7, 24, 27), (28, 23, 24), (41, 23, 23), (44, 21, 21)],
        exponent=0.75,
    )
    boot.loft(
        "amber", [(35, 23, 24), (38, 24, 25), (44, 24, 24), (46, 22, 22)], exponent=0.73
    )
    boot.oval("leather", (0, -15, 17), (28, 33, 16), e=0.75, n=32)
    boot.loft(
        "sole", [(0, 27, 36), (2, 28, 37), (8, 29, 38), (10, 28, 37)], (0, -11, 0), 0.7
    )
    boot.loft("amber", [(8, 29, 38), (10, 29.5, 38.5), (12, 28, 37)], (0, -11, 0), 0.7)
    boot.stitch(
        [(27 * sin(i * 0.13), -15 - 33 * cos(i * 0.13), 13) for i in range(-12, 13)],
        0.75,
    )
    boot.box("leather", (0, 22, 31), (12, 6, 28), 2)
    for h in (27, 32):
        boot.line("thread", [(-10, -25, h), (0, -27, h + 1), (10, -25, h)], 1.2)
    return thigh, shin, boot


def sleeve(s, key):
    a, b, wrist, palm = arms(s, key)
    arm = Form("Sleeve_" + SIDE[s])
    colors = {
        "L": ("teal", "cobalt"),
        "X": ("mint", "sage"),
        "C": ("yellow", "darkYellow"),
    }
    main, trim = colors[key]
    arm.sweep(
        main,
        [
            (*a, 19),
            (*(a * 0.74 + b * 0.26), 22),
            (*(a * 0.24 + b * 0.76), 23),
            (*b, 23),
            (*(b * 0.75 + wrist * 0.25), 23),
            (*(b * 0.5 + wrist * 0.5), 21),
            (*wrist, 16),
        ],
        n=26,
        steps=4,
    )
    arm.oval(main, a, (20, 21, 21))
    axis = normal(wrist - b)
    u = normal(np.cross([0, 1, 0], axis))
    v = np.cross(axis, u)

    def sample(t, r, angle):
        return b + (wrist - b) * t + r * (u * cos(angle) + v * sin(angle))

    arm.rings(
        trim,
        [
            [sample(t, r, TAU * i / 32) for i in range(32)]
            for t, r in [
                (0.51, 20),
                (0.54, 23),
                (0.59, 24),
                (0.93, 24),
                (1, 22),
                (1.02, 19),
                (0.98, 17),
                (0.93, 13),
            ]
        ],
    )
    for t in (0.61, 0.88):
        arm.stitch([sample(t, 24.2, TAU * i / 22) for i in range(23)], 0.59)
    hand = Form("Hand_" + SIDE[s])
    hand.oval("skin", palm, (16.7, 17.8, 16.8), n=30)
    hand.oval("skin", palm + np.array((-10 * s, -4, 7)), (9, 11, 9))
    for i in range(3):
        hand.oval(
            "skin", palm + np.array((5 * s, -10, 8 - i * 7.6)), (13, 9, 6.1), n=18
        )
    return arm, hand


def prop(key):
    if key == "C":
        f = Form("Recorder")
        f.place(arms(-1, key)[3] + [0, -20, 16], (0, 14, 0))
        f.box("navy", (0, 0, 0), (38, 12, 48), 4)
        f.box("tab", (0, -7, 9), (31, 2, 16), 0.8)
        for x in [-8, 8]:
            f.oval("silver", (x, 0, 23), (8, 8, 10), n=18)
            f.oval("coral" if x > 0 else "milk", (x, -7, -9), (4, 3, 4), n=12)
        for i, h in enumerate([4, 9, 6, 13, 8, 4]):
            f.box("navy", (-10 + 4 * i, -8, 9), (2, 1, h), 0.4)
    elif key == "L":
        f = Form("Keyboard")
        f.place(arms(1, key)[3] + [-7, -17, 6], (-13, 29, 3))
        f.box("navy", (0, 0, 0), (51, 14, 94), 5)
        f.box("slate", (0, -6, 0), (49, 5, 92), 2)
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
                    else "chalk"
                    if i
                    else "cream"
                )
                f.box(
                    color,
                    ((i - 1.5) * 10.8, -10, (j - 3.5 + space) * 10.5),
                    (9.4, 7.5, 30 if space else 9.6),
                    1.5,
                )
        for s in (-1, 1):
            f.line("tab", [(s * 5, 7, 24), (s * 13, 7, 19), (s * 5, 7, 14)], 1.55)
        f.line("tab", [(3, 7, 28), (-3, 7, 9)], 1.5)
    else:
        f = Form("Pencil")
        f.place(arms(-1, key)[3] + [0, -11, 0], (0, -13, 0))
        f.loft("darkYellow", [(-55, 7.5, 7.5), (48, 7.5, 7.5)], n=8)
        f.loft("cream", [(-73, 2, 2), (-55, 7.5, 7.5)], n=8)
        f.loft("outline", [(-81, 0.65, 0.65), (-72, 3, 3)], n=8)
        f.loft("silver", [(48, 8, 8), (50, 9, 9), (62, 9, 9), (64, 8, 8)])
        for h in (50, 55, 60):
            f.loft("brass", [(h, 9, 9), (h + 1, 9.5, 9.5), (h + 2, 9, 9)])
        f.loft("coral", [(63, 8, 8), (74, 8, 8), (76, 7, 7)])
    return f
