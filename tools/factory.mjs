import { rect, path, group, oval, save, png, system } from './art.mjs';
import { petFragment } from './pets.mjs';
import { roles } from './specialists/index.mjs';

const args=process.argv.slice(2);
if(args.length>1 || (args.length && args[0]!=='--specialists')) throw new Error('Usage: node tools/factory.mjs [--specialists]');
const specialistsOnly=args[0]==='--specialists';

const {plum,ink,blush,ivory,amber,coral}=system.color;
const millimetres=(w,h,art)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}" stroke-linejoin="round" stroke-linecap="round">
${art}
</svg>`;
const layer=(id,g)=>`<g id="${id}">${g}</g>`;
const cut='#FF00AA',stitch='#087990';
const edge=(d,c=cut,w=.2)=>path(d,'none',c,w);
const product = (id,desc,key=false)=>{
  const file='merch/flat/'+desc+'-';
  const w=key?54:62,h=key?62:62,x=w/2,y=h/2;
  const design=petFragment(id,'idle');
  const ground=roles.includes(id)?system.color.paper:'#B7E6E2';
  const field=key?oval(x,34,22,22,ground):rect(0,0,w,h,0,ground);
  const art=field+group(key?9.5:8,key?16.5:8,design,key?35/128:46/128);
  const knives=oval(x,y,x-2,y-2,'none',cut,.1)+(key?oval(x,7,1.75,1.75,'none',cut,.1):'');
  save(file+'print.svg',millimetres(w,h,layer('PRINT',art)));
  if(!specialistsOnly) {
    save(file+'cut.svg',millimetres(w,h,layer('CutContour',knives)));
    if(key) save(file+'white.svg',millimetres(w,h,layer('WhiteInk',oval(x,34,21.8,21.8,'#000000'))));
  }
  save(file+'proof.png',png(millimetres(w,h,art+knives),w*16));
};
const note=(x,y,t)=>`<text x="${x}" y="${y}" font-family="Arial" font-size="3.7" fill="${ink}">${t}</text>`;
const cross=(x,y)=>group(x,y,edge('M-3 0H3M0 -3V3','#AB5B00',.3));
const pawCenters = [[-46,43],[46,43]];
function embroidery(classic){
  let out='';
  for(const s of [-1,1]){
    if(classic) out+=group(23*s,0,
      rect(-17,-19,34,43,10,ivory,ink,1.4)+oval(0,7,10,14,ink)+oval(-3,1,3.2,4,ivory)
      +edge(s>0?'M-8 -8L7 -14':'M8 -8L-7 -14',ink,3.6));
    else out+=group(24*s,3,oval(0,0,13,17,plum)+oval(-4,-6,4,4.5,ivory));
    out+=oval(41*s,classic?29:23,10,5,blush);
  }
  return out+(classic?edge('M-9 26Q-8 34 0 29Q8 34 9 26',plum,3.5)+
    path('M-61 50Q0 63 61 50L55 56Q49 61 40 61H-40Q-49 61 -55 56Z',coral)
    :oval(-2,22,5,5.5,blush,plum,2.4));
}
function plush(id,code){
  const classic=id==='classic', w=classic?140:138,h=classic?122:138,r=classic?30:69;
  const half=Number((w+h-4*r+Math.PI*r).toFixed(3)), depth=classic?78:72;
  const panel=(a,c)=>rect(-w/2-a,-h/2-a,w+2*a,h+2*a,r+a,'none',c,.23);
  const badge=classic?'M-22 0L-25 -21L-11 -14L0 -27L11 -14L25 -21L22 0Z':'M-21 -11H21V11H-21Z';
  const face=embroidery(classic);
  const panelPaths=panel(6,cut)+panel(0,stitch);
  const markers=pawCenters.map(([x,y])=>cross(x,y)).join('')+cross(0,-h/2)+cross(0,h/2)+cross(-w/2,0)+cross(w/2,0);
  const anchor=classic?edge('M-22 -61H22','#AA5600',.7):
    '<g transform="translate(34 -37) rotate(-38)">'+rect(-17,-7,34,14,2,'none','#AA5600',.4)+'</g>';
  const strip=rect(0,0,half+12,depth+12,0,'none',cut,.23)+rect(6,6,half,depth,0,'none',stitch,.23)
    +edge(`M${6+half/2} 0V6M${6+half/2} ${depth+6}v6`,ink,.35);
  const pieces=group(91,111,panelPaths+markers+anchor+face)+group(256,111,panelPaths)
    +group(22,198,strip+note(14,24,'C  /  SIDE BAND   x2     '+half+' x '+depth+' mm     TOP  >  SIDE  >  BASE')+note(14,44,'Join short edges. Leave 50 mm open on back lower seam.'))
    +group(306,222,oval(0,0,22,22,'none',cut,.23)+oval(0,0,16,16,'none',stitch,.23))
    +group(377,233,edge(badge,cut,.23)+(classic?edge('M-22 -5H22',stitch):rect(-17,-7,34,14,1,'none',stitch,.23)+rect(-12,-4,8,8,0,amber)))
    +note(282,254,'D  /  PAW  x4')+note(346,254,classic?'E  /  FELT  x2':'E  /  TAB  x2')
    +note(19,24,'A  /  FRONT   x1     EMBROIDER FIRST')+note(185,24,'B  /  BACK   x1     NO FACE')
    +note(342,43,code+'   '+id.toUpperCase()+'   /   P1')+note(342,55,'SCALE  1:1     mm     A3')
    +note(342,67,'PINK   CUT')+note(342,76,'TEAL   SEW')+note(342,85,'OCHRE   LOCATE')
    +note(342,110,'6 mm seam A - D')+note(342,120,classic?'E   5 mm insert':'E   4 mm seam')
    +note(342,138,'PILE   TOP TO BASE')+edge('M370 143V164M366 159L370 164L374 159',ink,.4)
    +note(300,273,'100 mm  /  CHECK BEFORE CUTTING')+edge('M300 279V285M300 282H400M400 279V285',ink,.4);
  save('merch/plush/'+code+'-pattern.svg',millimetres(420,297,pieces));
  save('merch/plush/'+code+'-embroidery.svg',millimetres(w,h,group(w/2,h/2,face)));
}
// A common two-panel, printed mini cushion for the supporting cast.
function cushion(id,code){
  const character=petFragment(id,'idle');
  const field=id==='chick'?'#D2F2F2':'#FFF6E5';
  const artwork=rect(0,0,152,152,0,field)+group(19,19,character,114/128);
  const circle=oval(0,0,75,75,'none',cut,.23)+oval(0,0,69,69,'none',stitch,.23);
  const notches=edge('M-75 0H-69M69 0H75M0 -75V-69M0 69V75',ink,.25);
  const paper=group(97,136,circle+notches+group(-57,-57,character,114/128))
    +group(264,136,circle+notches)
    +note(23,38,code+'   /   '+id.toUpperCase()+'   FRONT   x1     PRINT BEFORE CUTTING')
    +note(189,38,'BACK   x1     SOLID COLOR   /   NO PRINT')
    +note(23,235,'1 : 1    A3    mm     PINK   CUT      TEAL   SEW     6 mm SEAM ALLOWANCE     PILE DOWN     LEAVE 45 mm OPEN AT BOTTOM')
    +note(300,273,'100 mm  /  CHECK BEFORE CUTTING')+edge('M300 279V285M300 282H400M400 279V285',ink,.4);
  save('merch/plush/'+code+'-pattern.svg',millimetres(420,297,paper));
  save('merch/plush/'+code+'-print.svg',millimetres(152,152,artwork));
}
for(const [p,{sku}] of Object.entries(system.profiles)){
  if(specialistsOnly && !roles.includes(p)) continue;
  product(p,'M'+sku); product(p,'K'+sku,true);
  if(p==='classic'||p==='fold') plush(p,'P'+sku);
  else cushion(p,'P'+sku);
}
