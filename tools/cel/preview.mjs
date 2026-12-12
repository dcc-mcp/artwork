import {art,sharp,draw,ids} from './env.mjs';
import {human} from './actor.mjs';
import {join} from 'node:path';
const pieces=[];
for(const [row,id] of ids.entries()){
  const ref=join(art,'studio/portraits/'+id+'.png');
  const line=[{input:ref,left:0,top:0}];
  for(const [i,state] of ['idle','thinking','speaking','success'].entries()){
    line.push({input:await draw(human(id,state,.30),512).resize(256).png().toBuffer(),left:(i+1)*256,top:0});
  }
  const input=await sharp({create:{width:1280,height:256,channels:4,background:row===1?'#142338':'#f1f5f9'}}).composite(line).png().toBuffer();
  pieces.push({input,top:row*256,left:0});
}
await sharp({create:{width:1280,height:768,channels:4,background:'#fff'}}).composite(pieces).png().toFile(process.argv[2]||'compare.png');