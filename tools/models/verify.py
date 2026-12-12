"""Independent native/GLB motion, grip, scale, loop and file checks."""

import json
import struct
from pathlib import Path

import bpy
from mathutils.bvhtree import BVHTree

assert bpy.app.background
OUT = Path(__file__).resolve().parents[2] / "studio" / "production" / "models"


def glb(path):
    raw = path.read_bytes()
    magic, version, size, length, kind = struct.unpack_from("<4s4I", raw)
    assert magic == b"glTF" and version == 2 and size == len(raw) and kind == 0x4E4F534A
    data = json.loads(raw[20 : 20 + length])
    assert not any(b.get("uri") for b in data["buffers"])
    return data


def check_contacts(prop):
    """Intentional overlaps at the neutral toy seams, in evaluated world space."""
    graph = bpy.context.evaluated_depsgraph_get()

    def surface(name):
        obj = bpy.data.objects[name].evaluated_get(graph)
        return BVHTree.FromPolygons(
            [obj.matrix_world @ v.co for v in obj.data.vertices], [p.vertices[:] for p in obj.data.polygons]
        )

    palm = "Palm.L" if prop.name == "Prop_Keyboard" else "Palm.R"
    for a, b in (("Cuff.L", "Palm.L"), ("Cuff.R", "Palm.R"), ("Portrait", "Gaze"), (palm, prop.name)):
        assert surface(a).overlap(surface(b)), (a, b)
    print("Wrist, eye and grip contacts OK", prop.name)


def check_face(rig, prop, first, last):
    # The face is rigidly skinned to Head. Test in its rest coordinates.
    face = bpy.data.objects["Portrait"].data
    tree = BVHTree.FromPolygons([v.co for v in face.vertices], [p.vertices[:] for p in face.polygons])
    triangles = [p.vertices[:] for p in prop.data.polygons]
    verts = [v.co.copy() for v in prop.data.vertices]
    head = rig.pose.bones["Head"]
    hits = []
    for frame in range(first, last + 1):
        bpy.context.scene.frame_set(frame)
        local = head.bone.matrix_local @ head.matrix.inverted() @ prop.matrix_world
        if tree.overlap(BVHTree.FromPolygons([local @ v for v in verts], triangles)):
            hits.append(frame)
    assert not hits, (prop.name, hits)


def motion(rig, label, prop, clip):
    ad = rig.animation_data
    ad.use_nla = False
    act = next(a for a in bpy.data.actions if label + "_" + clip in a.name)
    ad.action = act
    if len(act.slots) == 1:
        ad.action_slot = act.slots[0]
    scene = bpy.context.scene
    first, last = map(round, act.frame_range)
    print(label, clip, first, last)
    assert last - first == (48 if clip == "Action" else 64)
    if bpy.data.filepath:
        check_face(rig, prop, first, last)
    coords = []
    for frame in (first, first + 16, first + 22, last):
        scene.frame_set(frame)
        wrist = rig.pose.bones[prop.parent_bone]
        point = prop.matrix_world.translation
        assert (point - (rig.matrix_world @ wrist.head)).length < 0.001, (point, wrist.head)
        coords.append(point.copy())
    assert (coords[0] - coords[-1]).length < 0.0001
    assert max((p - coords[0]).length for p in coords) > (0.06 if clip == "Action" else 0.003)
    for factor in (0.5, 2, 1):
        rig.scale = (factor,) * 3
        bpy.context.view_layer.update()
        assert (prop.matrix_world.translation - factor * coords[0]).length < 0.001
    return coords


def inspect(label):
    rig = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
    prop = next(o for o in bpy.context.scene.objects if o.name.startswith("Prop_"))
    if bpy.data.filepath:
        bpy.context.scene.frame_set(1)
        check_contacts(prop)
    assert prop.parent_type == "BONE" and len(rig.pose.bones) == 21
    return [p for clip in ("Idle", "Action") for p in motion(rig, label, prop, clip)]


for key in "lx":
    label = "Xiao" + key.upper()
    path = OUT / ("xiao_" + key + ".blend")
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False)
    assert all(not o.library for o in bpy.context.scene.objects)
    native = inspect(label)
    path = path.with_suffix(".glb")
    data = glb(path)
    nodes = data["nodes"]
    names = [node["name"] for node in nodes]
    assert len(data["skins"]) == 1 and len(data["skins"][0]["joints"]) == 21
    assert all(names.index(n) in data["skins"][0]["joints"] for n in ("Socket_Keyboard", "Socket_Pencil"))
    item = "Keyboard" if key == "l" else "Pencil"
    assert names.index("Prop_" + item) in nodes[names.index("Socket_" + item)]["children"]
    assert {a["name"] for a in data["animations"]} == {label + "_Idle", label + "_Action"}
    for mesh in (n for n in nodes if "skin" in n):
        for prim in data["meshes"][mesh["mesh"]]["primitives"]:
            assert {"JOINTS_0", "WEIGHTS_0"} <= prim["attributes"].keys()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 24
    bpy.ops.import_scene.gltf(filepath=str(path), bone_heuristic="BLENDER")
    imported = inspect(label)
    error = max((a - b).length for a, b in zip(native, imported))
    print("Native vs GLB grip travel max error (m)", error)
    assert error < 0.001
# Mount each PM GLB in a disposable reopened scene. Preserve Blender's
# bone-tail offset and test both primary and spare grips across the gesture.
bpy.ops.wm.open_mainfile(filepath=str(OUT / "xiao_x.blend"), load_ui=False)
rig = bpy.data.objects["XiaoX_Rig"]
rig.animation_data.action = bpy.data.actions["XiaoX_Action"]
bpy.data.objects["Prop_Pencil"].hide_render = True
for stem in ("clock", "calendar", "sand_timer", "coin_purse"):
    path = OUT / ("pm_" + stem + ".glb")
    assert len(glb(path)["nodes"]) == 1
    bpy.ops.import_scene.gltf(filepath=str(path))
    (item,) = bpy.context.selected_objects
    assert item.location.length < 1e-6
    item.parent = rig
    item.parent_type = "BONE"
    for slot in ("Socket_Pencil", "Socket_Keyboard"):
        item.parent_bone = slot
        item.location = (0, -rig.pose.bones[slot].length, 0)
        for frame in (1, 23, 49):
            bpy.context.scene.frame_set(frame)
            target = rig.matrix_world @ rig.pose.bones[slot].head
            assert (item.matrix_world.translation - target).length < 1e-5
    bpy.data.objects.remove(item, do_unlink=True)
    print("Swap OK", stem)
for path in sorted(OUT.iterdir()):
    if path.is_file():
        assert path.stat().st_size < 25_000_000
        raw = path.read_bytes().lower().replace(b"\\", b"/")
        for location in (Path.home(), OUT.parents[2]):
            assert location.as_posix().lower().encode() not in raw, path
print("PASS")
