"""Background-only build of the two studio heroes. Run from the repository root."""

import json
import sys
from pathlib import Path

import bpy
from mathutils import Matrix
from mathutils import Vector as V

assert bpy.app.background
sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from costume import arms, coat, keyboard, leg, pencil
from dcc_mcp_blender import __version__ as adapter_version
from dcc_mcp_blender import _interchange_ops, _rigging_ops
from forms import SCALE, materials, rotation
from portrait import face, hair, insignia

STUDIO = HERE.parents[1] / "studio"
OUT = STUDIO / "production" / "models"
SYSTEM = json.loads((STUDIO / "system.json").read_text(encoding="utf8"))
EXTRA = {
    "embroidery": "#AC8557",
    "skin": "#FFD8B8",
    "inner": "#F1A382",
    "nose": "#FFC398",
    "rouge": "#DE654D",
    "night": "#151A37",
    "indigo": "#2E355C",
    "navy": "#202649",
    "sky": "#64CCFF",
    "eye": "#391F19",
    "glint": "#FFFEF7",
    "honey": "#754131",
    "coffee": "#281617",
    "mouth": "#822820",
    "tongue": "#FF8369",
    "brass": "#FFAD26",
    "silver": "#CEB896",
    "mint": "#95C5BC",
    "sage": "#699B95",
    "thread": "#FFDD9B",
    "wine": "#8B3551",
    "berry": "#56273C",
    "teal": "#519697",
    "piping": "#39767D",
    "denim": "#363140",
    "seam": "#25202C",
    "leather": "#C57A38",
    "sole": "#774625",
    "slate": "#51495A",
    "ochre": "#DC8832",
    "sand": "#F9CE91",
}
SIDES = {1: ".L", -1: ".R"}


def model(x):
    portrait, eyes = face(x)
    parts = [
        (portrait, "Head"),
        (hair(x), "Head"),
        (eyes, "Eyes"),
        (insignia(x), "tab.L" if x else "crown"),
        (coat(x), "Spine"),
    ]
    joints = [
        ("Root", (0, 0, 0), (0, 0, 38), None),
        ("Pelvis", (0, 0, 95), (0, 0, 120), "Root"),
        ("Spine", (0, 0, 120), (0, 0, 196), "Pelvis"),
        ("Neck", (0, 0, 196), (0, 0, 218), "Spine"),
        ("Head", (0, 0, 218), (0, 0, 340), "Neck"),
        ("Eyes", (0, -82, 263 + 5 * x), (0, -82, 284 + 5 * x), "Head"),
        (
            "tab.L" if x else "crown",
            (79, -77, 348) if x else (0, 0, 398),
            (79, -77, 370) if x else (0, 0, 414),
            "Head",
        ),
    ]
    for s, side in SIDES.items():
        fore, (a, b, c, p) = arms(s, x)
        thigh, knee, ankle = (28 * s, 0, 105), (30 * s, -2, 64), (33 * s, 0, 32)
        joints.extend(
            [
                ("Thigh" + side, thigh, knee, "Pelvis"),
                ("Shin" + side, knee, ankle, "Thigh" + side),
                ("Foot" + side, ankle, (33 * s, -38, 16), "Shin" + side),
                ("UpperArm" + side, a, b, "Spine"),
                ("Forearm" + side, b, c, "UpperArm" + side),
                ("Hand" + side, c, p, "Forearm" + side),
                ("Socket_Keyboard" if s == 1 else "Socket_Pencil", p, p + V((0, 5, 0)), "Hand" + side),
            ]
        )
        for shape, bone in zip(
            (*leg(s, x), *fore), ("Thigh", "Shin", "Foot", "UpperArm", "Forearm", "Hand")
        ):
            shape.name += side
            parts.append((shape, bone + side))
    meshes = [(part.finish(), bone) for part, bone in parts]
    assert abs(min(v.co.z for m, _ in meshes for v in m.data.vertices)) < 1e-5
    return meshes, joints, (pencil() if x else keyboard()).finish()


def rig_model(label, meshes, joints, prop):
    result = _rigging_ops.create_armature(label + "_Rig")
    rig = bpy.data.objects.get(label + "_Rig")
    assert rig, result
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    bones = rig.data.edit_bones
    bones.remove(bones[0])
    for name, a, b, parent in joints:
        bone = bones.new(name)
        bone.head, bone.tail = V(a) * SCALE, V(b) * SCALE
        if parent:
            bone.parent = bones[parent]
        bone.roll = 0
    bpy.ops.object.mode_set(mode="OBJECT")
    rig.data.display_type = "STICK"
    rig.show_in_front = True
    assert len(rig.pose.bones) == len(joints)
    for bone in rig.pose.bones:
        assert bone.length > 0.001 and bone.matrix_basis == Matrix.Identity(4)
        bone.bone.color.palette = (
            "THEME10"
            if bone.name == "Root"
            else "THEME03"
            if bone.name.startswith("Socket")
            else "THEME04"
            if bone.name.endswith(".L")
            else "THEME01"
            if bone.name.endswith(".R")
            else "THEME09"
        )
    for obj, name in meshes:
        obj.parent = rig
        vg = obj.vertex_groups.new(name=name)
        vg.add(list(range(len(obj.data.vertices))), 1, "REPLACE")
        result = _rigging_ops.bind_mesh_to_armature(obj.name, rig.name, method="modifier")
        assert len(obj.modifiers) == 1 and obj.modifiers[0].object == rig, result
        obj.modifiers[0].use_deform_preserve_volume = True
    prop.parent = rig
    prop.parent_type = "BONE"
    prop.parent_bone = prop.name.replace("Prop", "Socket")
    prop.location.y = -rig.pose.bones[prop.parent_bone].length
    bpy.context.view_layer.update()
    return rig


def delta(bone, angles):
    rest = bone.bone.matrix_local.to_quaternion()
    bone.rotation_quaternion = rest.inverted() @ rotation(angles).to_quaternion() @ rest


def stress(rig):
    """Rotate every weighted joint in isolation and compare evaluated vertices to FK."""
    graph = bpy.context.evaluated_depsgraph_get()
    for obj in rig.children:
        if obj.parent_type == "BONE":
            continue
        bone = rig.pose.bones[obj.vertex_groups[0].name]
        assert all(len(v.groups) == 1 and v.groups[0].weight == 1 for v in obj.data.vertices)
        delta(bone, (14, 18, -12))
        bpy.context.view_layer.update()
        matrix = bone.matrix @ bone.bone.matrix_local.inverted()
        coords = obj.evaluated_get(graph).data.vertices
        indices = range(0, len(coords), max(1, len(coords) // 25))
        errors = [(coords[i].co - matrix @ obj.data.vertices[i].co).length for i in indices]
        assert (
            max(errors) < 1e-5
            and max((coords[i].co - obj.data.vertices[i].co).length for i in indices) > 0.001
        )
        bone.matrix_basis = Matrix.Identity(4)
        bpy.context.view_layer.update()
        assert (obj.evaluated_get(graph).data.vertices[0].co - obj.data.vertices[0].co).length < 1e-5
    print("FK stress + reset OK", rig.name)


def animate(rig, label, x):
    rig.animation_data_create()
    for action in (False, True):
        clip = bpy.data.actions.new(label + ("_Action" if action else "_Idle"))
        clip.use_fake_user = True
        rig.animation_data.action = clip
        # Body leads the wrist, then the head settles. Positive X pitches the face forward.
        keys = (
            [
                (1, 0, 0),
                (8, -0.21, -0.12),
                (18, 0.92, 0.66),
                (23, 1, 1),
                (29, 0.7, 0.56),
                (36, 0.84, 1),
                (44, 0.17, 0.28),
                (49, 0, 0),
            ]
            if action
            else [(1, 0, 0), (17, 0.8, 0.52), (33, 0, 0.14), (49, -0.62, -0.73), (65, 0, 0)]
        )
        for frame, t, w in keys:
            side = ".R" if x else ".L"
            s = -1 if x else 1
            other = ".L" if x else ".R"
            amp = 1 if action else 0.15
            pose = {
                "Spine": (-3 * t * amp, -s * 3 * t * amp, -s * 6 * t * amp),
                "Neck": (2 * w, 0, 0),
                "Head": (
                    (-6 if action else 1.9) * t,
                    s * 6 * w if action else 2 * w,
                    s * 10 * w if action else 4 * t,
                ),
                "UpperArm" + side: (-16 * t * amp, -s * 11 * t * amp, 0),
                "Forearm" + side: (-18 * w * amp, 0, s * 12 * w * amp),
                "Hand" + side: (39 * w * amp, -s * (15 if x else 4) * w * amp, 0),
                "UpperArm" + other: (4 * w * amp, -s * -14 * t * amp, 0),
                "Forearm" + other: (-14 * t * amp, 0, 0),
                "tab.L" if x else "crown": (0, 3 * t, -6 * w),
            }
            for name, angles in pose.items():
                bone = rig.pose.bones[name]
                delta(bone, angles)
                bone.keyframe_insert("rotation_quaternion", frame=frame, group=name)
            for name, offset in [("Spine", 2.2 * t), ("crown", 4 * w)]:
                if name in rig.pose.bones:
                    bone = rig.pose.bones[name]
                    bone.location.y = offset * SCALE
                    bone.keyframe_insert("location", frame=frame, group=name)
        eye = rig.pose.bones["Eyes"]
        for frame, value in [
            (1, 1),
            (5 if action else 38, 1),
            (7 if action else 40, 0.075),
            (9 if action else 43, 1),
            (keys[-1][0], 1),
        ]:
            eye.scale.y = value
            eye.keyframe_insert("scale", frame=frame, group="Eyes")
    rig.animation_data.action = bpy.data.actions[label + "_Idle"]
    bpy.context.scene.frame_set(1)


def build(key):
    x = key == "x"
    label = "Xiao" + key.upper()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    scene.render.fps = 24
    scene.frame_end = 65
    scene.name = label
    scene.render.filepath = "//"
    materials({**SYSTEM["color"], **EXTRA})
    profile = SYSTEM["profiles"]["fold" if x else "classic"]
    rig = rig_model(label, *model(x))
    for name in ("id", "person", "anchor", "specialty", "sku"):
        rig[name] = profile[name]
    stress(rig)
    animate(rig, label, x)
    bpy.ops.object.select_all(action="DESELECT")
    path = OUT / ("xiao_" + key + ".blend")
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=False)
    # Blender can serialize a default File Browser directory even in factory
    # background builds. Clear that exact, NUL-terminated unused UI field in
    # the uncompressed file, retaining every block offset. Reopen before export.
    raw = path.read_bytes()
    assert raw.startswith(b"BLENDER")
    documents = str(Path.home() / "Documents").encode() + b"\0"
    if documents in raw:
        path.write_bytes(raw.replace(documents, bytes(len(documents))))
    return path


def export(path):
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False)
    rig = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
    rig.animation_data.action = None
    for b in rig.pose.bones:
        b.matrix_basis = Matrix.Identity(4)
    stress(rig)
    rig.animation_data.action = bpy.data.actions[bpy.context.scene.name + "_Idle"]
    bpy.context.scene.frame_set(1)
    result = _interchange_ops.export_gltf(
        str(path.with_suffix(".glb")),
        options={
            "export_format": "GLB",
            "export_extras": True,
            "export_animation_mode": "ACTIONS",
            "export_anim_single_armature": True,
            "export_animations": True,
            "export_force_sampling": True,
            "export_optimize_animation_size": True,
            "export_frame_range": False,
        },
    )
    print("DCC-MCP export", path.stem, result["success"])
    assert path.with_suffix(".glb").is_file() and result["success"] and not result["context"]["warnings"], (
        result
    )


if __name__ == "__main__":
    print("DCC-MCP Blender", adapter_version)
    OUT.mkdir(exist_ok=True, parents=True)
    for key in "lx":
        export(build(key))
