"""Stable geometry display of the evaluated deform skeleton.

Viewport 2.0 can connect unrelated joint lines on a camera move. Use the
actual transforms and hierarchy of the JNT nodes, with geometric glyphs in a
temporary group. Never export these glyphs to the production rig.
"""

from math import sqrt
from maya import cmds


def xyz(node):
    return cmds.xform(node, q=True, ws=True, t=True)


def show():
    names = sorted(cmds.ls("Xiao?_*_JNT", type="joint"))
    if len(names) != 87:
        raise RuntimeError("Expected 87 deformation joints")
    if cmds.objExists("BoneReviewOnly"):
        raise RuntimeError("Clean inspection scene required")
    group = cmds.createNode("transform", name="BoneReviewOnly")
    links = []
    parts = {"ice": [], "gold": [], "coral": []}
    for child in names:
        (parent,) = cmds.listRelatives(child, parent=True)
        tip = xyz(child)
        radius = 2.15 if "HeadEnd" in child or "Root" in child else 1.73
        ball = cmds.polySphere(r=radius, sx=16, sy=10, constructionHistory=False)[0]
        cmds.xform(ball, ws=True, t=tip)
        color = "gold" if "_L_JNT" in child else "coral" if "_R_JNT" in child else "ice"
        parts[color].append(ball)
        if parent not in names:
            continue
        root = xyz(parent)
        vec = [a - b for a, b in zip(tip, root)]
        length = sqrt(sum(v * v for v in vec))
        if length < 0.001:
            raise ValueError(child)
        shaft = cmds.polyCone(
            radius=min(2.15, length * 0.16),
            height=length,
            subdivisionsX=6,
            subdivisionsY=1,
            constructionHistory=False,
        )[0]
        rot = cmds.angleBetween(euler=True, vector1=(0, 1, 0), vector2=vec)
        cmds.xform(
            shaft, ws=True, t=[(a + b) / 2 for a, b in zip(tip, root)], rotation=rot
        )
        parts["ice"].append(shaft)
        links.append([parent, child, root, tip])
    if len(links) != 84:
        raise ValueError(len(links))
    for color, items in parts.items():
        cmds.sets(items, edit=True, forceElement="Buddy_" + color + "_SG")
        cmds.parent(items, group)
    for asset in ("XiaoL_ASSET", "XiaoX_ASSET", "XiaoC_ASSET"):
        cmds.hide(asset)
    cmds.select(clear=True)
    return group, links


def restore(group):
    for asset in ("XiaoL_ASSET", "XiaoX_ASSET", "XiaoC_ASSET"):
        cmds.showHidden(asset)
    cmds.delete(group)
    cmds.select(clear=True)
