"""Review the saved Maya assembly. Run with mayapy, not inside an active document."""

import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import subprocess
import sys
from time import perf_counter

sys.dont_write_bytecode = True
os.environ.setdefault("MAYA_SKIP_USERSETUP_PY", "1")
from maya import standalone

parser = argparse.ArgumentParser()
parser.add_argument("scene", type=Path)
parser.add_argument("output", type=Path)
parser.add_argument(
    "--take",
    choices=["figures", "ensemble", "expressions", "animation", "face", "props"],
    default="figures",
)
parser.add_argument("--frames", type=int, default=72)
parser.add_argument("--resolution", default="1536x864")
parser.add_argument("--fit", type=float, choices=(0.0, 1.0), default=0.0)
opts = parser.parse_args()
src = opts.scene.resolve()
dst = opts.output.resolve()
assert src.is_file() and opts.frames % 12 == 0
dst.mkdir(parents=True, exist_ok=False)
width, height = map(int, opts.resolution.split("x"))
frames = dst / "plates"
frames.mkdir()
standalone.initialize(name="python")
from maya import cmds
from dcc_buddy import camera as cam, studio


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def ff(*args):
    subprocess.run(
        ["ffmpeg", "-hide_banner", "-v", "error", "-nostdin", *map(str, args)],
        check=True,
    )


def inspect_movie(movie, total):
    probe = json.loads(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-count_frames",
                "-of",
                "json",
                "-show_entries",
                "stream=codec_name,nb_read_frames,duration,width,height",
                str(movie),
            ]
        )
    )["streams"][0]
    assert int(probe["nb_read_frames"]) == total
    points = []
    for index in range(12):
        frame = index * total // 12
        panel = dst / f"view-{index:02}.png"
        ff("-i", movie, "-vf", f"select=eq(n\\,{frame})", "-frames:v", "1", panel)
        points.append(
            dict(
                frame=frame,
                degree=None
                if opts.take in ("animation", "expressions")
                else index * 30,
                sha256=digest(panel),
            )
        )
    assert len({row["sha256"] for row in points}) >= 6
    return dict(probe=probe, sha256=digest(movie), samples=points)


def accessories():
    """Freeze evaluated geometry, preserving world orientation and surface sets.

    Only the temporary inspection scene changes. Neither rig nor skin is edited.
    Normalize each item's longest bound to compare silhouettes, not physical scale.
    """
    parts = [
        "XiaoL_Crown",
        "XiaoX_Tab",
        "XiaoC_Headphones",
        "XiaoL_Keyboard",
        "XiaoX_Pencil",
        "XiaoC_Recorder",
    ]
    controls = []
    for i, part in enumerate(parts):
        node = part + "_GEO"
        if not cmds.objExists(node):
            continue
        dup = cmds.duplicate(node, rr=True, name=part + "_Inspection")[0]
        for axis in "XYZ":
            cmds.setAttr(dup + ".translate" + axis, lock=False)
        dup = cmds.parent(dup, world=True)[0]
        cmds.delete(dup, constructionHistory=True)
        cmds.showHidden(dup)
        v = studio.points(dup)
        center = (v.min(axis=0) + v.max(axis=0)) / 2
        scale = 101 / max(v.max(axis=0) - v.min(axis=0))
        target = ((i % 3 - 1) * 154, 68 if i < 3 else -68, 0)
        ctrl = cmds.createNode("transform", name=part + "_Orbit", skipSelect=True)
        dup = cmds.parent(dup, ctrl, relative=True)[0]
        cmds.setAttr(dup + ".translate", *(-center), type="double3")
        cmds.setAttr(ctrl + ".translate", *target, type="double3")
        cmds.setAttr(ctrl + ".scale", scale, scale, scale, type="double3")
        check = studio.points(dup)
        observed = (check.min(axis=0) + check.max(axis=0)) / 2
        print("Placement", part, center, scale, target, observed, flush=True)
        assert max(abs(observed - target)) < 0.001
        controls.append(ctrl)
    if not controls:
        raise ValueError("No accessory geometry")
    return controls


def build():
    start = perf_counter()
    cmds.workspace(str(dst), newWorkspace=True)
    cmds.workspace(str(dst), openWorkspace=True)
    cmds.workspace(fileRule=["images", "renders"])
    cmds.file(str(src), open=True, force=True, prompt=False, loadReferenceDepth="all")
    actors = [n for n in ("XiaoL", "XiaoX", "XiaoC") if cmds.objExists(n + "_ASSET")]
    assert actors
    for layer in cmds.ls(type="displayLayer"):
        if layer != "defaultLayer" and "CTRL" in layer.upper():
            cmds.setAttr(layer + ".visibility", 0)
    cmds.setAttr("perspShape.backgroundColor", 0.085, 0.135, 0.215, type="double3")
    cmds.setAttr("hardwareRenderingGlobals.multiSampleEnable", True)
    cmds.setAttr("hardwareRenderingGlobals.multiSampleCount", 4)
    cmds.setAttr("defaultResolution.width", width)
    cmds.setAttr("defaultResolution.height", height)
    cmds.setAttr("defaultResolution.deviceAspectRatio", width / height)
    cmds.select(clear=True)
    cmds.currentTime(1)
    fit_attr = "XiaoC_Master_CTRL.bodyFit"
    if cmds.objExists(fit_attr):
        cmds.setAttr(fit_attr, opts.fit)
        assert cmds.getAttr(fit_attr) == opts.fit
    elif opts.fit:
        raise ValueError("The selected scene has no XiaoC bodyFit control")
    separate = opts.take == "figures"
    if separate:
        spins = []
        for name in actors:
            pivot = cmds.xform(name + "_Head_GEO", q=True, ws=True, bb=True)
            x = (pivot[0] + pivot[3]) / 2
            # Untouched file, isolated temporary parent. Controls drive rigged inputs.
            ctrl = name + "_Master_CTRL"
            if cmds.objExists(ctrl):
                spins.append(ctrl)
            else:
                group = cmds.group(name + "_ASSET", name=name + "_Review")
                cmds.xform(group, pivots=(x, 0, 0), ws=True)
                spins.append(group)
    if opts.take == "props":
        spins = accessories()
        for actor in actors:
            cmds.hide(actor + "_ASSET")
    for frame in range(opts.frames):
        angle = 360 * frame / opts.frames
        if opts.take == "ensemble":
            cam.frame(width=510, orbit=angle, elevation=12)
        elif opts.take == "animation":
            cmds.currentTime(frame + 1)
            cam.frame(width=505, orbit=3 * math.sin(frame * 0.036), elevation=3)
        elif opts.take == "face":
            cam.frame(width=265, target=(0, 152, 0), orbit=angle, elevation=5)
        elif opts.take == "expressions":
            cmds.currentTime(1 + frame)
            cam.frame(width=459, target=(0, 132, 0), elevation=1)
        elif opts.take == "props":
            for spin in spins:
                cmds.setAttr(spin + ".rotateY", angle)
            cam.frame(width=510, target=(0, 0, 0), elevation=7)
        else:
            for spin in spins:
                cmds.setAttr(spin + ".rotateY", angle)
            cam.frame(width=495 if len(actors) == 3 else 265, elevation=3)
        photo = frames / f"shot-{frame:03}.png"
        size = cam.photo(photo, size=(width, height))
        assert size > 10000
        if frame % 6 == 0:
            print("Rendered", frame, size, round(perf_counter() - start, 1), flush=True)
    movie = dst / "turn.mp4"
    fps = 24 if opts.take in ("animation", "expressions") else opts.frames // 6
    subprocess.run(
        [
            "node",
            str(Path(__file__).with_name("plates.mjs")),
            str(dst),
            "display",
            "--orbit",
        ],
        check=True,
    )
    ff(
        "-framerate",
        fps,
        "-i",
        dst / "display" / "shot-%03d.png",
        "-vf",
        "scale=out_color_matrix=bt709",
        "-colorspace",
        "bt709",
        "-color_trc",
        "bt709",
        "-color_primaries",
        "bt709",
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "14",
        "-threads",
        "5",
        "-pix_fmt",
        "yuv420p",
        "-an",
        "-movflags",
        "+faststart",
        movie,
    )
    record = inspect_movie(movie, opts.frames)
    record.update(
        engine="Maya Hardware 2.0",
        version=cmds.about(version=True),
        bodyFit=opts.fit,
        source=src.name,
        sourceSha256=digest(src),
        cast=actors,
        take=opts.take,
        fps=fps,
        camera="orthographic",
        units="cm",
        pose="animated" if opts.take in ("animation", "expressions") else "frame 1",
        normalizedParts=opts.take == "props",
        lighting="scene lights",
        background="Studio gradient, sRGB",
    )
    (dst / "review.json").write_text(
        json.dumps(record, indent=2) + "\n", encoding="utf8", newline="\n"
    )
    print(
        "VERIFIED", opts.take, opts.frames, round(perf_counter() - start, 1), flush=True
    )


try:
    build()
finally:
    standalone.uninitialize()
