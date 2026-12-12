import {sharp,ids,states,out} from './env.mjs';
import {join} from 'node:path';
import {mkdirSync} from 'node:fs';
const dest=process.argv[2]||'cel-proof';
mkdirSync(dest,{recursive:true});
const dark='#142338',light='#f1f5f9';
const samples=[21,47,40,23,42,37,60,47,24,21];
const tiles=[],tiny=[],contact=[];
for(const [row,id] of ids.entries()){
  for(const [col,state] of states.entries()){
    const sheet=sharp(join(out,id,state+'.webp'));
    const frame=async(i,size)=>sheet.clone().extract({left:i%12*128,top:Math.floor(i/12)*128,width:128,height:128}).resize(size).png().toBuffer();
    tiles.push({input:await frame(samples[col],128),left:128*col,top:128*row});
    for(const [j,size] of [44,28].entries())tiny.push({input:await frame(samples[col],size),left:48*col+24-size/2,top:48*(row+j*3)+24-size/2});
    for(const [j,index] of [0,15,30,45,60,75,90,105,119].entries())
      contact.push({input:await frame(index,96),left:j*96,top:col*96});
  }
  await sheet(864,960,row===1?dark:light,contact.splice(0),id);
}
async function sheet(width,height,background,pieces,name){
  await sharp({create:{width,height,channels:4,background}}).composite(pieces).png().toFile(join(dest,name+'.png'));
}
await sheet(1280,384,light,tiles,'light');
await sheet(1280,384,dark,tiles,'dark');
await sheet(480,288,light,tiny,'compact');
