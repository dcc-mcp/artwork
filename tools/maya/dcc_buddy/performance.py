"""Animator controls, reset, isolated check poses, and a keyed 144-frame acting pass."""

import numpy as np
from maya import cmds
from .studio import points
from .portrait import EXPRESSIONS


def layers(cast):
    for part in ("Geometry", "Joints", "BodyControls", "FaceControls", "Props"):
        layer = cmds.createDisplayLayer(name="Buddy_" + part, empty=True)
        color = {
            "Geometry": 0,
            "Joints": 17,
            "BodyControls": 18,
            "FaceControls": 9,
            "Props": 14,
        }[part]
        cmds.setAttr(layer + ".color", color)
        for a in cast.values():
            group = {
                "Geometry": [
                    node
                    for label, node in a.nodes.items()
                    if label not in ("Keyboard", "Pencil", "Recorder")
                ],
                "Joints": list(a.joints.values()),
                "BodyControls": [
                    v for key, v in a.ctrls.items() if key not in ("Face", "Gaze")
                ],
                "FaceControls": [a.ctrls["Gaze"], a.ctrls["Face"]],
                "Props": [
                    node
                    for label, node in a.nodes.items()
                    if label in ("Keyboard", "Pencil", "Recorder")
                ],
            }[part]
            cmds.editDisplayLayerMembers(layer, *group, noRecurse=True)
    cmds.setAttr("Buddy_Geometry.displayType", 2)
    cmds.select(clear=True)


def show_controls(show):
    for label in ("BodyControls", "FaceControls"):
        if cmds.objExists("Buddy_" + label):
            cmds.setAttr("Buddy_" + label + ".visibility", int(show))


def restore(actor):
    for k, c in actor.ctrls.items():
        for attr in cmds.listAttr(c, keyable=True, unlocked=True) or []:
            plug = c + "." + attr
            if cmds.getAttr(plug, settable=True):
                cmds.setAttr(
                    plug, cmds.attributeQuery(attr, node=c, listDefault=True)[0]
                )


def channel(actor, label):
    key, attr = label.split(".")
    return actor.ctrls[key] + "." + attr


def pose(actor, updates):
    for name, v in updates.items():
        cmds.setAttr(channel(actor, name), v)


def rig_gate(actor):
    """Prove rig controls after reset and immediately after a clean file reopen."""

    def snapshot():
        return {k: points(v) for k, v in actor.nodes.items()}

    def error(expected, actual):
        return max(float(np.max(np.abs(actual[k] - v))) for k, v in expected.items())

    initial = snapshot()
    pivot = np.array([actor.pos, 0, 0])
    residuals = {}
    for scale in (0.5, 2.0):
        pose(actor, {"Master.globalScale": scale})
        expected = {k: pivot + (v - pivot) * scale for k, v in initial.items()}
        residuals[str(scale)] = error(expected, snapshot())
        pose(actor, {"Master.globalScale": 1.0})
    pose(actor, {"Master.translateX": 4.0, "Master.translateY": 7.0})
    residuals["translate"] = error(
        {k: v + [4, 7, 0] for k, v in initial.items()}, snapshot()
    )
    pose(actor, {"Master.translateX": 0.0, "Master.translateY": 0.0})
    assert max(residuals.values()) < 0.001, (actor.key, residuals)
    prop = {"X": "Pencil", "L": "Keyboard", "C": "Recorder"}[actor.key]
    side = "L" if actor.key == "L" else "R"
    cases = [
        ("Head.rotateX", 15.0, "Head"),
        ("Spine.rotateZ", 8.0, "Tunic"),
        ("Elbow_L_FK.rotateY", 10.0, "Hand_L"),
        ("Ankle_L_IK.translateY", 6.0, "Boot_L"),
        ("Ankle_R_IK.toeRoll", 20.0, "Boot_R"),
        ("Ankle_L_IK.bank", 12.0, "Boot_L"),
        ("Grip_" + side + ".rotateX", 6.0, prop),
        ("Gaze.translateX", 6.0, "Eyes"),
        *[
            ("Face." + label, 1.0, "Mouth" if label == "talk" else "Eyes")
            for label in EXPRESSIONS[:8]
        ],
    ]
    travel = {}
    for attr, value, part in cases:
        target = channel(actor, attr)
        base = cmds.getAttr(target)
        cmds.setAttr(target, value)
        travel[attr] = float(np.max(np.abs(points(actor.nodes[part]) - initial[part])))
        cmds.setAttr(target, base)
    for side in ("L", "R"):
        switch = "Master.Arm_" + side + "IK"
        move = "Hand_" + side + "_IK.translateY"
        pose(actor, {switch: 1.0, move: 7.0})
        tag = "Hand_" + side
        travel[move] = float(np.max(np.abs(points(actor.nodes[tag]) - initial[tag])))
        pose(actor, {move: 0.0, switch: 0.0})
    assert all(d > 0.12 for d in travel.values()), travel
    residuals["reset"] = error(initial, snapshot())
    assert residuals["reset"] < 0.001, residuals
    result = {
        "residualsCm": residuals,
        "testTravelCm": {k: round(v, 4) for k, v in travel.items()},
    }
    actor.gates["rig"] = result
    return result


def animate(actor):
    """A single short beat: hear, think, act, catch an error, recover, celebrate."""
    direction = 1 if actor.key == "L" else -1
    offset = {"X": 0, "L": 2, "C": 4}[actor.key]

    def keys(name, values):
        ch = channel(actor, name)
        for frame, value in values:
            f = frame if frame in (1, 144) else frame + offset
            cmds.setKeyframe(
                ch,
                time=f,
                value=value,
                inTangentType="clamped",
                outTangentType="clamped",
            )

    keys(
        "Head.rotateX",
        [
            (1, 0),
            (14, direction * 10),
            (35, -direction * 8),
            (52, direction * 4),
            (74, -direction * 3),
            (92, 6),
            (112, -direction * 9),
            (132, 0),
            (144, 0),
        ],
    )
    keys(
        "Head.rotateZ",
        [
            (1, 0),
            (14, 4),
            (32, -2),
            (47, -6),
            (69, -2),
            (76, 6),
            (95, -7),
            (111, 3),
            (124, 7),
            (144, 0),
        ],
    )
    keys(
        "Chest.rotateY",
        [
            (1, 0),
            (35, 3 * direction),
            (53, -3 * direction),
            (92, 4 * direction),
            (115, 0),
            (144, 0),
        ],
    )
    keys(
        "Curl.rotateY",
        [(1, 0), (32, 2), (68, -2.5), (80, 1), (106, 2), (118, -2), (132, 1), (144, 0)],
    )
    for tag in ("L", "R"):
        side = 1 if tag == "L" else -1
        extra = 1 if tag == ("L" if actor.key == "L" else "R") else 1.8
        keys(
            "UpperArm_" + tag + "_FK.rotateZ",
            [
                (1, 0),
                (21, -2),
                (35, 4),
                (55, 7),
                (77, -3),
                (90, -5),
                (104, 0),
                (114, 16 * extra),
                (123, 9 * extra),
                (134, 4),
                (144, 0),
            ],
        )
        keys(
            "Elbow_" + tag + "_FK.rotateY",
            [
                (1, 0),
                (22, -2 * side),
                (45, -8 * side),
                (68, -5 * side),
                (80, -1 * side),
                (98, 1 * side),
                (114, -8 * side),
                (136, 0),
                (144, 0),
            ],
        )
    for key, start, high, fall, end in [
        ("blink", 3, 5, 5, 7),
        ("think", 8, 13, 23, 29),
        ("search", 29, 31, 37, 41),
        ("focus", 41, 45, 58, 64),
        ("surprise", 65, 68, 77, 82),
        ("worry", 82, 88, 96, 101),
        ("talk", 101, 104, 107, 110),
        ("laugh", 110, 115, 127, 136),
    ]:
        keys(
            "Face." + key,
            [(1, 0), (start, 0), (high, 1), (fall, 1), (end, 0), (144, 0)],
        )
    keys(
        "Gaze.translateX",
        [(1, 0), (29, 0), (31, -3), (37, 3), (41, 0), (132, 0), (144, 0)],
    )
    keys(
        "Pelvis.translateX",
        [(1, 0), (39, 0), (51, -1), (78, 0), (106, -2), (115, 2), (121, 0), (144, 0)],
    )
    cmds.currentTime(1)


def from_scene(key):
    """Minimal readback adapter. Resolve names from the saved Maya document."""
    from types import SimpleNamespace

    base = "Xiao" + key + "_"

    def objects(ending):
        return {
            n[len(base) : -len(ending)]: n
            for n in cmds.ls(base + "*" + ending, type="transform")
        }

    controls = objects("_CTRL")
    geometry = objects("_GEO")
    assert len(controls) == 35 and len(geometry) == 21, (
        key,
        len(controls),
        len(geometry),
    )
    return SimpleNamespace(
        key=key,
        nodes=geometry,
        ctrls=controls,
        gates={},
        pos=cmds.xform(controls["Master"], q=True, ws=True, t=True)[0],
    )
