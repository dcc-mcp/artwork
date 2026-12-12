"""Volumetric facial parts. Generate homologous meshes for native Maya blend shapes."""

from math import sin, cos, pi
import numpy as np
from .forms import Form

EXPRESSIONS = (
    "think",
    "search",
    "focus",
    "surprise",
    "worry",
    "laugh",
    "talk",
    "blink",
    "lookLeft",
    "lookRight",
    "lookUp",
    "lookDown",
)


def dims(key):
    return {"L": (92, 77, 83, 294), "X": (92, 77, 83, 298), "C": (95, 80, 83, 296)}[key]


def surface(key):
    w, d, h, z = dims(key)

    def depth(x, height):
        p = 2 / 0.82
        r = np.maximum(0.03, 1 - np.abs(x / w) ** p - np.abs((height - z) / h) ** p)
        return -7 - d * r ** (1 / p)

    return depth


def head(key):
    w, d, h, z = dims(key)
    f = Form("Head")
    f.oval("skin", (0, -7, z), (w, d, h), e=0.82, n=72)
    for s in (-1, 1):
        f.oval("skin", (s * (w - 7), -26, z - 42), (17, 15, 20))
        f.oval("ear", (s * (w - 5), -38, z - 42), (10, 6, 13))
        f.oval("skin", (s * (w - 10), -43, z - 45), (6.5, 3.5, 8))
    return f


def freckles(key):
    f = Form("Blush")
    z = dims(key)[3]
    for s in (-1, 1):
        x = s * 52
        f.oval("cheek", (x, -0.56, z - 48), (13.5, 1.4, 7.4), n=28)
        for dx in [-3.2, 3.2]:
            f.sweep(
                "rouge",
                [
                    (x + dx - 2.7, -2, z - 51, 0.3),
                    (x + dx, -2, z - 48, 1),
                    (x + dx + 2.6, -2, z - 45, 0.3),
                ],
                0.9,
                4,
                10,
            )
    f.oval("ear", (0, -1, z - 42), (1.9, 1.85, 1.7), n=12)
    f.oval("milk", (-0.4, -2.5, z - 41.1), (0.92, 0.75, 0.64), n=10)
    f.project(0, surface(key))
    return f


def eyes(key, state="neutral"):
    f = Form("Eyes")
    z = dims(key)[3]
    for s in (-1, 1):
        x = s * (34 if key != "C" else 33)
        level = z - 27
        rx = 18.0 if key == "X" else 16.2
        ry = 20.0 if key == "X" else 18.3
        shut = state in ("blink", "laugh")
        intense = state == "focus"
        worried = state == "worry"
        startled = state == "surprise"
        if state == "talk":
            ry *= 1.045
        if startled:
            ry *= 1.11
        if intense:
            ry *= 0.83
        dx = {"think": -4, "search": 4, "lookLeft": -4, "lookRight": 4}.get(state, 0)
        dy = {"think": 4, "worry": -2, "focus": -2, "lookUp": 4, "lookDown": -4}.get(
            state, 0
        )
        # Keep pupils ahead of the whites through the *whole* transition.
        # Recessing the iris through the face leaves a blank white in-between.
        start = len(f.sections)
        f.oval("white", (x, -1.05, level), (rx, 1.7, ry), n=32)
        px = x - s * 1.5 + dx
        py = level + dy - 0.5
        rw = 10.1 if startled else 11.25
        hh = 14.3 if startled else min(ry - 1.6, 16.6)
        if dy:
            hh = min(hh, ry - abs(dy) - 1.2)
        for material, offset, height, scale, sy in [
            ("lid", -2.55, 0, 1.025, 1.035),
            ("iris", -2.86, -0.01, 0.946, 0.937),
            ("pupil", -3.55, 0.23, 0.77, 0.72),
            ("caramel", -3.44, -0.60, 0.70, 0.29),
        ]:
            f.oval(
                material,
                (px, offset, py + height * hh),
                (rw * scale, 0.82, hh * sy),
                n=24,
            )
        for a, b, r in [(-0.29, 0.52, 3.95), (0.29, 0.20, 1.58)]:
            f.oval(
                "glint", (px + a * rw, -4.58, py + b * hh), (r, 0.75, r * 1.16), n=16
            )
        if shut:
            rise = 8.6 if state == "laugh" else -3.6
            for _, v in f.sections[start:]:
                u = 0.93 * (v[:, :, 0] - x) / rx
                v[:, :, 0] = x + rx * u
                v[:, :, 2] = (
                    level
                    + rise * np.sqrt(np.maximum(0, 1 - u * u))
                    + 0.025 * (v[:, :, 2] - level)
                )
                v[:, :, 1] = 0.16 * v[:, :, 1] - 0.65
        # Upper contour follows the eye opening and tapers at the ends.
        points = []
        for j in range(11):
            a = pi * (j / 10)
            u = -cos(a)
            h = sin(a)
            rise = (8.6 if state == "laugh" else -3.6) if shut else ry
            px = x + s * rx * u
            y = level + rise * h + (u * 4 if intense else -u * 3 if worried else 0)
            points.append((px, -3.22 if not shut else -1.75, y, 0.68 + 1.86 * h**0.6))
        f.sweep("lid", points, depth=0.83, n=12, steps=2)
        if key == "X":
            tx = s * rx
            f.sweep(
                "lid",
                [
                    (x + tx * 0.8, -2.5, level + (2 if shut else 0.5 * ry), 1.8),
                    (x + tx * 1.04, -2.45, level + (2 if shut else 0.42 * ry), 2),
                    (x + tx * 1.4, -2, level + (5 if shut else 0.6 * ry), 0.12),
                ],
                0.7,
                4,
                10,
            )
        # Brows are separate from the lid and read even at 48 px.
        slope = {"focus": 7, "worry": -6, "think": s * 5, "search": s * 4}.get(
            state, 1.5
        )
        base = level + ry + 6 + (4 if startled else 0)
        if shut:
            base = level + 23
        brow = 3.55 if key == "L" else 2.35
        f.sweep(
            "indigo" if key != "X" else "outline",
            [
                (x - s * 14, -1.55, base - slope, 0.9),
                (x - s * 10, -1.55, base + 2 - slope * 0.75, brow),
                (x + s * 3, -1.55, base + 5, brow),
                (x + s * 13, -1.55, base + 2 + slope, 0.65),
            ],
            0.58,
            4,
            12,
        )
    f.project(0, surface(key))
    return f


def mouth(key, state="neutral"):
    f = Form("Mouth")
    z = dims(key)[3] - 55
    width, height, curve = {
        "think": (4.5, 0.93, -2.4),
        "search": (4.1, 5, 0),
        "focus": (7.1, 1.15, -1.8),
        "surprise": (7.8, 10.5, 0),
        "worry": (8.7, 2.0, -3),
        "laugh": (15, 11.3, 3.6),
        "talk": (10, 7.3, 2.2),
    }.get(state, (10, 1.38, 4.0))
    if state in ("talk", "laugh", "surprise"):
        z += 1.4
    for mat, dx, dz, dxscale, zscale, depth in [
        ("outline", 0, 0, 1.06, 1.07, -1.14),
        ("mouth", 0, 0, 0.94, 0.92, -1.6),
        ("tongue", 0, -0.40, 0.71, 0.40, -2.0),
    ]:
        start = len(f.sections)
        f.oval(
            mat,
            (
                dx,
                depth + (1.5 if mat == "tongue" and height < 3 else 0),
                z + dz * height,
            ),
            (width * dxscale, 0.92, height * zscale),
            e=0.83,
            n=32,
        )
        p = f.sections[start][1]
        p[:, :, 2] += curve * (p[:, :, 0] / width) ** 2
    f.project(0, surface(key))
    return f


def reaction(key):
    f = Form("Sweat")
    z = dims(key)[3]
    f.loft(
        "sky",
        [
            (z - 53, 1.1, 0.9),
            (z - 52, 3.9, 2.4),
            (z - 48, 5, 3.4),
            (z - 44, 4.6, 3.2),
            (z - 33, 0.4, 0.25),
        ],
        (60, -3.5, 0),
        n=20,
    )
    f.oval("glint", (59, -6.45, z - 47), (1.2, 1.1, 1.9), n=12)
    f.project(0, surface(key))
    return f
