import { join } from 'node:path';
import sharp from 'sharp';
import { base, read, save, svg, png, rect, path, oval, group, system } from '../art.mjs';
import { effectivePolicy } from './policies.mjs';
import { palette, blend } from './palette.mjs';
import { workflow } from '../adapters/layout.mjs';
import { illustrations } from '../adapters/illustrations.mjs';
import { scenes } from './scenes.mjs';
import { readout } from './readouts.mjs';

const files = ['msyh.ttc','msyhbd.ttc','segoeui.ttf','segoeuib.ttf','arial.ttf','tahoma.ttf','consola.ttf','consolab.ttf'];
const fonts = {loadSystemFonts:false, defaultFontFamily:'Microsoft YaHei',
  fontFiles:[...files.map(f=>join(process.env.WINDIR || 'C:/Windows','Fonts',f)),join(base,'font/BuddyInkDisplay.ttf')]};
const catalog = JSON.parse(read('ui/hosts/profiles.json'));
export const hosts = catalog.hosts.map(effectivePolicy);
export const version = catalog.version;
export const byId = id => hosts.find(h=>h.id===id);
export const ink = system.theme.light.text, muted = system.theme.light.secondary;
export const accent = system.theme.light.action, line = system.theme.light.line;
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function text(x,y,s,size,color=ink,bold=false,anchor='start',font='Microsoft YaHei') {
  return `<text x="${x}" y="${y}" font-family="${font}, Microsoft YaHei" font-size="${size}" font-weight="${bold ? 700 : 400}" fill="${color}" text-anchor="${anchor}">${escape(s)}</text>`;
}
export const mono=(x,y,s,z=16,c=muted,a='start')=>text(x,y,s,z,c,false,a,'Consolas');
export const label=(x,y,s,z=18,c=ink,a='start')=>text(x,y,s,z,c,true,a,'Segoe UI');
export const rule=(x,y,x2,y2,c=line,w=1)=>path('M'+x+' '+y+'L'+x2+' '+y2,'none',c,w);
export const image=(data,x,y,w,h)=>`<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet" href="data:image/png;base64,${data.toString('base64')}"/>`;
// Pre-size transparent originals with a proper downsampling filter for small proof cells.
const portraits = new Map();
for (const [id, pose] of Object.values(scenes)) {
  const key = id + (pose === 'idle' ? '' : '-' + pose);
  if (portraits.has(key)) continue;
  const original = read('portraits/' + key + '.png');
  portraits.set(key, {
    small: await sharp(original).resize(46,46).png().toBuffer(),
    large: await sharp(original).resize(128,128).png().toBuffer(),
  });
}
export function actor(id,pose,x,y,size) {
  const art=portraits.get(id+(pose==='idle'?'':'-'+pose));
  return image(size<=48?art.small:art.large,x,y,size,size);
}
export function saveSheet(id,title,w,h,body) {
  const source=svg('DCC Buddy · '+title,w,h,body);
  save('ui/hosts/proofs/'+id+'.png',png(source,w,fonts));
}
export const mark = (x,y,w) => image(png(read('brand/buddy/lockup-light.svg').toString(),640),x,y,w,96*w/421);
export function pageTop(w,h,n,title,sub) {
  return rect(0,0,w,h,0,system.theme.light.canvas)+mark(52,30,206)+rule(282,39,282,66,'#AFBDCB')+
    text(305,61,'宿主界面设计',20,muted,true)+mono(w-54,59,'STUDIO   /   '+version+'     '+String(n).padStart(2,'0'),18,muted,'end')+
    text(52,140,title,44,ink,true)+text(54,182,sub,21,muted)+rule(52,211,w-52,211,'#C4D1DE')+
    rule(52,h-65,w-52,h-65,'#C4D1DE')+text(54,h-27,'设计样张  ·  对话与场景均为示例  ·  实际主题、快捷键和停靠位置由宿主决定',17,muted)+
    mono(w-54,h-27,'DCC BUDDY   /   HOST STUDIES',16,muted,'end');
}
const widthOf=(s,size)=>Array.from(s).reduce((n,c)=>n+size*(c.charCodeAt(0)>255?1:.58),0);
const chevron=(x,y,c)=>path('M'+x+' '+y+'l4 4 4 -4','none',c,1.6);
export function strip(x,y,w,h,c) {
  const keys=['canvas','panel','inset','accent'];
  return keys.map((key,i)=>rect(x+w*i/4,y,w/4,h,0,c[key])).join('')+rect(x,y,w,h,0,'none','#10254435',1);
}

export function illustration(id,mode,x,y,w,h) {
  if (id === 'davinci') {
    const bars=['#70C1E3','#D8ABB6','#E4C78D','#93CCA7'];
    let s=rect(0,0,280,144,6,'#101113');
    for(let i=0;i<13;i++)s+=rule(10+i*21,10,10+i*21,i%3===0?22:16,'#85898F');
    for(let i=0;i<4;i++)s+=rect(10+65*i,30,62,38,2,bars[i])+rect(10+65*i,75,62,45,2,blend(bars[i],'#101113',.57));
    for(let i=0;i<126;i++){const a=2+12*Math.abs(Math.sin(i/5)*Math.cos(i/13));s+=rule(13+i*2.04,97-a,13+i*2.04,97+a,'#C9E6D2');}
    return group(x,y+(h-w*.51)/2,s+rule(142,13,142,133,'#FF894F',2)+path('M135 9h14l-7 9Z','#FF894F'),w/280);
  }
  return image(png(workflow(id,mode,illustrations[id]),560),x,y,w,h);
}

function ribbon(p,c,w) {
  const {id,surface}=p;
  let out=rect(0,0,w,44,0,c.panel)+rule(0,44,w,44,c.line);
  out+=text(15,28,'记录',14,c.muted)+text(68,28,'对话',14,c.text,true)+rect(56,41,52,3,0,c.focus);
  out+=rect(w-85,6,73,32,p.radius,c.inset,c.line,1)+text(w-74,27,'简洁',13,c.text)+chevron(w-32,20,c.muted);
  const band=['graph','network','parameters'].includes(surface);
  const stack=['rollout','properties'].includes(surface);
  out+=rect(0,45,w,44,0,band?c.inset:c.panel);
  if (stack) out+=rect(8,49,w-16,36,p.radius,c.canvas,c.line,1);
  if (['channels','tree','inspector','details'].includes(surface)) out+=rect(0,45,3,44,0,c.focus);
  if (['shelf','layers','docker'].includes(surface)) out+=rect(w-4,45,4,44,0,c.accent);
  const start=stack?17:13;
  out+=label(start,72,p.name,15,c.text)+text(w-46,72,p.panel,p.uiSize,c.muted,false,'end')+
    path('M'+(w-15)+' 62v8h-14m4 -5l-5 5 5 5','none',c.link,1.8)+rule(0,89,w,89,band?c.accent:c.line,band?2:1);
  const [who,pose]=scenes[id];
  out+=rect(0,90,w,62,0,c.panel)+actor(who,pose,10,98,46);
  out+=text(63,114,system.profiles[who].person,16,c.text,true)+text(63,136,p.example,13,c.muted);
  out+=oval(w-62,121,4,4,c.success)+text(w-15,126,'已连接',12,c.muted,false,'end')+rule(0,152,w,152,c.line);
  return out;
}
export function composer(p,c,x,y,w,h=108,focus=false) {
  const mod=p.submitMode==='ctrlEnter', target=p.input==='pen'?48:44;
  let out=rect(0,0,w,h,p.radius,c.inset,focus?c.focus:c.line,focus?2:1);
  const running=['thinking','searching','speaking','executing','waiting'].includes(scenes[p.id][1]);
  out+=text(13,26,running?'描述任务…':'继续对照',14,running?c.muted:c.text);
  if(focus)out+=rule(10,11,10,30,c.focus,2);
  out+=text(12,h-19,mod?'Ctrl + Enter  发送':'Enter  发送',13,c.muted);
  if (w>380) out+=text(mod?134:103,h-19,mod?'Enter  换行':'Shift + Enter  换行',12,c.muted);
  const cx=w-target/2-8,cy=h-target/2-8;
  out+=rect(cx-target/2,cy-target/2,target,target,p.radius,c.action);
  out+=running?rect(cx-6,cy-6,12,12,1,c.onAction):path('M'+cx+' '+(cy+8)+'v-16m-7 7 7 -7 7 7','none',c.onAction,2.4);
  return group(x,y,out);
}
export function sidePanel(p,mode,h=633,focus=false) {
  const c=palette(p[mode],mode),w=p.width, [who,pose,prompt,answer,detail,state]=scenes[p.id];
  const gap=p.density==='compact'?10:14;
  const bubble=widthOf(prompt,14)+30;
  const [context,offset]=readout(p,c,{text,mono,rule});
  let out=rect(0,0,w,h,0,c.canvas)+ribbon(p,c,w)+context;
  out+=rect(w-gap-bubble,168+offset,bubble,38,p.radius,c.inset)+text(w-gap-13,193+offset,prompt,14,c.text,false,'end');
  out+=text(gap,235+offset,answer,15,c.text,true)+text(gap,260+offset,detail,14,c.text);
  const imageHeight=h-454-offset;
  out+=rect(gap,278+offset,w-2*gap,imageHeight,p.radius,c.panel,c.line,1);
  out+=illustration(p.id,mode,gap+5,281+offset,w-2*gap-10,imageHeight-6);
  const tone=pose==='waiting'?c.warning:pose==='failed'?c.danger:pose==='success'?c.success:c.link;
  out+=oval(gap+5,h-151,3.5,3.5,tone)+text(gap+16,h-146,state,13,tone);
  out+=composer(p,c,gap,h-124,w-2*gap,110,focus);
  return out+rect(0,0,w,h,0,'none','#10254444',1);
}
