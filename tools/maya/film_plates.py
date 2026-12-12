"""Author the demonstration shots directly at sixty samples per second.

The kit build and the lesson preserve the full operation order. Here the same
Maya nodes are staged for short product shots with their own camera timings.
"""

import argparse
from math import pi, sin, cos
from pathlib import Path
import os
import sys

sys.dont_write_bytecode = True
os.environ.setdefault("MAYA_SKIP_USERSETUP_PY", "1")
from maya import standalone


def take(folder):
    from maya import cmds
    from dcc_buddy import production as prod, performance as perf, camera, bone_view

    cmds.workspace(str(folder), newWorkspace=True)
    cmds.workspace(str(folder), openWorkspace=True)
    cmds.workspace(fileRule=["images", "scratch"])
    p = prod.Production(folder, movie=True, fps=60, size=(1920, 1080))

    # The timeline uses the exact output frame number for traceable edits.
    def render(num, target, width, angle=0, elev=4):
        camera.frame("persp", target, width, angle, elev)
        rel = f"raw/{num:04d}.png"
        camera.photo(folder / rel, size=p.size)
        p.frames.append({"file": rel, "epochSeconds": num / 60})
        p.count = num + 1
        if num % 60 == 0:
            print("SHOT", num, flush=True)

    p.count = 18 * 60
    a = p.active["X"]
    p.solo("X")
    for step in ("head", "face", "cap", "nape"):
        p.stage(step)
    for k in range(150):
        t = k / 150
        if k == 20:
            p.stage("fringe")
        if k == 85:
            p.stage("insignia")
        render(1080 + k, (0, 146, 0), 228 - 17 * t, 41 * cos(pi * t), 6 - t * 4)
    p.solo("C")
    for k in range(90):
        t = k / 90
        render(
            1230 + k, (144, 148, 0), 235 + 22 * t, -21 + 44 * prod.smooth(t), 3 + 3 * t
        )
    p.solo()
    steps = ["coat", "legs", "arms", "prop"]
    for k in range(180):
        if k % 14 == 0 and k < 168:
            p.stage(steps[k // 42], "LXC"[(k // 14) % 3])
        t = k / 180
        render(
            1320 + k, (0, 111 - 6 * t, 0), 518 - 23 * t, -15 + 22 * prod.smooth(t), 4
        )
    p.stage("model")
    p.count = 1800
    p.stage("skeleton")
    p.note("skeleton_only", "Render the isolated skeleton until the morph pass")
    group, links = bone_view.show()
    p.note("bone_view", "Draw the 84 actual parent-to-child links", len(links))
    prod.filters(prod.BODY)
    for k in range(120):
        t = k / 120
        render(1800 + k, (0, 106, 0), 512 - 42 * t, -33 + 54 * t, 5)
    bone_view.restore(group)
    p.stage("morphs")
    p.stage("skin")
    p.solo("X")
    preview, stats = prod.heat(a)
    p.note("weights", "Read back elbow influence", stats)
    for k in range(120):
        t = k / 120
        render(1920 + k, (27, 81, 8), 139 - 17 * t, 39 - 51 * t, 2)
    cmds.delete(preview)
    cmds.showHidden(a.nodes["Sleeve_L"])
    p.stage("stress")
    p.stage("rig")
    perf.layers(p.active)
    p.stage("test")
    p.solo()
    prod.filters(("NURBS Curves", "UI"))
    p.note("control_only", "Inspect the curves")
    for k in range(90):
        t = k / 90
        render(
            2040 + k, (0, 109, 0), 477 + 26 * t, -18 + 29 * prod.smooth(t), 13 - 9 * t
        )
    p.solo("X")
    prod.filters(prod.OUTLINE)
    perf.pose(a, {"Master.Arm_LIK": 1})
    p.note("ik", "Wrist arc")
    for k in range(120):
        t = k / 120
        phase = prod.smooth(min(1, 2.8 * t, 2.8 * (1 - t)))
        perf.pose(
            a, {"Hand_L_IK.translateY": 27 * phase, "Hand_L_IK.translateX": 1 * phase}
        )
        render(2130 + k, (0, 94, 0), 258 - 26 * t, -6 + 14 * t, 4)
    perf.pose(a, {"Master.Arm_LIK": 0})
    p.note("eye", "Gaze target and reset")
    for k in range(60):
        t = k / 60
        v = sin(pi * t) ** 2
        perf.pose(a, {"Gaze.translateX": 8.5 * v, "Gaze.translateY": 2 * v})
        render(2250 + k, (0, 141, 0), 234 - 20 * t, -8 + 10 * t, 1)
    out = p.close()
    assert out["frames"] == 930, out
    print("RECORDED", out, flush=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("output", type=Path)
    args = p.parse_args()
    folder = args.output.resolve()
    folder.mkdir(exist_ok=False, parents=True)
    standalone.initialize(name="python")
    try:
        take(folder)
    finally:
        standalone.uninitialize()
