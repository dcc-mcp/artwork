import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {join,resolve} from 'node:path';
import {existsSync,mkdirSync,readFileSync,writeFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadImage} from '@napi-rs/canvas';
import {png,read} from '../art.mjs';
import {workflow} from '../adapters/layout.mjs';
import {illustrations} from '../adapters/illustrations.mjs';
import {canvas,W,H,g,rate,art,at,cache} from './draw.mjs';
import {actors,studios,poses,specialists,shots,srt} from './story.mjs';
import {hook,ident,cast,chat,craft,host,result,endCard,wipe} from './scenes.mjs';

const [input,output,lang,mode]=process.argv.slice(2);
if(!output||!['zh','en'].includes(lang)||!['boards','preflight','master','chat'].includes(mode)){
  throw Error('node film.mjs <capture-root> <fresh-output> zh|en boards|preflight|master|chat');
}
const root=resolve(input),out=resolve(output),en=lang==='en';
const motionSheets=['idle','thinking','searching','mcp'];
const chatOnly=mode==='chat';
const sheetHashes=JSON.parse(read('portraits/motion/manifest.json')).actors.fold;
const samples=new Set(),frames=new Map();
const pad=i=>('00'+Math.floor(i)).slice(-3);
const relative=path=>path.replaceAll('\\','/');
const manifest={lang,mode,frames:[],takes:{},versions:{width:W,height:H,fps:rate}};
const jobs=[['buddyD','brand/buddy/lockup-dark.svg',1520],['buddyL','brand/buddy/lockup-light.svg',610],
  ['familyD','brand/family/lockup-dark.svg',830],['foldHero','portraits/sources/fold.png'],
  ...motionSheets.map(p=>[p,'portraits/motion/fold/'+p+'.webp']),
  ...actors.map(({id})=>[id+'idle','portraits/'+id+'.png']),
  ...specialists.map(key=>[key+'agent','pets/'+key+'/work.svg',260])];
// The film uses the same reviewed 2D states as the conversation component.
manifest.conversation={};
for(const key of motionSheets){
  const sha=createHash('sha256').update(read('portraits/motion/fold/'+key+'.webp')).digest('hex');
  if(sha!==sheetHashes[key].sha256)throw Error('Stale Fold atlas: '+key);
  manifest.conversation[key]=sha;
}
if(mode!=='preflight'){
  await Promise.all(jobs.map(row=>art(...row)));
  for(const [key] of studios){
    cache.set('flow-'+key,await loadImage(png(workflow(key,'dark',illustrations[key]),1260)));
  }
}
mkdirSync(out,{recursive:false});
async function take(path){
  samples.add(path);
  const ref=join(root,path);
  if(mode==='preflight'){
    if(statSync(ref).size<2000)throw Error(ref);
    return null;
  }
  if(!frames.has(path)){
    const image=await loadImage(ref);
    if(image.width/image.height !== 16/9)throw Error('source geometry '+path);
    frames.set(path,image);
    if(frames.size>6)frames.delete(frames.keys().next().value);
  }
  return frames.get(path)
}
async function clay(shot,frame){
  const final=shot==='team'?179:59;
  const i=shot==='orbit'?frame:Math.min(final,frame*.5);
  const file=shot==='orbit'?'sweep-c':i%1?'inbetween':'final-clay';
  if(mode==='boards'&&!existsSync(join(root,file,shot,pad(i)+'.png'))){
    const count=shot==='team'?180:shot==='orbit'?120:60;
    const still=i<count*.25?0:i<count*.75?count/2:count-1;
    return take('clay2/'+shot+'/'+pad(still)+'.png');
  }
  return take(file+'/'+shot+'/'+pad(i)+'.png')
}
async function pictureAt(frame,t){
  if(t<2)return clay('portrait',frame);
  if(t>=4&&t<10)return clay(actors[Math.floor((t-4)/2)].key,frame%120);
  if(t>=18&&t<40){
    const [s,e,a,b,,,,,tag]=shots.find(([s,e])=>s<=t&&e>t);
    const p=at(t,s,e);
    if(tag==='smile')return clay('portrait',16+frame-2310);
    if(tag==='props'||tag==='figures'){
      const i=tag==='props'?frame-1500:frame-1620;
      return take('proof-'+tag+'/display/shot-'+pad(i)+'.png');
    }
    return take('corrected/screen/'+frame+'.png');
  }
  if(t>=48&&t<50)return clay('orbit',frame-2880);
  if(t>=50&&t<52)return clay('team',207+frame-3000);
  if(t>=52&&t<54)return take('stage60/theatre/performance/'+pad(frame-3120)+'.png');
  return null
}

async function frameAt(f){
  const t=f/rate;
  const photo=await pictureAt(f,t);
  if(mode==='preflight')return;
  g.save();g.lineCap='round';g.lineJoin='round';g.imageSmoothingQuality='high';
  if(t<2)hook(t,photo,en);
  else if(t<4)ident(t-2,en);
  else if(t<10)cast((f%120)/rate,Math.floor((t-4)/2),photo,en);
  else if(t<18){
    const start=f>=840?840:f>=738?738:f>=690?690:600;
    const key={600:'idle',690:'thinking',738:'searching',840:'mcp'}[start];
    chat(t-10,en,{image:cache.get(key),index:(f-start)%120});
  }
  else if(t<40)craft(t,shots.find(row=>row[0]<=t&&t<row[1]),photo,en);
  else if(t<48)host((f%120)/rate,Math.floor((t-40)/2),en);
  else if(t<54)result(t-48,photo,en);
  else endCard(t-54,en);
  wipe(t);
  g.restore();
}

if(mode==='boards'){
  const boards=[0,.43,1.15,1.66,2.9,4.97,7.28,9.5,10.9,11.9,13.36,14.6,16.83,19.9,21.53,
    23.96,25.85,28.65,31.25,33.39,34.74,36.33,38.02,39.29,40.9,42.9,44.9,46.93,48.45,49,50.9,53.1,54.65,56.5,59.9];
  for(const t of boards){
    await frameAt(Math.round(t*rate));
    writeFileSync(join(out,'s'+('0000'+Math.round(t*100)).slice(-4)+'.png'),canvas.encodeSync('png'));
  }
}else{
  let encode,finished;
  if(mode==='master'||chatOnly){
    encode=spawn('ffmpeg',['-v','warning','-nostdin','-f','rawvideo','-pix_fmt','rgba','-video_size','1920x1080',
      '-framerate',String(rate),'-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-preset','fast',
      '-crf','14','-threads','7','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-pix_fmt','yuv420p',
      '-movflags','+faststart',join(out,'picture.mp4')],{stdio:['pipe','inherit','inherit'],windowsHide:true});
    finished=once(encode,'close');
  }
  try{
    for(let i=chatOnly?10*rate:0;i<(chatOnly?18:60)*rate;i++){
      await frameAt(i);
      if(encode&&!encode.stdin.write(Buffer.from(canvas.data())))await once(encode.stdin,'drain');
      if(i%120===0)console.log('frame',i,Math.floor(process.memoryUsage().rss/1048576),'MiB');
    }
  }finally{if(encode)encode.stdin.end()}
  if(encode&&(await finished)[0]!==0)throw Error('Picture encode failed');
  if(!chatOnly)writeFileSync(join(out,lang+'.srt'),srt(en));
}
manifest.frames=samples.size;
if(chatOnly)manifest.rendered={firstFrame:600,lastFrame:1079,frames:480};
for(const name of samples){
  const group=relative(name).split('/')[0];
  manifest.takes[group]??={files:0};manifest.takes[group].files+=1
}
manifest.storySha256=createHash('sha256').update(readFileSync(new URL('./story.mjs',import.meta.url))).digest('hex');
writeFileSync(join(out,'inventory.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(mode,lang,'sources',samples.size,'art',cache.size);
