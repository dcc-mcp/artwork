import { system, group, oval, path, rect, save, svg } from './art.mjs';
import { pet } from './pets.mjs';
const {ink, signal, tab, gold, ivory, coral, violet}=system.color;
const wire=(d,c=ink,w=3)=>path(d,'none',c,w);
const pin=(x,y,c=gold,r=5)=>oval(x,y,r,r,c,ink,2);
const paper=path('M4 4L38 24L61 10L82 -24L111 -27L92 -15L75 25L121 0L84 45L55 52L26 32Z',ivory,ink,3)
  +wire('M38 24L55 52L75 25L61 10M82 -24L92 -15',ink,2);
const frame=(x,y,w,h,c)=>rect(x,y,w,h,6,c,ink,3);
const scenes={
  maya:group(3,43,paper)+wire('M11 52L40 69L65 76',violet,6)
    +pin(11,52)+pin(40,69)+pin(65,76)+oval(72,82,40,10,'none','#117783',3)
    +oval(109,56,15,15,'none',coral,3),
  blender:path('M9 30L63 7L118 30V86L63 109L9 86Z','#DAE9FF',ink,3)
    +path('M63 53L118 30V86L63 109Z','#78CBF6')
    +wire('M9 30L63 53L118 30V86L63 109V53M36 19L91 42V97M9 58L63 81L118 58')
    +pin(36,19)+pin(91,42)+pin(91,69)+pin(91,97),
  houdini:frame(3,88,42,16,ink)+wire('M24 83Q26 24 72 33C103 38 91 60 79 53M13 81Q5 23 61 12','#1882AB')
    +Array.from({length:31},(_,i)=>oval(30+3*i,64-1.35*i+17*Math.sin(i*.53),i%4+1,i%4+1,i%3?coral:violet)).join('')
    +pin(103,15,gold,7)+pin(65,8,tab,4),
  nuke:frame(4,10,64,50,tab)+oval(35,35,17,17,ivory,ink,2)
    +frame(53,42,69,50,ink)+oval(87,67,17,17,ivory)
    +wire('M34 60V86H65V98M89 92V98')+rect(49,97,56,14,5,coral,ink,2),
  unreal:frame(2,12,122,76,'#B8DFEB')+group(21,40,paper,.65)+wire('M4 104H124')
    +[16,64,110].map(x=>group(x,104,path('M-8 0L0 -8L8 0L0 8Z',gold,ink,2))).join(''),
  '3dsmax':[2,1,0].map(i=>group(0,i*24,path('M4 32L64 5L124 32L64 59Z',[ivory,tab,'#5FA3FB'][i],ink,3))).join('')
    +wire('M32 20L93 45M68 7L64 59M99 21L39 47',ink,1.8),
  c4d:Array.from({length:12},(_,i)=>group(5+31*(i%4),8+34*Math.floor(i/4)+5*Math.sin(i),frame(0,0,21,21,i%3===0?gold:tab)+wire('M3 9L9 4',ivory,2))).join(''),
  zbrush:oval(69,60,47,44,'#D8B0A4',ink,3)+wire('M43 65Q58 96 96 74M45 49Q56 39 61 48M76 48Q89 39 95 48','#9A5D57',5)
    +path('M4 100L12 76L61 17L73 27L25 86Z',gold,ink,3)+wire('M13 76L25 86M4 100L11 89',ink,4)
};
export function vignette(type) {
  const get=(id,pose)=>pet(id,pose).split('</title>')[1].split('</svg>')[0];
  const roles=type==='maya'||type==='c4d'||type==='nuke'||type==='unreal';
  return group(0,24,get('classic',roles?'work':'look'),1.15)+group(140,32,scenes[type])
    +group(261,24,get('fold',roles?'look':'work'),1.15);
}
for(const host of system.hosts){
  save('art/workflows/'+host.type+'.svg',svg(host.name+' / '+host.task,412,184,vignette(host.type)));
}
