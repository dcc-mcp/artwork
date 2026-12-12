"""Sample the evaluated DCC Buddy performance for the offline film renderer.

Run in a dedicated mayapy process. The original scene remains read-only.
"""

import argparse
import hashlib
import json
import os
from pathlib import Path
import sys

import numpy as np

sys.dont_write_bytecode = True
os.environ.setdefault("MAYA_SKIP_USERSETUP_PY", "1")
from maya import standalone


def extract(source, dest):
    import maya.api.OpenMaya as om
    from maya import cmds
    from dcc_buddy.palette import PALETTE

    cmds.file(str(source), open=True, prompt=False)
    assert cmds.currentUnit(q=True, time=True) == "film"
    assert int(cmds.playbackOptions(q=True, max=True)) == 144
    cmds.currentTime(1)
    objects = sorted(cmds.ls("Xiao?_*_GEO", type="transform"))
    assert len(objects) == 63
    record = {
        "source": source.name,
        "sha256": hashlib.sha256(source.read_bytes()).hexdigest(),
        "palette": PALETTE,
        "meshes": [],
        "fps": 24,
        "length": 144,
        "coordinates": "Blender metres, +Z up, -Y front",
    }
    arrays = {}
    fns = []
    offset = 0
    for idx, item in enumerate(objects):
        (shape,) = cmds.listRelatives(
            item, shapes=True, noIntermediate=True, fullPath=True
        )
        selection = om.MSelectionList()
        selection.add(shape)
        path = selection.getDagPath(0)
        fn = om.MFnMesh(path)
        shaders, indices = fn.getConnectedShaders(path.instanceNumber())
        tags = [
            om.MFnDependencyNode(n).name().removeprefix("Buddy_").removesuffix("_SG")
            for n in shaders
        ]
        assert all(t in PALETTE for t in tags), (item, tags)
        counts, connects = fn.getVertices()
        assert len(indices) == len(counts) and min(indices) >= 0
        arrays[f"counts{idx}"] = np.array(counts, dtype=np.int32)
        arrays[f"connects{idx}"] = np.array(connects, dtype=np.int32)
        arrays[f"materials{idx}"] = np.array(indices, dtype=np.int32)
        record["meshes"].append(
            {
                "object": item,
                "materials": tags,
                "start": offset,
                "count": fn.numVertices,
            }
        )
        fns.append(fn)
        offset += fn.numVertices
    np.savez(dest / "mesh.npz", **arrays)
    points = np.lib.format.open_memmap(
        dest / "moving.npy", mode="w+", dtype=np.float32, shape=(144, offset, 3)
    )
    visible = np.empty((144, len(fns)), dtype=np.bool_)
    for frame in range(144):
        cmds.currentTime(frame + 1)
        for idx, (fn, row) in enumerate(zip(fns, record["meshes"])):
            pts = np.array(fn.getPoints(om.MSpace.kWorld))[:, :3]
            assert pts.shape == (row["count"], 3) and np.isfinite(pts).all()
            points[frame, row["start"] : row["start"] + row["count"]] = pts[
                :, [0, 2, 1]
            ] * [0.01, -0.01, 0.01]
            visible[frame, idx] = cmds.getAttr(row["object"] + ".visibility")
        if frame % 24 == 0:
            print("BAKED", frame + 1, offset, flush=True)
    points.flush()
    np.save(dest / "visible.npy", visible)
    for prefix in ("XiaoL", "XiaoX", "XiaoC"):
        (row,) = [r for r in record["meshes"] if r["object"] == prefix + "_Eyes_GEO"]
        v = points[:, row["start"] : row["start"] + row["count"]]
        assert np.max(np.abs(v - v[0])) > 0.05
    (dest / "scene.json").write_text(
        json.dumps(record, indent=2) + "\n", encoding="utf-8", newline="\n"
    )


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("scene", type=Path)
    p.add_argument("output", type=Path)
    args = p.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    standalone.initialize(name="python")
    try:
        extract(args.scene.resolve(), args.output.resolve())
    finally:
        standalone.uninitialize()
