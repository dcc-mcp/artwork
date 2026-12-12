"""Zeroable Maya FK and RP-IK controls, custom face channels, inspection layers."""

from math import sin, cos, pi
import numpy as np
from maya import cmds
from .studio import points
from .deform import SIDES
from .portrait import EXPRESSIONS


def set_trs(node, attrs, values):
    for attr, v in zip(attrs, values):
        cmds.setAttr(node + "." + attr, *v)


def add(node, attr, lo=0.0, hi=1.0, v=0.0, nice=None):
    cmds.addAttr(
        node,
        ln=attr,
        niceName=nice or attr,
        at="double",
        min=lo,
        max=hi,
        dv=v,
        keyable=True,
    )
    return node + "." + attr


def lock(node, groups):
    for group in groups:
        for axis in "XYZ":
            cmds.setAttr(
                node + "." + group + axis, lock=True, keyable=False, channelBox=False
            )
    cmds.setAttr(node + ".visibility", keyable=False, channelBox=False)


def connect(a, b):
    cmds.connectAttr(a, b, force=False)


def ring(radius, plane="xz", n=40):
    pts = []
    for i in range(n + 1):
        a = i * 2 * pi / n
        xy = [radius * cos(a), radius * sin(a)]
        pt = [0.0, 0.0, 0.0]
        for j, c in enumerate(plane):
            pt["xyz".index(c)] = xy[j]
        pts.append(pt)
    return pts


def shape(size, kind):
    if kind == "circle":
        return ring(size)
    if kind == "axis":
        return ring(size, "yz")
    if kind == "master":
        pts = []
        for i in range(65):
            a = 2 * pi * i / 64
            r = size * (1.13 if i % 16 == 0 else 1)
            pts.append((r * cos(a), 0, r * sin(a)))
        return pts
    if kind == "box":
        a = size
        return [
            (u * a, v * a, w * a)
            for u, v, w in [
                (-1, -1, 1),
                (1, -1, 1),
                (1, 1, 1),
                (-1, 1, 1),
                (-1, -1, 1),
                (-1, -1, -1),
                (-1, 1, -1),
                (-1, 1, 1),
                (1, 1, 1),
                (1, 1, -1),
                (1, -1, -1),
                (1, -1, 1),
                (1, -1, -1),
                (-1, -1, -1),
                (-1, 1, -1),
                (1, 1, -1),
            ]
        ]
    if kind == "diamond":
        return [(0, size, 0), (size, 0, 0), (0, -size, 0), (-size, 0, 0), (0, size, 0)]
    if kind == "sight":
        return [(x * 1.6, y, 0) for x, y, _ in ring(size, "xy", 32)]
    if kind == "foot":
        return [
            (u * size, 0, v * size)
            for u, v in [
                (-1.1, -1),
                (-1.25, 1.4),
                (-0.9, 2.05),
                (0.9, 2.05),
                (1.25, 1.4),
                (1.1, -1),
                (-1.1, -1),
            ]
        ]
    raise KeyError(kind)


def draw(actor, key, parent, at, r, kind, color, offset=(0.0, 0.0, 0.0), world=False):
    zero = cmds.createNode(
        "transform", name=actor.name(key + "_OFF"), parent=parent, skipSelect=True
    )
    if isinstance(at, str):
        if not world:
            cmds.xform(
                zero, ws=True, matrix=cmds.xform(at, q=True, ws=True, matrix=True)
            )
        else:
            cmds.xform(zero, ws=True, t=cmds.xform(at, q=True, ws=True, t=True))
    else:
        cmds.xform(zero, ws=True, t=at)
    pts = (np.asarray(shape(r, kind)) + offset).tolist()
    ctrl = cmds.curve(name=actor.name(key + "_CTRL"), degree=1, point=pts)
    cmds.parent(ctrl, zero, relative=True)
    curve = cmds.listRelatives(ctrl, shapes=True)[0]
    curve = cmds.rename(curve, ctrl + "Shape")
    cmds.setAttr(curve + ".overrideEnabled", True)
    cmds.setAttr(curve + ".overrideRGBColors", True)
    cmds.setAttr(curve + ".overrideColorRGB", *color, type="double3")
    cmds.setAttr(curve + ".lineWidth", 2.4)
    if cmds.attributeQuery("alwaysDrawOnTop", node=curve, exists=True):
        cmds.setAttr(curve + ".alwaysDrawOnTop", True)
    actor.ctrls[key] = ctrl
    return ctrl


AMBER = (1.0, 0.69, 0.12)
BLUE = (0.16, 0.68, 1.0)
RED = (1.0, 0.29, 0.27)
MINT = (0.17, 0.92, 0.73)
LILAC = (0.84, 0.60, 1.0)


def follow_actor(actor):
    zero = cmds.group(name=actor.name("Controls"), empty=True, parent=actor.root)
    root = actor.joints["Root"]
    master = draw(actor, "Master", zero, root, 53, "master", AMBER, world=True)
    lock(master, ["scale"])
    size = add(master, "globalScale", 0.1, 5.0, 1.0, "Global scale")
    # Only the skeleton and driver space inherit global scale. Skinned geometry
    # remains in the identity space, avoiding the usual double transform.
    for axis in "XYZ":
        cmds.setAttr(master + ".scale" + axis, lock=False)
        connect(size, master + ".scale" + axis)
        cmds.setAttr(master + ".scale" + axis, lock=True)
    group = cmds.listRelatives(root, parent=True)[0]
    pos = cmds.xform(root, q=True, ws=True, t=True)
    cmds.xform(group, ws=True, pivots=pos)
    connect(master + ".translate", group + ".translate")
    connect(master + ".rotate", group + ".rotate")
    connect(master + ".scale", group + ".scale")
    for key, parent, r, kind, col, shift in [
        ("Root", "Master", 39, "axis", MINT, (1.5, 0, 0)),
        ("Pelvis", "Root", 42, "axis", AMBER, (0, 0, 0)),
        ("Spine", "Pelvis", 37, "axis", MINT, (0, 0, 0)),
        ("Chest", "Spine", 35, "axis", MINT, (0, 0, 0)),
        ("Neck", "Chest", 15, "axis", LILAC, (1.0, 0.0, 0.0)),
        ("Head", "Neck", 64, "axis", AMBER, (37.0, 0, 0)),
        ("Badge", "Head", 12 if actor.key != "C" else 31, "axis", LILAC, (4, 0, 0)),
        ("Curl", "Head", 9, "axis", MINT, (8, 1, 0)),
    ]:
        ctrl = draw(
            actor, key, actor.ctrls[parent], actor.joints[key], r, kind, col, shift
        )
        connect(ctrl + ".rotate", actor.joints[key] + ".rotate")
        if key in ("Root", "Pelvis", "Badge"):
            # Zero group has the joint orientation. Use a matrix to transform
            # local offsets to the joint parent's system without rotating twice.
            plus = cmds.createNode("plusMinusAverage", name=actor.name(key + "_Rest"))
            cmds.setAttr(
                plus + ".input3D[0]", *cmds.getAttr(actor.joints[key] + ".translate")[0]
            )
            mat = cmds.createNode(
                "vectorProduct", name=actor.name(key + "_OffsetSpace")
            )
            cmds.setAttr(mat + ".operation", 3)
            off = cmds.listRelatives(ctrl, parent=True)[0]
            zero_matrix = cmds.getAttr(off + ".matrix")
            cmds.setAttr(mat + ".matrix", *zero_matrix, type="matrix")
            connect(ctrl + ".translate", mat + ".input1")
            connect(mat + ".output", plus + ".input3D[1]")
            connect(plus + ".output3D", actor.joints[key] + ".translate")
        lock(
            ctrl,
            ["scale"] + ([] if key in ("Root", "Pelvis", "Badge") else ["translate"]),
        )
    return master


def limb(actor, side, leg, driver_group):
    tag = "_" + side
    col = BLUE if side == "L" else RED
    master = actor.ctrls["Master"]
    names = [
        n + tag
        for n in (("Thigh", "Knee", "Ankle") if leg else ("UpperArm", "Elbow", "Hand"))
    ]
    region = ("Leg" if leg else "Arm") + tag
    parent = "Pelvis" if leg else "Clavicle" + tag
    fkparent = actor.ctrls[parent]
    srcparent = actor.joints[parent]
    prev = srcparent
    ik = []
    fk = []
    for j, name in enumerate(names):
        src = actor.joints[name]
        ikjoint = cmds.createNode(
            "joint", name=actor.name(name + "_IKJ"), parent=prev, skipSelect=True
        )
        cmds.setAttr(ikjoint + ".segmentScaleCompensate", False)
        for a in ["translate", "jointOrient"]:
            cmds.setAttr(ikjoint + "." + a, *cmds.getAttr(src + "." + a)[0])
        prev = ikjoint
        ik.append(ikjoint)
        ctrl = draw(
            actor, name + "_FK", fkparent, src, [14, 13, 10][j], "axis", col, (2, 0, 0)
        )
        lock(ctrl, ["translate", "scale"])
        fk.append(ctrl)
        fkparent = ctrl
    cmds.setAttr(ik[0] + ".visibility", 0)
    tip = draw(
        actor,
        names[-1] + "_IK",
        master,
        ik[-1],
        15 if leg else 10,
        "foot" if leg else "box",
        col,
        (0, -14, 0) if leg else (0, 0, 0),
        world=True,
    )
    lock(tip, ["scale"])
    blend = add(master, region + "IK", 0, 1, int(leg), region.replace("_", " ") + " IK")
    a, b, d = [np.array(cmds.xform(node, q=True, ws=True, t=True)) for node in ik]
    direction = d - a
    bend = b - a - np.dot(b - a, direction) / np.dot(direction, direction) * direction
    polepos = b + 36 * bend / np.linalg.norm(bend)
    pole = draw(actor, names[1] + "_Pole", master, polepos, 6, "diamond", col)
    lock(pole, ["rotate", "scale"])
    handle, eff = cmds.ikHandle(
        name=actor.name(region + "_IKH"),
        startJoint=ik[0],
        endEffector=ik[2],
        solver="ikRPsolver",
        priority=1,
        weight=1,
    )
    cmds.rename(eff, actor.name(region + "_Effector"))
    cmds.parent(handle, driver_group)
    cmds.hide(handle)
    target = tip
    if leg:
        pivot = cmds.xform(actor.joints["Ball" + tag], q=True, ws=True, t=True)
        rollgroup = cmds.group(
            empty=True, name=actor.name("FootRoll" + tag), parent=tip
        )
        cmds.xform(rollgroup, ws=True, t=(pivot[0], 0, pivot[2]))
        target = cmds.group(
            empty=True, name=actor.name("AnkleTarget" + tag), parent=rollgroup
        )
        cmds.xform(target, ws=True, t=d.tolist())
        connect(
            add(tip, "toeRoll", -20.0, 45.0, 0.0, "Toe roll"), rollgroup + ".rotateX"
        )
        connect(add(tip, "bank", -25.0, 25.0, 0.0, "Bank"), rollgroup + ".rotateZ")
    cmds.pointConstraint(target, handle, maintainOffset=False)
    cmds.poleVectorConstraint(pole, handle)
    cmds.orientConstraint(target, ik[-1], maintainOffset=True)
    for j, key in enumerate(names):
        node = cmds.createNode("pairBlend", name=actor.name(key + "_IKFK"))
        cmds.setAttr(node + ".rotInterpolation", 1)
        connect(fk[j] + ".rotate", node + ".inRotate1")
        connect(ik[j] + ".rotate", node + ".inRotate2")
        connect(blend, node + ".weight")
        connect(node + ".outRotate", actor.joints[key] + ".rotate")
    # FK and IK handles are only visible in their applicable range.
    rev = cmds.createNode("reverse", name=actor.name(region + "_FKVisible"))
    connect(blend, rev + ".inputX")
    connect(rev + ".outputX", cmds.listRelatives(fk[0], parent=True)[0] + ".visibility")
    for c in (tip, pole):
        connect(blend, cmds.listRelatives(c, parent=True)[0] + ".visibility")
    if not leg:
        grip = draw(
            actor,
            "Grip" + tag,
            actor.ctrls["Chest"],
            actor.joints["Grip" + tag],
            5,
            "diamond",
            LILAC,
        )
        off = cmds.listRelatives(grip, parent=True)[0]
        cmds.parentConstraint(actor.joints["Hand" + tag], off, mo=True)
        connect(grip + ".rotate", actor.joints["Grip" + tag] + ".rotate")
        lock(grip, ["translate", "scale"])


def face(actor):
    # Anchor beside the character. Face poses are keyable, independent of the body.
    ctrl = draw(
        actor, "Face", actor.ctrls["Master"], (actor.pos, 217, 4), 8, "sight", LILAC
    )
    lock(ctrl, ["translate", "rotate", "scale"])
    labels = [
        "Thinking",
        "Search",
        "Focus",
        "Surprise",
        "Worry",
        "Laugh",
        "Talk",
        "Blink",
    ]
    for pose, label in zip(EXPRESSIONS, labels):
        channel = add(ctrl, pose, nice=label)
        for node in actor.shapes.values():
            if cmds.attributeQuery(pose, node=node, exists=True):
                connect(channel, node + "." + pose)
    tear = cmds.createNode("condition", name=actor.name("TearGate"))
    connect(ctrl + ".worry", tear + ".firstTerm")
    cmds.setAttr(tear + ".operation", 2)
    cmds.setAttr(tear + ".secondTerm", 0.48)
    cmds.setAttr(tear + ".colorIfTrueR", 1)
    cmds.setAttr(tear + ".colorIfFalseR", 0)
    connect(tear + ".outColorR", actor.nodes["Sweat"] + ".visibility")
    aim = draw(
        actor, "Gaze", actor.ctrls["Master"], (actor.pos, 134, 71), 6, "sight", MINT
    )
    lock(aim, ["scale", "rotate"])
    cmds.setAttr(aim + ".translateZ", lock=True, keyable=False)
    cmds.transformLimits(
        aim, tx=(-9, 9), ty=(-9, 9), etx=(True, True), ety=(True, True)
    )
    for axis, minus, plus in [
        ("X", "lookLeft", "lookRight"),
        ("Y", "lookDown", "lookUp"),
    ]:
        for tag, k in [(minus, -1 / 9), (plus, 1 / 9)]:
            mul = cmds.createNode("multiplyDivide", name=actor.name(tag + "_scale"))
            connect(aim + ".translate" + axis, mul + ".input1X")
            cmds.setAttr(mul + ".input2X", k)
            clamp = cmds.createNode("clamp", name=actor.name(tag + "_limit"))
            cmds.setAttr(clamp + ".maxR", 1)
            connect(mul + ".outputX", clamp + ".inputR")
            connect(clamp + ".outputR", actor.shapes["Eyes"] + "." + tag)


def control_rig(actor):
    assert actor.gates.get("stress") and not actor.ctrls
    rest = {k: points(v) for k, v in actor.nodes.items()}
    master = follow_actor(actor)
    drivers = cmds.group(name=actor.name("Drivers"), empty=True, parent=actor.root)
    for side in SIDES.values():
        key = "Clavicle_" + side
        clav = draw(
            actor, key, actor.ctrls["Chest"], actor.joints[key], 7, "axis", MINT
        )
        connect(clav + ".rotate", actor.joints[key] + ".rotate")
        lock(clav, ["translate", "scale"])
        limb(actor, side, False, drivers)
        limb(actor, side, True, drivers)
    face(actor)
    if actor.key == "C":
        add(master, "bodyFit", 0.0, 1.0, 0.0, nice="Training fit")
        connect(master + ".bodyFit", actor.name("BodyFit") + ".weight[0]")
    badge = {"L": "Crown", "X": "Tab", "C": "Headphones"}[actor.key]
    prop = {"L": "Keyboard", "X": "Pencil", "C": "Recorder"}[actor.key]
    for attr, label in [("accessory", badge), ("prop", prop)]:
        cmds.addAttr(master, ln=attr, at="bool", dv=True, keyable=True)
        connect(master + "." + attr, actor.nodes[label] + ".visibility")
    cmds.sets(list(actor.ctrls.values()), name=actor.name("Animation_SET"))
    cmds.sets(list(actor.joints.values()), name=actor.name("Deform_SET"))
    cmds.setAttr(actor.name("Skeleton") + ".visibility", 0)
    err = {
        k: float(np.max(np.abs(points(v) - rest[k]))) for k, v in actor.nodes.items()
    }
    assert max(err.values()) < 0.001, err
    actor.gates["controls"] = {
        "curves": len(actor.ctrls),
        "maxNeutralDelta": max(err.values()),
    }
    cmds.select(clear=True)
    return actor.gates["controls"]
