"""Offline Cycles proof from the actual STL files. Run with Blender -b -t 6 -P."""
import bpy
from pathlib import Path
from mathutils import Vector
from math import radians

# This is a render-only background process with an empty factory scene.
assert bpy.app.background
bpy.ops.wm.read_factory_settings(use_empty=True)
studio = Path(__file__).resolve().parents[1] / 'studio'
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=18
scene.cycles.use_denoising=True
scene.render.resolution_x,scene.render.resolution_y=1440,810
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.world=bpy.data.worlds.new('Sky')
scene.world.color=(.32,.43,.52)

def material(name, rgb):
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=(*rgb,1)
    mat.use_nodes=True
    bsdf=mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=(*rgb,1)
    bsdf.inputs['Roughness'].default_value=.76
    return mat

clay=material('Matte sample',(.88,.75,.55))
models=[]
for index,file in enumerate(sorted((studio/'merch/print').glob('*.stl'))):
    bpy.ops.wm.stl_import(filepath=str(file))
    obj=bpy.context.object
    models.append(obj)
    obj.hide_render=index>=3
    obj.location.x=(index-1)*62
    obj.rotation_euler.z=radians([15,-12,17][index] if index<3 else 0)
    obj.data.materials.append(clay)

bpy.ops.mesh.primitive_plane_add(size=2000)
bpy.context.object.data.materials.append(material('Ground',(.18,.32,.39)))

def aim(obj,target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()

bpy.ops.object.camera_add(location=(0,-245,89))
scene.camera=cam=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=205
cam.data.clip_end=2000
aim(cam,(0,0,27))
for pos,power,size,tint in [((-82,-72,142),220000,70,(1,.9,.78)),
                           ((100,-60,72),70000,90,(.75,.86,1)),
                           ((5,68,86),210000,65,(1,.96,.84))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    light=bpy.context.object
    light.data.energy=power
    light.data.size=size
    light.data.color=tint
    aim(light,(0,0,19))
scene.render.filepath=str(studio/'proofs/printed.png')
bpy.ops.render.render(write_still=True)

for i,obj in enumerate(models):
    obj.hide_render=i<3
    if i>=3:
        j=i-3
        obj.location.x=(j-1.5)*64 if j<4 else (j-5)*64
        obj.location.y=30 if j<4 else -30
cam.location=(0,-76,253)
cam.data.ortho_scale=262
aim(cam,(0,0,0))
scene.render.filepath=str(studio/'proofs/medals.png')
bpy.ops.render.render(write_still=True)