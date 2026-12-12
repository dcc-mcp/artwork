"""Skeleton, morphs and skin. These passes run without any animator controls."""

from math import degrees
import numpy as np
from maya import cmds
import maya.api.OpenMaya as om
import maya.api.OpenMayaAnim as oma

from .forms import SCALE, normal
from .studio import mesh_fn, points
from . import wardrobe, portrait

SIDES = wardrobe.SIDE


def bones(actor):
    """(joint, parent, position, primary child, secondary axis)."""
    k = actor.key
    chain = [
        ("Root", None, (0, 0, 0), "Pelvis"),
        ("Pelvis", "Root", (0, 0, 100), "Spine"),
        ("Spine", "Pelvis", (0, 0, 137), "Chest"),
        ("Chest", "Spine", (0, 0, 177), "Neck"),
        ("Neck", "Chest", (0, 0, 204), "Head"),
        ("Head", "Neck", (0, -4, 237), "HeadEnd"),
        ("HeadEnd", "Head", (0, -4, 359), None),
        (
            "Badge",
            "Head",
            {"L": (0, -13, 404), "X": (78, -78, 350), "C": (0, -10, 292)}[k],
            None,
        ),
        (
            "Curl",
            "Head",
            {"L": (23, -23, 370), "X": (0, -36, 368), "C": (0, -54, 379)}[k],
            None,
        ),
    ]
    for s, side in SIDES.items():
        tag = "_" + side
        arm = wardrobe.arms(s, k)
        leg = wardrobe.legs(s)
        chain.append(("Clavicle" + tag, "Chest", (s * 18, 0, 181), "UpperArm" + tag))
        for guide, parent, labels in [
            (arm, "Clavicle" + tag, ["UpperArm", "Elbow", "Hand", "Grip"]),
            (leg, "Pelvis", ["Thigh", "Knee", "Ankle", "Ball", "Toe"]),
        ]:
            for i, (p, label) in enumerate(zip(guide, labels)):
                child = labels[i + 1] + tag if i + 1 < len(labels) else None
                chain.append((label + tag, parent, p, child))
                parent = label + tag
    return chain


def rest_matrix(p, q, name, up):
    """Rows become Maya local axes. X aims down bone and roll follows bend plane."""
    vx = normal(q - p)
    if abs(np.dot(vx, up)) > 0.985:
        up = np.array([1.0, 0.0, 0.0])
    vz = normal(np.cross(vx, up))
    vy = normal(np.cross(vz, vx))
    return np.vstack((vx, vy, vz))


def skeleton(actor):
    assert actor.gates.get("model") and not actor.ctrls
    entries = bones(actor)
    positions = {name: np.asarray(actor.position(p)) for name, _, p, _ in entries}
    group = cmds.createNode(
        "transform", name=actor.name("Skeleton"), parent=actor.root, skipSelect=True
    )
    axes = {None: np.eye(3)}
    positions[None] = np.zeros(3)
    for key, parent, _, target in entries:
        p = positions[key]
        ref = (
            np.array([0.0, 0.0, 1.0])
            if key.startswith(("Thigh", "Knee", "Ankle", "Ball"))
            else np.array([0.0, 1.0, 0.0])
        )
        if key in ("Root", "Pelvis", "Spine", "Chest", "Neck", "Head"):
            ref = np.array([0.0, 0.0, 1.0])
        if key.startswith(("Elbow", "UpperArm", "Hand", "Clavicle")):
            ref = np.array([0.0, 1.0, 0.0])
        axes[key] = (
            rest_matrix(p, positions[target], key, ref)
            if target
            else axes[parent].copy()
        )
        local = axes[key] @ axes[parent].T
        matrix = om.MMatrix(
            np.vstack([np.c_[local, np.zeros(3)], np.array([0.0, 0.0, 0.0, 1.0])])
            .ravel()
            .tolist()
        )
        rot = om.MTransformationMatrix(matrix).rotation()
        j = cmds.createNode(
            "joint",
            name=actor.name(key + "_JNT"),
            parent=actor.joints.get(parent, group),
            skipSelect=True,
        )
        actor.joints[key] = j
        cmds.setAttr(j + ".segmentScaleCompensate", False)
        cmds.setAttr(j + ".translate", *((p - positions[parent]) @ axes[parent].T))
        cmds.setAttr(j + ".jointOrient", *map(degrees, rot))
        cmds.setAttr(j + ".radius", 1.25 if parent else 2.3)
        cmds.setAttr(j + ".displayLocalAxis", False)
    max_err = 0.0
    for key, parent, _, target in entries:
        j = actor.joints[key]
        pos = np.array(cmds.xform(j, q=True, worldSpace=True, translation=True))
        max_err = max(max_err, float(np.linalg.norm(pos - positions[key])))
        if parent:
            assert np.linalg.norm(pos - positions[parent]) > 0.1
        assert cmds.getAttr(j + ".rotate")[0] == (0, 0, 0)
        if target:
            mat = np.array(cmds.xform(j, q=True, worldSpace=True, matrix=True)).reshape(
                4, 4
            )
            assert mat[0, :3] @ normal(positions[target] - pos) > 0.99999, key
    assert max_err < 0.0001, max_err
    actor.gates["skeleton"] = dict(joints=len(actor.joints), maxPivotErrorCm=max_err)
    return actor.gates["skeleton"]


def fit_target(actor):
    """Support the second Xiao C silhouette with the same rig, topology and UVs."""
    base = actor.nodes["Tunic"]
    target = cmds.duplicate(base, rr=True, name=actor.name("LeanTarget"))[0]
    rest = points(base)
    result = rest.copy()
    # Keep leg openings and shoulders seated. Ease toward the full change
    # at the bib and belly, deforming the thread and pocket with the garment.
    y = rest[:, 1]
    def ramp(a, b):
        t = np.clip((y - a) / (b - a), 0.0, 1.0)
        return t * t * (3 - 2 * t)

    weight = ramp(32, 49) * (1 - ramp(70, 96))
    result[:, 0] -= (rest[:, 0] - actor.pos) * 0.15 * weight
    result[:, 2] -= rest[:, 2] * 0.10 * weight
    mesh = mesh_fn(target)
    mesh.setPoints(om.MPointArray(result.tolist()))
    mesh.updateSurface()
    node = cmds.blendShape(target, base, frontOfChain=True, name=actor.name("BodyFit"))[0]
    cmds.delete(target)
    cmds.setAttr(node + ".weight[0]", 1.0)
    assert np.allclose(points(base), result, atol=1e-4)
    cmds.setAttr(node + ".weight[0]", 0.0)
    assert np.allclose(points(base), rest, atol=1e-4)


def morphs(actor):
    assert actor.gates.get("skeleton") and not actor.ctrls
    for key, fn in [("Eyes", portrait.eyes), ("Mouth", portrait.mouth)]:
        base = actor.nodes[key]
        names = portrait.EXPRESSIONS if key == "Eyes" else portrait.EXPRESSIONS[:-5]
        shape = cmds.blendShape(
            base, frontOfChain=True, name=actor.name(key + "_MORPH")
        )[0]
        actor.shapes[key] = shape
        count = mesh_fn(base).numVertices
        for i, pose in enumerate(names):
            target = cmds.duplicate(base, rr=True, name=actor.name("Shape_" + pose))[0]
            data = fn(actor.key, pose).points
            data[:, 0] += actor.pos
            assert len(data) == count
            mesh = mesh_fn(target)
            mesh.setPoints(om.MPointArray(data.tolist()))
            mesh.updateSurface()
            cmds.blendShape(shape, e=True, target=(base, i, target, 1.0))
            cmds.aliasAttr(pose, shape + ".weight[%d]" % i)
            cmds.delete(target)
        neutral = points(base)
        distances = {}
        for pose in names:
            cmds.setAttr(shape + "." + pose, 1)
            distances[pose] = round(float(np.max(np.abs(points(base) - neutral))), 4)
            cmds.setAttr(shape + "." + pose, 0)
        assert all(v > 0 for v in distances.values()), distances
        assert np.allclose(points(base), neutral, atol=0.0001)
        actor.gates[key] = distances
    if actor.key == "C":
        fit_target(actor)
    return actor.gates["Eyes"]


def field(tag, verts, actor):
    """Rest-space weight data. Rigid shells follow a single joint, cloth blends."""
    count = len(verts)

    def rigid(key):
        return [key], np.ones((count, 1))

    if tag in ["Head", "Blush", "Sweat", "Eyes", "Mouth", "HairCap", "Nape"]:
        return rigid("Head")
    if tag == "Forelock":
        return rigid("Curl")
    if tag in ["Crown", "Tab", "Headphones"]:
        return rigid("Badge")
    if tag in ["Keyboard", "Pencil", "Recorder"]:
        return rigid("Grip_L" if actor.key == "L" else "Grip_R")
    if tag == "Tunic":
        y = verts[:, 1] / SCALE
        centers = [98, 140, 181, 212]
        weights = np.array([np.interp(y, centers, s) for s in np.eye(4)]).T
        return ["Pelvis", "Spine", "Chest", "Neck"], weights
    suffix = tag[-2:]
    if tag.startswith("Sleeve"):
        side = 1 if suffix == "_L" else -1
        a, b, wrist, _ = map(
            lambda p: np.asarray(actor.position(p)), wardrobe.arms(side, actor.key)
        )
        mid = normal(normal(b - a) + normal(wrist - b))
        blend = np.clip(0.5 + ((verts - b) @ mid) / 24.0, 0, 1)
        t = blend * blend * (3 - 2 * blend)
        return ["UpperArm" + suffix, "Elbow" + suffix], np.c_[1 - t, t]
    for prefix, bone in [
        ("Short", "Thigh"),
        ("Shin", "Knee"),
        ("Boot", "Ankle"),
        ("Hand", "Hand"),
    ]:
        if tag.startswith(prefix):
            return rigid(bone + suffix)
    raise KeyError(tag)


def bind_skin(actor):
    assert actor.shapes and not actor.ctrls
    worst = 0.0
    for tag, node in actor.nodes.items():
        rest = points(node)
        names, w = field(tag, rest, actor)
        joints = [actor.joints[k] for k in names]
        sc = cmds.skinCluster(
            joints,
            node,
            toSelectedBones=True,
            maximumInfluences=len(names),
            obeyMaxInfluences=False,
            normalizeWeights=1,
            name=actor.name(tag + "_SKIN"),
        )[0]
        actor.skins[tag] = sc
        selection = om.MSelectionList()
        selection.add(sc)
        fn = oma.MFnSkinCluster(selection.getDependNode(0))
        sel = om.MSelectionList()
        sel.add(
            cmds.listRelatives(node, noIntermediate=True, shapes=True, fullPath=True)[0]
        )
        shape = sel.getDagPath(0)
        comp = om.MFnSingleIndexedComponent()
        ids = comp.create(om.MFn.kMeshVertComponent)
        comp.setCompleteData(len(rest))
        cols = [joints.index(d.partialPathName()) for d in fn.influenceObjects()]
        fn.setWeights(
            shape,
            ids,
            om.MIntArray(range(len(names))),
            om.MDoubleArray(w[:, cols].ravel().tolist()),
            False,
        )
        data, num = fn.getWeights(shape, ids)
        actual = np.asarray(data).reshape(-1, num)
        err = np.max(np.abs(actual.sum(axis=1) - 1))
        worst = max(worst, float(err))
        assert actual.min() >= 0 and np.allclose(actual, w[:, cols], atol=1e-6)
        assert np.allclose(points(node), rest, atol=1e-4), node
    assert worst < 1e-6, worst
    actor.gates["skin"] = {"clusters": len(actor.skins), "sumError": worst}
    return actor.gates["skin"]


def stress(actor):
    assert actor.gates.get("skin") and not actor.ctrls
    before = {k: points(node) for k, node in actor.nodes.items()}
    distances = {}
    for joint, axis, value, mesh in [
        ("Head", "Y", 17, "Head"),
        ("Spine", "Z", -8, "Tunic"),
        ("Elbow_L", "Z", 20, "Hand_L"),
        ("Elbow_R", "Z", -20, "Hand_R"),
        ("Knee_L", "Y", 18, "Boot_L"),
        ("Knee_R", "Y", -18, "Boot_R"),
        ("Curl", "Y", 5, "Forelock"),
    ]:
        channel = actor.joints[joint] + ".rotate" + axis
        cmds.setAttr(channel, value)
        distances[joint] = round(
            float(np.max(np.abs(points(actor.nodes[mesh]) - before[mesh]))), 4
        )
        cmds.setAttr(channel, 0)
    reset = max(
        float(np.max(np.abs(points(actor.nodes[k]) - v))) for k, v in before.items()
    )
    assert all(d > 0.05 for d in distances.values()), distances
    assert reset < 1e-4, reset
    assert not cmds.ls(actor.name("*_CTRL"))
    actor.gates["stress"] = {"jointTravelCm": distances, "resetCm": reset}
    return actor.gates["stress"]
