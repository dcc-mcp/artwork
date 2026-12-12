import { system, group, path, oval, svg } from './art.mjs';
import { sprite } from './specialists/render.mjs';

const {plum,ink,ivory,blush,butter,bill,tab,coral}=system.color;
const line=(d,c=plum,w=2.6)=>path(d,'none',c,w);
const shape=(d,c)=>path(d,c,plum,2.6);

export function specialist(role,pose,t=0,blink=false) {
  return sprite(role,pose,{beat:t,blink});
}

export function duck(pose,t,blink) {
  return svg('小C / '+pose,128,128,duckFragment(pose,t,blink));
}

export function duckFragment(pose,t,blink) {
  const happy=pose==='happy',work=pose==='work',warn=pose==='warn',look=pose==='look';
  const eyes=[-1,1].map(s=>group(70+s*16,47,
    (happy||blink?line(blink?'M-6 0Q0 5 6 0':'M-6 1Q0 -8 6 1'):
      oval(0,0,6.8,9,ivory,plum,1.6)+oval(look?2:0,work?2:1,4.8,6.8,plum)+oval(-.5,-1.6,1.7,2,ivory))+
    (warn?line(s>0?'M-5 -13L5 -9':'M5 -13L-5 -9'):'')+
    oval(s*7,11,6,3.4,blush))).join('');
  const duckBody=shape('M24 67Q15 30 53 21C81 14 105 34 102 60C131 92 106 115 68 115C11 115 4 88 24 67Z',butter)
    +oval(70,90,31,21,'#FFE89C')
    +shape('M55 21C43 14 58 1 69 9Q77 16 69 23Q68 12 59 15L61 20Z',butter)
    +line('M30 50C34 27 64 15 89 29',ink,5)
    +oval(33,49,14,15,ink,plum,2.1)
    +line('M37 39A11 11 0 1 0 37 59','#81EDDD',5.5)
    +eyes+(happy?shape('M61 58Q70 80 79 58Z',coral):'')
    +shape('M60 57Q70 48 80 57Q80 62 70 60Q59 63 60 57Z',bill)
    +oval(43,110,11,6.5,bill,plum,2.4)+oval(91,110,11,6.5,bill,plum,2.4);
  const prop=work?shape('M48 91L84 91L92 110H40Z',ink)+line('M58 100H74',tab,4):'';
  const wings=[-1,1].map(s=>{
    const a=s*(happy?-40:look?-75:work?45:12)+t*9;
    return `<g transform="translate(${66+s*(work?31:40)} ${happy?69:81}) rotate(${a})">`+
      oval(0,0,11,17,butter,plum,2.5)+line('M-5 6L-4 11','#E99D2F',2)+'</g>';
  }).join('');
  return `<g transform="rotate(${look?-6:t*2} 64 68)">${duckBody+prop+wings}</g>`;
}
