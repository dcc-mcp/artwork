import { system, group, path, rect, oval, svg } from './art.mjs';
import { duckFragment, specialist } from './team.mjs';
import { fragment } from './specialists/render.mjs';
const { ink, plum, coral, milk, ivory, tab, tabBack, amber, blush, gold, signal, cobalt } = system.color;
const line = (d, color=plum, weight=2.8) => path(d,'none',color,weight);
const shape = (d, fill, color=plum, weight=2.6) => path(d,fill,color,weight);
const part = (id, body) => `<g data-part="${id}">${body}</g>`;

function sugar() {
  return shape('M18 50Q18 34 33 33L80 29Q87 28 93 33L104 42Q110 47 110 56V90Q110 104 94 106L52 110Q43 111 36 106L23 96Q18 92 18 85Z',cobalt,ink)
    + path('M20 45Q21 35 34 34L80 30Q86 29 92 34L103 43L42 56Z','#78DDF9')
    + line('M23 46L40 57',ink,1.9)
    + shape('M38 61Q38 48 51 46L95 42Q110 41 110 56V91Q110 104 96 106L53 110Q38 111 38 97Z',signal,ink)
    + line('M45 61Q45 53 54 53L62 52','#AEF4FF',3.2)
    + shape('M18 88Q24 98 40 101Q67 104 110 92L110 100Q109 104 100 106Q54 117 36 111L19 100Q16 97 18 88Z',coral,ink,2.2)
    + line('M46 107Q68 109 95 102','#FFC88B',1.6);
}
function seed() {
  return group(0,0,[44,76].map(x=>oval(x,104,8,7,'#F6DAC0',plum,2.5)).join(''))
    + shape('M20 66C21 42 37 24 62 24C85 24 102 41 104 68C119 92 93 106 62 106S5 92 20 66Z',milk)
    + path('M18 82Q31 99 61 99T107 81C105 98 83 105 61 105Q25 105 18 82Z','#F3D6CF')
    + line('M37 43Q41 37 51 36','#FFFFFF',4.4);
}
function insignia(cube) {
  if(cube) return shape('M48 14L59 18L65 7L73 16L83 10L80 25Q66 29 53 28Z',gold,plum,2.5)
    + line('M57 24L67 23','#FFF4B6',2.2);
  return shape('M87 34L105 26L113 29L96 38L113 43L108 53L90 42Z',tabBack)
    + shape('M73 33L98 12Q102 9 105 12L113 24Q116 29 107 31L86 48Z',tab)
    + path('M102 32Q105 22 112 26Q113 28 107 30Z',tabBack)
    + shape('M82 33L90 26L97 34L89 41Z',amber,plum,1.9);
}
function eye(cube,side,pose,blink) {
  const c=cube?ink:plum;
  const x=cube?74+side*14:60+side*16;
  const y=cube?74-side*1.4:68;
  const socket=cube?rect(-10,-13,20,26,6,ivory,ink,1.9):'';
  if(pose==='happy'||blink) return group(x,y,socket+
    line(blink?'M-6 2Q0 4 6 2':'M-6 2Q0 -7 6 2',c,3.3));
  const focused = pose==='work';
  const brow=pose==='warn'?line(side===1?'M-5 -8L6 -5':'M-6 -5L5 -8',c,2.7)
    :focused?line(side===1?'M-6 -5L5 -10':'M-5 -10L6 -5',c,2.9):'';
  const dx=pose==='look'?(cube?3:-4):focused?-side:0;
  const dy=focused||pose==='warn'?5:pose==='look'?-2:1;
  const iris=oval(0,0,cube?5.8:8.4,cube?7.2:10.6,c)
    +oval(-1.6,-3,2.1,2.5,'#FFFFFF');
  return group(x,y,socket+group(dx,dy,iris)+group(0,cube?0:-8,brow));
}
function face(cube,pose,blink) {
  const c=cube?ink:plum;
  const mouth={
    warn: line('M-5 2Q0 -4 5 2',c),
    happy:shape('M-7 -2Q0 0 7 -2C6 10 -6 10 -7 -2Z',coral,c,2.2),
    idle:cube?line('M-6 -1Q-5 5 0 1Q5 5 6 -1',c):line('M-4 -1Q0 5 5 -1',c),
    look:oval(0,0,3.3,4,blush,c,2.1),
    work:line('M-5 1L3 1L5 -1',c)
  }[pose];
  return [-1,1].map(s=>eye(cube,s,pose,blink)+
    oval((cube?74:60)+s*(cube?24:27),cube?91-s*2:81,6.2,3.4,blush)).join('')
    +group(cube?74:58,cube?91:80,mouth);
}
const paw = (x,y) => group(x,y,oval(0,0,9.6,9.6,ivory,plum,2.5)
  + line('M-4 5Q0 8 5 4','#F1C8B5',1.8));
function props(cube,t) {
  if(cube) return shape('M43 101L89 98L97 116L43 120Z',ink)
    + line('M61 106L56 110L62 113M76 105L82 108L77 112M71 104L67 114',tab,2.4);
  return `<g transform="rotate(${t*6} 95 95)">`
    +shape('M73 111L101 68L109 74L81 116L70 122Z',amber)
    +path('M74 110L82 115L70 122Z',milk)
    +line('M73 116L70 122',plum,2.5)
    +shape('M100 67L104 61Q106 59 109 61L114 65Q116 67 114 70L110 75Z',coral,plum,2)
    +'</g>';
}

// All joints in the same 128-unit transparent canvas, positive Y down.
// Paws and insignia can follow different timing without mirroring a character.
export function pet(profile,pose,phase=0,blink=false) {
  if(system.profiles[profile].role) return specialist(profile,pose,Math.sin(phase),blink);
  return svg(system.profiles[profile].pet+' / '+pose,128,128,petFragment(profile,pose,phase,blink));
}

// A caller composing a sheet needs the drawing alone, with no nested root or duplicate title.
export function petFragment(profile,pose,phase=0,blink=false) {
  const cube=profile==='classic';
  const t=Math.sin(phase);
  if(profile==='chick') return duckFragment(pose,t,blink);
  if(system.profiles[profile].role) return fragment(profile,pose,{beat:t,blink});
  const [lx,ly,rx,ry]={
    idle:[18,101,109,100], look:cube?[19,100,108,74]:[18,74,108,99],
    work:cube?[38,105+t*4,101,101-t*4]:[20,100,91+t*2,94-t*2],
    happy:[16,56,112,55], warn:[34,89,93,89]
  }[pose];
  const accent = pose==='happy'?shape('M22 19L25 27L33 30L25 33L22 41L19 33L11 30L19 27Z',gold,plum,2)
    :pose==='warn'?shape('M18 34Q5 50 18 53Q31 52 18 34Z','#88DCFA',plum,2):'';
  const tilt = pose==='look'?(cube?-6:6):pose==='work'?t*2:pose==='happy'?t*3:0;
  const head=part('body',cube?sugar():seed())+part('face',face(cube,pose,blink))
    +part(cube?'crown':'tab.L',group(0,cube?-t*1.7:0,insignia(cube)));
  return `<g transform="rotate(${tilt} 64 69)">${head}</g>`+accent+
    (pose==='work'?part('tool',props(cube,t)):'')+
    part('paw.R',paw(lx,ly-t*2))+part('paw.L',paw(rx,ry+t*2));
}

export function skin(profile) {
  const p=system.profiles[profile];
  const slots=Object.fromEntries([...new Set(Object.values(system.statusArt))].map(n=>[n,n+'.png']));
  return {
    schema:'agent-buddy.skin.v1',id:'dcc-mcp.'+p.id,name:p.person&&p.person!==p.pet?p.person+' · '+p.pet:p.pet,author:'DCC-MCP',
    version:system.version,body_shape:'custom_sprite',
    palette:{primary:system.roles[p.role]??({classic:signal,fold:tab,chick:system.color.butter})[profile],secondary:profile==='classic'?cobalt:tabBack,accent:amber},
    sprites:{...slots,flip_with_gaze:false,scale:1},
    brand:{organization:'DCC-MCP',hud_title:p.role?system.products.buddy:'DCC BUDDY'}
  };
}
