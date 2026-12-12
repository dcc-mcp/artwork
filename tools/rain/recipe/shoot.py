"""Reopen the delivered model in a fresh Blender process. Native Cycles frames only."""
from pathlib import Path
import sys, math, hashlib, json, subprocess, time
import bpy
from mathutils import Vector, Matrix
import numpy as np

BASE=Path(__file__).resolve().parents[1]
TEMP=BASE.parent/'scratch'
UNIT=.025
FRAMES=180
FPS=60
SETTINGS={
    'figure':(960,6.68,2.753,8.5),
    'scene':(960,6.9,2.64,10.3),
    'daydream':(960,6.9,2.64,10.3),
    'parts':(1200,9.30,0,8.5),
}


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def open_model(path,expression):
    bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
    scene=bpy.context.scene
    assert len(bpy.data.shape_keys)==10
    scene.frame_set(expression)
    for keys in bpy.data.shape_keys:
        keys.animation_data_clear()
        keys.key_blocks['Daydream'].value=float(expression-1)
    scene.frame_set(1)
    prefs=bpy.context.preferences.addons['cycles'].preferences
    for mode in ['OPTIX','CUDA','HIP','METAL']:
        try:
            devices=prefs.get_devices_for_type(mode)
            if not any(d.type==mode for d in devices):
                continue
            prefs.compute_device_type=mode
            for d in devices:
                d.use=d.type==mode
            scene.cycles.device='GPU'
            break
        except (TypeError,RuntimeError):
            continue
    else:
        mode='CPU'
        scene.cycles.device='CPU'
    scene.cycles.denoiser='OPTIX' if mode=='OPTIX' else 'OPENIMAGEDENOISE'
    scene.cycles.use_denoising=True
    scene.cycles.use_adaptive_sampling=False
    scene.render.use_persistent_data=True
    scene.render.image_settings.color_mode='RGB'
    scene.render.image_settings.color_depth='8'
    scene.render.image_settings.compression=13
    scene.render.use_motion_blur=False
    scene.render.use_compositing=False
    scene.render.use_sequencer=False
    scene.cycles.sample_clamp_indirect=3.0
    return scene,mode


def arrange_parts(scene,tilt):
    """Individual orthographic spins. Offsets are locked to pass one, including scale."""
    cells=[(7,),(8,),(1,),(2,),(3,),(4,),(6,),(5,),(9,10)]
    dg=bpy.context.evaluated_depsgraph_get()
    roots=[]
    for j,group in enumerate(cells):
        items=[o for o in scene.objects if int(o.users_collection[0].name[:2]) in group]
        tops=[o for o in items if o.parent not in items]
        pts=[o.matrix_world @ Vector(v) for o in items if o.type=='MESH'
             for v in o.evaluated_get(dg).bound_box]
        pts=np.asarray(pts)/UNIT
        center=(pts.max(axis=0)+pts.min(axis=0))/2
        radius=max(np.linalg.norm(pts[:,:2]-center[:2],axis=1))
        size=max(radius*2,np.ptp(pts[:,2])+2*math.sin(tilt)*radius)
        scale=2.82/size
        anchor=Vector(center)*UNIT
        spin=bpy.data.objects.new('Spin '+str(j),None)
        bpy.data.collections['11  Studio'].objects.link(spin)
        spin.location=(3.03*(j%3-1)*UNIT,0,3.03*(1-j//3)*UNIT/math.cos(tilt))
        for ob in tops:
            mx=ob.matrix_world.copy()
            mx.translation-=anchor
            ob.parent=spin
            ob.matrix_parent_inverse=Matrix.Identity(4)
            ob.matrix_basis=mx
        spin.scale=(scale,)*3
        roots.append(spin)
    bpy.data.objects['Porcelain sweep'].location.z=-7.
    return roots


def camera(scene,view):
    width,size,center,elev=SETTINGS[view]
    rad=math.radians(elev)
    scene.render.resolution_x=scene.render.resolution_y=width
    scene.camera.data.ortho_scale=UNIT*size
    scene.camera.location=(0,-18,center+18*math.tan(rad))
    scene.camera.rotation_euler=(math.pi/2-rad,0,0)
    if view=='figure':
        for name in ('09  Ripple stand','10  Seedling'):
            bpy.data.collections[name].hide_render=True
        bpy.data.objects['Porcelain sweep'].location.z=.257
        return [bpy.data.objects['CTRL.Courier']]
    if view=='parts':
        return arrange_parts(scene,rad)
    return [bpy.data.objects['Light carousel']]


def orbit(model,out,view):
    expression=2 if view=='daydream' else 1
    scene,device=open_model(model,expression)
    roots=camera(scene,view)
    multiplier=-1 if view in ('scene','daydream') else 1
    def turn(scene,*_):
        angle=multiplier*math.tau*(scene.frame_current-1)/FRAMES
        for ob in roots:
            ob.rotation_euler.z=angle
    handler=bpy.app.handlers.frame_change_pre
    handler.append(turn)
    folder=TEMP/out.name/view
    folder.mkdir(exist_ok=True,parents=True)
    scene.render.filepath=str(folder/'native-')
    scene.render.fps=FPS
    scene.frame_start=1
    scene.frame_end=FRAMES
    scene.cycles.samples=14 if view!='parts' else 10
    scene.cycles.max_bounces=6
    scene.cycles.transmission_bounces=4
    start=time.monotonic()
    scene.frame_set(1)
    result=bpy.ops.render.render(animation=True)
    handler.remove(turn)
    if result!={'FINISHED'}:
        raise RuntimeError(result)
    movie=out/(view+'.mp4')
    subprocess.run(['ffmpeg','-v','error','-y','-framerate',str(FPS),'-start_number','1',
        '-i',str(folder/'native-%04d.png'),'-frames:v',str(FRAMES),'-vf','scale=out_color_matrix=bt709:out_range=tv',
        '-c:v','libx264','-threads','5','-crf','14','-pix_fmt','yuv420p','-colorspace','bt709',
        '-color_range','tv','-movflags','+faststart','-an',str(movie)],check=True)
    data=dict(source=sha(model),video=sha(movie),edition=bpy.app.version_string,engine='Cycles',device=device,
        samples=scene.cycles.samples,pose='Daydream' if expression==2 else 'Coffee',units='metres',view=view,projection='orthographic',
        width_px=SETTINGS[view][0],span_m=round(UNIT*SETTINGS[view][1],6),aim_z_m=round(SETTINGS[view][2]*UNIT,6),
        elevation=SETTINGS[view][3],fps=FPS,frames=FRAMES,step_degrees=360/FRAMES,initial='-Y, +Z up',
        motion='camera + softboxes around stationary set' if multiplier<0 else 'positive Z object spin',
        render_png=[sha(folder/('native-%04d.png'%j)) for j in range(1,FRAMES+1)])
    (out/(view+'.json')).write_text(json.dumps(data,indent=2)+'\n',encoding='utf8')
    print('COMPLETE',view,sha(movie),round(time.monotonic()-start,1),flush=True)


def still(model,out,expression,width):
    scene,device=open_model(model,expression)
    scene.render.filepath=str(out)
    scene.render.resolution_x=scene.render.resolution_y=width
    scene.cycles.samples=128
    scene.cycles.denoiser='OPENIMAGEDENOISE'
    bpy.ops.render.render(write_still=True)


if __name__=='__main__':
    version,*views=sys.argv[sys.argv.index('--')+1:]
    folder=BASE/'proof'/version
    model=(BASE if version=='after' else folder)/'model'/'RainPost.blend'
    folder.mkdir(parents=True,exist_ok=True)
    if 'stills' in views:
        still(model,folder/'coffee.png',1,1800)
        still(model,folder/'daydream.png',2,1600)
    else:
        for view in views:
            orbit(model,folder,view)
