import {G,P,F,L,E,C,R,pair,map,ink,skin,gold,white,teal,wave} from './ink.mjs';

// A bent sleeve links the shoulder to the hand even at the peak of a gesture.
function arm(o,x,y,side){
  const shoulder=(o.girl?126:o.duck?127:134)+o.body+side*48;
  const elbow=x-side*4;
  const d=`M${shoulder} ${219+o.breath} Q${elbow} 242 ${x} ${y}`;
  return L(d,ink,33)+L(d,o.duck?'#ffbc21':o.girl?'#a3c5bf':'#789ea0',28);
}
function hand(o,x,y,r,s=1,open=false){
  const sleeve=o.duck?'url(#gem)':'url(#cloth)';
  const cuff=o.duck?'#db8116':o.girl?'#547677':'#424a95';
  const fingers=open?
    P('M-11 12Q-20 0-18-9Q-16-14-12-10L-9-4L-10-21Q-8-26-4-22L-3-10L0-25Q5-29 6-22L5-10L9-20Q15-23 14-15L11-6Q18-15 18-7L12 12Z',skin):
    P('M-12 12C-20-2-17-14-8-13Q-2-18 3-14Q9-17 12-10Q19-5 12 12Z',skin)+
    L('M-14 1Q-7-8 1-3L-5 3M-4-13L-3-9M5-13L5-9','#bc7056',1.9);
  const angle=r*Math.PI/180;
  const sleeveLink=Math.abs(x-128)>48?arm(o,x-22*Math.sin(angle),y+22*Math.cos(angle),Math.sign(x-128)):'';
  return sleeveLink+G(x,y,r,fingers+P('M-14 13L14 13Q23 27 12 33Q0 39-14 32Q-21 25-14 13Z',sleeve)+
    R(-16,10,32,12,4,cuff)+L('M-10 14H6','#fff3ce',1.7),s,.92);
}
function work(o,t){
  const a=wave(t,4),b=wave(t,3,.21);
  if(o.girl)return G(122,211,-4+a,P('M-50-8H42L52 27H-44Z',white)+
    L('M-34 15Q-23-11-12 14Q-3 3 9 7','#4fa4b7',3)+
    G(4+13*b,9+5*a,36+6*b,P('M0 0L-5-13V-74H5V-13Z',gold)+R(-5,-78,10,12,2,'#f36c58')+
      F('M0 0L-4-10H4Z',ink))+E(28+9*b,0+5*a,15,13,skin,ink,2.5));
  if(o.duck)return G(128,222,1.6*b,R(-39,-20,78,40,8,'#373453')+R(-31,-13,47,26,4,'#142338')+
    map(7,i=>G(-25+i*6,0,0,L('M0-8V8',teal,3),1,.52+.44*wave(t,3,.21*i)))+
    C(27,0,6,'#fc7156',ink,2)+E(-40,3+3*a,11,14,skin,ink,2.5)+E(40,2+3*b,11,14,skin,ink,2.5));
  return G(136,222,0,P('M-48-11H48L61 19H-61Z','#44516b')+
    map(2,row=>map(8,i=>R(-47+12*i,-5+row*10,9,7,1,i===3?teal:white,ink,1)))+
    E(-32,-10+5*a,16,12,skin,ink,2.5)+E(34,-10+5*b,16,12,skin,ink,2.5));
}
export function gesture(o,state,t){
  const d=o.girl?-1:1,h=o.hand;
  switch(state){
    case 'thinking':return hand(o,126+34*d,186-9*h+o.breath,-18*d,d);
    case 'waiting':return pair(s=>hand(o,126+17*s,211-9*h+o.breath,-s*18,s));
    case 'executing':return work(o,t);
    case 'searching':{
      const x=129+51*d+14*o.scan,y=148+6*o.breath,r=-29*d+9*o.scan;
      const angle=r*Math.PI/180;
      return arm(o,x-48*Math.sin(angle),y+48*Math.cos(angle),d)+G(x,y,r,
      R(-6,18,12,54,4,'#835343')+C(0,0,26,'#adefff44',ink,8)+C(0,0,26,'none',teal,3.5)+
      L('M-18-4Q-15-16-4-18',white,4)+E(0,48,14,13,skin,ink,2.5));
    }
    case 'success':return hand(o,129-65*d,207-47*h+o.breath,-12*d,d);
    case 'speaking':return hand(o,128-70*d,205-19*h+o.breath,-d*(13+16*h),d,true);
    default:return '';
  }
}