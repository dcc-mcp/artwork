"""Read the actual binary export, independently reconstruct sections and check the two films."""
from hashlib import sha256
from importlib.metadata import version
import json
from pathlib import Path
import platform

import manifold3d as md
import numpy as np
import trimesh
from .model import BASE, FIELD, SCALE, SECTORS, distance, evenly_spaced, norm, read_master

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
WORK = HERE/'.work'


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def rounded(v, digits=4):
    return round(float(v), digits)


def height(solid, xy):
    """Intersect from +Z. Offset a micron to avoid sampling a shared vertex."""
    x, y = xy + np.array([.00073, .00043])
    hits = solid.ray_cast((x, y, 8), (x, y, -1))
    if len(hits) != 2 or abs(hits[1].position[2])>1e-5:
        raise ValueError(f'Unexpected number of material intervals at {xy}')
    return hits[0].position[2]


def features(solid, master, ratio, base):
    # Cut each model 0.38 mm above its field, excluding both concentric rim boundaries.
    loops = [p for p in solid.slice(base+.38).to_polygons() if norm(p).max()<26]
    if len(loops)!=1:
        raise ValueError('Expected one uninterrupted silhouette')
    contour = evenly_spaced(loops[0], .025)
    target = master.outer*ratio
    deviation = np.abs(np.r_[distance(contour,target), distance(target,contour)])
    center_delta = []
    for center, radii in zip(master.centers*ratio, master.radii*ratio):
        surround = [height(solid,center+k*radii) for k in np.array([[1,0],[-1,0],[0,1],[0,-1]])*1.4]
        center_delta.append(rounded(height(solid,center)-np.mean(surround)))
    # Compare flat areas on the two panels, well away from their transition and the eyes.
    xy = np.mgrid[-24.2:24.3:.75,-24.2:24.3:.75].reshape(2,-1).T
    xy = xy[distance(xy,target)>1.2]
    for center, radii in zip(master.centers*ratio,master.radii*ratio):
        xy = xy[norm((xy-center)/radii)>1.5]
    inset = distance(xy,master.near*ratio)
    def patch(points):
        if not len(points):
            raise ValueError('Missing panel sample')
        return np.median([height(solid,p) for p in points[::max(1,len(points)//64)]])
    step = patch(xy[inset>1.15])-patch(xy[inset < -1.15])
    return dict(section_z_mm=rounded(base+.38), contour_max_mm=rounded(deviation.max()),
                contour_p95_mm=rounded(np.percentile(deviation,95)), eye_delta_mm=center_delta,
                near_minus_return_mm=rounded(step), artwork_wh_mm=np.ptp(contour,axis=0).round(3).tolist(),
                section_to_rim_mm=rounded((FIELD if base==BASE else 29*.916)-norm(contour).max()))


def layer_check(solid):
    """At layer midpoints, compare each XY component with the preceding section."""
    step = .05
    levels = np.arange(step/2, solid.bounding_box()[5], step)
    previous = None
    detached = 0
    count, area, overlaps = [], [], []
    for z in levels:
        section = solid.slice(float(z))
        pieces = section.decompose()
        count.append(len(pieces))
        area.append(section.area())
        if previous is not None:
            for piece in pieces:
                common = (piece ^ previous).area()
                detached += int(common<=1e-8)
                overlaps.append(common/piece.area())
        previous = section
    if detached or min(count)<1:
        raise ValueError('Unconnected component in horizontal section')
    return dict(step_mm=step, first_center_mm=rounded(levels[0]), last_center_mm=rounded(levels[-1]),
                count=len(levels), max_components=max(count), detached_components=detached,
                min_previous_overlap_ratio=rounded(min(overlaps),6),
                first_area_mm2=rounded(area[0],3), peak_area_mm2=rounded(max(area),3))


def readback(path, master, stage):
    mesh = trimesh.load_mesh(path)
    v, faces = np.asarray(mesh.vertices), np.asarray(mesh.faces)
    if not (mesh.is_volume and mesh.is_watertight and mesh.is_winding_consistent
            and mesh.body_count==1 and mesh.euler_number==2 and mesh.area_faces.min()>1e-6
            and np.all(np.bincount(mesh.edges_unique_inverse.ravel())==2)):
        raise ValueError(f'Failed topology audit: {path.name}')
    solid = md.Manifold(md.Mesh(v.astype('f'),faces.astype('uint32')))
    if solid.status()!=md.Error.NoError or solid.genus()!=0 or len(solid.decompose())!=1:
        raise ValueError('Invalid solid after import')
    if abs(solid.volume()-mesh.volume)>1e-3 or not np.allclose(mesh.extents[:2],58,atol=1e-5):
        raise ValueError('STL readers disagree on volume or size')
    radius = norm(v[:,:2])
    seat = v[:,2]==0
    data = dict(stl_sha256=digest(path), xyz_mm=mesh.extents.round(4).tolist(),
                vertices=len(v), triangles=len(faces), volume_cm3=rounded(mesh.volume/1000,5),
                min_triangle_mm2=rounded(mesh.area_faces.min(),7), min_edge_mm=rounded(mesh.edges_unique_length.min(),6),
                seat_diameter_mm=rounded(2*radius[seat].max()), seat_z_mm=rounded(v[:,2].min()),
                shells=1, euler=2, watertight=True, winding_consistent=True, incident_faces_per_edge=2)
    first = stage=='before'
    scale = 29*2/150 if first else master.scale
    data['mm_per_svg_unit'] = rounded(scale,7)
    data.update(features(solid, master, scale/master.scale, 3.2 if first else BASE))
    if not first:
        # Check the complete upper graph, not just sampled rays. All cap triangles must
        # project with positive area and together cover precisely the field polygon.
        above = (v[:,2]>=BASE-1e-5) & (radius<=FIELD+1e-4)
        cap = np.all(above[faces],axis=1)
        projected = mesh.area_faces[cap]*mesh.face_normals[cap,2]
        nominal = SECTORS*FIELD**2*np.sin(2*np.pi/SECTORS)/2
        data['cap_projected_area_error_mm2'] = rounded(abs(projected.sum()-nominal),7)
        data['cap_nonpositive_faces'] = int(np.count_nonzero(projected<=0))
        data['cap_min_z_mm'] = rounded(v[above,2].min())
        data['relief_to_rim_mm'] = rounded(FIELD-radius[above & (v[:,2]>BASE+.01)].max())
        data['eye_openings_at_z4_23_mm'] = sorted(np.ptp(p,axis=0).round(3).tolist()
            for p in solid.slice(4.23).to_polygons() if np.ptp(p,axis=0).max()<9)
        if (data['cap_nonpositive_faces'] or data['cap_projected_area_error_mm2']>.005
                or data['relief_to_rim_mm']<1.5 or len(data['eye_openings_at_z4_23_mm'])!=2
                or max(data['eye_delta_mm'])>-.96 or data['near_minus_return_mm']<.75
                or data['seat_z_mm']!=0 or data['seat_diameter_mm']!=57.1
                or data['contour_max_mm']>(.05 if stage=='after' else .32)):
            raise ValueError(f'Review required: {path.name} {data}')
    if stage=='after':
        data['horizontal_sections']=layer_check(solid)
    widths=[]
    for degree in range(0,360,30):
        a=np.deg2rad(degree)
        u=v[:,0]*np.cos(a)+(v[:,2]-2)*np.sin(a)
        widths.append(rounded(np.ptp(u),3))
    data['projected_width_mm_0_to_330']=widths
    return data


def assess():
    evidence = {'units':'mm', 'python':platform.python_version(),
        'libraries':{k:version(k) for k in ['numpy','scipy','manifold3d','trimesh','pillow']},
        'files':{}}
    for stage in ('before','second','after'):
        out = WORK/stage
        audit = json.loads((out/'audit.json').read_bytes())
        if digest(out/'medals.mp4')!=audit['video']['medals']['sha256']:
            raise ValueError('Decode the current video before measuring')
        for i, role in enumerate(SCALE,4):
            name = f'F{i:02d}-{role}.stl'
            if digest(out/name)!=audit['files'][name]:
                raise ValueError(f'Stale orbit: {name}')
            art = ROOT/'studio/pets'/role
            entry = evidence['files'].setdefault(name,{'svg_sha256':digest(art/'idle.svg'),
                'png_sha256':digest(art/'idle.png')})
            data=readback(out/name, read_master(art/'idle.svg'), stage)
            entry[stage]=data
            print(stage,role,'max/p95',data['contour_max_mm'],data['contour_p95_mm'],
                  'eye',data['eye_delta_mm'],'step',data['near_minus_return_mm'],
                  'clearance',data.get('relief_to_rim_mm'),'openings',data.get('eye_openings_at_z4_23_mm'),flush=True)
    (WORK/'measurements.json').write_text(json.dumps(evidence,indent=2)+'\n',encoding='utf8',newline='\n')
