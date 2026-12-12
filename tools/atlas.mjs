/** Build translucent sRGB sprites from the rendered rigs. No frame duplication. */
import sharp from 'sharp';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {base,system} from './art.mjs';
import {actors} from './promo/story.mjs';

const source=resolve(process.argv[2]);
const option=process.argv[3]||'build';
const profile=process.argv[4];
if(profile && (!actors.some(a=>a.id===profile) || option!=='build')) throw Error('Select a known actor with build');
const out=join(base,'portraits/motion');
const size=128,columns=12,rows=10,frames=columns*rows;
const width=size*columns,height=size*rows;
const humans=['idle','thinking','searching','executing','waiting','success','failed','speaking'];
const pets=['mcp','cua'];
const sha=b=>createHash('sha256').update(b).digest('hex');
const srgb=Uint8Array.from({length:256},(_,i)=>{
  const f=i/255;
  return Math.round(255*(f<.0031308?12.92*f:1.055*f**(1/2.4)-.055))
});
const manifest={product:'DCC Buddy',parent:system.version,format:'webp',cell:size,columns,rows,frames,
  fps:60,durationMs:2000,layout:'row-major',oneShot:['success','failed'],dispatch:pets,
  fallback:'../<id>.json',actors:{}};
sharp.concurrency(2);
async function frame(id,state,index){
  const pet=pets.includes(state);
  const p=join(source,pet?'pets-60':'humans',id,state,String(index).padStart(3,'0')+'.png');
  const raw=await sharp(p).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {width:w,height:h,channels}=raw.info;
  if(w!==h||channels!==4)throw Error(p);
  // Maya Hardware supplies linear RGBA. Cycles writes display-ready sRGB.
  // Keep the shoulder arc inside the square but leave the crown and ribbon uncropped.
  for(let y=0,n=0;y<h;y++)for(let x=0;x<w;x++,n+=4){
    let alpha=raw.data[n+3];
    if(!alpha)continue;
    if(!pet){
      for(let j=0;j<3;j++)raw.data[n+j]=srgb[raw.data[n+j]];
      const shoulder=w*(.973-.54*(x/w-.50)**2);
      alpha=Math.round(alpha*Math.min(1,Math.max(0,shoulder-y)));
      raw.data[n+3]=alpha;
    }
    if((x===0||y===0||x===w-1||y===h-1)&&alpha>128)throw Error('Subject touches edge in '+p);
  }
  const tile=await sharp(raw.data,{raw:{width:w,height:h,channels:4}}).resize(size-4,size-4,{kernel:'lanczos3'})
    .extend({top:2,bottom:2,left:2,right:2,background:'#00000000'}).raw().toBuffer();
  return tile;
}

function metrics(data){
  const single=size*size*4, bytes=size*4;
  const tiles=[];
  for(let i=0;i<frames;i++){
    const f=Buffer.alloc(single);
    const origin=(Math.floor(i/columns)*size*width+i%columns*size)*4;
    for(let y=0;y<size;y++){
      const start=origin+y*width*4;
      data.copy(f,y*bytes,start,start+bytes);
    }
    tiles.push(f);
  }
  const unique=new Set(tiles.map(sha)).size;
  let first;
  const diffs=tiles.map((tile,i)=>{
    const before=tiles[(i+tiles.length-1)%tiles.length];
    let count=0,diff=0;
    for(let j=0;j<tile.length;j+=4){
      const a=tile[j+3],b=before[j+3];
      if(a>127)count++;
      if(!a&&!b)continue;
      const x=j/4%size,y=Math.floor(j/(4*size));
      if((x===0||x===size-1||y===0||y===size-1)&&a>0)throw Error('Unsafe atlas gutter');
      diff+=Math.abs(a-b)+Math.abs(tile[j]*a-before[j]*b)/255+
        Math.abs(tile[j+1]*a-before[j+1]*b)/255+Math.abs(tile[j+2]*a-before[j+2]*b)/255;
    }
    if(count<2600||count>15000)throw Error('Unsafe alpha '+count);
    if(!i)first=count;
    return diff/single
  });
  const seam=diffs.shift();
  const range=diffs.sort((a,b)=>a-b);
  return {unique,firstFrameInk:first,
    medianDelta:+range[59].toFixed(4),p95Delta:+range[113].toFixed(4),
    maxDelta:+range.at(-1).toFixed(4),seamDelta:+seam.toFixed(4)};
}
async function readback(file,oneShot){
  const encoded=readFileSync(file);
  const {data,info}=await sharp(encoded).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==width||info.height!==height)throw Error('Wrong atlas dimensions');
  const quality=metrics(data);
  if(quality.unique!==frames||(!oneShot&&quality.seamDelta>Math.max(2,quality.p95Delta*1.8))){
    throw Error(JSON.stringify({file,quality}))
  }
  return {bytes:encoded.length,sha256:sha(encoded),...quality};
}
async function build(id,state){
  const tiles=[];
  for(let start=0;start<frames;start+=6){
    const group=await Promise.all(Array.from({length:6},(_,i)=>frame(id,state,i+start)));
    for(const tile of group){
      const i=tiles.length;
      tiles.push({input:tile,raw:{width:size,height:size,channels:4},left:i%columns*size,top:Math.floor(i/columns)*size});
    }
  }
  const encoded=await sharp({create:{width,height,channels:4,background:'#00000000'}})
    .composite(tiles).webp({quality:88,alphaQuality:95,smartSubsample:true,effort:5}).toBuffer();
  mkdirSync(join(out,id),{recursive:true});
  writeFileSync(join(out,id,state+'.webp'),encoded);
}

const parts=option==='humans'?humans:option==='pets'?pets:[...humans,...pets];
if(!['build','verify','humans','pets','ledger'].includes(option))throw Error('Unknown atlas task');
const order=actors.flatMap(({id})=>parts.map(state=>({id,state})));
for(const {id} of actors)manifest.actors[id]={};
let cursor=0;
async function work(){
  while(cursor<order.length){
    const {id,state}=order[cursor++];
    if(!['verify','ledger'].includes(option) && (!profile||id===profile))await build(id,state);
    const file=join(out,id,state+'.webp');
    if(!existsSync(file))throw Error('Missing '+file);
    const audit=await readback(file,manifest.oneShot.includes(state));
    manifest.actors[id][state]=audit;
    console.log(id,state,audit.unique,audit.bytes,'median',audit.medianDelta,'seam',audit.seamDelta);
  }
}
await Promise.all([work(),work(),work()]);
if(parts.length===10){
  for(const {id} of actors){
    manifest.actors[id]=Object.fromEntries(parts.map(s=>[s,manifest.actors[id][s]]));
  }
  const artifact=join(out,'manifest.json');
  const contents=JSON.stringify(manifest,null,2)+'\n';
  if(option==='verify'){
    if(contents!==readFileSync(artifact,'utf8'))throw Error('Motion manifest drift');
  }else writeFileSync(artifact,contents)
}
