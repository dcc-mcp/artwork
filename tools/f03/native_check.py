"""Blender --background --factory-startup only. Read-only STL import; never saves a scene."""
import bpy,bmesh,sys,json,hashlib
from pathlib import Path
from mathutils.bvhtree import BVHTree
assert bpy.app.background
def validate(file):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.unit_settings.system='METRIC'
    scene.unit_settings.scale_length=.001
    scene.unit_settings.length_unit='MILLIMETERS'
    bpy.ops.wm.stl_import(filepath=str(file),global_scale=1,use_scene_unit=False,use_mesh_validate=False)
    obj=bpy.context.object
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    bm.faces.ensure_lookup_table()
    tree=BVHTree.FromBMesh(bm,epsilon=0.)
    pairs=[(i,j) for i,j in tree.overlap(tree) if i<j and not set(bm.faces[i].verts).intersection(bm.faces[j].verts)]
    samples=[[list(map(lambda x:round(x,4),bm.faces[f].calc_center_median())) for f in p] for p in pairs[:6]]
    count=len(obj.data.polygons)
    d=dict(version=bpy.app.version_string,sha256=hashlib.sha256(file.read_bytes()).hexdigest(),facets=count,expected_facets=(file.stat().st_size-84)//50,
        dimensions_mm=[round(x,5) for x in obj.dimensions],volume_mm3=round(bm.calc_volume(signed=True),4),
        open_or_nonmanifold_edges=sum(not e.is_manifold for e in bm.edges),bad_vertices=sum(not v.is_manifold for v in bm.verts),
        inconsistent_edges=sum(not e.is_contiguous for e in bm.edges),degenerate_faces=sum(f.calc_area()<=0 for f in bm.faces),
        nonadjacent_bvh_overlaps=len(pairs),samples=samples)
    bm.free()
    return d
args=sys.argv[sys.argv.index('--')+1:]
for fn,output in zip(args[::2],args[1::2]):
    v=validate(Path(fn).resolve())
    print(v,flush=True)
    Path(output).write_text(json.dumps(v,indent=2)+'\n',encoding='utf8')
