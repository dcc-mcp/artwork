"""Render registered transparent portraits with the real performance rig.

No repeated hold cells. An atlas is exactly two seconds of animation at 60 Hz.
The eight human states and two dispatched forms have separate art sources.
"""

import argparse
from hashlib import sha256
import json
from math import cos, sin, pi, exp
import os
from pathlib import Path
import sys

sys.dont_write_bytecode = True
os.environ.setdefault("MAYA_SKIP_USERSETUP_PY", "1")

STATES = (
    "idle",
    "thinking",
    "searching",
    "executing",
    "waiting",
    "speaking",
    "success",
    "failed",
)
IDS = {"L": "classic", "X": "fold", "C": "chick"}
COUNT = 120


def bell(u, peak, width):
    d = abs(((u - peak + 0.5) % 1) - 0.5)
    if d >= width:
        return 0.0
    return 0.5 + 0.5 * cos(pi * d / width)


def pose(key, state, i):
    """Continuous curves for distinct thought, search, talk and reaction beats."""
    u = i / COUNT
    d = {"L": 1.0, "X": -1.0, "C": 0.87}[key]
    phase = {"L": 0.0, "X": 0.085, "C": -0.055}[key]
    phi = 2 * pi * (u + phase)
    a = sin(phi)
    b = cos(phi)
    yaw = 1.7 * d * a
    tilt = 1.3 * b
    nod = 1.55 * sin(phi - 0.4)
    rise = 1.38 * sin(phi - 0.65)
    glance_x = 1.8 * sin(phi + 0.9)
    glance_y = 0.0
    curl = 2.25 * sin(phi - 0.95)
    badge = 2.2 * cos(phi - 0.3)
    blink = bell(u, (0.67 + phase) % 1, 0.047)
    expressions = {}
    arm = 0.0
    if state == "thinking":
        lift = 0.5 - 0.5 * cos(phi)
        yaw += d * (4 + lift * 6)
        tilt += d * (1.4 + 4.6 * lift)
        nod -= 4 * lift
        glance_x = 0.0
        expressions["think"] = 0.58 + 0.42 * lift
        blink = bell(u, 0.895, 0.037)
    elif state == "searching":
        # Eyes land ahead of the head. A small overshoot settles into the next look.
        scan = sin(phi - 0.57)
        yaw = 14.5 * scan
        tilt = 2.7 * sin(phi + 0.45)
        nod = 2.2 * cos(2 * phi)
        glance_x = 6.2 * sin(phi + 0.25)
        glance_y = -1.35 * cos(phi + 0.23)
        expressions["search"] = 0.42 + 0.1 * cos(2 * phi)
        blink = bell(u, (0.44 - phase) % 1, 0.042)
    elif state == "executing":
        tap = 0.6 * sin(3 * phi) + 0.4 * sin(2 * phi)
        yaw += d * 3.8 * sin(phi + 0.4)
        tilt += 2.0 * tap
        nod += 3.8 + 3.9 * tap
        rise += 1.3 * sin(3 * phi)
        arm = 5.0 + 7.4 * sin(3 * phi)
        glance_x = 1.7 * sin(3 * phi)
        expressions["focus"] = 0.76 + 0.16 * a
        blink = bell(u, 0.77, 0.039)
    elif state == "waiting":
        # One inquisitive tilt and a quiet return, without a clock or spinner.
        tilt += d * (2.4 + 5 * bell(u, 0.39, 0.32))
        nod -= 2.8 * bell(u, 0.46, 0.27)
        glance_y = 3.5 * bell(u, 0.37, 0.27)
        yaw += d * 2.8 * b
        expressions["surprise"] = 0.32 + 0.09 * b
        blink = bell(u, 0.79, 0.044)
    elif state == "speaking":
        beats = [0.07, 0.185, 0.30, 0.515, 0.63, 0.766, 0.915]
        voice = sum(
            v * bell(u, x, w)
            for x, v, w in zip(
                beats,
                (0.7, 0.5, 0.95, 0.63, 1, 0.71, 0.5),
                (0.061, 0.055, 0.09, 0.073, 0.065, 0.062, 0.061),
            )
        )
        nod += 2.9 * sin(2 * phi - 0.6) + voice
        tilt += d * 2.6 * cos(phi)
        yaw += d * 3.8 * a
        rise += 0.78 * cos(2 * phi)
        expressions["talk"] = min(0.99, 0.08 + 0.84 * voice)
        blink = bell(u, 0.414, 0.038)
    elif state == "success":
        end = min(1.0, u / 0.22)
        end = end * end * (3 - 2 * end)
        bounce = (
            bell(u, 0.265, 0.167)
            - 0.28 * bell(u, 0.092, 0.085)
            + 0.33 * bell(u, 0.49, 0.16)
        )
        tilt += 5.2 * d * end
        nod = 3.0 * sin(4 * pi * u) * exp(-u * 2.5) - 5.5 * bounce
        rise += 5.5 * bounce
        arm = end * 4 + 4 * bounce
        curl += 4 * bell(u, 0.38, 0.23)
        badge += 6.0 * bell(u, 0.38, 0.23)
        expressions["laugh"] = end
        glance_x = blink = 0.0
    elif state == "failed":
        down = min(1.0, u / 0.28)
        down = down * down * (3 - 2 * down)
        yaw += d * 7.0 * sin(3.5 * phi) * exp(-u * 3) * down
        tilt -= d * 5.1 * down
        nod += 5.8 * down
        rise -= 3.4 * down
        expressions["worry"] = down
        glance_x = 0.0
        blink = bell(u, 0.1, 0.04)
    elif state != "idle":
        raise ValueError(state)
    values = {
        "Head.rotateX": yaw,
        "Head.rotateY": tilt,
        "Head.rotateZ": nod,
        "Chest.rotateZ": 0.64 * a,
        "Master.translateY": rise,
        "Curl.rotateY": curl,
        "Badge.rotateX": badge,
        "UpperArm_L_FK.rotateZ": arm,
        "UpperArm_R_FK.rotateZ": arm * 0.76,
        "Gaze.translateX": glance_x * (1 - blink),
        "Gaze.translateY": glance_y * (1 - blink),
        "Face.blink": blink,
    }
    for name in ("think", "search", "focus", "worry", "talk", "surprise", "laugh"):
        values["Face." + name] = expressions.get(name, 0.0) * (1.0 - blink)
    return values


def render(args):
    from maya import cmds
    from dcc_buddy import camera, performance, production

    summary = {}
    frames = list(range(0, COUNT, 10)) if args.test else range(COUNT)
    for key in args.cast:
        src = args.scenes / f"Xiao{key}_rig.mb"
        cmds.file(str(src.resolve()), open=True, force=True, prompt=False)
        cmds.workspace(str(args.dest), openWorkspace=True)
        cmds.workspace(fileRule=["images", "scratch"])
        cmds.currentTime(1)
        actor = performance.from_scene(key)
        performance.show_controls(False)
        production.filters(production.BODY)
        production.init_renderer(args.size, args.size)
        cmds.setAttr(actor.ctrls["Master"] + ".prop", 0)
        cmds.select(clear=True)
        target, width = {"L": (152, 166), "X": (143, 156), "C": (149, 169)}[key]
        camera.frame(target=(0, target, 0), width=width, elevation=1.25)
        for state in args.states:
            out = args.dest / IDS[key] / state
            out.mkdir(parents=True, exist_ok=False)
            for i in frames:
                performance.pose(actor, pose(key, state, i))
                camera.photo(out / f"{i:03d}.png", size=(args.size, args.size))
            print("RENDERED", IDS[key], state, len(frames), flush=True)
        summary[IDS[key]] = {
            "source": src.name,
            "sha256": sha256(src.read_bytes()).hexdigest(),
            "cameraWidth": width,
            "height": target,
            "size": args.size,
            "frames": len(frames),
        }
    (args.dest / "busts.json").write_text(
        json.dumps(summary, indent=2) + "\n", encoding="utf-8", newline="\n"
    )


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("scenes", type=Path)
    ap.add_argument("dest", type=Path)
    ap.add_argument("--cast", default="LXC")
    ap.add_argument("--states", choices=STATES, nargs="+", default=STATES)
    ap.add_argument("--size", type=int, default=384)
    ap.add_argument("--test", action="store_true")
    args = ap.parse_args()
    args.scenes = args.scenes.resolve()
    args.dest = args.dest.resolve()
    args.dest.mkdir(exist_ok=False, parents=True)
    from maya import standalone

    standalone.initialize(name="python")
    try:
        from maya import cmds

        cmds.workspace(str(args.dest), newWorkspace=True)
        cmds.workspace(saveWorkspace=True)
        render(args)
    finally:
        standalone.uninitialize()
