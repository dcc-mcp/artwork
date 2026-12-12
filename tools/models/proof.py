"""Render saved Blender scenes with a transient, export-free Cycles set."""

import sys
from math import radians
from pathlib import Path

import bpy
from mathutils import Vector as V

assert bpy.app.background
OUT = Path(__file__).resolve().parents[2] / "studio" / "production" / "models"


def cast(key, offset, angle, action):
    path = OUT / ("xiao_" + key + ".blend")
    with bpy.data.libraries.load(str(path), link=False) as (src, dst):
        dst.objects = src.objects
        dst.actions = src.actions
    for obj in dst.objects:
        bpy.context.scene.collection.objects.link(obj)
        if obj.type == "ARMATURE":
            obj.location.x = offset
            obj.rotation_euler.z = radians(angle)
            obj.animation_data.action = next(
                a for a in dst.actions if a.name.endswith("_Action" if action else "_Idle")
            )


def light(pos, power, size, tint):
    bpy.ops.object.light_add(type="AREA", location=pos)
    obj = bpy.context.object
    obj.rotation_euler = (V((0, 0, 1)) - V(pos)).to_track_quat("-Z", "Y").to_euler()
    obj.data.shape = "DISK"
    obj.data.size = size
    obj.data.energy = power
    obj.data.color = tint


def render(name, poses, width, quality):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20 if quality else 4
    scene.cycles.max_bounces = 4
    scene.cycles.use_denoising = True
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    if any(d.use for d in prefs.devices):
        scene.cycles.device = "GPU"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.color = (0.55, 0.58, 0.71)
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (0.38, 0.4, 0.52, 1)
    if poses:
        for p in poses:
            cast(*p)
        scene.frame_set(23 if poses[0][-1] else 1)
    else:
        for i, stem in enumerate(["clock", "sand_timer", "calendar", "coin_purse"]):
            bpy.ops.import_scene.gltf(filepath=str(OUT / ("pm_" + stem + ".glb")))
            (item,) = bpy.context.selected_objects
            item.location = ((i - 1.5) * 0.58, 0, [0.21, 0.045, 0.21, 0.34][i])
            item.rotation_euler.z = radians([12, 9, -12, -15][i])
    bpy.ops.mesh.primitive_plane_add(size=200)
    floor = bpy.data.materials.new("Porcelain")
    floor.diffuse_color = (0.88, 0.795, 0.69, 1)
    floor.use_nodes = True
    shader = floor.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (0.84, 0.74, 0.62, 1)
    shader.inputs["Emission Color"].default_value = (0.87, 0.8, 0.72, 1)
    shader.inputs["Emission Strength"].default_value = 0.34
    bpy.context.object.data.materials.append(floor)
    light((-3, -4, 5), 470, 3, (1, 0.83, 0.7))
    light((3, -3, 3.5), 240, 3, (0.78, 0.88, 1))
    light((1, 2, 4), 530, 2, (1, 0.91, 0.82))
    bpy.ops.object.camera_add(location=(0, -9, 2.35 if poses else 1.4))
    camera = bpy.context.object
    camera.rotation_euler = (
        (V((0, 0, 1.04 if poses else 0.285)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    )
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = width
    scene.camera = camera
    scene.render.resolution_y = (1440 if poses else 720) if quality else 620
    scene.render.resolution_x = round(scene.render.resolution_y * width / (2.45 if poses else 0.84))
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(OUT / (name + ".png"))
    scene.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(write_still=True)


quality = "draft" not in sys.argv
if "pm" in sys.argv:
    render("pm_props", [], 2.5, quality)
else:
    render("heroes", [("l", -0.69, 12, False), ("x", 0.69, -12, False)], 3.05, quality)
    render("action", [("l", -0.72, -12, True), ("x", 0.72, 12, True)], 3.21, quality)
    render("reverse", [("l", -0.69, 153, False), ("x", 0.69, -146, False)], 3.05, quality)
