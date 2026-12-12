
/** Render first-party SVG rigs and handwritten captions to transparent 30fps reaction loops. */
import {Resvg} from '@resvg/resvg-js';
import sharp from 'sharp';
import gifenc from 'gifenc';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {scenes} from './code-scenes.mjs';
import {ink,paper,ice,red,mint,sun,berry,word,part,path,box,sugar,bug,terminal,mitten,shoe,check,star} from './code-draw.mjs';

const studio=fileURLToPath(new URL('../../studio/',import.meta.url));
const dir=join(studio,'wechat/code');
const target=process.env.DCC_BUDDY_GIF_CHECK ? resolve(process.env.DCC_BUDDY_GIF_CHECK) : dir;
const font={fontFiles:[join(studio,'font/BuddyInkDisplay.ttf')],loadSystemFonts:false,defaultFontFamily:'Buddy Ink Display'};
const {GIFEncoder,quantize,applyPalette}=gifenc;
const titles=readFileSync(join(dir,'meanings.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(row=>row.split(','));
const length=54, dimension=240;
const stills=[.225,.55,.53,.48,.43,.46,.52,.31,.54,.67,.66,.65,.69,.60,.71,.66];
const flow=process.argv.slice(2).map(Number);
assert.equal(titles.length,scenes.length);
const hash=buf=>createHash('sha256').update(buf).digest('hex');
sharp.concurrency(2);
const raster=(content,view,width,height=width)=>new Resvg(
  '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="'+view+
  '" stroke-linecap="round" stroke-linejoin="round">'+content+'</svg>',{font}).render();
function bounds(pixels,w,h) {
  let x=w,y=h,right=-1,bottom=-1;
  for(let row=0;row<h;row++)for(let col=0;col<w;col++){
    if(pixels[4*(row*w+col)+3]<70)continue;
    x=Math.min(x,col);y=Math.min(y,row);right=Math.max(right,col);bottom=Math.max(bottom,row);
  }
  assert.ok(x>0&&y>0&&right<w-1&&bottom<h-1&&right>=x);
  return [x,y,right,bottom];
}
const multiple = new Map([[2,['It works on','my machine']],[3,['不是 Bug，','是特性']],[12,['最终版','_final_v8']],[16,['谁写的？','我写的。']]]);
function makeCaption(number,title){
  const lines=multiple.get(number)??[title];
  assert.equal(lines.join(number===2?' ':'').replaceAll(' ',''),title.replaceAll(' ',''));
  const dual=lines.length===2;
  const text=lines.map((s,i)=>{
    const fs=dual?(number===2?29:28):40;
    return word(240,70+i*36,s,fs,ink,ink,.9);
  }).join('');
  const image=raster(text,'0 0 480 150',480,150);
  const [l,t,r,b]=bounds(image.pixels,480,150);
  const scale=Math.min(219/(r-l+1),(dual?(number===16||number===3?61:56):33)/(b-t+1));
  const h=scale*(b-t+1), y=231-h;
  const paint=(t,i)=>word(240,70+i*36,t,dual?(number===2?29:28):40,
    (dual&&i===1&&number!==12)||[4,6,7,13].includes(number)?berry:ink,
    (dual&&i===1&&number!==12)||[4,6,7,13].includes(number)?berry:ink,.9);
  return {y,art:part(120-(l+r)*.5*scale,y-t*scale,0,scale,scale,lines.map(paint).join(''))};
}
const outline=source=>{
  const pixels=source.pixels;
  const out=new Uint8Array(pixels.length);
  const offsets=[];
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)if(i*i+j*j<=8)offsets.push(4*(i+j*240));
  for(let i=0;i<pixels.length;i+=4){
    const alpha=pixels[i+3];
    if(alpha<112)continue;
    for(let k=0;k<3;k++)out[i+k]=Math.min(255,pixels[i+k]+255-alpha);
    out[i+3]=255;
    if(pixels[i-4+3]===255&&pixels[i+4+3]===255&&pixels[i-960+3]===255&&pixels[i+960+3]===255)continue;
    for(const off of offsets)if(pixels[i+off+3]<112)out.fill(255,i+off,i+off+4);
  }
  return out;
};
function encode(frames,colors){
  const gif=GIFEncoder();
  const sample=Buffer.concat(frames.filter((_,i)=>i%7===0).map(v=>Buffer.from(v)));
  const palette=quantize(sample,colors,{format:'rgba4444',oneBitAlpha:true});
  const idx=palette.findIndex(c=>!c[3]);
  assert.ok(idx>=0);
  for(const [i,rgba] of frames.entries()){
    const indices=applyPalette(rgba,palette,'rgba4444');
    gif.writeFrame(indices,240,240,{palette:i===0?palette:undefined,transparent:true,transparentIndex:idx,delay:[30,40,30][i%3],repeat:0,dispose:2});
  }
  gif.finish();
  return Buffer.from(gif.bytes());
}
for(const sub of ['gif','thumb'])mkdirSync(join(target,sub),{recursive:true});
const book=[];
const board=[];
for(const [i,[id,title,meaning]] of titles.entries()){
  const n=i+1;
  if(flow.length&&!flow.includes(n))continue;
  const expr=makeCaption(n,title);
  const content=Array.from({length},(_,i)=>scenes[n-1](i/length));
  const extents=content.map(body=>bounds(raster(body,'-80 -110 400 400',400).pixels,400,400));
  const [x,y,right,bottom]=[0,1,2,3].map(k=>(k>=2?Math.max:Math.min)(...extents.map(t=>t[k]))-(k%2?110:80));
  const scale=Math.min(220/(right-x+1),(expr.y-18)/(bottom-y+1));
  const center=120-(x+right)*.5*scale;
  const top=9+(expr.y-17-(bottom-y+1)*scale)*.6-y*scale;
  const frames=content.map(body=>{
    const raw=raster(part(center,top,0,scale,scale,body)+expr.art,'0 0 240 240',240);
    return outline(raw);
  });
  let buf=encode(frames,144);
  for(const colors of [104,80,60])if(buf.length>477000)buf=encode(frames,colors);
  assert.ok(buf.length<500000,id+' above 500 KB');
  writeFileSync(join(target,'gif',id+'.gif'),buf);
  const {data,info}=await sharp(buf,{animated:true}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.height,length*240);
  const unique=new Set();
  let margin=240;
  for(let k=0;k<length;k++){
    const sample=data.subarray(k*240*240*4,(k+1)*240*240*4);
    const [l,t,r,b]=bounds(sample,240,240);
    margin=Math.min(margin,l,t,239-r,239-b);
    unique.add(hash(sample));
  }
  assert.ok(margin>=3 && unique.size>=40,id+' margin='+margin+' unique='+unique.size);
  const poster=Math.round(stills[i]*length);
  const input=await sharp(buf,{page:poster,pages:1}).png().toBuffer();
  writeFileSync(join(target,'thumb',id+'.png'),await sharp(input).resize(120).png().toBuffer());
  const left=i%4*257, row=Math.floor(i/4), topEdge=row*257;
  board.push({input:Buffer.from('<svg width="252" height="252"><rect width="252" height="252" fill="'+((row+i)%2?'#20344D':'#FFFDF9')+'" rx="14"/></svg>'),left,top:topEdge},
    {input,left:left+6,top:topEdge+6});
  book.push({id,title,meaning,frames:length,unique:unique.size,ms:1800,bytes:buf.length,margin,poster,sha256:hash(buf)});
  console.log(id,title,buf.length,unique.size,'margin',margin,'scale',scale.toFixed(2));
}
if(flow.length)process.exit(0);
const proof=await sharp({create:{width:1023,height:1023,channels:3,background:'#D9E2ED'}}).composite(board).png().toBuffer();
writeFileSync(target===dir?join(studio,'proofs/code-stickers.png'):join(target,'code-stickers.png'),proof);
const hero=sugar({x:121,y:123,s:1.41,a:-8,pose:'wink',look:2})+terminal(140,184,1.12,6,'ok')+
   mitten(86,185,-15,1.32)+mitten(194,186,23,1.24)+star(197,61,16);
const cover=raster(hero,'0 0 240 240',240).asPng();
writeFileSync(join(target,'cover.png'),cover);
writeFileSync(join(target,'icon.png'),raster(sugar({x:120,y:133,s:1.64,pose:'wink'}),'0 0 240 240',50).asPng());
const banner=box(0,0,750,400,0,'#ffedbd','none')+
  path('M0 262Q182 204 414 258Q655 307 750 248V400H0Z','#94ddd8','none')+
  part(5,12,-6,1.48,1.48,hero)+part(372,36,5,1.4,1.4,scenes[12](.71))+
  star(349,79,21)+star(689,76,14)+star(378,319,22)+bug(423,272,1.12,.6,12);
const b=raster(banner,'0 0 750 400',750,400).asPng();
writeFileSync(join(target,'banner.png'),await sharp(b).removeAlpha().png({palette:true,quality:95}).toBuffer());
writeFileSync(join(target,'motion.json'),JSON.stringify({character:'classic',fps:30,frames:length,cycleMs:1800,delayMs:[30,40,30],book},null,2)+'\n');
