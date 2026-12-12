import { join } from 'node:path';
import { fragment, product, roles, states, tool, view } from './index.mjs';
import { at, box, ink, line, palette, sheet, system } from './vector.mjs';

const {light,dark} = system.theme;
const names = {idle:'待机',look:'观察',work:'工作',happy:'开心',warn:'警示'};
const tools = {model:'线框笼',rig:'关节链',skin:'权重笔',anim:'关键帧',param:'旋钮',lookdev:'光球',code:'括号'};
const font = 'Microsoft YaHei';
export const fonts = {
  loadSystemFonts:false, defaultFontFamily:font,
  fontFiles:['msyh.ttc','msyhbd.ttc','consola.ttf'].map(f=>join(process.env.WINDIR||'C:/Windows','Fonts',f)),
};
const text = (x,y,t,size=18,c=ink,align='middle',bold=false,family=font) =>
  `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" text-anchor="${align}" font-weight="${bold?700:400}" fill="${c}">${t}</text>`;
const code = (x,y,t,align='middle',color=light.secondary) => text(x,y,t,17,color,align,false,'Consolas');
const place = (x,y,width,art) => at(x-width/2,y-width/2,art,width/128);
const rule = (x,y,w) => line(`M${x} ${y}h${w}`,light.line,1);
const canvas = (title,[w,h],art) => sheet(product+' / '+title,w,h,box(0,0,w,h,light.panel)+art);

export const proofSize = [1792,400];
export function proof() {
  const lineup = roles.map((role,i)=>{
    const cx = 176+240*i;
    const profile = system.profiles[role];
    return place(cx,162,232,fragment(role))
      + text(cx,321,profile.pet,22,ink,'middle',true)
      + code(cx,354,role);
  }).join('');
  return canvas('Idle',proofSize,lineup);
}

export const stateSize = [1664,1216];
const column = i => 240+i*212;
const panelY = 968;
const panelHeight = 124;
const sampleY = (panel,row) => panelY + panelHeight*panel + 36 + row*48;
export function samples() {
  return [light,dark].flatMap((theme,panel) => roles.flatMap((role,i)=>
    [24,32].flatMap((size,row)=>states.map((state,j)=>({
      role, state, size, panel:theme.panel, left:column(i)+(j-2)*38-size/2, top:sampleY(panel,row)-size/2,
    })))));
}

export function stateProof() {
  const labels = text(44,53,product,18,ink,'start',true)
    + roles.map((r,i)=>text(column(i),53,system.profiles[r].pet,19,ink,'middle',true)).join('');
  const grid = states.map((state,j)=>{
    const y=164+j*176;
    return text(44,y-1,names[state],19,ink,'start') + code(44,y+25,state,'start')
      + roles.map((r,i)=>place(column(i),y,155,fragment(r,state))).join('');
  }).join('');
  const strips = [light,dark].map((theme,panel)=>
    box(0,panelY+panel*panelHeight,stateSize[0],panelHeight,theme.panel)
    + [24,32].map((px,row)=>code(44,sampleY(panel,row)+5,px+' px','start',theme.secondary)).join('')
  ).join('');
  return canvas('States',stateSize,labels+rule(44,80,1576)+grid+strips+rule(44,panelY,1576));
}

export const guideSize = [1408,832];
export function guide(role) {
  const profile = system.profiles[role];
  const {shell,shade} = palette(role);
  const header = text(48,62,profile.pet,28,ink,'start',true)
    + text(204,61,profile.specialty,19,light.secondary,'start')
    + text(1360,59,product+'    /    '+profile.sku,18,light.secondary,'end');
  const elevations = ['front','side','back','tool'].map((angle,i)=>{
    const x = 212+i*328;
    const art = i===3?tool(role):view(role,angle);
    return place(x,248,i===3?160:288,art)
      + text(x,425,['正面','左侧','背面',tools[role]][i],18)
      + code(x,453,i===3?profile.props[0]:angle);
  }).join('');
  const strip = states.map((s,i)=>{
    const x=180+i*262;
    return place(x,608,182,fragment(role,s))+text(x,731,names[s],17)+code(x,756,s);
  }).join('');
  const footer = [shell,shade,ink].map((color,i)=>{
    const x=48+i*145;
    return box(x,788,23,17,color)+code(x+34,803,color,'start');
  }).join('')+code(1360,803,profile.id+'   /   R2','end');
  return canvas(profile.pet,guideSize,header+rule(48,92,1312)+elevations+rule(48,492,1312)+strip+footer);
}
