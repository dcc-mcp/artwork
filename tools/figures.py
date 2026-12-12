# /// script
# requires-python = ">=3.11"
# dependencies = ["manifold3d==4.0.0","trimesh==5.2.4","numpy==2.5.5","scipy==1.18.1","pillow==13.0.0"]
# ///
"""F01 to F03 desk models and seven reliefs. All design coordinates in mm, front -Y, up +Z."""
from itertools import product
from pathlib import Path
import json

import manifold3d as md
import numpy as np
import trimesh
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

OUT = Path(__file__).resolve().parents[1] / "studio/merch/print"
M = md.Manifold

def blob(pos, axes, segments=64):
    return M.sphere(1, segments).scale(axes).translate(pos)

def soft_box(center, dims, r):
    corners = [np.array(center) + np.array(sign)*(np.array(dims)/2-r)
               for sign in product([-1, 1], repeat=3)]
    return M.batch_hull([M.sphere(r, 44).translate(p) for p in corners])

def rod(a, b, radius):
    return M.batch_hull([M.sphere(radius, 16).translate(p) for p in [a,b]])

def plinth():
    return M.cylinder(5,27,27,quality=100).scale((1,0.82,1))

def paws():
    return [blob((s*19,-14,13.0),(6,6,6)) for s in (-1,1)]

def classic():
    parts = [plinth(), *paws(), soft_box((0,0,25),(44,35,41),7.2),
             soft_box((0,0,10.8),(44.8,35.8,5.6),2.5)]
    # The three peaks share a solid root that overlaps the skull.
    for x, z in [(-8.2,54.8),(0,58.5),(8.2,54.8)]:
        parts.append(M.batch_hull([
            M.sphere(1.5, 24).translate((px,y,pz))
            for px,pz in [(-6,45),(6,45),(x,z)] for y in (-3.2,0.4)]))
    for s in (-1,1):
        x=8.1*s
        parts += [soft_box((x,-17.2,28.5),(12.4,3.4,16.8),1.6),
                  blob((x,-18.7,26.8),(3.6,1.65,4.8)),
                  blob((x-1,-20,28.4),(1.2,1,1.25),20),
                  rod((x-2.9*s,-18.9,32.7),(x+2.9*s,-18.9,34.7),.87),
                  blob((13.5*s,-17.2,17.8),(4.1,1.4,1.85))]
        knots=[(0,-17.7,18.3),(s*1.2,-17.7,17.1),(s*2.6,-17.7,17.0),(s*3.6,-17.7,18.4)]
        parts.extend(rod(a,b,.78) for a,b in zip(knots,knots[1:]))
    return parts

def fold():
    parts = [plinth(), *paws(), blob((0,0,26),(23.4,19,22),80),
             blob((0,0,21),(24.2,19.5,16.9),80)]
    for s in (-1,1):
        parts += [blob((8.1*s,-16.8,25.5),(4.6,2.65,5.9)),
                  blob((8.1*s-1.05,-18.85,27.5),(1.4,1,1.55),24),
                  blob((s*13.1,-15.3,19.6),(4.5,2.4,2.6))]
    parts += [blob((-0.9,-19.2,20.8),(2.25,1.25,1.95)),
              soft_box((0,0,0),(11,5,5),1.3).rotate((0,24,0)).translate((17,-10,37)),
              soft_box((0,0,0),(18.8,7.6,9.8),2.3).rotate((0,-37,0)).translate((13,-12,41.2)),
              soft_box((0,0,0),(5.4,2.8,5.4),.7).rotate((0,-37,0)).translate((10.8,-16,39.6))]
    return parts

def chick():
    parts=[plinth(),blob((0,0,20),(22.5,19,17.5),80),blob((0,-1,38),(17,15,14),80),
           blob((0,-4,51),(5,4,4)),blob((2,-5,54),(3.2,3.2,3.2)),
           blob((0,-15,35),(5.7,4.2,2.1)),blob((0,-15,33.6),(4.5,3.2,1.8))]
    for s in (-1,1):
        parts.extend([blob((s*7,-14,39),(3,2,4)),blob((s*7-.5,-15.45,40),(1,1,1)),
                      blob((s*11,-12,10.6),(6.5,6.6,4.6)),
                      blob((s*18,-8,24),(5.5,6,9.5))])
    parts.append(blob((-15,-8,38),(6.3,6.5,7.8)))
    points=[(-15+4.4*np.cos(t),-12.6,38+5.1*np.sin(t)) for t in np.linspace(.82,5.46,16)]
    parts.extend(rod(a,b,1.55) for a,b in zip(points,points[1:]))
    return parts

def relief(role):
    # Sample the studio vector render into a shallow embossed medallion.
    rgba=np.asarray(Image.open(OUT.parents[1]/'pets'/role/'idle.png'),dtype=float)/255
    z=rgba[:,:,3]*(1.7-rgba[:,:,:3]@np.array([.3,.6,.1]))
    rings,sides=94,256
    r=np.arange(1,rings+1)[:,None]/rings
    a=np.arange(sides)*2*np.pi/sides
    x,y=r*np.cos(a),r*np.sin(a)
    heights=map_coordinates(gaussian_filter(z,1.25),[127.5-y*155,127.5+x*155],order=1)
    heights+=np.clip((r-.935)*13,0,.42)
    points=[(0,0,3.2+z[128,128]),(0,0,0)]
    points.extend(zip(29*x.flat[:],29*y.flat[:],3.2+heights.flat[:]))
    points.extend(zip(29*x[-1],29*y[-1],np.zeros(sides)))
    faces=[]
    for j in range(sides):
        p,q=2+j,2+(j+1)%sides
        faces.append([0,p,q])
        for _ in range(rings):
            faces.extend([(p,p+sides,q),(q,p+sides,q+sides)])
            p,q=p+sides,q+sides
        faces.append([1,q,p])
    return [M(md.Mesh(np.asarray(points,dtype='f'),np.asarray(faces,dtype='uint32')))]

def export(name, pieces):
    solid=M.batch_boolean(pieces,md.OpType.Add).simplify(0.006)
    assert solid.status()==md.Error.NoError and len(solid.decompose())==1
    raw=solid.to_mesh()
    mesh=trimesh.Trimesh(vertices=raw.vert_properties[:,:3],faces=raw.tri_verts)
    file=OUT/(name+".stl")
    mesh.export(file)
    # Audit the binary a shop will actually load, including float32 rounding.
    body=trimesh.load_mesh(file)
    assert body.is_watertight and body.is_volume and body.is_winding_consistent
    assert body.body_count==1 and body.euler_number==2
    assert abs(body.bounds[0,2])<1e-5 and np.all(body.area_faces>0)
    assert np.allclose(body.extents,mesh.extents,atol=.001)
    return dict(file=file.name,xyz_mm=body.extents.round(3).tolist(),triangles=len(body.faces),
                volume_cm3=round(body.volume/1000,2),watertight=True,shells=1,
                euler=body.euler_number,base_z_mm=0)

if __name__=='__main__':
    OUT.mkdir(exist_ok=True,parents=True)
    records=[export("F01-classic",classic()),export("F02-fold",fold()),export("F03-chick",chick())]
    profiles=json.loads((OUT.parents[1]/'system.json').read_text(encoding='utf8'))['profiles']
    records.extend(export('F'+p['sku']+'-'+k,relief(k)) for k,p in profiles.items() if 'role' in p)
    (OUT/'inspection.json').write_text(json.dumps(records,indent=2)+'\n',encoding='utf8',newline='\n')
    print(records)
