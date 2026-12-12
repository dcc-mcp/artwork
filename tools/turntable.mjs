// Orthographic STL contact and silhouette pass. Render actual flat faces, never a warped still.
import { createHash } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const stage=process.argv[2];
const trial=process.argv.includes('--medals');
if(!['before','after'].includes(stage) && !(trial && stage==='second')) throw Error('Expected before, second (trial), or after');
const input=fileURLToPath(new URL(trial?'./reliefs/.work/'+stage+'/':'../studio/merch/print/',import.meta.url));
const out=trial?input:join(input,'..','review',stage);
mkdirSync(out,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const files=readdirSync(input).filter(name=>/^F(0[1-9]|10)-[a-z]+\.stl$/.test(name)).sort();
const figures=files.filter(name=>/^F0[123]-/.test(name));
const medals=files.filter(name=>!figures.includes(name));
if(medals.length!==7 || figures.length!==(trial?0:3)) throw Error('Unexpected SKU set in '+input);
const samples=96, fps=24;
const medalStart='+Z, +Y up';
const records={frames:samples,fps,projection:'orthographic',start:trial?medalStart:'-Y, +Z up',angleStep:30,files:{},video:{}};

function parse(name) {
  const raw=readFileSync(join(input,name));
  records.files[name]=hash(raw);
  const count=raw.readUInt32LE(80),verts=new Float32Array(count*9);
  if(!count || raw.length!==84+count*50)throw Error('Invalid binary STL: '+name);
  for(let i=0;i<count;i++) {
    for(let j=0;j<9;j++) verts[9*i+j]=raw.readFloatLE(96+50*i+4*j);
  }
  return verts;
}

// Use the same orthographic scale, key direction and background at every angle.
function rasterize(mesh, depth, shade, width, cx, cy, phi, relief, scale) {
  const cos=Math.cos(phi),sin=Math.sin(phi),p=new Float32Array(9);
  const tilt=(relief?0:6)*Math.PI/180,ct=Math.cos(tilt),st=Math.sin(tilt);
  for(let i=0;i<mesh.length;i+=9){
    for(let k=0;k<9;k+=3){
      const x=mesh[i+k],y=relief?2-mesh[i+k+2]:mesh[i+k+1],z=relief?mesh[i+k+1]:mesh[i+k+2]-29;
      const u=x*cos-y*sin,v=x*sin+y*cos;
      p[k]=cx+scale*u;
      p[k+1]=cy-scale*(ct*z+st*v);
      p[k+2]=scale*(st*z-ct*v);
    }
    const ax=p[0],ay=p[1],az=p[2];
    const bx=p[3]-ax,by=p[4]-ay,bz=p[5]-az;
    const dx=p[6]-ax,dy=p[7]-ay,dz=p[8]-az;
    const area=bx*dy-by*dx;
    if(area>=-1e-7) continue;
    const nx=bz*dy-by*dz,ny=bx*dz-bz*dx,nz=-area;
    const len=Math.hypot(nx,ny,nz);
    const light=Math.max(0,(-.49*nx-.62*ny+.61*nz)/len);
    const value=99+127*light+15*Math.max(0,nx/len);
    const x0=Math.ceil(Math.min(ax,p[3],p[6])),x1=Math.floor(Math.max(ax,p[3],p[6]));
    const y0=Math.ceil(Math.min(ay,p[4],p[7])),y1=Math.floor(Math.max(ay,p[4],p[7]));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const u=((x-ax)*dy-(y-ay)*dx)/area,v=((y-ay)*bx-(x-ax)*by)/area;
      if(u<0||v<0||u+v>1)continue;
      const z=az+u*bz+v*dz,id=y*width+x;
      if(z>depth[id]){depth[id]=z;shade[id]=value;}
    }
  }
}
function frame(meshes,w,h,relief,phi) {
  const depth=new Float32Array(w*h).fill(-1e5);
  const shade=new Uint8Array(w*h);
  const raw=Buffer.alloc(w*h*3);
  meshes.forEach((mesh,j)=>{
    const x=relief?(j%4+(j<4?.5:1))*w/4:(j+.5)*w/3;
    const y=relief?(j<4?.26:.74)*h:h/2;
    rasterize(mesh,depth,shade,w,x,y,phi,relief,relief?5.45:7.6);
  });
  const offsets=[-4,4,-w*4,w*4,w*5+5,-w*5-5,w*5-5,-w*5+5];
  for(let n=0;n<w*h;n++){
    if(!shade[n]){raw[n*3]=22;raw[n*3+1]=39;raw[n*3+2]=58;continue;}
    let ao=0;
    for(const k of offsets) ao+=Math.min(1,Math.max(0,(depth[n+k]-depth[n]-1)/5));
    const v=shade[n]*(1-.042*ao);
    raw[n*3]=v;raw[n*3+1]=v*.93;raw[n*3+2]=v*.82;
  }
  return raw;
}
for(const [name,w,h,set] of [['figures',1536,608,figures],['medals',1440,720,medals]]){
  if(!set.length) continue;
  const meshes=set.map(parse),mp4=join(out,name+'.mp4');
  if (!process.argv.includes('--extract')) {
    if(stage==='before' && !trial && existsSync(mp4)) throw Error('Retain the reviewed baseline. Use --extract.');
    const encoder=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',w+'x'+h,
    '-framerate',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','3','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',mp4],
    {stdio:['pipe','inherit','inherit'],windowsHide:true});
    const finished=once(encoder,'close');
    for(let n=0;n<samples;n++){
    if(!encoder.stdin.write(frame(meshes,w,h,name==='medals',2*Math.PI*n/samples))) await once(encoder.stdin,'drain');
  }
    encoder.stdin.end();
    if((await finished)[0]!==0)throw Error('Video encoding failed');
  }
  // Decode completed H.264 files. Each column is 30 degrees further around.
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries',
    'stream=width,height,nb_read_frames,duration,codec_name,avg_frame_rate','-of','json',mp4],{windowsHide:true})).streams[0];
  if(+probe.nb_read_frames!==samples||probe.width!==w||probe.height!==h||probe.codec_name!=='h264'
    ||probe.avg_frame_rate!==fps+'/1'||Number(probe.duration)!==samples/fps)throw Error(name);
  const {width,height,nb_read_frames,duration}=probe;
  records.video[name]={width,height,duration,nb_read_frames,sha256:hash(readFileSync(mp4)),angles:[]};
  const isMedal=name==='medals';
  if(isMedal) Object.assign(records.video[name],{codec:probe.codec_name,frameRate:probe.avg_frame_rate,
    start:medalStart,axis:'+Y',pivotMm:[0,0,2],pixelsPerMm:5.45});
  const frames=[];
  for(let n=0;n<samples;n+=8){
    const still=execFileSync('ffmpeg',['-v','error','-i',mp4,'-vf','select=eq(n\\,'+n+')'+(isMedal?'':',scale=600:-1'),'-frames:v','1','-f','image2pipe','-c:v','png','-'],{windowsHide:true,maxBuffer:8*1024*1024});
    const angle={frame:n,deg:n*360/samples};
    if(trial) writeFileSync(join(out,String(angle.deg).padStart(3,'0')+'.png'),still);
    if(isMedal) angle.pngSha256=hash(still);
    records.video[name].angles.push(angle);
    const label=String(n*360/samples).padStart(3,'0')+' deg';
    const j=n/8,x=(j%3)*604,y=Math.floor(j/3)*(Math.round(h*600/w)+30);
    const note=Buffer.from(`<svg width="90" height="25"><text x="6" y="18" fill="#A4F2F5" font-family="Arial" font-size="16">${label}</text></svg>`);
    const thumb=isMedal?await sharp(still).resize(600).png().toBuffer():still;
    frames.push({input:thumb,left:x,top:y+26},{input:note,left:x,top:y});
  }
  await sharp({create:{width:1808,height:4*Math.round(h*600/w)+116,channels:3,background:'#102544'}})
    .composite(frames).jpeg({quality:93}).toFile(join(out,name+'.jpg'));
  console.log(name,probe);
}
if(!process.argv.includes('--extract')) writeFileSync(join(out,'audit.json'),JSON.stringify(records,null,2)+'\n');
