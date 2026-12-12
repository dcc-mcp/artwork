"""DCC Buddy production build. All geometry is generated in the current empty Maya scene."""

from pathlib import Path
from math import sin, pi
import json
import hashlib
import time
import maya.cmds as cmds
import maya.api.OpenMaya as om
import maya.api.OpenMayaAnim as oma
import numpy as np
from . import studio, camera, performance, controls, deform

DEFAULT_ANGLE = ((0, 106, 0), 504, 0, 3)
OUTLINE = ("Polygons", "NURBS Curves", "UI")
BODY = ("Polygons",)


def smooth(t):
    return t * t * (3 - 2 * t)


def filters(types):
    a = "hardwareRenderingGlobals.objectTypeFilter"
    names = cmds.getAttr(a + "NameArray")
    if set(types) - set(names):
        raise ValueError(types)
    cmds.setAttr(a + "ValueArray", [int(n in types) for n in names], type="Int32Array")


def init_renderer(w, h):
    cmds.setAttr("defaultResolution.width", w)
    cmds.setAttr("defaultResolution.height", h)
    cmds.setAttr("defaultResolution.deviceAspectRatio", w / h)
    cmds.setAttr("hardwareRenderingGlobals.multiSampleEnable", 1)
    cmds.setAttr("hardwareRenderingGlobals.multiSampleCount", 4)
    cmds.setAttr("hardwareRenderingGlobals.lineAAEnable", True)
    cmds.setAttr("hardwareRenderingGlobals.xrayJointDisplay", True)
    cmds.setAttr("perspShape.backgroundColor", 0.043, 0.080, 0.132, type="double3")
    cmds.setAttr("defaultRenderGlobals.currentRenderer", "mayaHardware2", type="string")


def heat(actor, tag="Sleeve_L"):
    """Write an inspection color set from the actual elbow joint's skin weights."""
    geo = actor.nodes[tag]
    source = actor.skins[tag]
    sel = om.MSelectionList()
    sel.add(source)
    skin = oma.MFnSkinCluster(sel.getDependNode(0))
    influences = [obj.partialPathName() for obj in skin.influenceObjects()]
    slot = influences.index(actor.joints["Elbow_L"])
    mesh = studio.mesh_fn(geo)
    sel.add(cmds.listRelatives(geo, s=True, noIntermediate=True, fullPath=True)[0])
    component = om.MFnSingleIndexedComponent()
    vertices = component.create(om.MFn.kMeshVertComponent)
    component.setCompleteData(mesh.numVertices)
    values, num = skin.getWeights(sel.getDagPath(1), vertices)
    weight = np.array(values).reshape(-1, num)[:, slot]
    colors = np.array(
        [
            [0.035, 0.09, 0.35],
            [0.03, 0.45, 0.94],
            [0.17, 0.94, 0.78],
            [1, 0.86, 0.18],
            [1, 0.16, 0.04],
        ]
    )
    rgb = np.stack(
        [np.interp(weight, np.linspace(0, 1, 5), column) for column in colors.T], axis=1
    )
    preview = cmds.duplicate(geo, name=actor.name("ActualWeightPreview"), rr=True)[0]
    fn = studio.mesh_fn(preview)
    cmds.polyColorSet(
        preview, create=True, colorSet="ElbowInfluence", representation="RGB"
    )
    cmds.polyColorSet(preview, currentColorSet=True, colorSet="ElbowInfluence")
    cmds.sets(preview, forceElement=actor.sets["chalk"], edit=True)
    fn = studio.mesh_fn(preview)
    fn.setVertexColors(
        om.MColorArray(np.c_[rgb, np.ones(len(rgb))].tolist()), list(range(len(rgb)))
    )
    fn.updateSurface()
    cmds.setAttr(preview + ".displayColors", True)
    cmds.hide(geo)
    return preview, [
        float(weight.min()),
        float(weight.max()),
        int(((weight > 0) & (weight < 1)).sum()),
    ]


class Production:
    def __init__(self, directory, cast="LXC", movie=False, size=(1600, 900), fps=12):
        self.folder = Path(directory).resolve()
        self.folder.mkdir(exist_ok=True, parents=True)
        self.active = studio.start(cast)
        self.movie = movie
        self.history = []
        self.fps = fps
        self.frames = []
        self.count = 0
        self.size = size
        self.start = time.monotonic()
        self.current = DEFAULT_ANGLE
        self.names = []
        self.offset = 0.0
        self.version = cmds.about(version=True)
        camera.frame("persp", *self.current)
        camera.lights()
        init_renderer(*size)
        filters(BODY)
        if movie:
            (self.folder / "raw").mkdir(exist_ok=False)
        self.note("project", "Empty Maya scene in centimetres", duration=0)

    def note(self, tag, label, details=None, duration=None):
        entry = dict(
            id=tag,
            description=label,
            seconds=round(time.monotonic() - self.start, 4),
            frame=self.count,
            nodes=len(cmds.ls(type="transform")),
            data=details,
        )
        if duration is not None:
            entry["holdSeconds"] = duration
        self.history.append(entry)
        self.report()
        print("Buddy |", tag, self.count, label, flush=True)
        return entry

    def report(self):
        data = dict(
            maya=self.version,
            cast=list(self.active),
            fps=self.fps,
            dimensions=self.size,
            events=self.history,
            frames=len(self.frames),
            checks={a.key: a.gates for a in self.active.values()},
        )
        (self.folder / "evidence.json").write_text(
            json.dumps(data, ensure_ascii=False, indent=2) + "\n",
            encoding="utf8",
            newline="\n",
        )

    def snap(self, hold=1):
        if not self.movie:
            return
        dest = self.folder / "raw" / ("m%05d.png" % len(self.frames))
        camera.photo(dest, size=self.size)
        self.frames.append(
            {
                "file": dest.relative_to(self.folder).as_posix(),
                "epochSeconds": self.count / self.fps,
            }
        )
        self.count += hold

    def pause(self, seconds):
        self.snap(max(1, round(seconds * self.fps)))

    def move(self, target, width, angle=0, elevation=4, duration=1):
        dest = (target, width, angle, elevation)
        total = max(1, round(duration * self.fps)) if self.movie else 1
        origin = self.current
        for i in range(total):
            f = smooth((i + 1) / total)
            new_target = tuple(v + (w - v) * f for v, w in zip(origin[0], target))
            its = [u + (v - u) * f for u, v in zip(origin[1:], dest[1:])]
            camera.frame("persp", new_target, *its)
            self.snap()
        self.current = dest

    def stage(self, step, key=None):
        keys = (key,) if key else self.active
        result = {}
        for k in keys:
            actor = self.active[k]
            if step in studio.STAGES:
                result[k] = actor.draw(step)
            else:
                result[k] = {
                    "model": lambda a: a.model_gate(),
                    "skeleton": deform.skeleton,
                    "morphs": deform.morphs,
                    "skin": deform.bind_skin,
                    "stress": deform.stress,
                    "rig": controls.control_rig,
                    "test": performance.rig_gate,
                }[step](actor)
        cmds.select(clear=True)
        self.note(step, "Build " + step, result)
        return result

    def publish(self, stem):
        path = self.folder / (stem + ".mb")
        camera.frame("persp", *DEFAULT_ANGLE)
        self.current = DEFAULT_ANGLE
        filters(BODY)
        studio.save(path)
        data = path.read_bytes()
        if (
            b"users/" in data.lower().replace(b"\\", b"/")
            or b"pycharmprojects" in data.lower()
        ):
            raise RuntimeError("Nonportable path found in " + stem)
        self.note(
            "save",
            "Save " + stem,
            dict(
                file=path.name, bytes=len(data), sha256=hashlib.sha256(data).hexdigest()
            ),
        )
        return path

    def animate(self):
        for a in self.active.values():
            performance.animate(a)
        performance.show_controls(False)
        cmds.currentTime(1)
        self.note("key", "144 frame acting pass at 24 fps")

    def close(self):
        if self.movie:
            manifest = dict(
                viewport={"width": self.size[0], "height": self.size[1], "dpr": 1},
                source="Maya "
                + self.version
                + " Hardware 2.0 / recorded construction plates / editorial time",
                events=[],
                stopEpochSeconds=self.count / self.fps,
                frames=self.frames,
            )
            (self.folder / "manifest.json").write_text(
                json.dumps(manifest, indent=2) + "\n", encoding="utf8", newline="\n"
            )
        self.report()
        return {
            "frames": len(self.frames),
            "time": self.count / self.fps,
            "nodes": len(cmds.ls(type="mesh")),
        }

    def solo(self, key=None):
        """Solo a performer for the build close-ups. Inspection orbits stay complete."""
        for k, a in self.active.items():
            cmds.setAttr(a.root + ".visibility", int(key is None or k == key))

    def keytest(self, tag, changes, seconds=2.4):
        self.note(tag, "Controller test", changes)
        total = max(2, round(self.fps * seconds))
        for i in range(total):
            t = (i + 1) / total
            value = smooth(min(1.0, 3 * t, 3 * (1 - t)))
            for k, ch in changes.items():
                actor = self.active[k]
                performance.pose(
                    actor, {name: weight * value for name, weight in ch.items()}
                )
            self.snap()

    def shot(self, tag, values, span):
        self.note(tag, "Evaluate Maya timeline", dict(start=values[0], end=values[-1]))
        for fr in values:
            cmds.currentTime(fr)
            self.snap(span)


def full_build(root, cast="LXC", stem="DccBuddy"):
    p = Production(root, cast)
    for step in studio.STAGES + ("model",):
        p.stage(step)
    p.publish(stem + "_model")
    for key in ("skeleton", "morphs", "skin", "stress", "rig", "test"):
        p.stage(key)
    performance.layers(p.active)
    p.publish(stem + "_rig")
    p.animate()
    p.publish(stem + "_performance")
    return p.close()


def review_movie(p):
    """Record actual scene creation. Each plate immediately follows its operation."""
    p.note("start", "Head volumes built as superellipsoids")
    p.move((0, 146, 0), 491, 0, 1, 0)
    p.pause(0.5)
    for key in p.active:
        p.stage("head", key)
        p.pause(0.5)
    p.move((0, 146, 0), 460, -12, 3, 1.3)
    for key in p.active:
        p.stage("face", key)
        p.pause(0.53)
    p.solo("X")
    p.move((0, 145, 0), 227, -7, 1, 1.35)
    p.pause(0.9)
    for step in ("cap", "nape", "fringe", "insignia"):
        p.stage(step)
        p.pause(1.15)
        p.move(
            (0, 145, 0),
            226,
            {"cap": -33, "nape": 52, "fringe": 31, "insignia": -9}[step],
            3,
            1.1,
        )
    p.solo("C")
    p.move((144, 150, 0), 251, -12, 5, 1.2)
    p.pause(1.0)
    p.move((0, 110, 0), 500, 0, 3, 1.35)
    p.solo()
    for step in ("coat", "legs", "arms", "prop"):
        for key in p.active:
            p.stage(step, key)
            p.pause(0.48)
        p.pause(0.55)
    p.stage("model")
    p.solo("X")
    p.move((0, 92, 0), 267, 30, 5, 1.35)
    p.pause(1.0)
    p.move((0, 106, 0), 508, 12, 4, 1.0)
    p.solo()
    p.publish("DccBuddy_model")
    p.stage("skeleton")
    cmds.jointDisplayScale(2.7)
    for actor in p.active.values():
        for name, joint in actor.joints.items():
            cmds.setAttr(joint + ".overrideEnabled", 1)
            cmds.setAttr(
                joint + ".overrideColor",
                18 if name.endswith("_L") else 20 if name.endswith("_R") else 17,
            )
    filters(("Joints", "UI"))
    p.pause(1.0)
    p.move((0, 107, 0), 472, -35, 4, 1.5)
    p.move((0, 107, 0), 480, 12, 4, 1.55)
    filters(("Polygons", "Joints", "UI"))
    p.pause(1.35)
    p.stage("morphs")
    filters(BODY)
    p.solo("X")
    p.move((0, 143, 0), 282, -4, 2, 1.4)
    p.note("face_delta", "Test blendShape weights before binding")
    for pose in ["focus", "surprise", "laugh", "worry"]:
        for frame in range(14):
            v = smooth(min(1.0, (frame + 1) / 4, (13 - frame) / 4))
            for actor in p.active.values():
                for sh in actor.shapes.values():
                    cmds.setAttr(sh + "." + pose, v)
            p.snap()
    p.stage("skin")
    p.move((26, 80, 10), 132, 15, 1, 1.2)
    actor = p.active["X"]
    sample, info = heat(actor)
    p.note("weights", "Read back elbow vertex weights", info)
    p.pause(1)
    p.move((27, 82, 9), 132, 47, 2, 1.5)
    p.pause(0.75)
    cmds.delete(sample)
    cmds.showHidden(actor.nodes["Sleeve_L"])
    cmds.select(clear=True)
    p.stage("stress")
    p.move((0, 85, 0), 223, 28, 5, 1.1)
    p.note("joint_pose", "Rotate elbow directly before building control curves")
    for i in range(36):
        v = sin(pi * i / 35)
        cmds.setAttr(actor.joints["Elbow_L"] + ".rotateZ", float(36 * v))
        p.snap()
    cmds.setAttr(actor.joints["Elbow_L"] + ".rotateZ", 0)
    p.move((0, 109, 0), 513, 12, 5, 1.1)
    p.solo()
    filters(OUTLINE)
    for key in p.active:
        p.stage("rig", key)
        p.pause(0.75)
    performance.layers(p.active)
    p.stage("test")
    p.publish("DccBuddy_rig")
    filters(("NURBS Curves", "UI"))
    p.note("control_only", "Inspect isolated NURBS control shapes")
    p.pause(1.0)
    p.move((0, 105, 0), 474, -27, 13, 1.5)
    filters(OUTLINE)
    p.move((0, 106, 0), 521, 1, 3, 1.4)
    p.note("isolation", "Begin technical demo")
    p.pause(1.2)
    p.keytest(
        "scale",
        {k: {"Master.rotateY": v} for k, v in [("L", 20), ("X", 15), ("C", -25)]},
    )
    for i in range(p.fps * 2):
        for a in p.active.values():
            performance.pose(
                a, {"Master.globalScale": 1.0 - 0.25 * sin(pi * i / (p.fps * 2 - 1))}
            )
        p.snap()
    p.keytest(
        "cog",
        {
            "X": {"Pelvis.translateX": -7, "Spine.rotateY": 12},
            "L": {"Spine.rotateZ": -10},
            "C": {"Chest.rotateX": 12},
        },
        2.6,
    )
    p.solo("X")
    p.move((0, 92, 0), 255, 5, 3, 1.1)
    p.keytest("fk", {"X": {"Elbow_R_FK.rotateZ": 29, "UpperArm_R_FK.rotateZ": 18}}, 2.5)
    performance.pose(actor, {"Master.Arm_LIK": 1})
    p.pause(0.5)
    p.keytest("ik", {"X": {"Hand_L_IK.translateY": 27, "Hand_L_IK.translateX": 1}}, 3.0)
    performance.pose(actor, {"Master.Arm_LIK": 0})
    p.move((0, 27, 0), 151, 39, 5, 1.1)
    p.keytest(
        "foot",
        {
            "X": {
                "Ankle_L_IK.translateY": 13,
                "Ankle_R_IK.bank": 9,
                "Ankle_L_IK.toeRoll": 18,
            }
        },
        2.8,
    )
    p.move((0, 135, 0), 240, 0, 2, 1.4)
    p.keytest("gaze", {"X": {"Gaze.translateX": 8, "Gaze.translateY": 4}}, 2.1)
    filters(BODY)
    p.move((0, 138, 0), 485, 0, 0, 1.0)
    p.solo()
    for pose in (
        "think",
        "search",
        "focus",
        "surprise",
        "worry",
        "talk",
        "laugh",
        "blink",
    ):
        p.keytest(
            "face_" + pose,
            {k: {"Face." + pose: 1} for k in p.active},
            1.5 if pose != "blink" else 0.66,
        )
    p.keytest(
        "secondary",
        {k: {"Curl.rotateX": 8, "Badge.rotateX": 10} for k in p.active},
        2.3,
    )
    p.note("prop", "Switch off hand props, then restore")
    for k in p.active:
        performance.pose(p.active[k], {"Master.prop": 0})
    p.move((0, 110, 0), 492, 17, 4, 1.2)
    for k in p.active:
        performance.pose(p.active[k], {"Master.prop": 1})
    p.pause(0.8)
    p.move((0, 106, 0), 490, 0, 2, 1.0)
    p.animate()
    p.publish("DccBuddy_performance")
    p.shot("animation", [1 + int(i * 24 / p.fps) for i in range(p.fps * 6)], 1)
    p.pause(2)
    cmds.currentTime(1)
    return p.close()
