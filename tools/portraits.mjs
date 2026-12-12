import sharp from 'sharp';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=fileURLToPath(new URL('../studio/portraits/',import.meta.url));
const poses=['idle','thinking','searching','executing','waiting','success','failed','speaking','blink'];
const roster=process.argv.slice(2);
const ids=roster.length?roster:['classic','fold','chick'];
const bounds=(raw,w,h)=>{
  const xs=new Array(w).fill(0),ys=new Array(h).fill(0);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(raw[(y*w+x)*4+3]>=150){xs[x]++;ys[y]++;}
  }
  const [left,top]=[xs,ys].map(counts=>counts.findIndex(n=>n>=4));
  const right=xs.findLastIndex(n=>n>=4),bottom=ys.findLastIndex(n=>n>=4);
  if(right-left<.48*w||bottom-top<.60*h) throw Error('Incomplete cell');
  return {left:Math.max(0,left-2),top:Math.max(0,top-2),
    width:Math.min(w-1,right+2)-Math.max(0,left-2)+1,
    height:Math.min(h-1,bottom+2)-Math.max(0,top-2)+1};
};
// Each portrait has a fixed transparent cell. Keep the crown, curl and tab clear.
for(const id of ids){
  if(!['classic','fold','chick'].includes(id)) throw Error(id);
  const name='sources/'+id+'-grid.png';
  const source=readFileSync(join(dir,name));
  const {width:w,height:h,hasAlpha}=await sharp(source).metadata();
  if(!hasAlpha||w!==h) throw Error(name);
  const cuts=({classic:[0,418,836,w],fold:[0,431,823,w],chick:[0,418,836,w]})[id];
  const rows=[0,Math.round(h/3),Math.round(2*h/3),h];
  const manifest={id,source:name,sha256:createHash('sha256').update(source).digest('hex'),poses:{}};
  for(const [index,pose] of poses.entries()){
    const x=index%3,y=Math.floor(index/3);
    const cell={left:cuts[x],top:rows[y],width:cuts[x+1]-cuts[x],height:rows[y+1]-rows[y]};
    const raw=await sharp(source).extract(cell).raw().toBuffer();
    const crop=bounds(raw,cell.width,cell.height);
    const square=sharp(raw,{raw:{width:cell.width,height:cell.height,channels:4}})
      .extract(crop).resize(244,244,{fit:'contain',background:'#00000000'})
      .extend({top:6,bottom:6,right:6,left:6,background:'#00000000'});
    const fn=id+(index?'-'+pose:'');
    const png=await square.clone().png({compressionLevel:9}).toBuffer();
    const webp=await square.clone().webp({quality:94,alphaQuality:100}).toBuffer();
    writeFileSync(join(dir,fn+'.png'),png);
    writeFileSync(join(dir,fn+'.webp'),webp);
    manifest.poses[pose]={image:fn,cell,crop};
  }
  writeFileSync(join(dir,id+'.json'),JSON.stringify(manifest,null,2)+'\n');
}
