"""Reopen both self-contained binaries and compare every part in both expression states."""
from pathlib import Path
import bpy, bmesh, sys, math, json, struct
from mathutils.bvhtree import BVHTree
from collections import defaultdict
from itertools import combinations
import numpy as np
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from inspect_model import ROOT, sha, geometry

MODEL=ROOT/'model'
OUT=ROOT/'proof'/'after'
PAIRS=[('Mochi hand','Cotton envelope'),('Clasp shank','Scalloped mantle'),('Last raindrop','Rolled lamina'),
       ('Hat stay','Undulating leaf'),('Hat stay','Rice bun'),('Lagoon fold','Undulating leaf'),
       ('Back sling','Keeper.001'),('Front sling','Keeper'),('Back sling','Hidden shoulder return'),
       ('Grippy sole.001','Load bearing crest'),('Grippy sole','Blue glass pool'),('Load bearing crest','Blue glass pool')]


def bounds(data):
    return {n:np.array([p.min(axis=0),p.max(axis=0)],dtype=float)*25 for n,(p,_) in data.items()}


def contact(data):
    needed=set(k for pair in PAIRS for k in pair)
    iris=[k for k in data if k.split('.')[0] in ('Pupil','Iris','Spark','Tea rim','Pearl')]
    bvh={n:BVHTree.FromPolygons(v.tolist(),f.tolist(),all_triangles=True) for n,(v,f) in data.items()
         if n in needed or n in iris or n=='Pleated rain shell'}
    touches={a+' / '+b:bool(bvh[a].overlap(bvh[b])) for a,b in PAIRS if a in data and b in data}
    iris_hits=[n for n in iris if bvh['Rice bun'].overlap(bvh[n])]
    return dict(interfaces=touches,eye_caps_touching_face=iris_hits,
                back_strap_hits_cape=bool(bvh['Pleated rain shell'].overlap(bvh['Back sling'])))


def topo():
    dg=bpy.context.evaluated_depsgraph_get()
    missing={}
    for obj in bpy.context.scene.objects:
        if obj.type!='MESH' or obj.name=='Porcelain sweep':
            continue
        bm=bmesh.new()
        bm.from_mesh(obj.evaluated_get(dg).data)
        bad=sum(not edge.is_manifold or not edge.is_contiguous for edge in bm.edges)
        if bad:
            missing[obj.name]=bad
        bm.free()
    return missing


def seam_contacts(data):
    results={}
    for n,base in [('Pocket stitch','Pocket panel'),('Collar stitch','Scalloped mantle'),('Hem saddle stitch','Pleated rain shell')]:
        pts,f=data[n]
        v,g=data[base]
        host=BVHTree.FromPolygons(v.tolist(),g.tolist(),all_triangles=True)
        strips=defaultdict(list)
        for face in f:
            strips[int(face[0])//28].append(face.tolist())
        loose=[]
        for k,faces in strips.items():
            own=BVHTree.FromPolygons(pts.tolist(),faces,all_triangles=True)
            if not own.overlap(host):
                loose.append(k)
        alternatives={}
        for k in loose:
            item=BVHTree.FromPolygons(pts.tolist(),strips[k],all_triangles=True)
            other=[]
            for name in ['Clasp shank','Rolled gold','Sun button','Mantle rolled lip','Front sling','Pocket rivet','Pocket rivet.001']:
                q,t=data[name]
                if item.overlap(BVHTree.FromPolygons(q.tolist(),t.tolist(),all_triangles=True)):
                    other.append(name)
            distances=[]
            for pt in pts[k*28:k*28+28]:
                near,normal,_,distance=host.find_nearest(pt)
                distances.append(float((pt-near).dot(normal))*25)
            alternatives[k]=dict(other_interfaces=other,normal_mm=[round(min(distances),4),round(max(distances),4)])
        results[n]=dict(total=len(strips),not_crossing_primary_surface=loose,other_contacts=alternatives)
    return results


def main():
    blend=MODEL/'RainPost.blend'
    report={'source_sha256':sha(blend)}
    bpy.ops.wm.open_mainfile(filepath=str(blend),load_ui=False,use_scripts=False)
    source={}
    for key,frame in [('Coffee',1),('Daydream',2)]:
        bpy.context.scene.frame_set(frame)
        models=geometry(bpy.context.scene.objects)
        source[key]=bounds(models)
        report[key]=contact(models)
    report['native_nonmanifold_or_inconsistent_edges']=topo()
    report['thread_segments']=seam_contacts(models)
    for name in ('Courier','RainPost'):
        path=MODEL/(name+'.glb')
        raw=path.read_bytes()
        assert raw[:4]==b'glTF' and len(raw)==struct.unpack_from('<I',raw,8)[0]
        gltf=json.loads(raw[20:20+struct.unpack_from('<I',raw,12)[0]])
        assert not any('uri' in row for kind in ['buffers','images'] for row in gltf.get(kind,[]))
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(path))
        item=report[name]=dict(sha256=sha(path),extensions=gltf.get('extensionsUsed',[]),
                               external_uris=0,meshes=len(gltf['meshes']))
        for tag,weight in [('Coffee',0.),('Daydream',1.)]:
            for keys in bpy.data.shape_keys:
                keys.key_blocks['Daydream'].value=weight
            bpy.context.view_layer.update()
            models=geometry(bpy.context.scene.objects)
            reimport=bounds(models)
            errors={n:float(np.max(abs(box-source[tag][n]))) for n,box in reimport.items()}
            item[tag]=dict(contact(models),max_local_bound_change_mm=max(errors.values()),
                           worst_part=max(errors,key=errors.get))
    save=OUT/'handoff.json'
    save.write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
    print('Native edge issues:',report['native_nonmanifold_or_inconsistent_edges'])
    print('Seams:',report['thread_segments'])
    for n in ('Courier','RainPost'):
        for pose in ('Coffee','Daydream'):
            d=report[n][pose]
            print(n,pose,d['max_local_bound_change_mm'],d['eye_caps_touching_face'],[k for k,v in d['interfaces'].items() if not v])
            assert d['max_local_bound_change_mm']<.001 and not d['eye_caps_touching_face']


main()
