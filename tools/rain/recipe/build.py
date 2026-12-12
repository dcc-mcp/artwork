"""Run in factory-startup Blender. Arguments after -- are relative to this delivery."""
import sys
import re
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
sys.dont_write_bytecode=True
from forms import *
from courier import palette,character
from lotus import leaf_hat,puddle


def studio(root):
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.samples=96
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=8
    scene.cycles.transmission_bounces=6
    scene.render.resolution_percentage=100
    scene.render.resolution_x=scene.render.resolution_y=1600
    scene.render.image_settings.file_format='PNG'
    scene.render.filepath='//render/'
    scene.render.fps=60
    scene.render.use_file_extension=True
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=.10
    scene.world=bpy.data.worlds.new('Soft daylight')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value=(1.,.952,.887,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value=.235
    # A luminous sweep keeps the horizon clean without flattening contact shadows.
    tree=materials['Studio'].node_tree
    surface=tree.nodes.get('Principled BSDF')
    surface.inputs['Emission Color'].default_value=rgb('FFF0E0')
    geo=tree.nodes.new('ShaderNodeNewGeometry')
    geo.location=(-1090,150)
    dist=tree.nodes.new('ShaderNodeVectorMath')
    dist.operation='LENGTH'
    dist.location=(-865,150)
    remap=tree.nodes.new('ShaderNodeMapRange')
    remap.location=(-630,150)
    for i,num in enumerate([.062,.381,.10,2.38],1):
        remap.inputs[i].default_value=num
    lightpath=tree.nodes.new('ShaderNodeLightPath')
    lightpath.location=(-650,-240)
    gain=tree.nodes.new('ShaderNodeMath')
    gain.operation='MULTIPLY'
    gain.location=(-368,160)
    tree.links.new(geo.outputs['Position'],dist.inputs[0])
    tree.links.new(dist.outputs['Value'],remap.inputs[0])
    tree.links.new(remap.outputs[0],gain.inputs[0])
    tree.links.new(lightpath.outputs['Is Camera Ray'],gain.inputs[1])
    tree.links.new(gain.outputs[0],surface.inputs['Emission Strength'])
    cyc=control('Studio',root,group='11  Studio')
    mesh('Porcelain sweep',cyc,[(-150,-150,-.261),(150,-150,-.261),(150,150,-.261),(-150,150,-.261)],
         [(0,1,2,3)],'Studio',smooth=False)
    rig=control('Light carousel',cyc)
    for name,xyz,power,size,tint in [
            ('High silk',(-5.6,-5.6,10.4),865,4.73,'FFF0DE'),
            ('Softbox',(4.7,-4.6,6.4),284,4.1,'E9F6FF'),
            ('Rim strip',(-2.4,4.9,9.4),1330,3.75,'FFF5DE'),
            ('Edge card',(4.7,2.6,5.6),273,1.36,'FFEEE0'),
            ('Gloss card',(-1.4,-6.5,4.1),77,1.55,'FFE7D1')]:
        light=bpy.data.lights.new(name,'AREA')
        light.energy=power*MM*MM
        light.color=rgb(tint)[:3]
        light.shape='DISK'
        light.size=size*MM
        obj=link(bpy.data.objects.new(name,light),rig,xyz)
        obj.scale=(1/MM,)*3
        obj.rotation_euler=(V((0,0,2.45))-V(xyz)).to_track_quat('-Z','Y').to_euler()
    data=bpy.data.cameras.new('Product 80 mm')
    data.type='ORTHO'
    data.ortho_scale=6.72*MM
    data.clip_start=.001
    data.clip_end=20
    scene.camera=link(bpy.data.objects.new('Product',data),rig,(-.098,-17,5.36))
    scene.camera.scale=(1/MM,)*3
    scene.camera.rotation_euler=(V((-.098,0,2.671))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    scene.frame_start=1
    scene.frame_end=2
    scene.timeline_markers.new('01   COFFEE',frame=1)
    scene.timeline_markers.new('02   DAYDREAM',frame=2)
    scene.frame_set(1)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.clip_start=.0003
                space.overlay.show_overlays=False
                space.shading.color_type='MATERIAL'
                space.region_3d.view_distance=.24
                space.region_3d.view_location=V((0,0,2.67))*MM
                space.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
    return scene


def export(folder):
    # Evaluate the non-morph modifier stacks in memory only, after saving the editable master.
    deps=bpy.context.evaluated_depsgraph_get()
    for obj in list(bpy.context.scene.objects):
        if obj.type=='MESH' and obj.modifiers:
            replacement=bpy.data.meshes.new_from_object(obj.evaluated_get(deps),depsgraph=deps)
            obj.modifiers.clear()
            obj.data=replacement
    for name,limit in [('RainPost',10),('Courier',8)]:
        bpy.ops.object.select_all(action='DESELECT')
        for item in bpy.context.scene.objects:
            group=item.users_collection[0].name
            if group[:2].isdigit() and int(group[:2])<=limit:
                item.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(folder/(name+'.glb')),export_format='GLB',
            use_selection=True,export_animations=False,export_morph=True,export_morph_normal=True,
            export_extras=False,export_apply=False,export_cameras=False,export_lights=False,
            export_yup=True,export_texcoords=False,export_image_format='NONE')


def main():
    dest=HERE.parent/sys.argv[sys.argv.index('--')+1]
    dest.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    palette()
    root=control('Rain Post',group='00  Controls',size=.54)
    root.scale=(MM,)*3
    puppet=control('CTRL.Courier',root,group='00  Controls',size=.48)
    character(puppet)
    leaf_hat(puppet)
    puddle(root)
    scene=studio(root)
    scene.name='Rain Post | Fold'
    scene['identity']='DCC Buddy / voxy.x / fold / tab.L'
    scene['status']='Concept sample. Unapproved for manufacturing.'
    scene['expression']='Frame 1: Coffee. Frame 2: Daydream. Rotate CTRL.Look.L and CTRL.Look.R to adjust.'
    bpy.context.view_layer.update()
    print('BUILD',len(scene.objects),len(bpy.data.meshes),len(bpy.data.shape_keys),flush=True)
    filename=dest/'RainPost.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(filename),check_existing=False,compress=False,relative_remap=True)
    portable(filename)
    export(dest)


def portable(filename):
    # A factory FileBrowser can serialize the OS Documents path in a fixed
    # char buffer. Replace only that nul-terminated value, never shift blocks.
    data=filename.read_bytes()
    assert data.startswith(b'BLENDER')
    safe=re.sub(rb'(?i)[a-z]:[\\/]Users[\\/][^\\/\0]+[\\/]Documents[\\/]?\0',
                lambda m:b'//'.ljust(len(m[0]),b'\0'),data)
    if safe!=data:
        filename.write_bytes(safe)


if __name__=='__main__':
    main()
