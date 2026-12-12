import {system, group, path, rect, oval, svg} from './art.mjs';

const {ink,signal,ivory} = system.color;

// One open frame and a folded foot, or a speech silhouette with two different eyes.
export function symbol(id, theme) {
  const fg = theme==='dark' ? ivory : ink;
  const accent = theme==='mono' ? fg : theme==='dark' ? signal : '#047DA4';
  if (id==='family') return (
    path('M10 84V12H44C67 12 83 25 87 45H69C66 34 56 28 44 28H28V66Z',fg) +
    path('M20 84L36 68H45C56 68 65 63 69 53H87C84 71 67 84 45 84Z',fg) +
    path('M34 48L47 35L60 48L47 61Z',accent)
  );
  if (id==='desktop') return (
    path('M10 61V26Q10 13 23 13H73Q86 13 86 26V44L71 59V28H25V61Z',fg) +
    path('M10 68H44L61 51V69H86Q86 83 72 83H24Q10 83 10 68Z',accent) +
    path('M38 35L57 43L38 56Z',fg)
  );
  if (id!=='buddy') throw new Error(id);
  return `<path fill="${fg}" fill-rule="evenodd" d="M10 35Q10 14 31 14H64C80 14 88 26 88 43S79 72 61 72H54L34 86V72H31Q10 72 10 51Z M27 36Q27 33 30 33H37Q40 33 40 36V50Q40 53 37 53H30Q27 53 27 50Z M56 43C56 30 71 30 71 43C71 56 56 56 56 43Z"/>` +
    path('M60 82L70 72L80 82L70 92Z',accent);
}

// Outlined geometric capitals drawn on a 32-unit cap grid. No font dependency.
const letters = {
  A:[30,'M1 32L13 0H17L29 32M6 22H24'],
  B:[26,'M2 0H15C27 0 27 15 15 15H2H16C29 15 29 32 16 32H2Z'],
  C:[28,'M26 5C21 -2 1 -4 1 16S21 34 26 27'],
  D:[28,'M2 0H11C33 0 33 32 11 32H2Z'],
  E:[25,'M23 0H2V32H23M2 15H19'],
  G:[30,'M26 5C21 -2 1 -4 1 16S22 34 27 28V18H16'],
  K:[27,'M2 0V32M25 0L3 20M12 13L26 32'],
  M:[36,'M2 32V0H4L18 21L32 0H34V32'],
  N:[31,'M2 32V0H4L27 32H29V0'],
  O:[31,'M16 0C-4 0 -4 32 16 32S36 0 16 0Z'],
  P:[26,'M2 32V0H14C29 0 29 19 14 19H2'],
  S:[26,'M24 4C18 -2 2 -2 2 7C2 18 24 12 24 24C24 34 7 34 1 28'],
  T:[27,'M0 0H27M13.5 0V32'],
  U:[29,'M2 0V19C2 37 27 37 27 19V0'],
  Y:[29,'M0 0L14.5 17L29 0M14.5 17V32'],
  '-':[14,'M0 16H14']
};
export function wordmark(id, theme, label = system.products[id], emblem=symbol(id,theme)) {
  let x = 106, strokes = '';
  for(const ch of label.toUpperCase()) {
    if(ch===' '){x+=15; continue;}
    const [advance,d]=letters[ch];
    strokes += group(x,32,`<path d="${d}"/>`);
    x+=advance+9;
  }
  const suffix = `<g fill="none" stroke="${theme==='dark'?ivory:ink}" stroke-width="6.8" stroke-linecap="butt" stroke-linejoin="round">${strokes}</g>`;
  return svg(label,x+4,96,emblem+suffix);
}
export const app = id => svg(system.products[id],96,96,
  rect(0,0,96,96,22,ink)+group(4.8,id==='buddy'?3:4.8,symbol(id,'dark'),0.9));

// Independent workflow signs. Preserve the same ink on every host.
export function motif(type, c) {
  const line = (d,w=2.6)=>path(d,'none',c,w);
  const dot = (x,y,r=2.4)=>oval(x,y,r,r,c);
  const ring = (x,y,r)=>oval(x,y,r,r,'none',c,2.6);
  switch(type){
    case 'maya': return line('M12 30L20 13M25 12L35 23')+ring(10,34,4)+ring(22,9,4)+ring(37,26,4)+oval(35,31,10,4,'none',c,2);
    case 'blender': return line('M6 14L25 5L42 14V34L24 43L6 34ZM6 14L24 23L42 14M24 23V43M15 10L33 19V38')+dot(24,23,3);
    case 'houdini': return line('M7 37Q13 13 31 16C44 18 37 32 30 26M7 37Q10 16 20 10')+dot(24,7)+dot(37,9,3)+dot(43,19,2)+dot(40,34)+dot(11,39,3);
    case 'nuke': return rect(6,8,25,23,4,'none',c,2.6)+rect(17,17,25,23,4,'none',c,2.6)+line('M17 24L24 17M19 31L31 19M26 31L31 26',2);
    case 'unreal':return line('M6 15V8H15M33 8H42V15M6 33V40H15M33 40H42V33M14 24L24 14L34 24L24 34Z');
    case '3dsmax':return line('M5 14L24 5L43 14L24 23ZM5 24L24 33L43 24M5 34L24 43L43 34');
    case 'c4d':return [0,1,2].map(i=>[0,1,2].map(j=>rect(5+13*i,6+13*j-(i===2&&j===0?4:0),8,8,2,i===2&&j===0?c:'none',c,2.2)).join('')).join('');
    case 'zbrush':return line('M6 31C8 40 28 44 39 30Q43 25 41 21M6 25Q11 12 24 17M19 30L22 22L36 6Q43 3 41 10L27 26ZM23 21L28 25');
    default: throw new Error(type);
  }
}
