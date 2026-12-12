"""Small closed-surface builder. Dimensions are reference-sheet units (200 per metre)."""

import itertools
from math import copysign, cos, pi, radians, sin

import bmesh
import bpy
from mathutils import Euler, Matrix
from mathutils import Vector as V

SCALE = 0.005
TAU = 2 * pi


def linear(hexcode):
    values = (int(hexcode[i : i + 2], 16) / 255 for i in (1, 3, 5))
    return tuple(c / 12.92 if c < 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in values)


def materials(colors):
    for name, color in colors.items():
        mat = bpy.data.materials.new(name)
        mat.diffuse_color = (*linear(color), 1)
        mat.use_nodes = True
        shader = mat.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = mat.diffuse_color
        metal = name in ("brass", "gold", "silver")
        shader.inputs["Metallic"].default_value = 0.74 if metal else 0
        shader.inputs["Roughness"].default_value = (
            0.26 if metal or name in ("eye", "glint", "coral") else 0.62
        )
        if name == "glint":
            shader.inputs["Emission Color"].default_value = (1, 0.97, 0.94, 1)
            shader.inputs["Emission Strength"].default_value = 0.55


def sp(v, e):
    return copysign(abs(v) ** e, v)


def rotation(angles):
    return Euler(tuple(map(radians, angles))).to_matrix()


def samples(points, steps):
    """Interpolating Catmull-Rom spline including the width channel."""
    p = [V(v) for v in (points[:1] + points + points[-1:])]
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for j in range(steps):
            t = j / steps
            yield b + 0.5 * t * ((c - a) + t * ((2 * a - 5 * b + 4 * c - d) + t * (3 * b - 3 * c + d - a)))
    yield p[-2]


class Form:
    def __init__(self, name):
        self.name = name
        self.vertices, self.faces, self.mats = [], [], []
        self.matrix = Matrix.Identity(3)
        self.origin = V((0, 0, 0))

    def place(self, pos=(0, 0, 0), angles=(0, 0, 0)):
        self.origin, self.matrix = V(pos), rotation(angles)

    def add(self, mat, verts, faces):
        start = len(self.vertices)
        self.vertices.extend((self.origin + self.matrix @ V(v)) * SCALE for v in verts)
        self.faces.extend(tuple(i + start for i in f) for f in faces)
        self.mats.extend([mat] * len(faces))

    def rings(self, mat, rows):
        n = len(rows[0])
        last = (len(rows) - 1) * n
        faces = [tuple(reversed(range(n))), tuple(range(last, last + n))]
        for j in range(0, last, n):
            for i in range(n):
                a, b = j + i, j + (i + 1) % n
                faces.append((a, b, b + n, a + n))
        self.add(mat, [v for row in rows for v in row], faces)

    def loft(self, mat, profile, pos=(0, 0, 0), exponent=1, n=40, angles=(0, 0, 0)):
        rot = rotation(angles)
        ring = [(sp(cos(i * TAU / n), exponent), sp(sin(i * TAU / n), exponent)) for i in range(n)]
        self.rings(mat, [[V(pos) + rot @ V((x * rx, y * ry, z)) for x, y in ring] for z, rx, ry in profile])

    def oval(self, mat, pos, size, angles=(0, 0, 0), e=1, n=24):
        rx, ry, rz = size
        h = n // 2
        profile = []
        for j in range(h + 1):
            a = (j / h - 0.5) * (pi - 0.05)
            profile.append((sp(sin(a), e) * rz, rx * cos(a) ** e, ry * cos(a) ** e))
        self.loft(mat, profile, pos, e, n, angles)

    def box(self, mat, pos, size, bevel=1, angles=(0, 0, 0)):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            v.co = [a * b for a, b in zip(v.co, size)]
        if bevel:
            bmesh.ops.bevel(
                bm,
                geom=list(bm.edges),
                offset=min(bevel, min(size) * 0.49),
                segments=3,
                affect="EDGES",
                profile=0.5,
            )
        bm.verts.index_update()
        rot = rotation(angles)
        self.add(
            mat,
            [V(pos) + rot @ v.co for v in bm.verts],
            [tuple(v.index for v in f.verts) for f in bm.faces],
        )
        bm.free()

    def sweep(self, mat, points, depth=1, steps=4, n=14, axis=(0, -1, 0)):
        path = list(samples(points, steps))
        rows = []
        normal = V(axis)
        for i, p in enumerate(path):
            tangent = (path[min(i + 1, len(path) - 1)].xyz - path[max(0, i - 1)].xyz).normalized()
            u = normal.cross(tangent)
            if u.length < 0.001:
                u = tangent.orthogonal()
            u.normalize()
            normal = tangent.cross(u).normalized()
            rows.append(
                [
                    p.xyz + max(0.08, p.w) * (u * cos(a * TAU / n) + normal * (depth * sin(a * TAU / n)))
                    for a in range(n)
                ]
            )
        self.rings(mat, rows)

    def line(self, mat, pts, radius, n=8, steps=3):
        self.sweep(mat, [(*p, radius) for p in pts], n=n, steps=steps)

    def stitch(self, pts, r=0.5, mat="thread"):
        for a, b in itertools.pairwise(pts):
            self.line(mat, [a, V(a).lerp(V(b), 0.65)], r, n=6, steps=1)

    def finish(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        names = list(dict.fromkeys(self.mats))
        for name in names:
            mesh.materials.append(bpy.data.materials[name])
        for face, mat in zip(mesh.polygons, self.mats):
            face.material_index = names.index(mat)
            face.use_smooth = True
        assert not mesh.validate(), self.name
        bm = bmesh.new()
        bm.from_mesh(mesh)
        assert all(e.is_manifold and e.is_contiguous for e in bm.edges), self.name
        assert all(f.calc_area() > 1e-14 for f in bm.faces), self.name
        assert bm.calc_volume(signed=True) > 0, self.name
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        return obj
