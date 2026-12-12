"""Build two fixed-camera 360 reviews from shipped GLBs. Inspect decoded video frames."""

import hashlib
import json
import subprocess
import sys
from math import radians
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector

assert bpy.app.background
ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT / "studio/production/models"
REVIEW = MODELS.parent / "review"
ASSETS = {
    "heroes": ("xiao_l", "xiao_x"),
    "pm": ("pm_clock", "pm_sand_timer", "pm_calendar", "pm_coin_purse"),
}
FPS = 12
FRAMES = 72


def set_up(heroes):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 5
    scene.cycles.max_bounces = 4
    scene.cycles.use_denoising = True
    scene.render.use_persistent_data = True
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == "OPTIX"
    if any(d.use for d in prefs.devices):
        scene.cycles.device = "GPU"
        scene.cycles.denoiser = "OPTIX"
    print("Review device", scene.cycles.device, scene.cycles.denoiser, flush=True)
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.world = bpy.data.worlds.new("Skylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.62, 0.74, 1)
    if heroes:
        bpy.ops.mesh.primitive_plane_add(size=160)
        floor = bpy.data.materials.new("Warm paper")
        floor.diffuse_color = (0.79, 0.71, 0.62, 1)
        bpy.context.object.data.materials.append(floor)
    for loc, energy, size, tint in [
        ((-3, -4, 5), 440, 3, (1, 0.85, 0.72)),
        ((3, -3, 3), 170, 3, (0.78, 0.9, 1)),
        ((1, 2, 4), 390, 2, (1, 0.91, 0.8)),
    ]:
        bpy.ops.object.light_add(type="AREA", location=loc)
        obj = bpy.context.object
        obj.rotation_euler = (Vector((0, 0, 1)) - obj.location).to_track_quat("-Z", "Y").to_euler()
        obj.data.shape = "DISK"
        obj.data.size = size
        obj.data.energy = energy
        obj.data.color = tint
    bpy.ops.object.camera_add(location=(0, -9, 1.87))
    camera = bpy.context.object
    camera.rotation_euler = (Vector((0, 0, 1.04)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 4.18 if heroes else 2.12
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = 1280, 720
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.compression = 8
    scene.render.fps = FPS
    scene.frame_start, scene.frame_end = 1, FRAMES
    return scene


def mount(scene, stem, index, heroes):
    path = MODELS / (stem + ".glb")
    previous = set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(path), bone_heuristic="BLENDER")
    objects = set(scene.objects) - previous
    roots = [o for o in objects if not o.parent]
    root = next(o for o in roots if o.type == "ARMATURE") if heroes else roots[0]
    if root.animation_data:
        root.animation_data.use_nla = False
        root.animation_data.action = next(
            a for a in bpy.data.actions if stem[-1].upper() + "_Idle" in a.name
        )
        scene.frame_set(1)
        frozen = {b.name: b.matrix_basis.copy() for b in root.pose.bones}
        root.animation_data_clear()
        for name, mat in frozen.items():
            root.pose.bones[name].matrix_basis = mat
    pivot = bpy.data.objects.new(stem + "_axis", None)
    scene.collection.objects.link(pivot)
    for obj in roots:
        obj.parent = pivot
    if heroes:
        pivot.location = ((index - 0.5) * 1.78, 0, 0)
    else:
        pivot.location = ((index % 2 - 0.5) * 0.93, 0, 1.335 - 0.59 * (index // 2))
        root.location = -sum((Vector(p) for p in root.bound_box), Vector()) / 8
    return pivot


def run(*args):
    return subprocess.check_output(list(map(str, args)), cwd=ROOT, text=True)


def sheet(path, group, phase):
    info = json.loads(run("ffprobe", "-v", "error", "-count_frames", "-show_streams", "-of", "json", path))
    (video,) = info["streams"]
    assert video["codec_name"] == "h264" and int(video["nb_read_frames"]) == FRAMES
    assert video["pix_fmt"] == "yuv420p" and path.stat().st_size < 25_000_000
    # Decode the MP4, then select frames 0,6,...,66. Each tile has a separate angle strip.
    vf = [r"select=not(mod(n\,6))", "scale=640:360:flags=lanczos", "pad=640:396:0:36:0x102544", "tile=3x4"]
    title = "L   /   X" if group == "heroes" else "Clock  Timer  /  Calendar  Purse"
    for i in range(12):
        x, y = 640 * (i % 3), 396 * (i // 3)
        for text, offset, color in [
            (f"{30 * i:03} deg", 14, "0xFFCB46"),
            (title, 123, "white"),
            (phase.upper(), 531, "0x62C6D2"),
        ]:
            vf.append(
                f"drawtext=fontfile=studio/font/BuddyInkDisplay.ttf:text='{text}':fontcolor={color}:fontsize=20:x={x + offset}:y={y + 7}"
            )
    run(
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-i",
        path,
        "-vf",
        ",".join(vf),
        "-frames:v",
        "1",
        "-update",
        "1",
        path.with_suffix(".png"),
    )
    if group == "heroes":
        run(
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-i",
            path,
            "-vf",
            r"select=eq(n\,18)+eq(n\,54),tile=1x2",
            "-frames:v",
            "1",
            "-update",
            "1",
            REVIEW / f"profile_{phase}.png",
        )
    print("Verified", path.name, path.stat().st_size, flush=True)


def render(group, phase):
    movie = REVIEW / f"{group}_{phase}.mp4"
    if "sheets" not in sys.argv:
        if phase == "before" and movie.exists():
            raise FileExistsError("Baseline movie is protected")
        scene = set_up(group == "heroes")
        pivots = [mount(scene, stem, i, group == "heroes") for i, stem in enumerate(ASSETS[group])]

        def spin(current, *_):
            for pivot in pivots:
                pivot.rotation_euler.z = radians(5 * (current.frame_current - 1))

        bpy.app.handlers.frame_change_pre.append(spin)
        with TemporaryDirectory(dir=REVIEW) as folder:
            scene.render.filepath = str(Path(folder) / "turn_####")
            try:
                bpy.ops.render.render(animation=True)
            finally:
                bpy.app.handlers.frame_change_pre.remove(spin)
            run(
                "ffmpeg",
                "-v",
                "error",
                "-y",
                "-framerate",
                FPS,
                "-start_number",
                1,
                "-i",
                Path(folder) / "turn_%04d.png",
                "-c:v",
                "libx264",
                "-threads",
                "4",
                "-preset",
                "fast",
                "-crf",
                "15",
                "-pix_fmt",
                "yuv420p",
                "-movflags",
                "+faststart",
                movie,
            )
    sheet(movie, group, phase)


if __name__ == "__main__":
    phase = sys.argv[sys.argv.index("--") + 1]
    assert phase in ("before", "after")
    REVIEW.mkdir(exist_ok=True)
    for group, stems in ASSETS.items():
        for stem in stems:
            print(stem, hashlib.sha256((MODELS / (stem + ".glb")).read_bytes()).hexdigest(), flush=True)
        render(group, phase)
