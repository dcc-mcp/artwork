/** Frame-accurate motion graphics primitives. Coordinates are 1920×1080. */
import {createCanvas,GlobalFonts,loadImage} from '@napi-rs/canvas';
import {join} from 'node:path';
import {existsSync,readFileSync} from 'node:fs';
import {base,system,png} from '../art.mjs';

export const W=1920,H=1080,rate=60,T=Math.PI*2;
const office=process.env.WINDIR?join(process.env.WINDIR,'Fonts'):'';
export const sans='Studio Sans',bold='Studio Heavy',mono='Studio Mono',inkface='Studio Ink';
for(const [name,filename] of [
    [sans,process.env.BUDDY_CN_REGULAR||join(office,'msyh.ttc')],
    [bold,process.env.BUDDY_CN_BOLD||join(office,'msyhbd.ttc')],
    [mono,process.env.BUDDY_MONO||join(office,'consolab.ttf')],
    [inkface,join(base,'font','BuddyInkDisplay.ttf')]]){
  if(!existsSync(filename)||!GlobalFonts.registerFromPath(filename,name))throw Error('Missing font file for '+name);
}
export const canvas=createCanvas(W,H),g=canvas.getContext('2d');
export const {ink,paper,gold,cobalt,signal}=system.color;
export const {text:white,secondary:mist,canvas:navy,panel,inset,line,action:aqua,success:mint}=system.theme.dark;
export const clamp=t=>Math.max(0,Math.min(1,t));
export const mix=(a,b,t)=>a+(b-a)*t;
export const ease=t=>1-(1-clamp(t))**4;
export const smooth=t=>clamp(t)**2*(3-2*clamp(t));
export const pop=t=>1-Math.cos(clamp(t)*Math.PI*1.85)*((1-clamp(t))**4);
export const at=(s,a,b)=>clamp((s-a)/(b-a));
export const cache=new Map();
export async function art(key,rel,renderWidth=960){
  const file=join(base,rel);
  const data=readFileSync(file);
  const item=await loadImage(rel.endsWith('.svg')?png(data.toString('utf8'),renderWidth):data);
  cache.set(key,item);
}
export function layer(fn,opacity=1,x=0,y=0,scale=1,angle=0){
  if(opacity<=0||scale<=0)return;
  g.save();g.globalAlpha*=clamp(opacity);g.translate(x,y);g.rotate(angle);
  g.scale(scale,scale);fn();g.restore();
}
export function paint(fill,stroke,width=1){
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
}
export function rect(x,y,w,h,r,color,stroke,weight=1){
  g.beginPath();g.roundRect(x,y,w,h,r);paint(color,stroke,weight)
}
export function picture(src,x,y,w,h,r=0){
  const image=typeof src==='string'?cache.get(src):src;
  if(!image)throw Error('Missing film asset '+src);
  h??=w*image.height/image.width;
  g.save();
  if(r){rect(x,y,w,h,r);g.clip()}
  g.drawImage(image,x,y,w,h);
  g.restore()
}
export function label(copy,x,y,size,fill=white,family=bold,align='left',spacing=0){
  g.font=size+'px "'+family+'"';
  g.letterSpacing=spacing+'px';
  g.textAlign=align;g.textBaseline='alphabetic';
  g.fillStyle=fill;g.fillText(copy,x,y);
  return g.measureText(copy).width;
}
export function rise(copy,x,y,size,t,fill=white,family=bold,align='left',spacing=0){
  const e=ease(t);
  layer(()=>{rect(x-(align==='center'?W:10),y-size*1.18,align==='center'?W*2:W,size*1.48,0);g.clip();
    label(copy,x,y+(1-e)*size*1.24,size,fill,family,align,spacing)},clamp(t*4));
}
export function disc(x,y,r,fill,stroke,width=1){
  if(r<=0)return;
  g.beginPath();g.arc(x,y,r,0,T);paint(fill,stroke,width)
}
export function diamond(x,y,r,color,turn=0){
  layer(()=>rect(-r*.72,-r*.72,r*1.44,r*1.44,r*.125,color),1,x,y,1,Math.PI/4+turn);
}
export function path(points,stroke,width=1){
  g.beginPath();g.moveTo(...points[0]);
  for(const p of points.slice(1)){
    if(p.length===2)g.lineTo(...p);
    else if(p.length===4)g.quadraticCurveTo(...p);
    else g.bezierCurveTo(...p);
  }
  paint(null,stroke,width);
}
export function grad(x,y,x2,y2,stops){
  const f=g.createLinearGradient(x,y,x2,y2);
  for(const [a,b] of stops)f.addColorStop(a,b);
  return f
}
export function fill(color){g.fillStyle=color;g.fillRect(0,0,W,H)}
export function orbit(x,y,r,rad,color,w=4,offset=-Math.PI/2){
  g.beginPath();g.arc(x,y,r,offset,offset+rad);paint(null,color,w)
}
export function plate(src){
  picture(src,0,0,W,H)
}
export function backdrop(t){
  fill(grad(0,H,W,0,[[0,'#0A1629'],[.48,'#102544'],[1,'#193A54']]));
  const o=g.createRadialGradient(1240+Math.sin(t)*55,435,3,1235,430,890);
  o.addColorStop(0,'#1C638080');o.addColorStop(1,'#0D213000');fill(o);
}
export function track(x,y,w,t,fg=aqua,n=9){
  const p=clamp(t);
  const a=w/(n-1);
  path([[x,y],[x+w,y]],'#93AAC671',2);
  path([[x,y],[x+p*w,y]],fg,3);
  for(let i=0;i<n;i++){
    const phase=i/(n-1),active=1-clamp(Math.abs(p-phase)*22);
    diamond(x+a*i,y,5+6*active,phase<=p?fg:'#879AB2');
  }
  diamond(x+p*w,y,13,gold);
}
export function arrow(x,y,w,color,width=4){
  const a=w*.35;
  path([[x,y],[x+w,y]],color,width);
  path([[x+w-a,y-a],[x+w,y],[x+w-a,y+a]],color,width);
}
export function fitText(copy,x,y,max,size,color,font=bold,align='left'){
  g.font=size+'px "'+font+'"';g.letterSpacing='0px';
  const factor=Math.min(1,max/g.measureText(copy).width);
  label(copy,x,y,size*factor,color,font,align)
}
