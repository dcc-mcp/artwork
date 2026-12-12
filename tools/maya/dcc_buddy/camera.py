"""Authored Maya cameras and studio lights. No screen grabbing or UI simulation."""

from math import sin, cos, radians
from pathlib import Path
import maya.cmds as cmds


def frame(
    cam="persp", target=(0, 106, 0), width=520, orbit=0, elevation=6, perspective=False
):
    """Orthographic width in scene centimetres. Zero degrees looks down -Z."""
    a = radians(orbit)
    b = radians(elevation)
    radius = width * 1.8
    position = [
        c + radius * d
        for c, d in zip(target, (cos(b) * sin(a), sin(b), cos(b) * cos(a)))
    ]
    cmds.xform(cam, ws=True, translation=position, rotation=(-elevation, orbit, 0))
    shape = cmds.listRelatives(cam, s=True, fullPath=True)[0]
    for attr, value in {
        "nearClipPlane": 1,
        "farClipPlane": 12000,
        "centerOfInterest": radius,
        "orthographic": not perspective,
        "orthographicWidth": width,
        "focalLength": 64,
        "horizontalFilmAperture": 1.41732,
    }.items():
        cmds.setAttr(shape + "." + attr, value)
    return cam


def lights():
    parent = cmds.group(empty=True, name="Studio_Lighting")
    for name, color, value, angles in [
        ("Key", (1, 0.91, 0.80), 1.06, (-35, -36, 0)),
        ("Fill", (0.80, 0.89, 1), 0.50, (-14, 40, 0)),
        ("Rim", (1, 0.90, 0.77), 0.87, (-54, 158, 0)),
    ]:
        light = cmds.directionalLight(name="Buddy_" + name, intensity=value, rgb=color)
        tr = cmds.listRelatives(light, parent=True)[0]
        cmds.rotate(*angles, tr)
        cmds.parent(tr, parent)
    return parent


def photo(path, cam="persp", size=(1280, 720)):
    """Render a scene through Maya Hardware 2.0, independent of window occlusion."""
    dest = Path(path)
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists():
        raise FileExistsError(dest)
    fmt = cmds.getAttr("defaultRenderGlobals.imageFormat")
    cmds.setAttr("defaultRenderGlobals.imageFormat", 32)
    cmds.setAttr("defaultRenderGlobals.imageFilePrefix", dest.stem, type="string")
    try:
        result = cmds.ogsRender(
            camera=cam, width=size[0], height=size[1], currentFrame=True
        )
        if not result:
            raise RuntimeError("Maya did not return an output image")
        src = Path(result)
        if not src.exists():
            raise FileNotFoundError(result)
        if src.resolve() != dest.resolve():
            import shutil

            shutil.copyfile(src, dest)
    finally:
        cmds.setAttr("defaultRenderGlobals.imageFormat", fmt)
        cmds.setAttr("defaultRenderGlobals.imageFilePrefix", "", type="string")
    return dest.stat().st_size
