import {P,F,L,E,C,G,clip,ink,white,map} from './ink.mjs';

function eye(s,o){
  const {blink,gaze,lift,joy,concern,focus,wide,girl}=o;
  const open=1-blink, h=(15+wide*2.2-focus*2.6)*open;
  const y=3*blink-4*joy*blink, tilt=focus*12-concern*17;
  const rim=`M-18 ${y+4} C-19 ${y-1.65*h} 13 ${y-1.58*h-3*open} 18 ${y+1} Q15 ${y+1.8*h} -5 ${y+h} Q-15 ${y+h-1} -18 ${y+4}Z`;
  const lashes=`M-18 ${y+4} C-20 ${y-1.69*h} 13 ${y-1.65*h-3*open} 18 ${y+1} C9 ${y-1.37*h+1} -15 ${y-1.24*h+1} -18 ${y+4}Z`;
  const iris=G(gaze*s-1,lift+.2,0,E(0,0,11.1,15.25,'url(#iris)',ink,1.8)+
    E(.1,-2,7.6,11,'#2b1629')+F('M-9 6Q-3 14 8 7Q4 17-4 14Z','#ce7860')+
    C(-4*s,-7,4.1,white)+E(5*s,4,1.8,2.5,'#fff2db')+C(-3*s,10,1.3,'#ffc18a'));
  const brow=G(0,-25-wide*3+focus*3-2*concern,-tilt,
    P('M-12 2Q-1-8 11 1Q-2-4-12 4Z',ink,ink,1.5));
  const lid=`M-16 3 Q0 ${9-21*joy} 17 1`;
  return G(0,0,0,brow+G(0,0,-tilt*.46,open<.14?L(lid,ink,4):
    F(rim,white)+clip('eye'+(s+1),F(rim,white),iris)+P(lashes,ink,ink,1.35)+
    (girl?F(`M13 ${y-h*.74}q6 1 10-4q-1 7-8 9Z`,ink):'')),s,1);
}
function mouth(o){
  const {talk,joy,concern,smile,round}=o;
  const w=8+joy*3+talk*5-round*5-2*concern, h=talk*23;
  const mid=smile*4.5-concern*6;
  const lip=`M${-w} 0 Q0 ${mid-5*talk} ${w} 0 C${w*.84} ${h+mid*.7} ${-w*.84} ${h+mid*.7} ${-w} 0Z`;
  if(talk<.035)return L(`M${-w} 0 Q0 ${mid*1.65} ${w} 0`,'#532331',2.5);
  return P(lip,'#7b2839','#441d2b',2)+clip('lips',F(lip,white),
    E(0,h*.82+mid*.5,w*.92,h*.42,'#ff897a')+(talk>.42?E(0,-1,w-2,3,white):''));
}
export function features(o){
  const {girl,duck,turn,nod,joy,talk}=o;
  const spread=girl?30:duck?26:25;
  return G((girl?121:duck?128:141)+turn*4,(girl?119:duck?130:137)+nod*2,0,
    [-1,1].map(s=>G(s*spread,0,0,eye(s,o),s===(girl?-1:duck?0:1)?.88:1,girl?1.09:duck?.97:.91)+
      G(s*(spread+(girl?7:11)),20,0,E(0,0,17,10,'url(#rouge)')+map(3,i=>L(`M${-6+i*5} 2l2.6-4`,'#e87766',1.45)))).join('')+
    E(girl?-3:duck?0:4,15,1.65,1.5,'#b66554')+C(girl?-4:duck?-1:3,13,1.2,white)+
    G(0,(girl?27:duck?22:23)-talk*5-joy*2,0,mouth(o),duck?1.3:1.04));
}
