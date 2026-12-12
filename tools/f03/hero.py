"""Factory finish illustration. Blender 5.1 background only; triangle order from STL."""
from pathlib import Path
import bpy, numpy as np, json, hashlib, math
from mathutils import Vector
assert bpy.app.background
studio=Path(__file__).resolve().parents[2]/'studio'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=24
sc.cycles.use_denoising=True
sc.cycles.max_bounces=4
sc.render.resolution_x=1920
sc.render.resolution_y=1080
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.world=bpy.data.worlds.new('Skylight')
sc.world.color=(.42,.45,.49)
sc.view_settings.view_transform='Khronos PBR Neutral'
def mat(name,rough,rgb=None):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    t=m.node_tree
    node=t.nodes.get("Principled BSDF")
    node.inputs["Roughness"].default_value=rough
    if rgb:node.inputs['Base Color'].default_value=(*rgb,1)
    else:
        v=t.nodes.new('ShaderNodeVertexColor');v.layer_name='Pigment'
        t.links.new(v.outputs[0],node.inputs['Base Color'])
    return m
def feathers(active):
    material=mat('Feathers',.59,(.99,.64,.098))
    tree=material.node_tree
    def node(t):return tree.nodes.new('ShaderNode'+t)
    def bind(a,b):
        if isinstance(a,bpy.types.NodeSocket):tree.links.new(a,b)
        else:b.default_value=a
    def mathop(op,a,b):
        n=node('Math');n.operation=op
        bind(a,n.inputs[0]);bind(b,n.inputs[1]);return n.outputs[0]
    v=node('TexCoord').outputs['Object']
    xyz=node('SeparateXYZ');bind(v,xyz.inputs[0])
    front=mathop('LESS_THAN',xyz.outputs[1],0)
    color=(1,.647,.096,1)
    for x,z,w,h,col in [(0,16.25,12.45 if active else 14.65,12.42,(1,.82,.475,1)),
                        (-8.35,34.55,1.96,1.29,(.97,.315,.119,1)),(8.35,34.55,1.96,1.29,(.97,.315,.119,1))]:
        sub=node('VectorMath');sub.operation='SUBTRACT';bind(v,sub.inputs[0]);sub.inputs[1].default_value=(x,0,z)
        mul=node('VectorMath');mul.operation='MULTIPLY';bind(sub.outputs[0],mul.inputs[0]);mul.inputs[1].default_value=(1/w,0,1/h)
        d=node('VectorMath');d.operation='LENGTH';bind(mul.outputs[0],d.inputs[0])
        edge=node('MapRange');edge.clamp=True;edge.interpolation_type='SMOOTHSTEP'
        bind(d.outputs[1],edge.inputs[0]);edge.inputs[1].default_value=1.02;edge.inputs[2].default_value=.92 if x else .99
        blend=node('MixRGB');bind(mathop('MULTIPLY',edge.outputs[0],front),blend.inputs[0])
        bind(color,blend.inputs[1]);bind(col,blend.inputs[2]);color=blend.outputs[0]
    bind(color,tree.nodes.get('Principled BSDF').inputs['Base Color'])
    return material
satin=mat('Satin',.57)
eye=mat('Iris',.28)
for k,f in enumerate(['F03-chick','variants/F03-Active']):
    stl=studio/'merch/print'/(f+'.stl')
    data=json.loads(stl.with_suffix('.paint.json').read_text())
    contents=stl.read_bytes()
    assert data['stl']==hashlib.sha256(contents).hexdigest()
    bpy.ops.wm.stl_import(filepath=str(stl),global_scale=1,use_mesh_validate=False)
    obj=bpy.context.object
    obj.location.x=-30+60*k
    mesh=obj.data
    count=len(mesh.polygons)
    assert count*50+84==len(contents)
    orig=np.ndarray((count,3,3),np.float32,contents,96,(50,12,4))
    coord=np.empty((len(mesh.vertices),3),'f')
    mesh.vertices.foreach_get('co',coord.ravel())
    ind=np.empty(3*count,'i')
    mesh.loops.foreach_get('vertex_index',ind)
    xyz=coord[ind]
    assert np.max(abs(xyz.reshape(-1,3,3).mean(axis=1)-orig.mean(axis=1)))<.0001
    ids=np.zeros(count,int)
    for a,b,i in data['runs']:ids[a:b]=i
    colors=np.array([list(bytes.fromhex(c)) for c in data['rgb']],float)
    rgba=np.ones((3*count,4),'f')
    pigment=colors[ids.repeat(3)]
    x,y,z=xyz.T
    x=np.abs(x)
    iris=np.isin(ids,[data['names'].index(s) for s in ['iris_R','iris_L']])
    weight=np.clip((z[iris.repeat(3)]-36)/5,0,1)[:,None]
    pigment[iris.repeat(3)]=(1-weight)*[137,76,37]+weight*[65,34,28]
    rgba[:,:3]=((pigment/255+.055)/1.055)**2.4
    mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='CORNER').data.foreach_set('color',rgba.ravel())
    mesh.materials.append(satin);mesh.materials.append(eye)
    mesh.materials.append(feathers(k))
    mesh.polygons.foreach_set('material_index',iris.astype('i')+2*(ids==data['names'].index('body')).astype('i'))
    mesh.polygons.foreach_set('use_smooth',np.ones(count,bool))
    mesh.set_sharp_from_angle(angle=math.radians(32))
strip=[(-300,-.001)]+[(30+55*math.sin(t),54.999-55*math.cos(t)) for t in np.linspace(0,math.pi/2,80)]+[(85,250)]
floor=bpy.data.meshes.new('Sweep')
floor.from_pydata([(x,y,z) for y,z in strip for x in [-500,500]],[],[(i,i+1,i+3,i+2) for i in range(0,2*len(strip)-2,2)])
sc.collection.objects.link(bpy.data.objects.new('Cove',floor))
floor.materials.append(mat('Warm grey',.8,(.82,.78,.70)))
def aim(obj):
    obj.rotation_euler=(Vector((0,0,28))-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-240,48))
cam=bpy.context.object; aim(cam)
cam.data.type='ORTHO';cam.data.ortho_scale=130
sc.camera=cam
for pos,power,size,color in [((-64,-74,131),216000,78,(1,.9,.79)),((110,-42,80),85400,78,(.75,.88,1)),((5,56,94),187000,68,(1,.92,.8))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    lamp=bpy.context.object;lamp.data.energy=power;lamp.data.size=size;lamp.data.color=color;aim(lamp)
sc.render.filepath=str(studio/'merch/review/f03/pair.png')
bpy.ops.render.render(write_still=True)
