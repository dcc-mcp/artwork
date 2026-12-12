/** Offline, fixed-rate sampler. Asset roots are read-only. Outputs stay beside this script's studio. */
import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {target,states,frames,seconds,fps,width,height,centers,top,size,
        scene,sheets,poster,digest} from './state-art.mjs';

const video=join(target,'states.mp4'),proof=join(target,'cel-review.png');
const mode=process.argv[2]||'build';
assert(['build','verify'].includes(mode),'Expected build or verify');
const count=frames*states.length;
const ffmpeg=process.env.FFMPEG||'ffmpeg',ffprobe=process.env.FFPROBE||'ffprobe';
const common=['-nostdin','-v','error','-xerror'];
const options={windowsHide:true,stdio:['ignore','pipe','inherit']};
async function* timeline(){
  for(const [k,state] of states.entries()){
    const draw=scene(k,await sheets(state));
    for(let i=0;i<frames;i++)yield draw(i);
  }
}
async function encode(path){
  const child=spawn(ffmpeg,[...common,'-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,
    '-framerate',String(fps),'-i','pipe:0','-map_metadata','-1','-an',
    '-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_trc','bt709',
    '-color_primaries','bt709','-color_range','tv','-c:v','libx264','-pix_fmt','yuv420p',
    '-threads','4','-preset','fast','-crf','15','-g',String(frames),'-keyint_min',String(frames),
    '-sc_threshold','0','-movflags','+faststart','-y',path],
    {...options,stdio:['pipe','ignore','inherit']});
  const done=once(child,'close');
  try{
    for await(const canvas of timeline()){
      // Copy Skia's mutable pixel view before drawing the next cel.
      if(!child.stdin.write(Buffer.from(canvas.data())))await once(child.stdin,'drain');
    }
    child.stdin.end();
    assert.equal((await done)[0],0,'Encoder failed');
  }finally{
    if(child.exitCode===null)child.kill();
  }
}
function metadata(path){
  const probe=JSON.parse(execFileSync(ffprobe,['-v','error','-show_entries',
    'stream=codec_name,width,height,avg_frame_rate,r_frame_rate,pix_fmt,nb_frames,duration,time_base:frame=pts,key_frame',
    '-of','json',path],{windowsHide:true}));
  assert.equal(probe.streams.length,1);
  const s=probe.streams[0];
  assert.deepEqual([s.codec_name,s.width,s.height,s.pix_fmt,s.avg_frame_rate,s.r_frame_rate,+s.nb_frames,+s.duration],
    ['h264',width,height,'yuv420p','60/1','60/1',count,seconds]);
  assert.equal(probe.frames.length,count);
  const [n,d]=s.time_base.split('/').map(Number);
  for(const [i,f] of probe.frames.entries()){
    assert.equal(f.pts*n*fps,i*d,'Frame time '+i);
    if(i%frames===0)assert.equal(f.key_frame,1,'Missing state keyframe '+i);
  }
}
// Frame-size boundaries are independent of stdout pipe chunks.
async function* decoded(path){
  const child=spawn(ffmpeg,[...common,'-i',path,'-map','0:v','-vf','scale=iw/2:ih/2:flags=area',
    '-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],options);
  const done=once(child,'close');
  const data=Buffer.alloc(width*height*3/4);
  let at=0;
  try{
    for await(const chunk of child.stdout){
      let p=0;
      while(p<chunk.length){
        const len=Math.min(chunk.length-p,data.length-at);
        chunk.copy(data,at,p,p+len);
        p+=len;at+=len;
        if(at===data.length){yield data;at=0;}
      }
    }
    assert.equal(at,0);
    assert.equal((await done)[0],0,'Decoder failed');
  }finally{
    if(child.exitCode===null)child.kill();
  }
}
function compare(expected,actual,x,roi){
  let error=0,index=0;
  for(let y=top;y<top+size;y+=2){
    let a=(y*width+x-size/2)*4;
    let b=(y*width/2+x-size/2)*1.5;
    for(let i=0;i<size;i+=2,a+=8){
      for(let c=0;c<3;c++){
        const p=a+c,q=p+width*4;
        const mean=(expected[p]+expected[p+4]+expected[q]+expected[q+4])/4;
        const value=actual[b++];
        roi[index++]=value;
        error+=Math.abs(value-mean);
      }
    }
  }
  return error/index;
}
async function verify(path){
  metadata(path);
  const ref=timeline(),seen=new Set(),roi=Buffer.alloc(size*size*3/4);
  let worst=0,i=0;
  for await(const bytes of decoded(path)){
    const source=(await ref.next()).value.data();
    for(const x of centers){
      const mae=compare(source,bytes,x,roi);
      assert(mae<6,`Frame ${i}, column ${x}, RGB error ${mae}`);
      worst=Math.max(worst,mae);
      seen.add(digest(roi));
    }
    i++;
  }
  assert.equal(i,count);
  assert.equal(seen.size,count*centers.length,'Repeated decoded portrait region');
  console.log(JSON.stringify({frames:i,fps,seconds,distinctDecodedRegions:seen.size,maxMeanError:worst}));
}

const pending=join(target,'.states-'+process.pid+'.mp4');
if(mode==='build'){
  mkdirSync(target,{recursive:true});
  await encode(pending);
}
await verify(mode==='build'?pending:video);
const review=await poster();
if(mode==='build'){
  writeFileSync(proof,review);
  renameSync(pending,video);
}else assert.equal(digest(readFileSync(proof)),digest(review),'Poster mismatch');
for(const p of [video,proof]){
  const bytes=readFileSync(p);
  console.log(digest(bytes),bytes.length,p===video?'states.mp4':'cel-review.png');
}