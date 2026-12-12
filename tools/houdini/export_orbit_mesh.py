"""Export frozen rest-pose geometry for the 360-degree turntable evidence.

The CPU turntable renderer rotates these meshes around Y itself, so only one frozen frame
is needed per state. ``before`` is the authoritative shared Voxy Classic model as delivered
to Houdini (thin crown, no cape); ``after`` is the baked production scene at rest frame 1.
Output binary format: uint32 triangle count, then per triangle 9 float32 xyz + 9 float32 rgb.
"""
import hou
import os
import struct

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HOUDINI_DIR = os.path.join(ROOT, "studio", "production", "houdini")
MODEL = os.path.join(HOUDINI_DIR, "models", "voxy_classic_model.bgeo.sc").replace("\\", "/")
CACHE = os.path.join(HOUDINI_DIR, "scenes", "cache", "voxy_hero.$F4.bgeo.sc").replace("\\", "/")
OUT_DIR = os.path.join(os.path.dirname(__file__), ".work", "mesh")


def PALETTE_BY_NAME(name):
    if "C_body_geo" in name:
        return (0.11, 0.80, 0.88)
    if "C_crown_geo" in name:
        return (0.99, 0.82, 0.16)
    if "paw_geo" in name:
        return (0.95, 0.97, 0.99)
    if "foot_geo" in name:
        return (0.13, 0.78, 0.88)
    if "eyeSclera" in name:
        return (0.98, 0.99, 1.00)
    if "pupil" in name:
        return (0.08, 0.12, 0.22)
    if "catchlight" in name:
        return (1.00, 1.00, 1.00)
    if "blush" in name:
        return (0.99, 0.55, 0.50)
    if "C_mouth_geo" in name:
        return (0.07, 0.11, 0.20)
    return (0.14, 0.78, 0.94)


def dump(node, name):
    g = node.geometry()
    if g is None:
        raise RuntimeError("No geometry for " + name)
    pts = {p.number(): tuple(p.position()) for p in g.points()}
    out = []
    for prim in g.prims():
        vs = list(prim.vertices())
        if len(vs) < 3:
            continue
        ids = [v.point().number() for v in vs]
        try:
            col = vs[0].point().attribValue("Cd") or None
        except Exception:
            col = None
        if col is None:
            prim_name = ""
            try:
                prim_name = prim.attribValue("name") or ""
            except Exception:
                pass
            col = PALETTE_BY_NAME(prim_name)
        for k in range(1, len(ids) - 1):
            for idx in (ids[0], ids[k], ids[k + 1]):
                out.extend(pts[idx])
                out.extend(col)
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, name + ".mesh")
    with open(path, "wb") as f:
        f.write((len(out) // 18).to_bytes(4, "little"))
        f.write(struct.pack("<%df" % len(out), *out))
    print("MESH", name, len(out) // 18)


hou.hipFile.clear(suppress_save_prompt=True)
obj = hou.node("/obj")
geo = obj.createNode("geo", "review")

before = geo.createNode("file", "before_model")
before.parm("file").set(MODEL)
after = geo.createNode("file", "after_cache")
after.parm("file").set(CACHE)
after.setDisplayFlag(True)

hou.setFrame(1)
dump(before, "before")
dump(after, "after")
