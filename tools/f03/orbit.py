"""Read binary STL. Stream complete turns first. Decode evidence only after the encoder exits."""
import ctypes as ct
import hashlib, json, sys, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import trimesh

HERE=Path(__file__).resolve().parent
STUDIO=HERE.parents[1]/"studio"
REVIEW=STUDIO/"merch/review/f03"
def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def dump(path,obj):path.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n',encoding='utf8',newline='\n')
def read_mesh(stl,paint):
    t=trimesh.load_mesh(stl,process=False)
    assert len(t.faces)*50+84==stl.stat().st_size
    names=['raw']; ids=np.zeros(len(t.faces),dtype='i')
    rgb=np.zeros((len(ids),3),'f')
    if paint.exists():
        data=json.loads(paint.read_text(encoding='utf8'))
        assert data['stl']==digest(stl)
        names=data['names'];ids[:]=-1
        for a,b,i in data['runs']:ids[a:b]=i
        assert ids.min()>=0
        rgb[:]=np.array([list(bytes.fromhex(col)) for col in data['rgb']])[ids]
    t.merge_vertices()
    assert t.is_volume and t.euler_number==2 and t.is_winding_consistent and t.body_count==1
    normals=t.vertex_normals[t.faces].copy()
    dots=(normals*t.face_normals[:,None,:]).sum(axis=2)
    normals=np.where((dots>.89)[:,:,None],normals,t.face_normals[:,None,:])
    return names,[np.ascontiguousarray(v,dtype=d) for v,d in zip([t.vertices,t.faces,normals,rgb,ids],'fiffi')]

def board(frames,panels,w=300):
    board=Image.new('RGB',(w*4,w*3),'#102544')
    font=ImageFont.truetype('arial.ttf',int(w*.057))
    for k,path in enumerate(frames):
        with Image.open(path) as frame:
            a=frame.height
            tile=frame.crop(((panels-1)*a,0,panels*a,a)).resize((w,w),Image.Resampling.LANCZOS)
        dr=ImageDraw.Draw(tile)
        dr.text((9,8),f'{k*30:03d}°',font=font,fill='#c0e0e5')
        board.paste(tile,(k%4*w,k//4*w))
    return board

def orbit(lib,stl,out,detail=False):
    out.mkdir(parents=True,exist_ok=True)
    paint=stl.with_suffix('.paint.json')
    names,geo=read_mesh(stl,paint)
    v,f,n,col,labels=geo
    render=ct.CDLL(str(lib.resolve())).draw
    render.argtypes=[ct.c_int]*2+[ct.c_void_p]*5+[ct.c_int]+[ct.c_float]*3+[ct.c_void_p]*2+[ct.c_int]*2
    render.restype=None
    panels=2 if paint.exists() else 1
    skin={'standard':1,'active':2}.get(json.loads(paint.read_text()).get('skin') if paint.exists() else None,0)
    side=960; size=side*3//2
    scale,pivot=(16.8,39.3) if detail else (14.25,28.6)
    movie=out/'orbit.mp4'
    assert not movie.exists(),'Never replace a reviewed turn'
    cmd=['ffmpeg','-hide_banner','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{size*panels}x{size}','-framerate','24','-i','-','-vf',f'scale={side*panels}:{side}:flags=lanczos:out_color_matrix=bt709','-c:v','libx264','-preset','fast','-crf','14','-threads','4','-pix_fmt','yuv420p','-colorspace','bt709','-movflags','+faststart',str(movie)]
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    pixels=np.empty((size,size*panels,3),'uint8')
    mask=np.empty((size,size),'i')
    counts=[]; layers=[]
    for k in range(96):
        mask.fill(-1)
        render(len(v),len(f),*[a.ctypes.data for a in geo],size,k*3.75,scale*1.5,pivot,pixels.ctypes.data,mask.ctypes.data,panels,skin)
        if not detail:
            assert not any((s>=0).any() for s in [mask[0],mask[-1],mask[:,0],mask[:,-1]])
        if k%8==0:
            counts.append(dict(zip(names,np.bincount((mask+1).ravel(),minlength=len(names)+1)[1:].tolist())))
        p.stdin.write(memoryview(pixels))
    p.stdin.close()
    assert p.wait()==0
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_entries','stream=width,height,nb_read_frames,duration,codec_name,avg_frame_rate','-of','json',movie]))['streams'][0]
    assert [probe[k] for k in ('width','height','nb_read_frames','duration','codec_name','avg_frame_rate')]==[side*panels,side,'96','4.000000','h264','24/1']
    subprocess.run(['ffmpeg','-v','error','-xerror','-i',movie,'-vf',r'select=not(mod(n\,8))','-fps_mode','passthrough','-start_number','0',str(out/'decode-%02d.png')],check=True)
    paths=[];angles=[]
    for k in range(12):
        path=out/f'{k*30:03}.png'; (out/f'decode-{k:02}.png').rename(path)
        paths.append(path)
        angles.append(dict(degree=k*30,frame=8*k,sha256=digest(path),visible_samples=counts[k]))
    assert len(set(x['sha256'] for x in angles))==12
    for j in range(panels):board(paths,j+1).save(out/('clay.jpg' if j==0 else 'paint.jpg'),quality=95,subsampling=0)
    dump(out/'audit.json',dict(source=stl.name,stl_sha256=digest(stl),paint_sha256=digest(paint) if paint.exists() else None,
        renderer='F03 CPU raster, 1.5x + Lanczos. No geometry smoothing. Normals below 0.89 dot use face.',
        pivot_mm=[0,0,pivot],up='+Z',front='-Y',pose='static',axis='+Z',rotation_step=3.75,
        projection='orthographic',view_down_deg=6,px_per_mm=scale,samples_per_mm=scale*1.5,
        lighting='fixed screen key (-.53,.68,.505), right rim, 24-tap depth AO; exposure 1',
        panels=['unpainted']+(['paint suggestion'] if panels>1 else []),
        video=probe,mp4_sha256=digest(movie),angles=angles))
    print(stl.name,probe,digest(movie),flush=True)
if __name__=='__main__':orbit(*map(Path,sys.argv[1:4]),detail='--detail' in sys.argv)
