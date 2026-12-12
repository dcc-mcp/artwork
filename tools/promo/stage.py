"""Render the evaluated Maya meshes and their actual animation with Cycles.

Examples in README. Opens no production document and writes only to a new output.
"""

import argparse
import json
from math import cos, pi, radians, sin
from pathlib import Path
import sys
import bpy
from mathutils import Vector
import numpy as np


def linear(rgb):
    def channel(v):
        return v / 12.92 if v < 0.04045 else ((v + 0.055) / 1.055) ** 2.4

    return tuple(channel(int(rgb[i : i + 2], 16) / 255) for i in (1, 3, 5))


def point(obj, aim):
    obj.rotation_euler = (
        (Vector(aim) - obj.location).to_track_quat("-Z", "Y").to_euler()
    )


def lamp(name, position, aim, color, power, radius):
    data = bpy.data.lights.new(name, "AREA")
    data.color = linear(color)
    data.energy = power
    data.shape = "DISK"
    data.size = radius
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = position
    point(obj, aim)


def surface(tag, code):
    m = bpy.data.materials.new(tag)
    m.use_nodes = True
    m.diffuse_color = (*linear(code), 1)
    tree = m.node_tree
    p = tree.nodes.get("Principled BSDF")
    val = p.inputs
    val["Base Color"].default_value = m.diffuse_color
    val["Roughness"].default_value = 0.47
    val["Specular IOR Level"].default_value = 0.25
    if tag in ("brass", "silver", "gold"):
        val["Metallic"].default_value = 0.72
        val["Roughness"].default_value = 0.25
    if tag in ("iris", "pupil", "caramel", "glint", "teardrop"):
        val["Roughness"].default_value = 0.23
        val["Coat Weight"].default_value = 0.25
        val["Coat Roughness"].default_value = 0.19
    if tag in ("skin", "ear"):
        val["Subsurface Weight"].default_value = 0.105
        val["Subsurface Scale"].default_value = 0.018
    if tag == "glint":
        val["Emission Color"].default_value = (1, 0.97, 0.9, 1)
        val["Emission Strength"].default_value = 0.83
    cloth = tag in (
        "mint",
        "sage",
        "denim",
        "stitch",
        "leather",
        "tab",
        "tabBack",
        "teal",
        "yellow",
        "berry",
        "wine",
        "edge",
        "ink",
    )
    hair = tag in ("midnight", "navy", "indigo", "sky", "milk", "tint", "slate")
    if cloth or hair:
        coord = tree.nodes.new("ShaderNodeTexCoord")
        noise = tree.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 198 if cloth else 140
        noise.inputs["Detail"].default_value = 2
        bump = tree.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.28 if cloth else 0.18
        bump.inputs["Distance"].default_value = 0.0025
        tree.links.new(coord.outputs["Object"], noise.inputs["Vector"])
        tree.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        tree.links.new(bump.outputs["Normal"], val["Normal"])
        val["Sheen Weight"].default_value = 0.15 if cloth else 0.09
        val["Roughness"].default_value = 0.58 if cloth else 0.48
    return m


def cyclorama(scene):
    """A continuous paper sweep with no visible horizon in any orbit view."""
    # Inner surface normals face upwards and inwards. The camera can see
    # through the outside of the cove, without hiding it from the lights.
    profile = [(0.01, -0.0015), (3.5, -0.0015)]
    profile.extend(
        (3.5 + 2.2 * sin(i * pi / 64), 2.1985 - 2.2 * cos(i * pi / 64))
        for i in range(1, 33)
    )
    profile.append((5.7, 16))
    n = 192
    verts = [
        (r * cos(i * 2 * pi / n), r * sin(i * 2 * pi / n), z)
        for r, z in profile
        for i in range(n)
    ]
    faces = [
        (j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n)
        for j in range(len(profile) - 1)
        for i in range(n)
    ]
    faces.append(tuple(range(n)))
    mesh = bpy.data.meshes.new("Paper")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    for poly in mesh.polygons:
        poly.use_smooth = True
    obj = bpy.data.objects.new("Cyclorama", mesh)
    scene.collection.objects.link(obj)
    bg = surface("Backdrop", "#B2D8EA")
    mesh.materials.append(bg)
    tree = bg.node_tree
    pos = tree.nodes.new("ShaderNodeNewGeometry")
    bsdf = tree.nodes.get("Principled BSDF")
    split = tree.nodes.new("ShaderNodeSeparateXYZ")
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*linear("#BBD5E3"), 1)
    ramp.color_ramp.elements[1].color = (*linear("#65A6C4"), 1)
    div = tree.nodes.new("ShaderNodeMath")
    div.operation = "DIVIDE"
    div.inputs[1].default_value = 4
    tree.links.new(pos.outputs["Position"], split.inputs[0])
    tree.links.new(split.outputs["Z"], div.inputs[0])
    tree.links.new(div.outputs[0], ramp.inputs[0])
    tree.links.new(ramp.outputs[0], bsdf.inputs["Base Color"])
    transparent = tree.nodes.new("ShaderNodeBsdfTransparent")
    switch = tree.nodes.new("ShaderNodeMixShader")
    tree.links.new(pos.outputs["Backfacing"], switch.inputs[0])
    tree.links.new(bsdf.outputs[0], switch.inputs[1])
    tree.links.new(transparent.outputs[0], switch.inputs[2])
    tree.links.new(switch.outputs[0], tree.nodes.get("Material Output").inputs[0])


def import_cast(folder, scene):
    data = json.loads((folder / "scene.json").read_text(encoding="utf8"))
    palette = {tag: surface(tag, value) for tag, value in data["palette"].items()}
    topology = np.load(folder / "mesh.npz", allow_pickle=False)
    frames = np.load(folder / "moving.npy", mmap_mode="r", allow_pickle=False)
    visible = np.load(folder / "visible.npy", allow_pickle=False)
    meshes = []
    for i, mesh in enumerate(data["meshes"]):
        name = mesh["object"]
        start = mesh["start"]
        count = mesh["count"]
        counts = topology[f"counts{i}"]
        verts = topology[f"connects{i}"]
        block = bpy.data.meshes.new(name)
        block.vertices.add(count)
        block.vertices.foreach_set("co", frames[0, start : start + count].ravel())
        block.loops.add(len(verts))
        block.loops.foreach_set("vertex_index", verts)
        block.polygons.add(len(counts))
        block.polygons.foreach_set(
            "loop_start", np.r_[0, counts.cumsum()[:-1]].astype(np.int32)
        )
        for mat in mesh["materials"]:
            block.materials.append(palette[mat])
        block.polygons.foreach_set("material_index", topology[f"materials{i}"])
        block.polygons.foreach_set("use_smooth", np.ones(len(counts), dtype=bool))
        block.update(calc_edges=True)
        assert not block.validate(), name
        ob = bpy.data.objects.new(name, block)
        scene.collection.objects.link(ob)
        meshes.append((ob, start, count))
    print("IMPORT", data["source"], len(meshes), frames.shape, flush=True)

    def evaluate(t, isolate=None):
        key = max(0, min(143, t))
        a = int(key)
        b = min(143, a + 1)
        pts = (
            frames[a]
            if a == key
            else frames[a] * (1 - (key - a)) + frames[b] * (key - a)
        )
        for i, (obj, start, count) in enumerate(meshes):
            obj.hide_render = not bool(visible[round(key), i]) or bool(
                isolate and not obj.name.startswith(isolate)
            )
            if not obj.hide_render:
                obj.data.vertices.foreach_set("co", pts[start : start + count].ravel())
                obj.data.update()

    return evaluate


def setup(size, samples, cpu):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 5
    sc.cycles.diffuse_bounces = 3
    sc.cycles.glossy_bounces = 3
    sc.cycles.sample_clamp_indirect = 4
    sc.render.use_persistent_data = True
    sc.render.resolution_x = size
    sc.render.resolution_y = size * 9 // 16
    sc.render.resolution_percentage = 100
    sc.render.fps = 30
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.image_settings.compression = 12
    sc.render.use_file_extension = True
    if not cpu:
        pref = bpy.context.preferences.addons["cycles"].preferences
        pref.compute_device_type = "OPTIX"
        pref.refresh_devices()
        for dev in pref.devices:
            dev.use = dev.type == "OPTIX"
        assert any(dev.use for dev in pref.devices), (
            "OptiX not available. Use --cpu for offline renders."
        )
        sc.cycles.device = "GPU"
        print("OPTIX", [d.name for d in pref.devices if d.use], flush=True)
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = -0.45
    world = bpy.data.worlds.new("Warm studio")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (
        0.72,
        0.82,
        1,
        1,
    )
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.27
    sc.world = world
    cyclorama(sc)
    lamp("Silk", (-2.8, -2.9, 5.5), (0, -0.5, 1.1), "#FFF3DC", 565, 3.5)
    lamp("Cool card", (3.2, -1.8, 4.2), (0, 0, 0.95), "#D4F1FF", 175, 3)
    lamp("Edge", (-0.4, 3.2, 3.3), (0, 0, 1.35), "#FFE6BB", 800, 2.6)
    lamp("Bounce", (0, -3.3, 1.65), (0, 0, 1.25), "#FFE8D7", 66, 3.2)
    cam = bpy.data.objects.new("Dolly", bpy.data.cameras.new("Portrait lens"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    return sc, cam


def lens(
    cam, aim, distance, angle=0, elevation=5, mm=66, aperture=0, offset=0, focus=0.3
):
    a, b = radians(angle), radians(elevation)
    cam.location = (
        Vector(aim) + Vector((sin(a) * cos(b), -cos(a) * cos(b), sin(b))) * distance
    )
    point(cam, aim)
    cam.data.type = "PERSP"
    cam.data.lens = mm
    cam.data.shift_x = offset
    cam.data.dof.use_dof = bool(aperture)
    if aperture:
        cam.data.dof.aperture_fstop = aperture
        cam.data.dof.aperture_blades = 9
        cam.data.dof.focus_distance = distance - focus


def compose(shot, cam, pose, i):
    if shot == "orbit":
        pose(0)
        lens(cam, (0, 0, 1.075), 10.6, 3 * i, 10.4, 68)
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = 5.4
    elif shot == "team":
        t = i / 179
        pose(t * 143)
        lens(cam, (0, -0.08, 1.065), 10.28 - 0.50 * t, 9 - 15 * t, 7 - 4 * t, 68, 7.1)
    elif shot in ("L", "X", "C"):
        j = "LXC".index(shot)
        t = i / 59
        v = t * t * (3 - 2 * t)
        pose((14, 26, 103)[j] + (27, 25, 23)[j] * t, "Xiao" + shot)
        lens(
            cam,
            ((j - 1) * 1.44, -0.08, (1.40, 1.29, 1.30)[j]),
            (5.32, 4.84, 5.00)[j] - 0.31 * v,
            (23, -20, 18)[j] * (1 - v) + (-2, 6, -5)[j] * v,
            6.5 - 3 * v,
            52,
            5.6,
            -0.185,
            0.34,
        )
    elif shot == "portrait":
        t = i / 59
        pose(101 + t * 31, "XiaoX")
        lens(
            cam,
            (0, -0.06, 1.39),
            4.9 + 0.32 * t,
            11 - 14 * t,
            7 - 5 * t,
            72,
            5.6,
            0,
            0.35,
        )
    else:
        raise ValueError(shot)


def run():
    p = argparse.ArgumentParser()
    p.add_argument("source", type=Path)
    p.add_argument("out", type=Path)
    p.add_argument("--width", type=int, default=1920)
    p.add_argument("--samples", type=int, default=20)
    p.add_argument("--cpu", action="store_true")
    p.add_argument(
        "--shots", nargs="+", default=["orbit", "team", "portrait", "L", "X", "C"]
    )
    p.add_argument("--test", action="store_true")
    p.add_argument(
        "--interleaves",
        action="store_true",
        help="Render intermediate subframes for a 60 Hz edit, using 30 Hz shot timing",
    )
    args = p.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    sc, cam = setup(args.width, args.samples, args.cpu)
    pose = import_cast(args.source, sc)
    for shot in args.shots:
        length = {"orbit": 120, "team": 180}.get(shot, 60)
        folder = args.out / shot
        folder.mkdir(parents=True, exist_ok=False)
        if args.interleaves and shot == "orbit":
            raise ValueError(
                "The 120-frame orbit is already conformed to a two-second 60 Hz take"
            )
        indices = (
            range(100, 176)
            if args.interleaves and shot == "team"
            else range(length - 1 if args.interleaves else length)
        )
        for i in [0, length // 2, length - 1] if args.test else indices:
            compose(shot, cam, pose, i + 0.5 if args.interleaves else i)
            sc.render.filepath = str((folder / f"{i:03}.png").resolve())
            bpy.ops.render.render(write_still=True)
            print("SHOT", shot, i, flush=True)


if __name__ == "__main__":
    run()
