"""Independent section and stability tests on reloaded float32 STL."""
from pathlib import Path
from time import perf_counter
import csv,sys,math
import numpy as np
import trimesh
import manifold3d as md
from model import sha,save

def open_stl(stl):
    t=trimesh.load_mesh(stl,process=False)
    t.merge_vertices()
    m=md.Manifold(md.Mesh(np.ascontiguousarray(t.vertices,'f'),np.ascontiguousarray(t.faces,'uint32')))
    assert m.status()==md.Error.NoError
    return t,m

def scan(stl,out):
    start=perf_counter()
    t,m=open_stl(stl)
    n=t.face_normals
    base=np.max(t.triangles[:,:,2],axis=1)<1e-6
    down=(n[:,2]<-math.sqrt(.5))&~base
    com=t.center_mass
    from scipy.spatial import ConvexHull
    eq=ConvexHull(t.triangles[base,:,:2].reshape(-1,2)).equations
    margin=float(np.min(-eq[:,2]-eq[:,:2]@com[:2]))
    occurrences=np.bincount(t.edges_unique_inverse)
    stats=dict(sha256=sha(stl),dimensions_mm=t.extents.round(5).tolist(),
        bounds_mm=t.bounds.round(5).tolist(),vertices=len(t.vertices),facets=len(t.faces),area_mm2=round(t.area,4),
        volume_mm3=round(t.volume,4),closed=t.is_watertight,positive_volume=t.is_volume,
        consistent=t.is_winding_consistent,euler=t.euler_number,shells=t.body_count,manifold_status=str(m.status()),
        degenerate_faces=int((t.area_faces<=0).sum()),open_edges=int((occurrences==1).sum()),nonmanifold_edges=int((occurrences>2).sum()),
        com_mm=com.round(4).tolist(),base_contact_mm2=round(t.area_faces[base].sum(),3),
        min_support_margin_mm=round(margin,4),static_tilt_deg=round(math.degrees(math.atan2(margin,com[2])),2),
        overhang_gt45_area_mm2=round(t.area_faces[down].sum(),3))
    prev=None; rows=[]; weak=[]; floating=[]
    for k in range(round(t.bounds[1,2]/.05)):
        z=(k+.5)*.05
        cs=m.slice(z)
        areas=cs.decompose()
        overlap=[(p^prev).area()/p.area() if prev is not None else 1 for p in areas if p.area()>1e-9]
        detached=[p.bounds() for p in areas if prev is not None and p.area()>1e-9 and (p^prev).area()<1.e-10]
        if detached:floating.append([k,round(z,3),detached])
        if min(overlap,default=0)<.5:weak.append(k)
        rows.append([k,round(z,3),round(cs.area(),6),len(areas),len(detached),round(min(overlap,default=0),7)])
        prev=cs
    out.mkdir(exist_ok=True,parents=True)
    with open(out/'layers.csv','w',encoding='utf8',newline='') as stream:
        w=csv.writer(stream);w.writerow(['layer','z_mm','area_mm2','regions','detached','min_overlap_ratio']);w.writerows(rows)
    stats.update(step_mm=.05,layer_count=len(rows),peak_section_mm2=max(r[2] for r in rows),max_regions=max(r[3] for r in rows),
        min_overlap=min(r[-1] for r in rows),islands=floating,low_overlap_layers=weak)
    print(stl.name,stats['facets'],'slices',len(rows),'detached',floating[:20],len(floating),'time',perf_counter()-start,flush=True)
    save(out/'geometry.json',stats)
    return stats
if __name__=='__main__':scan(Path(sys.argv[1]),Path(sys.argv[2]))
