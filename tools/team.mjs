import { system, group, path, oval, rect, svg } from './art.mjs';
const {plum,ink,ivory,blush,butter,bill,tab,gold,milk,coral}=system.color;
const line=(d,c=plum,w=2.6)=>path(d,'none',c,w);
const shape=(d,c)=>path(d,c,plum,2.6);
const silhouettes={
  model:'M19 40L55 20Q63 16 73 20L108 40V88L64 109L19 88Z',
  rig:'M29 76C7 53 28 17 54 21Q68 21 77 33C116 30 121 77 94 96C75 111 37 108 29 76Z',
  skin:'M62 12Q69 33 87 40C117 53 110 106 64 106C13 106 9 63 33 44Q54 29 62 12Z',
  anim:'M55 18Q64 9 73 18L110 55Q119 64 110 73L73 110Q64 119 55 110L18 73Q9 64 18 55Z',
  param:'M50 14H78L83 23L95 22L107 36L104 48L114 54V77L104 82L106 94L94 105L81 103L76 111H49L45 103L33 105L21 94L23 82L14 77V54L24 48L21 36L33 22L45 23Z',
  lookdev:'M27 43C40 31 60 42 78 12Q82 27 95 39C126 69 101 108 64 108C21 108 8 60 27 43Z',
  code:'M17 26L45 33L78 20L110 28L106 102L79 95L47 107L17 98Z'
};
const emblem=(role,c)=>{
  const ring=(x,y,r)=>oval(x,y,r,r,gold,plum,2);
  switch(role) {
    case 'model':return line('M-15 -8L0 -15L15 -8V8L0 15L-15 8ZM-15 -8L0 0L15 -8M0 0V15',ink,2.4)+ring(0,0,3);
    case 'rig':return line('M-13 9L0 -10L13 9',c,6)+ring(-13,9,4)+ring(13,9,4)+ring(0,-10,5);
    case 'skin':return shape('M-9 0L8 -15L15 -8L0 8Z',c)+shape('M-9 0Q-16 3 -15 15Q-3 17 0 8Z',gold);
    case 'anim':return line('M-18 0H18')+shape('M0 -13L13 0L0 13L-13 0Z',c);
    case 'param':return ring(0,0,12)+line('M0 0L6 -7',plum,3)+line('M-15 -10L-18 -12M0 -15V-19M15 -10L18 -12',ink,2);
    case 'lookdev':return oval(0,0,13,13,c,plum,2)+line('M-7 0Q-7 -6 0 -7',ivory,3)+line('M10 -14L14 -18M16 -7H20',ink,2);
    case 'code':return line('M-8 -8L-16 0L-8 8M8 -8L16 0L8 8M3 -11L-3 11',plum,4);
  }
};
export function specialist(role,pose,t,blink,features) {
  const profile=system.profiles[role],accent=system.roles[role];
  const working=pose==='work';
  const badge=group(64,working?99+t*2:34,emblem(role,accent),working?1:.46);
  const flap=group(30,13,features.insignia(false),.78);
  const shell=shape(silhouettes[role],profile.shell)
    +oval(64,66,35,29,milk,plum,2);
  const eyes=group(12,working?3:9,features.face(false,pose,blink),.87);
  const y={idle:88,happy:43,look:78,warn:80,work:98}[pose];
  const x=working?35:pose==='warn'?32:16;
  return svg(profile.pet+' / '+pose,128,128,
    `<g transform="rotate(${pose==='look'?6:t*3} 64 65)">${shell+flap+eyes}</g>`+
    (working?rect(40,83,48,35,11,ivory,plum,2):'')+badge+
    features.paw(x,y+t*3)+features.paw(128-x,y-t*3));
}

export function duck(pose,t,blink) {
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
  return svg('小C / '+pose,128,128,`<g transform="rotate(${look?-6:t*2} 64 68)">${duckBody+prop+wings}</g>`);
}
