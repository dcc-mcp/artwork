"""Independent measurements on the saved Maya files, with no writes to scenes."""
import argparse
import hashlib
import json
import os
import sys
from pathlib import Path

sys.dont_write_bytecode = True
os.environ.setdefault("MAYA_SKIP_USERSETUP_PY", "1")
import numpy as np
from maya import standalone

ATTR = "XiaoC_Master_CTRL.bodyFit"
TAGS = ("Tunic", "Head", "Headphones", "Recorder", "Hand_R", "Hand_L",
        "Boot_R", "Boot_L", "Shin_R", "Shin_L", "Eyes", "Forelock")


def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def number(value):
    return round(float(value), 6)


def snapshot():
    return {tag: studio.points("XiaoC_" + tag + "_GEO") for tag in TAGS}


def delta(a, b):
    return number(np.linalg.norm(a - b, axis=1).max())


def ear_check(pts):
    # Use the topology of the generator to index sections, but read all
    # positions and arc directions from the reopened Maya mesh in centimetres.
    shape = groom.phones()
    lengths = [row.reshape(-1, 3).shape[0] for _, row in shape.sections]
    assert sum(lengths) == len(pts) and len(lengths) == 11
    pieces = np.split(pts, np.cumsum(lengths)[:-1])
    mids = []
    result = {}
    for side, i in (("R", 1), ("L", 6)):
        pad, cup, arc, upper, lower = pieces[i:i+5]
        line = arc.reshape(-1, 16, 3).mean(axis=1)
        ends = np.array([upper.mean(axis=0), lower.mean(axis=0)])
        opening = ends.mean(axis=0) - line[len(line)//2]
        opening /= np.linalg.norm(opening)
        # Cup local X is outward. The centres of the two rounded arc ends
        # must stay inside the outer face (half-width 6 cm).
        center = cup.mean(axis=0)
        sign = np.sign(center[0] - pts[:, 0].mean())
        outward = np.array([opening[2]*sign, 0, -opening[0]*sign])
        inset = 6 - (line-center) @ outward
        mids.append(line)
        result[side] = {
            "cupCenterCm": center.round(5).tolist(),
            "openingXYZ": opening.round(6).tolist(),
            "rimCenterInsetCm": [number(inset.min()), number(inset.max())],
            "capToRailEndCm": delta(ends, line[[0, -1]]),
        }
    axis = (pts[:,0].min() + pts[:,0].max()) / 2
    reflected = mids[0].copy()
    reflected[:,0] = 2*axis-reflected[:,0]
    result["mirrorMaxCm"] = delta(reflected, mids[1])
    result["symmetryPlaneXcm"] = number(axis)
    return result


def grip():
    # Signed closest-surface offsets are diagnostic, not a collision proof.
    palm = studio.mesh_fn("XiaoC_Hand_R_GEO")
    signed = []
    for p in studio.points("XiaoC_Recorder_GEO"):
        q = om.MPoint(*p)
        hit, normal, _ = palm.getClosestPointAndNormal(q, om.MSpace.kWorld)
        signed.append((q-hit)*normal)
    return dict(minSignedCm=number(min(signed)), nearestAbsCm=number(min(map(abs, signed))),
                insideSamples=int(np.sum(np.asarray(signed)<0)), sampledVertices=len(signed))


def check(file):
    original = sha(file)
    cmds.file(str(file), open=True, force=True, prompt=False, executeScriptNodes=False)
    cmds.currentTime(1)
    assert cmds.currentUnit(q=True, linear=True) == "cm" and cmds.upAxis(q=True, axis=True) == "y"
    assert cmds.getAttr(ATTR) == 0
    assert cmds.attributeQuery("bodyFit", node="XiaoC_Master_CTRL", minimum=True) == [0.0]
    assert cmds.attributeQuery("bodyFit", node="XiaoC_Master_CTRL", maximum=True) == [1.0]
    assert cmds.isConnected(ATTR, "XiaoC_BodyFit.weight[0]")
    ref = snapshot()
    chest = ref["Tunic"]
    band = (chest[:,1] >= 49) & (chest[:,1] <= 70)
    assert band.sum() > 100
    rows = []
    for fit in [0., .25, .5, .75, 1., 0.]:
        cmds.setAttr(ATTR, fit)
        live = snapshot()
        spans = np.ptp(live["Tunic"][band], axis=0)
        assert cmds.getAttr("XiaoC_BodyFit.weight[0]") == fit
        rows.append(dict(bodyFit=fit, bandSizeCm=spans.round(6).tolist(),
                         maxDisplacementCm={k: delta(ref[k], live[k]) for k in TAGS},
                         bootFloorCm=[number(live["Boot_"+s][:,1].min()) for s in ("R","L")]))
    receipt = dict(sha256=original, node=ATTR, sampledFrame=1, bandYcm=[49,70],
                   bandVertices=int(band.sum()), samples=rows, ears=ear_check(ref["Headphones"]),
                   recorder=grip())
    if "performance" in file.stem:
        samples = []
        for frame in (1,5,14,34,50,70,92,105,117,131,144):
            cmds.currentTime(frame)
            before = snapshot()
            cmds.setAttr(ATTR, 1.)
            after = snapshot()
            cmds.setAttr(ATTR, 0.)
            samples.append(dict(frame=frame, grip=grip(),
                                minBootYcm=[number(before["Boot_"+s][:,1].min()) for s in ("R","L")],
                                nonTunicMaxCm=max(delta(before[k], after[k]) for k in TAGS if k!="Tunic"),
                                tunicMaxCm=delta(before["Tunic"], after["Tunic"])))
        receipt["performance"]=samples
        cmds.currentTime(1)
    assert sha(file) == original
    return receipt


def validate(row):
    for sample in row["samples"]:
        f = sample["bodyFit"]
        xyz = np.array(sample["bandSizeCm"]) / row["samples"][0]["bandSizeCm"]
        assert np.allclose(xyz, [1-.15*f, 1, 1-.10*f], atol=.00002), xyz
        assert all(d < .0001 for k,d in sample["maxDisplacementCm"].items() if k!="Tunic" or not f)
    for s in ("R","L"):
        ear = row["ears"][s]
        assert ear["openingXYZ"][2] > .70
        assert ear["capToRailEndCm"] < .001
        assert min(ear["rimCenterInsetCm"]) > 0
    assert row["ears"]["mirrorMaxCm"] < .001
    assert all(s["nonTunicMaxCm"] < .0001 and s["tunicMaxCm"] > 1 for s in row.get("performance", []))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("project", type=Path)
    ap.add_argument("output", type=Path)
    args = ap.parse_args()
    standalone.initialize(name="python")
    try:
        from maya import cmds
        import maya.api.OpenMaya as om
        from dcc_buddy import groom, studio

        data = {}
        for who in ["XiaoC", "DccBuddy"]:
            for kind in ["rig", "performance"]:
                name = f"{who}_{kind}.mb"
                row = data[name] = check((args.project / "scenes" / name).resolve())
                print(name, row["ears"], row["recorder"], row["samples"][0], row["samples"][4], flush=True)
        for row in data.values():
            validate(row)
        args.output.write_text(json.dumps(data, indent=2) + "\n", encoding="utf8", newline="\n")
    finally:
        standalone.uninitialize()
