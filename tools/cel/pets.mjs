import {P,L,F,R,G,C,E,ink,teal,gold,white,pair,pivot,map,wave,beat} from './ink.mjs';
const navy='#102544',cream='#fff6e5',yellow='#ffd258',bill='#f5853e',plum='#392735';

// Original 128-unit sugar and folded silhouettes adapted from tools/pets.mjs.
// Separate the feet, crown, folded tab, eyes, wings and both contact points.
function sugar(b){
  return P('M18 50Q18 34 33 33L80 29Q87 28 93 33L104 42Q110 47 110 56V90Q110 104 94 106L52 110Q43 111 36 106L23 96Q18 92 18 85Z','#215ac4',navy,2.6)+
    F('M20 45Q21 35 34 34L80 30Q86 29 92 34L103 43L42 56Z','#78DDF9')+L('M23 46L40 57',navy,1.9)+
    P('M38 61Q38 48 51 46L95 42Q110 41 110 56V91Q110 104 96 106L53 110Q38 111 38 97Z','#16b9e6',navy,2.6)+
    L('M45 61Q45 53 54 53L62 52','#aef4ff',3)+
    P('M18 88Q24 98 40 101Q67 104 110 92V100Q109 104 100 106Q54 117 36 111L19 100Q16 97 18 88Z','#e56550',navy,2.2)+
    G(65,18+b,4*b,P('M-17-4L-6 0L0-11L8-2L18-8L15 7Q1 11-12 10Z',gold,plum,2.5)+L('M-8 6L2 5',white,2));
}
function folded(b){
  return P('M20 66C21 42 37 24 62 24C85 24 102 41 104 68C119 92 93 106 62 106S5 92 20 66Z',cream,plum,2.6)+
    F('M18 82Q31 99 61 99T107 81C105 98 83 105 61 105Q25 105 18 82Z','#f3d6cf')+L('M37 43Q41 37 51 36',white,4.4)+
    pivot(85,38,4*b,P('M87 34L105 26L113 29L96 38L113 43L108 53L90 42Z','#465785')+
      P('M73 33L98 12Q102 9 105 12L113 24Q116 29 107 31L86 48Z','#62c6d2')+
      F('M102 32Q105 22 112 26Q113 28 107 30Z','#465785')+P('M82 33L90 26L97 34L89 41Z','#e9ad55',plum,1.9));
}
function duck(b){
  return P('M24 67Q15 30 53 21C81 14 105 34 102 60C124 92 100 115 68 115C18 115 10 88 24 67Z',yellow)+
    E(66,90,27,21,'#ffe89c')+L('M32 50C31 13 101 7 104 49',navy,4.5)+
    pivot(67,21,6*b,P('M55 21C43 14 58 1 69 9Q77 16 69 23Q68 12 59 15L61 20Z',yellow))+
    pair(s=>G(68+35*s,49+s*b,0,E(0,0,12,14,navy,plum,2.1)+E(0,0,10.5,12.5,'#35466a')+
      L('M-4-8A9.4 9.4 0 1 1-4 8','#84c9c6',2.8),s,1));
}
function eyes(cube,bird,dx,dy,t){
  const col=cube?navy:plum,open=1-beat(t,.70,.74,.753,.81);
  return G(cube?74:bird?68:60,bird?47:cube?70:68,0,
    pair(s=>G(s*(cube?14:bird?15:16),cube?-1.4*s:0,0,
      (cube?R(-10,-13,20,26,6,white,navy,1.9):'')+
      (open<.1?L('M-5 2Q0 5 5 2',col,2.6):G(dx,dy,0,
        (bird?E(0,0,7,9,white,plum,1.6):'')+E(0,1,5.7,7.1,col)+C(-1.6,-1.7,1.9,white),1,open))+
      G(0,cube?-8:bird?-13:-12,-s*(14+dy*2),L('M-5 0L5 0',col,2.5))+
      E(8*s,cube?15:11,6.2,3.4,'#f39f91')))+
    (bird?P('M-10 10Q0 1 10 10Q10 15 0 13Q-11 16-10 10Z',bill,plum,2.4):
      L('M-5 11H2L5 9',col,2.6)));
}
function station(cua,a,b,u){
  if(cua)return G(65,104,0,P('M-28-13H23L33 18H-34Z','#6076a1',navy,2.5)+
    P('M-24-9H20L27 13H-29Z','#e6f7fa',navy,1.5)+
    G(u*10,-2+3*b,0,P('M-6-5L-3 9L0 5L4 10L7 8L4 3L9 2Z','#20bdde',navy,1.6))+
    G(u*10+5,-2+3*b,64+a*6,P('M0 0L-2-8V-27H3V-8Z',gold,ink,1.6)+R(-2,-30,5,6,1,'#e56550',ink,1.5)));
  return G(65,103,0,P('M-27-11H27L34 13H-34Z',navy,plum,2.6)+
    map(2,i=>map(7,j=>R(j*7-23,i*7-5,5,5,1,(j===1&&a>.36||j===5&&b>.36)?gold:teal,ink,0))));
}
export function pet(id,state,t){
  const cube=id==='classic',bird=id==='chick',cua=state==='cua';
  const v=t+(cube?0:bird?.12:-.08),a=wave(v,4),b=wave(v,3,.26),u=wave(v),float=wave(v,1,-.19);
  const lift=cua?u*1.55:1.2*wave(v,2)+.7*a;
  const feet=cube?'':pair(s=>E(64+22*s,bird?111:105,bird?11:8,6.5,bird?bill:'#f6dac0',plum,2.4));
  const head=G(u*1.4,lift,0,pivot(64,84,cua?u*4:float*2+b,
    (cube?sugar(float):bird?duck(float):folded(float))+eyes(cube,bird,cua?u*2.4:a*1.35,2+.58*b,t)));
  const arms=pair(s=>{
    const tap=s<0?a:b;
    const x=cua?(s<0?33:89+10*u):65+s*29;
    const y=cua?(s<0?99+2*a:97+2*b):100+tap*4;
    if(bird)return G(x+s*5,y-6,s*(35+tap*10),
      E(0,0,10.5,18,yellow,plum,2.5)+L('M-3 6L-3 11','#e99d2f',2));
    return G(x,y,0,C(0,0,10,white,plum,2.6)+L('M-5 4Q0 8 5 4','#f3c6b3',2));
  });
  return G(0,0,0,feet+head+station(cua,a,b,u)+arms,2);
}