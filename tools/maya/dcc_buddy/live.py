"""Real-time construction for a dedicated empty interactive Maya project.

Call start once. Issue one numbered chapter per DCC-MCP request and verify its
receipt before advancing. No keyboard emulation, UI operations or scene resets.
"""

from math import sin, pi
from time import monotonic, sleep
from maya import cmds
from . import performance, production, camera

_current = None


class Take(production.Production):
    def __init__(self, folder):
        if folder.exists():
            raise FileExistsError(folder)
        super().__init__(folder, fps=15)
        self.chapters = []
        self.moment = monotonic()
        self.index = 0

    def snap(self, hold=1):
        cmds.refresh(force=True)
        self.count += hold
        target = self.moment + hold / self.fps
        sleep(max(0, target - monotonic()))
        self.moment = monotonic()

    def move(self, target=(0, 106, 0), width=509, angle=0, elevation=3, duration=1.1):
        dest = (target, width, angle, elevation)
        origin = self.current
        total = max(1, round(duration * self.fps))
        for i in range(total):
            w = production.smooth((i + 1) / total)
            center = tuple(a + (b - a) * w for a, b in zip(origin[0], target))
            params = [a + (b - a) * w for a, b in zip(origin[1:], dest[1:])]
            camera.frame("persp", center, *params)
            self.snap()
        self.current = dest

    def geometry(self, visible):
        for actor in self.active.values():
            cmds.setAttr(actor.geo + ".visibility", int(visible))

    def stage_all(self, *parts):
        for part in parts:
            for k in self.active:
                self.stage(part, k)
                self.pause(0.47)

    def run(self, index):
        if index != self.index:
            raise ValueError("This chapter is out of sequence")
        if not all(cmds.objExists(a.root) for a in self.active.values()):
            raise RuntimeError("Document changed")
        self.index += 1
        a = self.active["X"]
        chapter = CHAPTERS[index]
        self.note("chapter", chapter.__name__, {"index": index})
        self.moment = monotonic()
        chapter(self, a)
        self.pause(0.42)
        check = dict(
            index=index,
            chapter=chapter.__name__,
            mesh=len(cmds.ls(type="mesh", noIntermediate=True)),
            joints=len(cmds.ls(type="joint")),
            skin=len(cmds.ls(type="skinCluster")),
            controls=len(cmds.ls("Xiao?_*_CTRL", type="transform")),
            scene=cmds.file(query=True, sceneName=True).split("/")[-1],
        )
        self.note("verified", chapter.__name__, check)
        self.chapters.append(check)
        return check


def face(p, a):
    p.move((0, 143, 0), 488, 0, 2, 0.6)
    p.stage_all("head", "face")
    p.move((0, 143, 0), 488, -13, 2)
    p.solo("X")
    p.move((0, 146, 0), 226, 9, 4)


def hair(p, a):
    for part, yaw in (("cap", -22), ("nape", -51), ("fringe", 29), ("insignia", -16)):
        p.stage(part)
        p.move((0, 146, 0), 219, yaw, 3, 1.34)
        p.pause(0.41)
    p.solo("C")
    p.move((144, 150, 0), 245, 12, 8, 0.75)
    p.pause(0.6)
    p.move()
    p.solo()


def dress(p, a):
    p.stage_all("coat", "legs", "arms", "prop")
    p.stage("model")
    p.move((0, 105, 0), 496, 31, 5)
    p.move()
    p.publish("DccBuddy_model")


def skeleton(p, a):
    p.stage("skeleton")
    for actor in p.active.values():
        for name, joint in actor.joints.items():
            cmds.setAttr(joint + ".overrideEnabled", 1)
            cmds.setAttr(
                joint + ".overrideColor",
                18 if name.endswith("_L") else 20 if name.endswith("_R") else 17,
            )
    p.geometry(False)
    p.move((0, 105, 0), 455, -35, 6, 2.2)
    p.move((0, 105, 0), 462, 19, 4, 1.9)
    p.geometry(True)
    p.stage("morphs")
    p.solo("X")
    p.move((0, 146, 0), 233, 3, 1)


def expressions(p, a):
    for pose in ("focus", "surprise", "laugh", "worry"):
        for i in range(20):
            v = production.smooth(min(1.0, (i + 1) / 6, (19 - i) / 6))
            for shape in a.shapes.values():
                cmds.setAttr(shape + "." + pose, v)
            p.snap()
    p.move((26, 80, 10), 132, 15, 1)


def skin(p, a):
    p.stage("skin")
    sample, info = production.heat(a)
    p.note("weights", "Read elbow weights", info)
    p.pause(0.7)
    p.move((27, 82, 9), 132, 47, 2, 1.6)
    p.pause(0.7)
    cmds.delete(sample)
    cmds.showHidden(a.nodes["Sleeve_L"])
    p.stage("stress")
    p.move((0, 85, 0), 225, 28, 5)
    for i in range(40):
        cmds.setAttr(a.joints["Elbow_L"] + ".rotateZ", 36 * sin(pi * i / 39))
        p.snap()
    cmds.setAttr(a.joints["Elbow_L"] + ".rotateZ", 0)
    p.move()
    p.solo()


def controllers(p, a):
    for k in p.active:
        p.stage("rig", k)
        p.pause(0.62)
    performance.layers(p.active)
    p.stage("test")
    p.publish("DccBuddy_rig")
    p.geometry(False)
    p.move((0, 104, 0), 477, -25, 10, 1.6)
    p.move((0, 105, 0), 511, 16, 5, 1.55)
    p.geometry(True)
    p.move()


def root(p, a):
    cmds.select([actor.ctrls["Master"] for actor in p.active.values()], replace=True)
    p.keytest("scale", {k: {"Master.rotateY": v} for k, v in zip("LXC", (20, 15, -25))})
    for i in range(35):
        for actor in p.active.values():
            performance.pose(actor, {"Master.globalScale": 1 - 0.25 * sin(pi * i / 34)})
        p.snap()
    cmds.select(clear=True)
    p.keytest(
        "pelvis",
        {
            "X": {"Pelvis.translateX": -7, "Spine.rotateY": 12},
            "L": {"Spine.rotateZ": -10},
            "C": {"Chest.rotateX": 12},
        },
    )
    p.solo("X")
    p.move((0, 92, 0), 235, 4, 2)


def arms(p, a):
    cmds.select(a.ctrls["Elbow_R_FK"], replace=True)
    p.keytest(
        "fk", {"X": {"Elbow_R_FK.rotateZ": 29, "UpperArm_R_FK.rotateZ": 18}}, 2.65
    )
    performance.pose(a, {"Master.Arm_LIK": 1})
    cmds.select(a.ctrls["Hand_L_IK"], replace=True)
    p.keytest("ik", {"X": {"Hand_L_IK.translateY": 27, "Hand_L_IK.translateX": 1}}, 3.2)
    performance.pose(a, {"Master.Arm_LIK": 0})
    p.move((0, 27, 0), 151, 39, 5)


def gaze(p, a):
    cmds.select(a.ctrls["Ankle_L_IK"], replace=True)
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
    p.move((0, 135, 0), 224, 0, 2)
    cmds.select(a.ctrls["Gaze"], replace=True)
    p.keytest("gaze", {"X": {"Gaze.translateX": 8, "Gaze.translateY": 4}}, 2.4)
    performance.show_controls(False)
    cmds.select(clear=True)
    p.move()
    p.solo()


def emotions(p, a):
    for tag in (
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
            "face_" + tag,
            {k: {"Face." + tag: 1} for k in p.active},
            0.97 if tag != "blink" else 0.53,
        )


def costume(p, a):
    p.keytest(
        "accessories",
        {k: {"Curl.rotateX": 8, "Badge.rotateX": 10} for k in p.active},
        2.3,
    )
    for k in p.active:
        performance.pose(p.active[k], {"Master.prop": 0})
    p.move((0, 110, 0), 496, 19, 4)
    for k in p.active:
        performance.pose(p.active[k], {"Master.prop": 1})
    p.pause(0.83)
    p.move()
    p.animate()
    p.publish("DccBuddy_performance")


def play(p, a):
    p.shot("acting", [1 + int(i * 24 / p.fps) for i in range(6 * p.fps)], 1)
    cmds.currentTime(1)
    p.close()


CHAPTERS = (
    face,
    hair,
    dress,
    skeleton,
    expressions,
    skin,
    controllers,
    root,
    arms,
    gaze,
    emotions,
    costume,
    play,
)


def start(folder):
    global _current
    _current = Take(folder)
    return list(_current.active)


def advance(index):
    if _current is None:
        raise RuntimeError("No active production")
    return _current.run(index)
