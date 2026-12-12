"""Maya production stages, suitable for the desktop script editor or mayapy."""

from dataclasses import dataclass, field
from pathlib import Path
from maya import cmds
import maya.api.OpenMaya as om
import numpy as np

from . import groom, portrait, wardrobe, palette
from .forms import SCALE, maya_point


def mesh_fn(node):
    sel = om.MSelectionList()
    sel.add(node)
    p = sel.getDagPath(0)
    p.extendToShape()
    return om.MFnMesh(p)


def points(node):
    return np.array(mesh_fn(node).getPoints(om.MSpace.kWorld))[:, :3]


def empty_project():
    if cmds.file(q=True, modified=True) or cmds.file(q=True, sceneName=True):
        raise RuntimeError("Use a new, empty Maya scene")
    foreign = set(cmds.ls(assemblies=True)) - {"top", "side", "front", "persp"}
    if foreign:
        raise RuntimeError("Existing transforms in scene")
    if (
        cmds.upAxis(q=True, axis=True) != "y"
        or cmds.currentUnit(q=True, linear=True) != "cm"
    ):
        raise RuntimeError("The studio uses centimetres and Y up")


@dataclass
class Actor:
    key: str
    pos: float
    sets: dict
    nodes: dict = field(default_factory=dict)
    joints: dict = field(default_factory=dict)
    shapes: dict = field(default_factory=dict)
    skins: dict = field(default_factory=dict)
    ctrls: dict = field(default_factory=dict)
    gates: dict = field(default_factory=dict)

    def name(self, token):
        return "Xiao" + self.key + "_" + token

    def __post_init__(self):
        if self.key not in ("L", "X", "C"):
            raise ValueError(self.key)
        self.root = cmds.createNode(
            "transform", name=self.name("ASSET"), skipSelect=True
        )
        self.geo = cmds.createNode(
            "transform", name=self.name("Geometry"), parent=self.root, skipSelect=True
        )

    def build(self, part):
        # Objects are created directly in the final neutral world coordinates.
        for _, pts in part.sections:
            pts[:, :, 0] += self.pos / SCALE
        geo = part.mesh("Xiao" + self.key, self.geo, self.sets)
        self.nodes[part.label] = geo
        return geo

    def position(self, design_xyz):
        x, y, z = maya_point(design_xyz)
        return x + self.pos, y, z

    def draw(self, step):
        k = self.key
        if step == "head":
            parts = [portrait.head(k)]
        elif step == "face":
            parts = [
                portrait.eyes(k),
                portrait.freckles(k),
                portrait.mouth(k),
                portrait.reaction(k),
            ]
        elif step == "cap":
            parts = [groom.base(k)]
        elif step == "nape":
            parts = [groom.nape(k)]
        elif step == "fringe":
            parts = [groom.fringe(k)]
        elif step == "insignia":
            parts = [groom.accessory(k)]
        elif step == "coat":
            parts = [wardrobe.upper_body(k)]
        elif step == "legs":
            parts = [p for s in (-1, 1) for p in wardrobe.leg_parts(s, k)]
        elif step == "arms":
            parts = [p for s in (-1, 1) for p in wardrobe.sleeve(s, k)]
        elif step == "prop":
            parts = [wardrobe.prop(k)]
        else:
            raise KeyError(step)
        result = [self.build(p) for p in parts]
        if step == "face":
            cmds.setAttr(self.nodes["Sweat"] + ".visibility", 0)
        return result

    def model_gate(self):
        assert not cmds.listRelatives(self.root, ad=True, type="joint")
        assert len(self.nodes) == 21, sorted(self.nodes)
        assert abs(cmds.exactWorldBoundingBox(self.geo)[1]) < 0.0001
        total = [0, 0]
        for tag, node in self.nodes.items():
            assert not cmds.listConnections(node + ".translate", s=True, d=False)
            assert cmds.getAttr(node + ".translate")[0] == (0, 0, 0)
            assert cmds.getAttr(node + ".rotate")[0] == (0, 0, 0)
            assert cmds.getAttr(node + ".scale")[0] == (1, 1, 1)
            mesh = mesh_fn(node)
            assert (
                mesh.numUVs() > 0 and mesh.numVertices > 0 and mesh.numPolygons > 0
            ), tag
            assert not cmds.polyInfo(node, nonManifoldEdges=True)
            assert not cmds.polyInfo(node, nonManifoldVertices=True)
            assert not cmds.polyInfo(node, laminaFaces=True)
            total[0] += mesh.numVertices
            total[1] += mesh.numPolygons
        self.gates["model"] = {
            "parts": len(self.nodes),
            "vertices": total[0],
            "polygons": total[1],
        }
        return self.gates["model"]


STAGES = (
    "head",
    "face",
    "cap",
    "nape",
    "fringe",
    "insignia",
    "coat",
    "legs",
    "arms",
    "prop",
)


def start(cast="LXC"):
    empty_project()
    if not cast or len(set(cast)) != len(cast):
        raise ValueError(cast)
    shaders = palette.make_shaders()
    actors = {
        k: Actor(k, 144 * (i - (len(cast) - 1) / 2), shaders)
        for i, k in enumerate(cast)
    }
    cmds.currentUnit(time="film")
    cmds.playbackOptions(
        minTime=1, maxTime=144, animationStartTime=1, animationEndTime=144
    )
    return actors


def save(path, ascii=False):
    path = Path(path)
    if path.exists():
        raise FileExistsError(str(path))
    path.parent.mkdir(exist_ok=True, parents=True)
    cmds.select(clear=True)
    cmds.file(rename=path.as_posix())
    cmds.file(save=True, type="mayaAscii" if ascii else "mayaBinary", options="v=0;")
    assert path.is_file()
    return path.stat().st_size
