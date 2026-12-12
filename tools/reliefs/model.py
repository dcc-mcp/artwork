"""R2 medallion tooling. Metric XY above a single plane, no stacked or floating shells."""
from dataclasses import dataclass
from math import comb
import re
import xml.etree.ElementTree as ET

import manifold3d as md
import numpy as np
import trimesh
from scipy.spatial import Delaunay, cKDTree


FIELD, BASE, SECTORS = 26.4, 3.0, 320
# Optical compensation: widen the tapering drop and diamond, protect the page and flame tips.
SCALE = dict(model=.393, rig=.402, skin=.408, anim=.423, param=.378, lookdev=.390, code=.376)
EYE_DEPTH = 1.02


def norm(v):
    return np.linalg.norm(v, axis=-1)


def path_points(d):
    """Read only the absolute, closed Bézier dialect of the R2 masters."""
    tokens = re.findall(r'[a-zA-Z]|-?(?:\d*\.)?\d+', d)
    if tokens[0] != 'M' or tokens[-1] != 'Z' or tokens.count('M') != 1:
        raise ValueError('Expected a single closed R2 profile')
    p = np.array(tokens[1:3], float)
    i, path = 3, [p[None, :]]
    while i < len(tokens):
        cmd = tokens[i]
        i += 1
        if cmd == 'Z':
            end = path[0]
        elif cmd in ('H', 'V'):
            end = p.copy()
            end[int(cmd == 'V')] = float(tokens[i])
            end = end[None, :]
            i += 1
        else:
            count = {'L': 2, 'Q': 4, 'C': 6}[cmd]
            end = np.array(tokens[i:i+count], float).reshape(-1, 2)
            i += count
        controls = np.vstack((p, end))
        length = norm(np.diff(controls, axis=0)).sum()
        if length:
            # Sample curves and straight segments to bound the nearest-point query.
            n = len(end)
            t = np.linspace(0, 1, int(np.ceil(length/.14))+1)[1:, None]
            path.append(sum(comb(n,j)*(1-t)**(n-j)*t**j*q for j,q in enumerate(controls)))
        p = end[-1]
    return np.vstack(path)[:-1]


@dataclass(frozen=True)
class Master:
    outer: np.ndarray
    near: np.ndarray
    centers: np.ndarray
    radii: np.ndarray
    scale: float


def read_master(file):
    svg = ET.parse(file).getroot()
    if svg.get('viewBox') != '0 0 128 128':
        raise ValueError('R2 artwork must use the original 128-unit viewport')
    scale = SCALE[file.parent.name]
    groups = {g.attrib['data-part']: g for g in svg if 'data-part' in g.attrib}
    if set(groups) != {'tab.L', 'body', 'face'}:
        raise ValueError('Unrecognized R2 idle groups')
    def project(v):
        return (v-64) * np.array([scale, -scale])
    def contour(key):
        group = groups[key]
        if len(group) != 1 or group.get('transform') or group[0].get('transform'):
            raise ValueError('Unexpected contour transform or path count')
        return project(path_points(group[0].attrib['d']))
    face = groups['face'][0]
    origin = re.fullmatch(r'translate\(([-.\d]+) ([-.\d]+)\) scale\(1\)', face.attrib['transform'])
    if not origin or len(face) != 2 or any(not e.tag.endswith('ellipse') for e in face):
        raise ValueError('Expected only two R2 ellipse features')
    centers = np.array([[e.attrib['cx'], e.attrib['cy']] for e in face], float)
    centers = project(centers + np.array(origin.groups(), float))
    radii = np.array([[e.attrib['rx'], e.attrib['ry']] for e in face], float)*scale
    return Master(contour('tab.L'), contour('body'), centers, radii, scale)


def distance(points, ring):
    """Positive inside. Use closest segments for distance and crossing parity for concave notches."""
    nearest = cKDTree(ring).query(points)[1]
    def to_segments(index):
        start = ring[index]
        delta = ring[(index+1) % len(ring)] - start
        offset = points-start
        t = np.sum(offset*delta, axis=1)/np.sum(delta*delta, axis=1)
        return norm(offset - delta*np.clip(t, 0, 1)[:, None])
    absolute = np.minimum(to_segments(nearest), to_segments(nearest-1))
    order = points[:, 1].argsort()
    y = points[order, 1]
    inside = np.zeros(len(points), bool)
    first = y.searchsorted(ring[:, 1])
    for i in range(len(ring)):
        lo, hi = sorted((first[i-1], first[i]))
        if lo == hi:
            continue
        (x0,y0), (x1,y1) = ring[i-1], ring[i]
        selected = order[lo:hi]
        inside[selected] ^= points[selected, 0] < x0 + (y[lo:hi]-y0)*(x1-x0)/(y1-y0)
    return np.where(inside, absolute, -absolute)


def smooth(x):
    a = np.clip(x, 0, 1)
    return a*a*(3-2*a)


def deck(master, xy, lock_outline):
    """Two convex shoulders, a shallow crown and two open, dished recesses."""
    outer = distance(xy, master.outer)
    near = np.minimum(distance(xy, master.near), outer)
    lower = smooth((outer+.56)/1.12)
    raised = smooth((near+.40)/1.18)
    # At the 0.38 mm inspection section the two ramps must not add at the outer edge.
    # Preserve the inner step away from the boundary. The second-pass control omits this taper.
    if lock_outline:
        raised *= smooth(outer/.74)
    crown = .16*(1-np.sum(xy*xy, axis=1)/FIELD**2)
    z = BASE + .76*lower + (.82+crown)*raised
    for origin, radii in zip(master.centers, master.radii):
        r = norm((xy-origin)/radii)
        z -= EYE_DEPTH*(1-.20*np.minimum(r, 1)**2)*smooth((1.10-r)/.58)
    return z


def evenly_spaced(ring, pitch):
    closed = np.vstack((ring, ring[:1]))
    lengths = np.r_[0., np.cumsum(norm(np.diff(closed, axis=0)))]
    at = np.arange(max(3, int(np.ceil(lengths[-1]/pitch))))
    at = at * (lengths[-1]/len(at))
    return np.column_stack([np.interp(at, lengths, col) for col in closed.T])


def circle(n):
    theta = np.arange(n)*(2*np.pi/n)
    return np.column_stack([np.cos(theta), np.sin(theta)])


def samples(master):
    """Spend vertices on bevels and eyes, keep broad planes sparse."""
    bands = []
    for origin, radii in zip(master.centers, master.radii):
        bands.append(origin[None, :])
        for r in (.20, .38, .52, .58, .64, .70, .77, .84, .91, .98, 1.04, 1.1, 1.17):
            bands.append(origin+circle(max(12, int(r*80)))*radii*r)
    for contour in (master.outer, master.near):
        section = md.CrossSection.even_odd(contour)
        for offset in (-.81,-.69,-.56,-.43,-.30,-.16,0,.15,.28,.4,.50,.56,.70):
            for ring in section.offset(offset, quality=32).to_polygons():
                bands.append(evenly_spaced(ring, .205))
    dense = np.vstack(bands)
    if norm(dense).max() >= FIELD-1:
        raise ValueError('Graphic too close to rolled rim')
    keep = np.ones(len(dense), bool)
    keep[cKDTree(dense).query_pairs(.078, output_type='ndarray')[:,1]] = False
    dense = dense[keep]
    lattice = np.mgrid[-24:25:1.,-24:25:1.].reshape(2,-1).T
    sparse = lattice[(norm(lattice)<FIELD-.55) & (cKDTree(dense).query(lattice)[0]>.34)]
    return np.vstack((FIELD*circle(SECTORS), dense, sparse)).round(6)


def rim():
    # Section from the flat field over the lip to a 57.1 mm diameter planar seating face.
    for t in np.linspace(0,1,9)[1:]:
        yield FIELD+1.2*t, BASE+.46*smooth(t)
    for a in np.linspace(np.pi/2,0,10):
        yield 28.24+.76*np.cos(a), 2.70+.76*np.sin(a)
    for a in np.linspace(0,-np.pi/2,7):
        yield 28.55+.45*np.cos(a), .45+.45*np.sin(a)


def medal(master, lock_outline):
    xy = samples(master)
    top = Delaunay(xy)
    if len(top.convex_hull)!=SECTORS or len(top.coplanar):
        raise ValueError('Unstable cap topology')
    vertices = [np.column_stack((xy, deck(master, xy, lock_outline)))]
    faces = [top.simplices]
    circle_xy = circle(SECTORS)
    i = np.arange(SECTORS)
    j = (i+1)%SECTORS
    first, end = 0, len(xy)
    for radius,z in rim():
        vertices.append(np.column_stack((circle_xy*radius, np.full(SECTORS,z))))
        faces.append(np.column_stack((first+i, end+i, end+j)))
        faces.append(np.column_stack((first+i, end+j, first+j)))
        first,end = end,end+SECTORS
    vertices.append([[0,0,0]])
    faces.append(np.column_stack((first+j, first+i, np.full(SECTORS,end))))
    return trimesh.Trimesh(np.vstack(vertices).round(6).astype(np.float32), np.vstack(faces), process=False)


def build_medal(svg, file, *, lock_outline=True):
    result = medal(read_master(svg), lock_outline)
    result.export(file)
    # Measure the STL as read, including float32 coordinates and the merged vertex seams.
    loaded = trimesh.load_mesh(file)
    if (not loaded.is_volume or not loaded.is_winding_consistent or not loaded.is_watertight
            or loaded.euler_number!=2 or loaded.body_count!=1 or loaded.area_faces.min()<=1e-6
            or loaded.bounds[0,2]!=0 or not np.allclose(loaded.extents[:2], [58,58])):
        raise ValueError(f'Invalid relief: {file.name}')
    return dict(file=file.name,xyz_mm=loaded.extents.round(3).tolist(),triangles=len(loaded.faces),
                volume_cm3=round(loaded.volume/1000,2),watertight=True,shells=1,
                euler=loaded.euler_number,base_z_mm=0)
