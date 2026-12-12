"""Run with Maya 2026 mayapy after opening exported, standalone production files."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import sys

sys.dont_write_bytecode = True
os.environ.setdefault("MAYA_SKIP_USERSETUP_PY", "1")
from maya import standalone

standalone.initialize(name="python")
from maya import cmds
import maya.api.OpenMaya as om
import maya.api.OpenMayaAnim as oma
import numpy as np

from dcc_buddy import performance, studio


def globs(prefix, suffix, node_type):
    return cmds.ls(prefix + "*" + suffix, type=node_type) or []


def inspect_skin(skin):
    selection = om.MSelectionList()
    selection.add(skin)
    fn = oma.MFnSkinCluster(selection.getDependNode(0))
    path = fn.getPathAtIndex(0)
    ids = om.MFnSingleIndexedComponent()
    vertices = ids.create(om.MFn.kMeshVertComponent)
    ids.setCompleteData(om.MFnMesh(path).numVertices)
    data, n = fn.getWeights(path, vertices)
    matrix = np.asarray(data).reshape(-1, n)
    assert np.isfinite(matrix).all() and matrix.min() >= 0
    assert np.max(np.abs(matrix.sum(axis=1) - 1)) < 0.000001
    return int(np.count_nonzero((matrix > 0) & (matrix < 1)))


def record(path, kind, characters):
    payload = path.read_bytes()
    normalized = payload.lower().replace(b"\\", b"/")
    # Compare directory components in both ASCII and UTF-16 metadata.
    forbidden = {b"users", b"home", b"appdata", b"temp", b"codex", b"documents and settings"}
    for blob in (normalized, normalized.replace(b"\0", b"")):
        assert b"pycharmprojects" not in blob, path.name
        assert not forbidden.intersection(blob.split(b"/")[1:-1]), path.name
    # Maya restores the stored playback range through its scene configuration
    # node. Keep the native open path when checking the 144-frame contract.
    cmds.file(str(path), open=True, force=True, prompt=False, loadReferenceDepth="all")
    assert (
        cmds.currentUnit(q=True, linear=True) == "cm"
        and cmds.upAxis(q=True, axis=True) == "y"
    )
    assert not cmds.file(q=True, reference=True)
    assert not cmds.ls(type="unknown")
    if kind == "model":
        assert not any(
            cmds.ls(type=t)
            for t in ["joint", "skinCluster", "blendShape", "constraint", "nurbsCurve"]
        )
    if kind == "rig":
        assert not cmds.ls(type="animCurve")
    geometry = cmds.ls(type="mesh", noIntermediate=True, long=True)
    assert len(geometry) == 21 * len(characters), len(geometry)
    data = {"sha256": hashlib.sha256(payload).hexdigest(), "actors": {}}
    for k in characters:
        prefix = "Xiao" + k + "_"
        nodes = globs(prefix, "_GEO", "transform")
        assert len(nodes) == 21
        info = {"parts": len(nodes), "vertices": 0, "faces": 0}
        for geo in nodes:
            shape = cmds.listRelatives(
                geo, noIntermediate=True, shapes=True, fullPath=True
            )[0]
            selection = om.MSelectionList()
            selection.add(shape)
            mesh = om.MFnMesh(selection.getDagPath(0))
            assert mesh.numUVs() > 0
            assert len(mesh.getAssignedUVs()[1]) == len(mesh.getVertices()[1])
            assert not cmds.polyInfo(geo, nonManifoldEdges=True)
            assert not cmds.polyInfo(geo, laminaFaces=True)
            info["vertices"] += mesh.numVertices
            info["faces"] += mesh.numPolygons
        data["actors"][k] = info
        if kind == "model":
            continue
        a = performance.from_scene(k)
        if k == "C":
            fit = "XiaoC_Master_CTRL.bodyFit"
            assert cmds.getAttr(fit) == 0
            assert cmds.isConnected(fit, "XiaoC_BodyFit.weight[0]")
        joints = globs(prefix, "_JNT", "joint")
        solvers = globs(prefix, "_IKH", "ikHandle")
        skins = globs(prefix, "_SKIN", "skinCluster")
        poses = globs(prefix, "_MORPH", "blendShape")
        assert (len(joints), len(solvers), len(skins), len(poses)) == (29, 4, 21, 2)
        weights = sum(inspect_skin(skin) for skin in skins)
        assert weights > 0
        info.update(
            joints=29,
            controllers=len(a.ctrls),
            skinClusters=21,
            weightedEntries=weights,
            ikHandles=len(solvers),
            faceTargets=sum(cmds.getAttr(b + ".weight", size=True) for b in poses),
        )
        if kind == "rig":
            info["tests"] = performance.rig_gate(a)
        else:
            assert cmds.currentUnit(q=True, time=True) == "film"
            assert cmds.playbackOptions(q=True, maxTime=True) == 144
            assert cmds.keyframe(a.ctrls["Face"], q=True, keyframeCount=True) > 20
            cmds.currentTime(1)
            neutral = {
                t: studio.points(a.nodes[t])
                for t in ("Eyes", "Head", "Mouth", "Hand_L", "Boot_L")
            }
            distances = {}
            for frame in (5, 14, 34, 50, 70, 92, 105, 117, 131, 144):
                cmds.currentTime(frame)
                distances[frame] = round(
                    max(
                        float(np.max(np.abs(studio.points(a.nodes[t]) - v)))
                        for t, v in neutral.items()
                    ),
                    6,
                )
            assert max(distances.values()) > 0.1 and distances[144] < 0.0001
            info["performanceDisplacementCm"] = distances
            cmds.currentTime(1)
    return data


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("directory", type=Path)
    parser.add_argument("--check-only", action="store_true", help="Compare all twelve records without writing the receipt")
    args = parser.parse_args()
    root = args.directory.resolve()
    inventory = {}
    try:
        receipt = root / "verification.json"
        prior = json.loads(receipt.read_bytes()) if args.check_only else None
        for prefix, keys in [
            ("DccBuddy", "LXC"),
            ("XiaoL", "L"),
            ("XiaoX", "X"),
            ("XiaoC", "C"),
        ]:
            for kind in ("model", "rig", "performance"):
                name = f"{prefix}_{kind}.mb"
                if prior is not None:
                    actual = hashlib.sha256((root / "scenes" / name).read_bytes()).hexdigest()
                    assert actual == prior[name]["sha256"], name
                inventory[name] = record(root / "scenes" / name, kind, keys)
                print("PASS", name, flush=True)
        # Frame numbers are integer dictionary keys in memory and JSON strings on disk.
        document = json.dumps(inventory, indent=2) + "\n"
        if args.check_only:
            assert json.loads(document) == prior, "Readback differs from the reviewed receipt"
        else:
            receipt.write_text(document, encoding="utf8", newline="\n")
    finally:
        standalone.uninitialize()
