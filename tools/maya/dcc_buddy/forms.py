"""Parametric shapes in authoring coordinates: X right, -Y forward, Z high.
Each drawing unit is half a Maya centimetre. All shells have a strip and two caps.
"""

from collections import defaultdict
from itertools import pairwise
from math import cos, sin, pi
import numpy as np

TAU = 2 * pi
SCALE = 0.5


def maya_point(v):
    return (SCALE * float(v[0]), SCALE * float(v[2]), -SCALE * float(v[1]))


def rotate(degrees):
    x, y, z = np.radians(degrees)
    cx, cy, cz = cos(x), cos(y), cos(z)
    sx, sy, sz = sin(x), sin(y), sin(z)
    return np.array(
        [
            [cy * cz, sx * sy * cz - cx * sz, cx * sy * cz + sx * sz],
            [cy * sz, sx * sy * sz + cx * cz, cx * sy * sz - sx * cz],
            [-sy, sx * cy, cx * cy],
        ]
    )


def powers(x, e):
    return np.sign(x) * np.abs(x) ** e


def curve(points, steps):
    p = np.array([points[0], *points, points[-1]], dtype=float)
    t = np.arange(steps)[:, None] / steps
    pieces = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        pieces.append(
            b
            + 0.5
            * t
            * (
                (c - a)
                + t * ((2 * a - 5 * b + 4 * c - d) + t * (3 * b - 3 * c + d - a))
            )
        )
    return np.vstack([*pieces, p[-2]])


def normal(v):
    n = np.linalg.norm(v)
    if n < 1e-8:
        raise ValueError("Zero-length drawing vector")
    return v / n


class Form:
    """A compact polygon part with multiple material zones, ready for skinning."""

    def __init__(self, label):
        self.label = label
        self.sections = []
        self.place()

    def place(self, pos=(0, 0, 0), angles=(0, 0, 0)):
        self.origin, self.basis = np.array(pos), rotate(angles)

    def rings(self, mat, rows):
        points = np.asarray(rows).dot(self.basis.T) + self.origin
        self.sections.append((mat, points))

    def loft(self, mat, profile, pos=(0, 0, 0), exponent=1, n=32, angles=(0, 0, 0)):
        theta = np.arange(n) * TAU / n
        x, y = powers(np.cos(theta), exponent), powers(np.sin(theta), exponent)
        rings = np.array(
            [np.c_[x * rx, y * ry, np.full(n, z)] for z, rx, ry in profile]
        )
        self.rings(mat, rings.dot(rotate(angles).T) + np.array(pos))

    def oval(self, mat, pos, radii, angles=(0, 0, 0), e=1, n=24):
        rx, ry, rz = radii
        a = np.linspace(-pi / 2 + 0.036, pi / 2 - 0.036, n // 2 + 1)
        r = np.cos(a) ** e
        self.loft(
            mat, zip(rz * powers(np.sin(a), e), rx * r, ry * r), pos, e, n, angles
        )

    def box(self, mat, pos, size, bevel=1, angles=(0, 0, 0)):
        # Rounded rectangle swept vertically, with quarter-circle fillets at both lips.
        w, d, h = np.array(size) * 0.5
        b = max(0.01, min(bevel, w * 0.95, d * 0.95, h * 0.95))
        points = []
        for sx, sy, start in ((1, 1, 0), (-1, 1, 0.5), (-1, -1, 1), (1, -1, 1.5)):
            for a in np.linspace(start * pi, (start + 0.5) * pi, 4):
                points.append(((w - b) * sx, (d - b) * sy, cos(a), sin(a)))
        rings = []
        for s in (-1, 1):
            for a in np.linspace(-1.49, 0, 4) if s < 0 else np.linspace(0, 1.49, 4):
                z = s * (h - b) + b * sin(a)
                rings.append(
                    [
                        (x + b * cos(a) * u, y + b * cos(a) * v, z)
                        for x, y, u, v in points
                    ]
                )
        self.rings(mat, np.array(rings).dot(rotate(angles).T) + np.array(pos))

    def sweep(self, mat, pts, depth=1, steps=4, n=14, axis=(0, -1, 0)):
        rows = []
        c = curve(pts, steps)
        t = np.arange(n) * TAU / n
        a, b = np.cos(t)[:, None], np.sin(t)[:, None]
        guide = np.array(axis, dtype=float)
        for p, tangent in zip(c, np.gradient(c[:, :3], axis=0)):
            tangent = normal(tangent)
            if abs(guide @ tangent) > 0.999:
                guide = np.eye(3)[np.argmin(np.abs(tangent))]
            u = normal(np.cross(guide, tangent))
            guide = np.cross(tangent, u)
            rows.append(p[:3] + max(0.10, p[3]) * (a * u + b * depth * guide))
        self.rings(mat, rows)

    def line(self, mat, pts, radius, n=8, steps=3, axis=(0, -1, 0)):
        self.sweep(mat, [(*q, radius) for q in pts], 1, steps, n, axis)

    def stitch(self, pts, r=0.5, mat="thread"):
        for a, b in pairwise(np.asarray(pts)):
            self.line(mat, [a, 0.35 * a + 0.65 * b], r, n=6, steps=1)

    def project(self, start, depth_fn):
        for _, v in self.sections[start:]:
            v[:, :, 1] += depth_fn(v[:, :, 0], v[:, :, 2])

    @property
    def points(self):
        # Positive determinant change of axes from design to Maya.
        v = np.vstack([p.reshape(-1, 3) for _, p in self.sections])
        return v[:, [0, 2, 1]] * np.array([SCALE, SCALE, -SCALE])

    def topology(self):
        faces, uvs, uvfaces = [], [], []
        ranges = defaultdict(list)
        cols = int(np.ceil(np.sqrt(len(self.sections))))
        offset = 0
        for index, (material, section) in enumerate(self.sections):
            start = len(faces)
            m, n, _ = section.shape
            last = offset + (m - 1) * n
            x0, y0 = index % cols, index // cols
            for row, rev in [(offset, True), (last, False)]:
                verts = list(range(row, row + n))
                ids = list(range(len(uvs), len(uvs) + n))
                uvx = x0 + (0.23 if rev else 0.77)
                uvs.extend(
                    [
                        (
                            (uvx + 0.115 * cos(t * TAU / n)) / cols,
                            (y0 + 0.155 + 0.115 * sin(t * TAU / n)) / cols,
                        )
                        for t in range(n)
                    ]
                )
                faces.append(verts[::-1] if rev else verts)
                uvfaces.append(ids[::-1] if rev else ids)
            k = len(uvs)
            for j in range(m):
                for i in range(n + 1):
                    uvs.append(
                        (
                            (x0 + 0.03 + 0.94 * i / n) / cols,
                            (y0 + 0.31 + 0.66 * j / (m - 1)) / cols,
                        )
                    )
            for j in range(m - 1):
                for i in range(n):
                    a = offset + j * n + i
                    b = offset + j * n + (i + 1) % n
                    u = k + j * (n + 1) + i
                    faces.append((a, b, b + n, a + n))
                    uvfaces.append((u, u + 1, u + n + 2, u + n + 1))
            end = len(faces) - 1
            if ranges[material] and ranges[material][-1][1] == start - 1:
                ranges[material][-1][1] = end
            else:
                ranges[material].append([start, end])
            offset += m * n
        return faces, uvs, uvfaces, ranges

    def mesh(self, prefix, parent, material_sets):
        from maya import cmds
        import maya.api.OpenMaya as om

        name = prefix + "_" + self.label + "_GEO"
        if cmds.objExists(name):
            raise RuntimeError("An existing part would be shadowed: " + name)
        transform = cmds.createNode(
            "transform", name=name, parent=parent, skipSelect=True
        )
        sel = om.MSelectionList()
        sel.add(transform)
        mesh = om.MFnMesh()
        faces, uvs, uvfaces, ranges = self.topology()
        points = om.MPointArray(self.points.tolist())
        counts = [len(f) for f in faces]
        mesh.create(
            points, counts, [i for f in faces for i in f], parent=sel.getDependNode(0)
        )
        mesh.setName(name + "Shape")
        mesh.setUVs(*zip(*uvs))
        mesh.assignUVs(counts, [i for f in uvfaces for i in f])
        mesh.setEdgeSmoothings(list(range(mesh.numEdges)), [True] * mesh.numEdges)
        mesh.cleanupEdgeSmoothing()
        mesh.updateSurface()
        for mat, blocks in ranges.items():
            members = (
                [name + ".f[%d:%d]" % (a, b) for a, b in blocks]
                if len(ranges) > 1
                else [name]
            )
            cmds.sets(members, e=True, forceElement=material_sets[mat])
        return name
