"""Read-only contact inventory of the evaluated meshes; does not certify fabrication."""
from pathlib import Path
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import bpy, sys, json, hashlib, numpy as np, bmesh, re
from itertools import combinations

ROOT=Path(__file__).resolve().parents[1]
H=0.025


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def geometry(objects):
    dg=bpy.context.evaluated_depsgraph_get()
    records={}
    for ob in objects:
        if ob.type!='MESH' or ob.name=='Porcelain sweep':
            continue
        ev=ob.evaluated_get(dg)
        me=ev.data
        coords=np.empty(len(me.vertices)*3,dtype='f')
        me.vertices.foreach_get('co',coords)
        M=np.asarray(ev.matrix_world)
        pts=(coords.reshape(-1,3) @ M[:3,:3].T + M[:3,3])/H
        me.calc_loop_triangles()
        faces=np.empty(3*len(me.loop_triangles),dtype='i')
        me.loop_triangles.foreach_get('vertices',faces)
        faces=faces.reshape(-1,3)
        records[ob.name]=(pts,faces)
    return records


def stats(records):
    points=np.concatenate([p for p,f in records.values()])
    return dict(meshes=len(records),triangles=sum(len(f) for p,f in records.values()),
        extents_mm=(np.ptp(points,axis=0)*25).round(4).tolist(),
        minimum_mm=(points.min(axis=0)*25).round(4).tolist(),maximum_mm=(points.max(axis=0)*25).round(4).tolist())


def inspect(records):
    bounds={n:(np.min(v,axis=0),np.max(v,axis=0)) for n,(v,f) in records.items()}
    bvh={n:BVHTree.FromPolygons(v.tolist(),f.tolist(),all_triangles=True) for n,(v,f) in records.items()}
    contacts={n:[] for n in records}
    for a,b in combinations(records,2):
        p,q=bounds[a]
        x,y=bounds[b]
        if (p>y).any() or (x>q).any():
            continue
        if bvh[a].overlap(bvh[b]):
            contacts[a].append(b)
            contacts[b].append(a)
    islands=[]
    unseen=set(contacts)
    while unseen:
        seed=min(unseen)
        unseen.remove(seed)
        part=[seed]
        for x in part:
            for y in contacts[x]:
                if y in unseen:
                    part.append(y)
                    unseen.remove(y)
        islands.append(sorted(part))
    islands.sort(key=len,reverse=True)
    print('ISLANDS',len(islands),[len(x) for x in islands])
    for island in islands[1:]:
        print('SEPARATE',island[:12])
    for name in ['Rice bun','Mochi hand','Mochi hand.001','Cotton envelope','Hat stay','Lagoon fold',
            'Back sling','Front sling','Grippy sole','Grippy sole.001','Load bearing crest','Leather gusset',
            'Blue glass pool','Scalloped mantle','Pleated rain shell','Last raindrop','Undulating leaf']:
        print(name,[ob for ob in contacts[name] if not ob.startswith(('Leaf vein','Midrib','Pressed pleat'))])
    return dict(graph_components=[len(x) for x in islands],detached_groups=islands[1:],surface_contacts=contacts)


def main(version):
    folder=ROOT/'proof'/version
    path=(ROOT if version=='after' else folder)/'model'
    blend=path/'RainPost.blend'
    bpy.ops.wm.open_mainfile(filepath=str(blend),load_ui=False,use_scripts=False)
    scene=bpy.context.scene
    all_data={'blender':bpy.app.version_string, 'files':{f.name:sha(f) for f in path.iterdir() if f.suffix in ['.blend','.glb']}}
    assert not bpy.data.libraries
    assert not [im for im in bpy.data.images if im.source=='FILE' and im.filepath and not im.packed_file]
    for key,frame in [('coffee',1),('daydream',2)]:
        scene.frame_set(frame)
        data=geometry(scene.objects)
        info=stats(data)
        print(key,info)
        info.update(inspect(data))
        all_data[key]=info
    scene.frame_set(1)
    controls=[o.name for o in scene.objects if o.name.startswith('CTRL.')]
    all_data['controls']=sorted(controls)
    for tag,cutoff in [('Courier',8),('RainPost',10)]:
        wanted={k:v for k,v in data.items() if int(bpy.data.objects[k].users_collection[0].name[:2])<=cutoff}
        original=stats(wanted)
        original['controls']=sorted([k for k in controls if int(bpy.data.objects[k].users_collection[0].name[:2])<=cutoff])
        glb=path/(tag+'.glb')
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(glb),import_pack_images=True)
        bpy.context.view_layer.update()
        restored=geometry(bpy.context.scene.objects)
        reread=stats(restored)
        reread['controls']=sorted(o.name for o in bpy.context.scene.objects if o.name.startswith('CTRL.'))
        reread['morph_count']=len(bpy.data.shape_keys)
        reread['max_bound_delta_mm']=round(max(np.max(np.abs(np.asarray(reread[k])-original[k])) for k in ['minimum_mm','maximum_mm']),6)
        reread['matching_nodes']=set(restored)==set(wanted) and original['controls']==reread['controls']
        print(tag,reread)
        all_data[tag]=reread
        if tag=='Courier':
            bpy.ops.wm.open_mainfile(filepath=str(blend),load_ui=False,use_scripts=False)
    (folder/'inspection.json').write_text(json.dumps(all_data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')


if __name__=='__main__':
    main(sys.argv[-1])
