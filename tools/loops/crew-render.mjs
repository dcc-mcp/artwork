// Original WeChat loops. Run from the artwork root with node tools/loops/crew-render.mjs.
import { Resvg } from '@resvg/resvg-js';
import gifenc from 'gifenc';
import sharp from 'sharp';
import { read,save,svg,png,base,system,rect,oval } from '../art.mjs';
import { roles,palette } from '../specialists/vector.mjs';
import { ink,phase,sin,group,N,beat,spark,stroke,disk } from './crew-ink.mjs';
import { listen,build,joint,paint } from './crew-workshop.mjs';
import { jump,tune,light,record } from './crew-studio.mjs';

const font={fontFiles:[base+'font/BuddyInkDisplay.ttf'],loadSystemFonts:false,defaultFontFamily:'Buddy Ink Display'};
const album='wechat/crew/';
const captions=read(album+'meanings.csv').toString().trim().split(/\r?\n/).slice(1);
const acts=[listen,build,joint,paint,jump,tune,light,record];
// Choose an expressive second frame for the 120 px thumbnail and the proof.
const offsets=[14,25,27,19,14,15,26,25];
const W=240,wh=W*W;
const frames=Array.from({length:N},(_,i)=>i);
const raster=(body,w,h,scale=1)=>new Resvg(svg('小C和伙伴',w,h,body),{font,fitTo:{mode:'width',value:w*scale}}).render().pixels;

// Measure all poses before framing. A single transform per act avoids camera pumping.
function fit(scenes) {
  let x0=300,x1=0,y0=250,y1=0;
  for(const img of scenes) {
    const pixels=raster(group(30,30,img),300,250);
    for(let k=0;k<300*250;k++){
      if(pixels[k*4+3]<80)continue;
      const x=k%300,y=Math.floor(k/300);
      x0=Math.min(x,x0); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y);
    }
  }
  if(x0<=0||x1>=299||y0<=0||y1>=249) throw Error('Outside stage');
  const scale=Math.min(1.12,218/(x1-x0),164/(y1-y0));
  return img=>group(120-scale*((x0+x1)/2-30),91-scale*((y0+y1)/2-30),img,0,scale);
}
function lettering(caption,t,accent) {
  const count=caption.length,space=count===2?58:51;
  return [...caption].map((ch,j)=>{
    const i=j-(count-1)/2;
    const hop=beat(t,3+2*j,8+2*j,9+2*j,15+2*j);
    const glyph=(x,y,fill)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Buddy Ink Display" font-size="46" fill="'+fill+'" stroke="'+fill+'" stroke-width="1.15">'+ch+'</text>';
    return group(120+space*i,201-4*hop+1.1*sin(phase(t,2)+i),glyph(1.2,20,accent)+glyph(0,17,ink),i*3+2*sin(phase(t)+j),1+.045*hop);
  }).join('');
}

// Resolve supersampled premultiplied edges over white, then dilate the silhouette
// in a circular neighbourhood. Never flatten the exterior against a matte.
const rim=[];
for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++)if(x*x+y*y<=13)rim.push(y*W+x);
function sticker(source,id) {
  const hi=raster(source,W,W,2),out=new Uint8Array(wh*4);
  const bits=new Uint32Array(out.buffer);
  for(let i=0;i<wh;i++){
    const x=i%W,y=Math.floor(i/W),k=(2*y*W+x)*8;
    const sum=j=>hi[k+j]+hi[k+4+j]+hi[k+8*W+j]+hi[k+8*W+4+j];
    const a=sum(3);
    if(a<240)continue;
    if(Math.min(x,y,W-1-x,W-1-y)<7)throw Error(id+' crop '+[x,y]);
    for(const d of rim)if(!bits[i+d])bits[i+d]=0xffffffff;
    for(let j=0;j<3;j++)out[i*4+j]=Math.min(255,Math.round((sum(j)+1020-a)/4));
    out[i*4+3]=255;
  }
  return out;
}

function encode(images,maxColors) {
  // A stable palette for all frames keeps the flat shell and the lettering from flickering.
  const samples=new Uint8Array(wh*N*4/16);
  let end=0;
  for(const [f,img] of images.entries())for(let i=f%16;i<wh;i+=16) {
    if(img[4*i+3]!==255)continue;
    samples.set(img.subarray(4*i,4*i+4),end);end+=4;
  }
  const palette=gifenc.quantize(samples.slice(0,end),maxColors-2,{format:'rgb565'});
  palette.unshift([255,255,255]);
  const gif=gifenc.GIFEncoder();
  for(const [f,img] of images.entries()) {
    const indices=gifenc.applyPalette(img,palette,'rgb565');
    for(let i=0;i<wh;i++)indices[i]=img[i*4+3]?indices[i]+1:0;
    gif.writeFrame(indices,W,W,{palette:f?null:[[0,0,0],...palette],repeat:0,
      transparent:true,transparentIndex:0,dispose:2,colorDepth:Math.log2(maxColors),
      delay:[30,30,40][f%3]});
  }
  gif.finish();
  return Buffer.from(gif.bytes());
}

const panels=[], completed=[];
let board=rect(0,0,1120,560,0,system.theme.light.inset);
for(const [i,row] of captions.entries()){
  const [no,name,label]=row.split(','),id=['chick',...roles][i];
  if(no!==String(i+1).padStart(2,'0')||name!==system.profiles[id].pet)throw Error('Wrong role '+row);
  const scenes=frames.map(f=>acts[i](f));
  const stage=fit(scenes), accent=i?palette(id).shell:system.color.butter;
  const images=frames.map(f=>{
    const t=(f+offsets[i]-1)%N;
    return sticker(stage(scenes[t])+lettering(label,t,accent),no+'/'+t);
  });
  let buffer;
  for(const colors of [128,64,32]){
    buffer=encode(images,colors);
    if(buffer.length<=460*1024)break;
  }
  if(buffer.length>500000)throw Error('GIF exceeds upload limit '+no);
  const meta=await sharp(buffer,{animated:true}).metadata();
  if(meta.width!==W||meta.pageHeight!==W||meta.pages!==N||meta.loop!==0||!meta.hasAlpha||meta.delay.some((d,j)=>d!==[30,30,40][j%3]))
    throw Error('Invalid timing or transparency '+no);
  const input=await sharp(buffer,{page:1,pages:1}).png().toBuffer();
  const x=i%4*280,y=Math.floor(i/4)*280;
  board+=rect(x+6,y+6,268,268,18,system.theme[i%4===1||i%4===2?'dark':'light'].panel);
  panels.push({input,left:x+20,top:y+20});
  completed.push(['gif/'+no+'.gif',buffer],['thumb/'+no+'.png',await sharp(input).resize(120).png().toBuffer()]);
  console.log(no,id,label,buffer.length);
}
if(captions.length!==8)throw Error('Incomplete crew');
const portrait=group(-12,-10,listen(14,true),0,1.19);
const cover=svg('小C',240,208,portrait);
const {paper}=system.color;
const banner=rect(0,0,750,400,0,paper)
  +oval(375,446,634,229,'#F9D494')
  +oval(364,225,140,13,'#EDB771')
  +group(189,-8,listen(15),0,1.49)
  +[[build,24,30,81,.69],[joint,26,45,218,.64],[paint,18,171,249,.56],
    [jump,9,291,253,.72],[tune,17,449,244,.59],[light,24,581,185,.68],
    [record,20,581,49,.65]].map(([act,t,x,y,s])=>
    oval(x+113*s,y+179*s,s*82,8,'#F1BC78')+group(x,y,act(t),0,s)).join('')
  +spark(148,65,13,22)+spark(577,58,10,-17)
  +stroke('M32 96l-5 -12M38 73l8 9',system.color.tab,6)
  +disk(730,307,7,system.color.coral)+disk(40,245,7,system.color.tab);
for(const [name,w,h,art] of [['banner',750,400,svg('小C和伙伴',750,400,banner)],['cover',240,240,cover],['icon',50,50,cover]]){
  const image=await sharp(png(art,w*2)).resize(w,h,{fit:'contain',background:'#00000000'}).png().toBuffer();
  if(image.length>(w===50?100000:500000))throw Error('Oversize '+name);
  completed.push([name+'.png',image]);
}
const backing=png(svg('小C和伙伴',1120,560,board),1120);
const proof=await sharp(backing).composite(panels).png().toBuffer();
for(const [name,bytes] of completed)save(album+name,bytes);
save('proofs/crew-stickers.png',proof);
