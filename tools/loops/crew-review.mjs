// Usage: node tools/loops/crew-review.mjs [proof-directory]
// Decode only the GIFs on disk. The contact sheets and animation are review aids.
import {join} from 'node:path';
import sharp from 'sharp';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {read,system} from '../art.mjs';
import {roles} from '../specialists/vector.mjs';
const output=process.argv[2];
if(output)fs.mkdirSync(output,{recursive:true});
const save=(file,data)=>{if(output)fs.writeFileSync(join(output,file),data);};
const ids=['chick',...roles], W=240, wh=W*W, N=54;
const sha=b=>createHash('sha256').update(b).digest('hex');
const combined=[], bgs=[], results=[];
const preview=output?Buffer.alloc(960*480*N*3):null;
const board=await sharp(read('proofs/crew-stickers.png')).ensureAlpha().raw().toBuffer();
const thumbnail=async(bytes,w)=>sharp(bytes,{raw:{width:240,height:240,channels:4}}).resize(w).png().toBuffer();
const sheet=async(w,h,items)=>sharp({create:{width:w,height:h,channels:4,background:'#ffffff'}}).composite(items).png().toBuffer();
const tile=(input,left,top)=>({input,left,top});
const bg=(w,h,c)=>({create:{width:w,height:h,channels:4,background:c}});
for(let a=0;a<8;a++){
 const name=String(a+1).padStart(2,'0'),buf=read('wechat/crew/gif/'+name+'.gif');
 const gif=sharp(buf,{animated:true}),meta=await gif.metadata();
 const {data,info}=await gif.ensureAlpha().raw().toBuffer({resolveWithObject:true});
 assert.deepEqual([info.width,info.height,meta.pageHeight,meta.pages,meta.loop,meta.hasAlpha],[240,240*N,240,N,0,true]);
 assert.deepEqual(meta.delay,Array.from({length:N},(_,i)=>[30,30,40][i%3]));
 let margin=120,minWhite=wh,minArea=wh,minText=wh,bad=0,bad2=0,dist=[],motion=[],seen=new Set(), all=[],t1=0;
 for(let f=0;f<N;f++){
  const frame=data.subarray(f*wh*4,(f+1)*wh*4),prev=data.subarray(((f+N-1)%N)*wh*4);
  seen.add(sha(frame));
  const theme=system.theme[a%4===1||a%4===2?'dark':'light'];
  const panel=Buffer.from(theme.panel.slice(1),'hex');
  let white=0,area=0,changed=0,letter=0,d=0;
  for(let i=0;i<wh;i++){
   const x=i%W,y=Math.floor(i/W),k=i*4,alpha=frame[k+3];
   if(y<178){
    const delta=Math.abs(frame[k+3]-prev[k+3])+Math.abs(frame[k]-prev[k])+Math.abs(frame[k+1]-prev[k+1])+Math.abs(frame[k+2]-prev[k+2]);
    if(delta>24)changed++;
    d+=delta;
   }
   if(preview){
     const j=((480*f+Math.floor(a/4)*240+y)*960+(a%4)*240+x)*3;
     for(let ch=0;ch<3;ch++)preview[j+ch]=alpha?frame[k+ch]:panel[ch];
   }
   if(f===1){
     const j=((Math.floor(a/4)*280+20+y)*1120+a%4*280+20+x)*4;
     for(let ch=0;ch<3;ch++)if((alpha?frame[k+ch]:panel[ch])!==board[j+ch])t1++;
   }
   if(alpha===0)continue;
   if(alpha!==255)throw Error('intermediate alpha');
   area++;
   margin=Math.min(margin,x,y,239-x,239-y);
   if(frame[k]===255&&frame[k+1]===255&&frame[k+2]===255){white++;continue;}
   if(y>184&&frame[k]<100)letter++;
   for(const offset of [-1,1,240,-240,-241,241,239,-239])if(!frame[k+offset*4+3]){bad++;break}
   for(const offset of [-2,2,-480,480])if(!frame[k+offset*4+3]){bad2++;break}
  }
  minWhite=Math.min(white,minWhite);minArea=Math.min(minArea,area);minText=Math.min(minText,letter);dist.push(Math.round(d/1020));motion.push(changed);
  if(!output)continue;
  const bgc=(f+Math.floor(f/9))%2?'#10131B':'#FFFFFF',x=(f%9)*132,y=Math.floor(f/9)*132;
  const small=await thumbnail(frame,132);
  all.push(tile(bg(132,132,bgc),x,y),tile(small,x,y));
  if(f%6===0){
    const bx=(f/6)*144,by=a*144;
    combined.push(tile(bg(144,144,(a+f/6)%2?'#0D1728':'#FFF'),bx,by),tile(await thumbnail(frame,144),bx,by));
  }
  if(f===1){
    for(const side of [0,1]){
      const xx=(a%4)*240,yy=(Math.floor(a/4)*2+side)*240;
      bgs.push(tile(bg(240,240,side?'#000000':'#FFFFFF'),xx,yy),tile(await thumbnail(frame,240),xx,yy));
    }
  }
 }
 const thumbImage=await sharp(read('wechat/crew/thumb/'+name+'.png')).metadata();
 assert.deepEqual([thumbImage.width,thumbImage.height,thumbImage.hasAlpha],[120,120,true]);
 const med=[...dist].sort((a,b)=>a-b)[27];
 const report={name,id:ids[a],bytes:buf.length,frames:seen.size,margin,minWhite,minArea,minText,bad,bad2,proofMismatch:t1,seam:dist[0],med,max:Math.max(...dist),fast:dist.indexOf(Math.max(...dist)),minChange:Math.min(...motion),sha:sha(buf)};
 console.log(name,report.id,report.bytes,'bytes, margin',margin,'seam/median/max',dist[0],med,report.max);
 results.push({...report,delayMs:meta.delay,durationMs:meta.delay.reduce((a,b)=>a+b,0),dist,motion});
 if(output)save(name+'-all.png',await sheet(1188,792,all));
}
if(output)save('story.png',await sheet(1296,1152,combined));
if(output)save('contrast.png',await sheet(960,960,bgs));
save('report.json',Buffer.from(JSON.stringify(results,null,2)));
for (const r of results){
 assert.equal(r.frames,54);
 assert.ok(r.bytes<=460*1024 && r.bytes<=500000);
 assert.ok(r.margin>=3 && r.minArea>12000 && r.minText>350 && r.minWhite>1000);
 assert.equal(r.bad+r.bad2+r.proofMismatch,0);
 assert.ok(r.minChange>=400 && r.seam<r.max);
}
for(const [f,w,h] of [['cover',240,240],['icon',50,50],['banner',750,400]]){
 const buf=read('wechat/crew/'+f+'.png'),img=sharp(buf);
 const m=await img.metadata(),stats=await img.stats();
 console.log(f,m.width,m.height,buf.length,stats.isOpaque,m.hasAlpha);
 assert.ok(buf.length<=(f==='icon'?100000:500000));
 assert.deepEqual([m.width,m.height,stats.isOpaque],[w,h,f==='banner']);
}
console.log('verified white edges, timing, margins and captions on all 432 decoded frames');

if(preview){
 const delay=results[0].delayMs;
 const clip=await sharp(preview,{raw:{width:960,height:480*N,pageHeight:480,channels:3}})
   .webp({lossless:true,loop:0,delay,effort:2}).toBuffer();
 const decoded=sharp(clip,{animated:true}),m=await decoded.metadata();
 assert.deepEqual(m.delay,delay);
 assert.equal(m.loop,0);
 assert.equal(sha(await decoded.removeAlpha().raw().toBuffer()),sha(preview));
 save('crew-motion.webp',clip);
}
