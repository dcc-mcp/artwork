// From art-r4: node tools/loops/pm-render.mjs [01 02 ...]
// Optional --review <directory> writes the audit and contact sheets there.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import gifenc from 'gifenc';
import { Resvg } from '@resvg/resvg-js';
import { draw, scenes } from './pm-scenes.mjs';
import { G } from './pm-actor.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const pm=join(root,'studio/wechat/pm');
const font={loadSystemFonts:false,fontFiles:[join(root,'studio/font/BuddyInkDisplay.ttf')],defaultFontFamily:'Buddy Ink Display'};
const data=readFileSync(join(pm,'meanings.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(row=>row.split(','));
assert.equal(data.length,16);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const side=240, pixels=side*side, raw={width:side,height:side,channels:4};
const args=process.argv.slice(2), reviewIndex=args.indexOf('--review');
const review=reviewIndex===-1?null:resolve(args.splice(reviewIndex,2)[1]);
if(review) mkdirSync(review,{recursive:true});
for(const d of ['gif','gif-thumb']) mkdirSync(join(pm,d),{recursive:true});

function svg(body,w,viewBox,lettering=false) {
  const doc='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+w+'" viewBox="'+viewBox+
    '" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>';
  return new Resvg(doc,{font:lettering?font:{loadSystemFonts:false}}).render().pixels;
}

// Measure the union of all poses; a single transform per film prevents camera pumping.
function fit(poses) {
  let l=160,r=0,t=160,b=0;
  for(const body of poses){
    const p=svg(body,160,'-40 -40 320 320');
    for(let y=0,i=3;y<160;y++) for(let x=0;x<160;x++,i+=4) if(p[i]>20){
      l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1);
    }
  }
  assert(l&&t&&r<160&&b<160);
  const k=Math.min(224/(2*(r-l)),174/(2*(b-t)));
  return body=>G(120-k*(l+r-40),94-k*(t+b-40),0,body,k);
}

// Hard GIF alpha with a rounded white keyline. Antialiased fill edges are
// matted against that same outline, never a dark or transparent pixel.
function sticker(body,lettering) {
  const p=svg(body,side,'0 0 240 240');
  const dst=Buffer.alloc(p.length);
  const stride=side*4;
  for(let j=0;j<pixels;j++){
    const i=j*4;
    const layer=lettering[i+3]?lettering:p,alpha=layer[i+3];
    if(alpha<15) continue;
    if(alpha<255 || !p[i-1] || !p[i+7] || !p[i+3-stride] || !p[i+3+stride] || layer===lettering){
      for(let y=-3;y<=3;y++) for(let x=-3;x<=3;x++) if(x*x+y*y<=10)dst[i+4*(y*side+x)+3]=255;
    }
    dst[i+3]=255;
  }
  for(let i=0;i<dst.length;i+=4) if(dst[i+3]){
    const layer=lettering[i+3]?lettering:p;
    for(let j=0;j<3;j++) dst[i+j]=Math.min(255,layer[i+j]+255-layer[i+3]);
  }
  return dst;
}
function caption(id,text){
  const color=[3,4,11,13].includes(id)?'#A5203B':'#251E40';
  const size=Math.min(41,Math.floor(224/text.length));
  return svg('<text x="120" y="'+(212+size*.34)+'" text-anchor="middle" fill="'+color+
    '" stroke="'+color+'" stroke-width="0.62" font-family="Buddy Ink Display" font-size="'+size+'">'+text+'</text>',
    side,'0 0 240 240',true);
}
function encode(frames,n){
  const sample=Buffer.concat(frames.filter((_,i)=>i%7===0));
  const palette=[[0,0,0],[255,255,255],...gifenc.quantize(sample,n-2,{format:'rgb565'})];
  const table=new Uint8Array(65536);
  const gif=gifenc.GIFEncoder(),check=[];
  for(const [idx,frame] of frames.entries()){
    const out=new Uint8Array(pixels);
    const reference=Buffer.alloc(pixels*4);
    for(let j=0,i=0;j<pixels;j++,i+=4){
      if(!frame[i+3])continue;
      const r=frame[i],g=frame[i+1],b=frame[i+2],key=((r>>3)<<11)|((g>>2)<<5)|(b>>3);
      if(!table[key]){
        let d=Infinity;
        for(let k=1;k<palette.length;k++){
          const c=palette[k],err=(c[0]-r)**2+(c[1]-g)**2+(c[2]-b)**2;
          if(err<d){table[key]=k;d=err;}
        }
      }
      out[j]=table[key];
      const c=palette[out[j]];
      reference[i]=c[0];reference[i+1]=c[1];reference[i+2]=c[2];reference[i+3]=255;
    }
    check.push(sha(reference));
    gif.writeFrame(idx?out.subarray(0,side*186):out,side,idx?186:side,{palette:idx===0?palette:null,delay:idx%3===2?40:30,
      transparent:true,transparentIndex:0,dispose:idx?2:1,repeat:0});
  }
  gif.finish();
  return {bytes:Buffer.from(gif.bytes()),check,colors:palette.length};
}

if(review)assert(!args.length,'Full review requires all 16 scenes');
const report=[];
for(const [index,[num,text,meaning]] of data.entries()){
  const id=index+1;
  if(args.length&&!args.some(a=>Number(a)===id))continue;
  const [story,count,peak]=scenes[index];
  const poses=Array.from({length:count},(_,i)=>draw(id,i/count));
  const place=fit(poses),lettering=caption(id,text);
  const frames=poses.map(pose=>sticker(place(pose),lettering));
  // Render the unused endpoint to catch accidental one-way motion.
  const end=sticker(place(draw(id,1)),lettering);
  const seam=end.reduce((n,value,i)=>n+Number(Math.abs(value-frames[0][i])>24),0);
  assert(seam===0,'Endpoint does not close: '+num+' '+seam);
  // The initial image establishes the persistent title. Keep the white
  // keyline continuous as disposal changes to background on frame 1.
  for(let i=0;i<186*side*4;i+=4){
    if(!frames[1][i+3]&&frames[0][i+3]){
      frames[0].fill(255,i,i+4);
      frames[1].fill(255,i,i+4);
    }
  }
  let result;
  for(const n of [64,52,42,36,30,24,20]){
    result=encode(frames,n);
    if(result.bytes.length<=460*1024)break;
  }
  const {bytes,colors,check}=result;
  console.log(num,text,count,colors,bytes.length);
  assert(bytes.length<=500000,'GIF too large: '+num);
  const path=join(pm,'gif',num+'.gif');
  const decoder=sharp(bytes,{animated:true,failOn:'warning'});
  const info=await decoder.metadata();
  assert.equal(info.pages,count);
  assert.equal(info.pageHeight,side);
  assert.equal(info.width,side);
  assert.equal(info.loop,0);
  assert.deepEqual(info.delay,frames.map((_,i)=>i%3===2?40:30));
  const decoded=await decoder.ensureAlpha().raw().toBuffer();
  for(let i=0;i<count;i++)assert.equal(sha(decoded.subarray(i*pixels*4,(i+1)*pixels*4)),check[i],num+' frame '+i);
  assert.equal(new Set(check).size,count);
  const thumb=await sharp(decoded.subarray(peak*pixels*4,(peak+1)*pixels*4),{raw}).resize(120,120).png().toBuffer();
  writeFileSync(path,bytes);
  writeFileSync(join(pm,'gif-thumb',num+'.png'),thumb);
  report.push({num,text,meaning,story,count,peak,colors,seam,bytes:bytes.length,sha256:sha(bytes),thumbSha256:sha(thumb),frames:check});
}
assert(report.length>0);
if(review){
  const {proof}=await import('./pm-review.mjs');
  await proof(root,review,report);
}
