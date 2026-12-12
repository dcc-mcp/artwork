"""Measure actual 144-frame triangle contacts in the Maya performance bake."""
import hashlib
import json
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

src, out = map(Path, sys.argv[sys.argv.index("--")+1:])
meta = json.loads((src/"scene.json").read_text(encoding="utf8"))
mesh = np.load(src/"mesh.npz")
xyz = np.load(src/"moving.npy", mmap_mode="r")
visibility = np.load(src/"visible.npy")
assert len(xyz) == meta["length"] == 144 and meta["source"] == "DccBuddy_performance.mb"


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def part(label):
    index, row = next((i, v) for i,v in enumerate(meta["meshes"]) if v["object"] == "XiaoC_" + label + "_GEO")
    data = xyz[:, row["start"]:row["start"]+row["count"]] * 100
    faces = [x.tolist() for x in np.split(mesh[f"connects{index}"], np.cumsum(mesh[f"counts{index}"])[:-1])]
    return data, faces, visibility[:, index]


parts = {n:part(n) for n in ["Hand_R","Hand_L","Recorder","Head","Boot_L","Boot_R","Tunic","Shin_L","Shin_R"]}
def headphones():
    # These contiguous rings are generator sections, not separate Maya nodes.
    # Every face must stay inside its own section. Use evaluated points in cm.
    points, faces, _ = part("Headphones")
    sizes = [1044] + [684, 840, 1296, 144, 144] * 2
    assert points.shape[1] == sum(sizes)
    ends = np.cumsum(sizes)
    indices = [[] for _ in sizes]
    for face in faces:
        ix = int(np.searchsorted(ends, min(face), side="right"))
        assert max(face) < ends[ix]
        indices[ix].append(face)
    meshes = [BVHTree.FromPolygons(points[0].tolist(), f) for f in indices]
    result = {}
    for ear, i in (("R", 1), ("L", 6)):
        pad, outer, arc, upper, lower = meshes[i:i+5]
        result[ear] = {
            "cupPad": len(outer.overlap(pad)),
            "bandPad": len(meshes[0].overlap(pad)),
            "arcCup": len(arc.overlap(outer)),
            "upperCup": len(upper.overlap(outer)),
            "lowerCup": len(lower.overlap(outer)),
        }
    print("Headphones", result, flush=True)
    return result


ear_interfaces = headphones()
samples = []
for i in range(144):
    trees = {k:BVHTree.FromPolygons(points[i].tolist(),faces) for k,(points,faces,_) in parts.items()}
    def pairs(a,b):
        return len(trees[a].overlap(trees[b]))
    samples.append(dict(frame=i+1, grip=pairs("Recorder","Hand_R"), otherHand=pairs("Recorder","Hand_L"),
                        head=pairs("Recorder","Head"), torso=pairs("Recorder","Tunic"),
                        leftAnkle=pairs("Boot_L","Shin_L"), rightAnkle=pairs("Boot_R","Shin_R"),
                        solesCm=[round(float(parts[k][0][i,:,2].min()),5) for k in ["Boot_L","Boot_R"]],
                        recorderVisible=bool(parts["Recorder"][2][i])))
    if i % 24 == 0:
        print("Frame",i+1,samples[-1],flush=True)
summary = {k:[min(s[k] for s in samples),max(s[k] for s in samples)] for k in
           ["grip","otherHand","head","torso","leftAnkle","rightAnkle"]}
report=dict(source=meta["source"], sourceSha256=meta["sha256"], blender=bpy.app.version_string,
            units="cm",pose="performance, bodyFit=0",method="Evaluated Maya world meshes, BVH intersecting face pairs",
            bake={f:digest(src/f) for f in ["scene.json","moving.npy","visible.npy","mesh.npz"]},
            earInterfaces=ear_interfaces,ranges=summary,samples=samples)
out.write_text(json.dumps(report,indent=2)+"\n",encoding="utf8")
print("Contact ranges",summary)
print("Sole max",max((max(s["solesCm"]),s["frame"]) for s in samples))
