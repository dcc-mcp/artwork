"""Independent palm-size accessories, local origin at the grip on each back."""

import sys
from math import cos, pi, sin
from pathlib import Path

import bpy

assert bpy.app.background
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from forms import Form, materials
from heroes import EXTRA, OUT, SYSTEM, _interchange_ops


def clock():
    f = Form("Prop_Clock")
    f.place((0, -12, 7))
    f.oval("coral", (0, 0, 0), (36, 14, 36), e=0.94, n=56)
    # Circular case with a stepped lip, recessed key plate and two winders.
    f.loft("coral", [(-10, 32, 32), (-8, 35, 35), (7, 35, 35), (11, 32, 32)], angles=(90, 0, 0), n=56)
    f.loft("wine", [(-1, 26, 26), (1, 26, 26)], (0, 12, 0), angles=(-90, 0, 0), n=48)
    f.loft("leather", [(-1, 24, 24), (2, 24, 24), (3, 23, 23)], (0, 12, 0), angles=(-90, 0, 0), n=48)
    for s in (-1, 1):
        f.loft("brass", [(-2, 4, 4), (4, 4, 4)], (s * 11, 16, 1), angles=(-90, 0, 0))
        f.box("gold", (s * 11, 21, 1), (12, 3, 4), 1, (0, 30 * s, 0))
        f.oval("brass", (0, 15, 18 * s), (2, 1.5, 2), n=16)
        f.line("plum", [(18 * s, 0, 22), (24 * s, 0, 32)], 2)
    for mat, y, r in [("wine", -12, 31), ("milk", -13, 29)]:
        f.loft(mat, [(-2, r, r), (1, r, r), (2, r - 1, r - 1)], (0, y, 0), n=48, angles=(90, 0, 0))
    for i in range(12):
        a = i * pi / 6
        f.box("plum", (22 * sin(a), -15.4, 22 * cos(a)), (2, 1.6, 5), 0.6, (0, 30 * i, 0))
    for a, length in [(-55, 13), (16, 18)]:
        f.box(
            "plum",
            (length * 0.5 * sin(a * pi / 180), -16, length * 0.5 * cos(a * pi / 180)),
            (2.6, 2, length),
            1,
            (0, a, 0),
        )
    f.oval("brass", (0, -18, 0), (3, 2, 3), n=16)
    for s in (-1, 1):
        f.oval("brass", (22 * s, 0, -30), (4, 4, 10), (0, -33 * s, 0))
        f.oval("plum", (23 * s, 0, 29), (13, 9, 4), (0, 36 * s, 0))
        f.oval("brass", (24 * s, 0, 31), (13, 10, 8), (0, 36 * s, 0))
    f.box("brass", (0, 0, 38), (5, 5, 14), 1)
    f.oval("gold", (0, 0, 45), (8, 7, 4))
    return f


def timer():
    f = Form("Prop_SandTimer")
    f.place((0, -18, 31))
    for s in (-1, 1):
        f.loft("leather", [(-4, 23, 23), (-3, 25, 25), (3, 25, 25), (4, 23, 23)], (0, 0, 34 * s))
        f.loft("brass", [(-1, 25, 25), (1, 25, 25)], (0, 0, 36 * s))
        f.oval("brass", (20 * s, 8, 0), (1.9, 1.9, 34), e=0.4)
        for a in (-1, 1):
            f.oval("brass", (20 * s, 8, 27 * a), (3.1, 3.1, 4), e=0.6)
    f.loft(
        "glass",
        [
            (-30, 15, 15),
            (-26, 17, 17),
            (-18, 16, 16),
            (-11, 12, 12),
            (-3, 4, 4),
            (0, 3, 3),
            (3, 4, 4),
            (11, 12, 12),
            (18, 16, 16),
            (26, 17, 17),
            (30, 15, 15),
        ],
    )
    f.loft("butter", [(-30, 14, 14), (-27, 15, 15), (-23, 14, 14), (-14, 1, 1)])
    f.loft("butter", [(1, 1.5, 1.5), (12, 11, 11), (16, 14, 14), (18, 14, 14)])
    f.line("amber", [(0, 0, -16), (0, 0, 3)], 1.35)
    for s in (-1, 1):
        f.line("glint", [(-10, -13.4, 24 * s), (-11, -12, 20 * s), (-10, -11.7, 17 * s)], 1)
    return f


def calendar():
    f = Form("Prop_Calendar")
    f.place((0, -5, 0))
    f.box("wine", (0, 0, 0), (92, 9, 84), 4)
    for leaf in range(3):
        f.box("milk" if leaf % 2 == 0 else "sand", (0, -4.4 - 2.05 * leaf, 0), (88, 2.2, 80), 0.8)
    # A hinged easel supports the page block when seen in profile.
    f.box("berry", (0, 6, 18), (58, 5, 6), 2)
    f.box("wine", (0, 13, -11.5), (50, 4, 61), 1.8, (16, 0, 0))
    f.box("berry", (0, 21, -40), (52, 6, 4), 1.6)
    for s in (-1, 1):
        f.oval("brass", (s * 25, 8, 18), (2, 1.2, 2), n=16)
        f.line("berry", [(s * 21, 4, -32), (s * 21, 18, -32)], 1.7)
        f.box("coral", (0, 16, -12), (4, 3, 24), 1.3, (16, s * 45, 0))
    for x in range(-30, 31, 20):
        f.oval("brass", (x, 5, 32), (4, 1.4, 4), n=16)
    f.box("paper", (0, -10, 0), (88, 2, 80), 1)
    for x in range(-36, 37, 18):
        f.box("berry", (x, -11, -5), (1.2, 1.2, 57), 0.5)
    for z in range(-33, 24, 14):
        f.box("berry", (0, -11, z), (73, 1.2, 1.2), 0.5)
    for x in range(-30, 31, 20):
        f.oval("brass", (x, -11, 32), (4, 1.4, 4), n=16)
        f.line(
            "plum",
            [(x, -13, 31), (x, -15, 41), (x, -9, 48), (x, 1, 46), (x, 6, 40), (x, 5, 31)],
            2.5,
            12,
            6,
        )
    for d in (-1, 1):
        f.box("coral", (9, -13, 2), (4, 3, 28), 1.4, (0, d * 45, 0))
    return f


def purse():
    f = Form("Prop_CoinPurse")
    f.place((0, -20, 0))
    # A single shell avoids the intersections between nested ellipsoids.
    f.oval("coral", (0, 0, -2), (40, 20, 30), e=0.88, n=56)
    for s in (-1, 1):
        f.sweep(
            "berry",
            [
                (s * 4, 0, 27, 1),
                (s * 29, 0, 20, 1.65),
                (s * 40, 0, -1, 1.7),
                (s * 34, 0, -19, 1.7),
                (s * 16, 0, -30, 1),
            ],
            n=12,
        )
    f.oval("wine", (0, 19, -2), (16, 2.8, 14), e=0.86)
    for d in (-1, 1):
        f.box("gold", (0, 22, -2), (4, 2.5, 20), 1, (0, d * 45, 0))
    f.oval("plum", (0, -11, -20), (33, 14, 12), (30, 0, 0), n=32)
    for s in (-1, 1):
        f.line(
            "brass",
            [
                (32 * cos(i * pi / 18), -14 - s * 10 * sin(i * pi / 18), -20 + s * 10 * sin(i * pi / 18))
                for i in range(19)
            ],
            2.7,
            12,
        )
        f.oval("gold", (s * 5, -22, -31), (5, 5, 5))
    f.oval("brass", (0, -6, 25), (18, 8, 5))
    # The lower lip and twin studs sit on the rotated edge, not on a flat decal.
    f.line(
        "brass", [(-31, -13, -21), (-20, -20, -29), (0, -22, -31), (20, -20, -29), (31, -13, -21)], 2.4, 12
    )
    f.place((-9, -16, -53), (27, 0, -20))
    f.loft("brass", [(-2, 11, 11), (2, 11, 11)], angles=(90, 0, 0))
    f.loft("gold", [(-1, 9, 9), (1, 9, 9)], (0, -2, 0), angles=(90, 0, 0))
    f.box("amber", (0, -3.5, 0), (2, 1, 11), 0.4)
    f.loft("gold", [(-1, 9, 9), (1, 9, 9)], (0, 2, 0), angles=(90, 0, 0))
    f.box("amber", (0, 3.4, 0), (7, 1, 7), 0.4, (0, 45, 0))
    return f


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True, parents=True)
    for name, create in [
        ("clock", clock),
        ("sand_timer", timer),
        ("calendar", calendar),
        ("coin_purse", purse),
    ]:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        materials({**SYSTEM["color"], **EXTRA, "glass": "#D1E6FF"})
        glass = bpy.data.materials["glass"]
        glass.node_tree.nodes.get("Principled BSDF").inputs["Alpha"].default_value = 0.19
        glass.surface_render_method = "BLENDED"
        obj = create().finish()
        obj["origin"] = "grip"
        obj["profile"] = "voxy.x"
        path = OUT / ("pm_" + name + ".glb")
        result = _interchange_ops.export_gltf(
            str(path), options={"export_format": "GLB", "export_extras": True, "export_animations": False}
        )
        assert result["success"] and not result["context"]["warnings"], result
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(path))
        (obj,) = bpy.context.scene.objects
        assert obj.location.length < 1e-6 and obj.type == "MESH" and obj["origin"] == "grip"
        print(path.name, len(obj.data.vertices), "vertices, origin OK")
