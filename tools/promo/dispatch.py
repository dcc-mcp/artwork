"""Blender background bake. Sample the existing theatre armatures at 60 Hz."""

import argparse
from hashlib import sha256
import json
from math import cos, sin, tau
from pathlib import Path
import sys
import bpy
from mathutils import Vector

KEYS = ("classic", "fold", "chick")


def frame_for_camera(scene, cam, tag):
    target = Vector((0, 0, {"classic": 1.07, "fold": 0.80, "chick": 0.89}[tag]))
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = {"classic": 2.28, "fold": 2.32, "chick": 2.21}[tag]
    cam.location = target + Vector((0, -10, 1.17))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.dof.use_dof = False


def render(args):
    sc = bpy.context.scene
    assert all(sc.objects.get(name + "_rig") is not None for name in KEYS)
    pref = bpy.context.preferences.addons["cycles"].preferences
    if not args.cpu:
        pref.compute_device_type = "OPTIX"
        pref.refresh_devices()
        for d in pref.devices:
            d.use = d.type == "OPTIX"
        assert any(d.use for d in pref.devices)
        sc.cycles.device = "GPU"
    sc.render.engine = "CYCLES"
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.compression = 12
    sc.render.use_persistent_data = True
    sc.cycles.max_bounces = 4
    sc.cycles.use_denoising = True
    sc.cycles.samples = args.samples
    if args.theatre:
        sc.render.resolution_x = 1920
        sc.render.resolution_y = 1080
        sc.render.film_transparent = False
        cast = ["theatre"]
        states = ["performance"]
    else:
        sc.render.resolution_x = sc.render.resolution_y = args.size
        sc.render.film_transparent = True
        cast = args.cast
        states = ["mcp", "cua"]
    info = {}
    for key in cast:
        if not args.theatre:
            for obj in sc.objects:
                if obj.type == "MESH":
                    obj.hide_render = obj.name != key
            rig = sc.objects[key + "_rig"]
            rig.location = (0, 0, 0)
            frame_for_camera(sc, sc.camera, key)
            assert not sc.objects[key].hide_render
        for state in states:
            dest = args.dest / key / state
            dest.mkdir(parents=True, exist_ok=False)
            for i in range(0, 120, 15) if args.test else range(120):
                t = tau * i / 120
                f = i / 120 * 48.0
                sc.frame_set(int(f), subframe=f - int(f))
                if not args.theatre:
                    # Authored tool beats on the actual root and hand controls.
                    rig.rotation_euler.z = (
                        0.06 * sin(t) if state == "mcp" else 0.34 * sin(t - 0.33)
                    )
                    rig.location.z = (
                        0.028 * sin(2 * t) if state == "mcp" else 0.034 * cos(t)
                    )
                    rig.location.x = (
                        0.018 * cos(t) if state == "mcp" else 0.061 * sin(t)
                    )
                    for bone in rig.pose.bones:
                        if bone.name.startswith(("paw.", "wing.")):
                            direction = 1 if bone.name.endswith("L") else -1
                            bone.rotation_euler.x += (
                                0.25 * cos(4 * t + direction)
                                if state == "mcp"
                                else 0.39 * sin(t + 0.2) * direction
                            )
                        elif bone.name == "head" and state == "cua":
                            bone.rotation_euler.z += 0.145 * sin(t + 0.6)
                sc.render.filepath = str(dest / f"{i:03}.png")
                bpy.ops.render.render(write_still=True)
                if i % 15 == 0:
                    print("SHOT", key, state, i, flush=True)
            info[key] = {
                "rig": key + "_rig" if not args.theatre else "ensemble",
                "sourceFps": 24,
                "outputFps": 60,
                "sourceFrames": [0, 48],
                "size": sc.render.resolution_x,
                "frames": 8 if args.test else 120,
            }
    data = {
        "source": "theatre.blend",
        "sha256": sha256(Path(bpy.data.filepath).read_bytes()).hexdigest(),
        "actors": info,
    }
    (args.dest / "dispatch.json").write_text(
        json.dumps(data, indent=2) + "\n", encoding="utf-8", newline="\n"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("dest", type=Path)
    parser.add_argument("--size", default=320, type=int)
    parser.add_argument("--cast", nargs="+", choices=KEYS, default=KEYS)
    parser.add_argument("--samples", default=12, type=int)
    parser.add_argument("--test", action="store_true")
    parser.add_argument("--theatre", action="store_true")
    parser.add_argument("--cpu", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    args.dest = args.dest.resolve()
    render(args)
