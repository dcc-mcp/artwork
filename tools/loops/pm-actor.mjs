// Paper theatre • coordinates in a 240-unit sticker, angles in degrees.
// The hair ornament stays at screen right (the actor's left) even on turns.
export const ink='#271D38',hair='#312955',glint='#61518F',cream='#FFF0D2',skin='#FFD6AB',
  shade='#F29977',red='#EA4945',gold='#FFBF33',mint='#93DFCC',teal='#39B9C4',
  white='#FFFFFF',milk='#FFF9E9',berry='#A82440',shadow='#519B9A',pink='#FF8993';
export const tau=Math.PI*2, sin=Math.sin, cos=Math.cos;
export const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
export const smooth=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x));
export const ramp=(t,a,b)=>smooth((t-a)/(b-a));
export const hit=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
export const bell=(t,at,width)=>smooth(1-Math.abs(t-at)/width);
const paint=(f,s,w)=>' fill="'+f+'" stroke="'+(w?s:'none')+'" stroke-width="'+w+'" />';
export const P=(d,f='none',s=ink,w=2.6)=>'<path d="'+d+'"'+paint(f,s,w);
export const E=(x,y,a,b,f,s=ink,w=2.4)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'"'+paint(f,s,w);
export const C=(x,y,a,f,s=ink,w=2.4)=>E(x,y,a,a,f,s,w);
export const R=(x,y,w,h,r,f,s=ink,b=2.5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'"'+paint(f,s,b);
export const G=(x,y,a,body,s=1,sy=s)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+' '+sy+')">'+body+'</g>';
export const L=(x,y,u,v,s=ink,w=2.5)=>P('M'+x+' '+y+'L'+u+' '+v,'none',s,w);
export const fill=(d,f)=>P(d,f,f,0);
export const sparkle=(x,y,r,a=0,f=gold)=>r<3.3?'':G(x,y,a,P('M0-11 Q1-2 8 0 Q1 2 0 11 Q-2 2-8 0 Q-1-2 0-11Z',f,ink,1.8),r/10);
export const drop=(x,y,r,a=0)=>r<.32?'':G(x,y,a,P('M0-12 Q2-7 5 0 C10 13-10 13-5 0Z','#66CFF8',ink,1.7)+E(-2,2,1.3,2.7,white,white,0),r);
export const rays=(x,y,angle,k,f=gold)=>k<.32?'':G(x,y,angle,many(3,i=>G(0,0,(i-1)*32,P('M7-1L'+(i===1?28:22)+'-4v7L7 1Z',f,ink,1.6))),k);
export const anger=(x,y,k,a=0)=>k<.28?'':G(x,y,a,many(4,i=>G(0,0,i*90,P('M4-14Q2-3 14-4','none',red,5))),k);

function eye(side,o) {
  const x=side*24;
  const lid=side===1?o.wink:0;
  const closed=Math.max(lid,o.blink);
  const open=.94*o.open*(1-.97*closed);
  const a=o.brow*side, dx=o.lookX,dy=o.lookY;
  const brow=G(0,-19-o.lift*4+Math.abs(o.brow)*2,-a*21,
    P('M-13 2Q-3-4 12 0','none',ink,3.5));
  if(closed>.86) return G(x,8,-a*12,brow+P(o.smile?'M-14 4 Q0-12 13 3':'M-14-2Q-1 8 13-2','none',ink,4.7)+
    L(side*9,0,side*15,-4,ink,2.5));
  const pupil=G(dx*5,dy*4,0,E(0,0,9.6,14.6,'#48243C',ink,2)+
    fill('M-8 3Q0 10 8 3Q5 20-5 11Z','#AB5356')+
    E(0,-2,6,9,ink,ink,0)+ (o.stars?sparkle(0,-1,11,-9,gold):
      C(-3,-7,4,white,white,0)+C(4,5,1.9,'#FFE2B6',white,0)));
  const ball=E(0,0,16.5,17.6,milk,ink,2.2)+
    (o.shock?C(dx*5,dy*3,2.7,ink,ink,0):pupil)+
    G(0,0,0,P('M-16-3 C-12-20 8-23 16-6 Q17-4 16-1 Q11-14 0-15 Q-11-15-16-3',ink,ink,1.4)+
    P('M13-10 Q17-9 21-14 Q20-6 15-6Z',ink,ink,1.2),side,1);
  return G(x,8,0,brow+G(0,2,-a*13,ball,.94,open));
}
function lips(o){
  const v=o.talk, s=o.smile;
  if(v<.11) return P(s?'M-9 0Q0 9 9 0':o.brow>.5?'M-8 3Q-3-4 0 0Q3-4 8 3':'M-5 2 Q0-3 5 2','none',ink,2.5);
  const h=4+17*v,w=5+(s?10:7)*v;
  return G(0,-v*3.7,0,P(s?'M-12-3Q0 0 12-3C10 20-9 22-12-3Z':
    'M-11 9C-11-10 10-10 11 9Q11 18 0 14Q-11 18-11 9Z','#761F3F',ink,2.3)+
    fill(s?'M-8 5Q0 1 8 5 Q1 19-7 7Z':'M-9 9Q0 1 9 9Q10 15 0 12Q-10 15-9 9',pink)+
    (s?fill('M-9-1Q0 1 9-1L7 2Q0 4-8 1Z',white):o.fangs?fill('M-8 0Q0-8 8 0L6 4L3-1Q0-2-3-1L-6 4Z',milk):''),w/11,h/18);
}
function head(o) {
  const flick=o.flick;
  const tuft=G(-52,-24,8*flick,P('M15 0Q-27 7-9-21Q-11-6 10-22L24-23Z',hair)+P('M-10-10Q-9 0 8-9','none',glint,3));
  const bob=P('M-53-30 C-20-83 53-67 63-22 C76-6 86 17 72 31 Q76 15 67 11 C75 33 57 59 27 52 L-32 51 Q-67 56-69 21 Q-77 29-72 38 C-90 18-72-10-53-30Z',hair,ink,3.8)+tuft+
    many(2,i=>G((i?1:-1)*58,14,flick*9,P('M0-11Q18 27-15 37Q11 26 0-11Z',glint,ink,1.6),i?1:-1,1));
  const face=G(o.lookX*3,o.lookY*1.6,0,
    E(0,2,55,48,shade)+
    P('M-52-10Q-57 48 0 49Q57 48 52-8Q0-57-52-10Z',skin,ink,2.6)+
    fill('M-47 8Q-45 44 0 46Q42 45 48 10Q4 22-47 8', '#FFE2BB')+
    many(2,i=>G((i?1:-1)*37,26,0,E(0,0,10.6,5.9,'#FF947C',ink,0)+
      many(3,j=>L(-5+j*4,2,-2+j*4,-2,'#DA5953',1.1))))+
    eye(-1,o)+eye(1,o)+C(0,18,1.25,ink,ink,0)+G(0,30,0,lips(o)));
  const bangs=P('M-56 28 C-69-6-58-52-13-61 C27-70 54-48 61-25 Q70 16 48 35 Q55 13 43-3 Q26-6 17-23 Q12-14 22-7 Q-5-10-9-32 Q-19-22-16-11 Q-26-15-27-25 Q-47-9-44 6 Q-50 2-50-5 Q-57 8-56 28Z',hair,ink,3)+
    P('M-42-4 Q-41-37-9-55 Q-22-35-16-21 Q-14-36 1-45 Q-9-22 8-13 Q-8-15-10-30 Q-19-23-16-11 Q-25-14-27-25 Q-37-16-42-4Z',cream,cream,.8)+
    fill('M-50-26Q-24-68 20-55Q-20-57-50-26',glint)+
    P('M18-45Q23-27 37-23M-54-14L-52-19','none',glint,4)+
    P('M-21-46L-14-50M30-29L34-26','none','#E2C5F1',2.8);
  const clip=G(40,-43,34+flick*6,
    P('M2 0L29-8L27 9L9 6Z','#5654A8')+P('M-12 12L-12-9Q-12-16-5-16H14Q17-16 17-10H11V12Z',teal)+
    P('M11-10Q11-16 17-10V-6H11Z',shadow,ink,1.8)+P('M-8 1V-9Q-8-12-5-12H4','none','#BFFFF1',2.4)+
    G(0,5,7,R(-6,-6,12,12,1.5,gold,ink,2)+L(-3,1,-3,5,milk,2.2))+
    R(14,3,6,6,1,gold,ink,1.4));
  return G(o.x,o.y,o.tilt,bob+face+bangs+clip+(o.stress||''),1+o.squash,1-o.squash);
}

function jacket(o){
  const chi=G(0,0,0,P('M-9-6L8 6 M-8 6L9-6','none',ink,6)+P('M-9-6L8 6 M-8 6L9-6','none','#FF7152',3.4));
  return G(o.cx,o.cy,o.lean,P('M-45 48Q-53-5-22-8L22-8Q53-5 45 48 Q23 59-45 48Z',mint,ink,3.2)+
    P('M-42 43Q5 52 43 42','none',shadow,6)+
    many(2,i=>G(0,0,0,P('M4 10L37 42M4 30L21 48M33 8L10 38M40 22L20 43','none',shadow,1.25)+
      P('M0 9Q-14-15-27-1Q-25 10 0 15Z',teal,ink,2),i?1:-1,1))+
    L(0,12,0,49,ink,2)+many(3,i=>G(0,17+14*i,0,chi,.82)));
}
// Flex the elbow toward the outside of the body. Inner/outer sleeve seams
// follow a quadratic centreline. Hands rotate separately at the knit cuff.
export function arm(o,side,x,y,angle,gesture='fist',size=1,bend=14) {
  const a=o.cx+side*30,b=o.cy+12;
  const cx=(a+x)*.5+side*bend, cy=Math.min(o.cy+57,Math.max(b,y)+18);
  const d='M'+a+' '+b+'Q'+cx+' '+cy+' '+x+' '+y;
  const sleeve=P(d,'none',ink,31)+P(d,'none',shadow,25)+P(d,'none',mint,19)+
    P(d,'none','#CFF7D9',2.1).replace('<path','<path stroke-dasharray="3 4"')+
    G(x,y,-Math.atan2(x-cx,y-cy)*180/Math.PI,R(-14,-9,28,11,5,teal,ink,2)+L(-9,-5,9,-5,mint,2));
  return sleeve+hand(x,y,angle,gesture,size,side);
}
export function hand(x,y,a,gesture='fist',size=1,side=1){
  let h;
  if(gesture==='palm') h=P('M-10 2Q-17-7-23-17C-26-24-19-26-13-19L-9-15L-10-29C-10-35-4-35-3-30L-2-19L0-35C1-40 8-39 8-33L7-19L11-31C14-36 20-33 19-27L15-15L20-22C24-27 29-22 26-16L17-2Q10 8-10 2Z',skin)+P('M-12-14Q0-14 2-6','none',shade,2);
  else if(gesture==='point') h=P('M-10 2Q-20-10-10-17L-9-32Q-5-42 0-32L1-19Q19-22 13-4Q6 6-10 2Z',skin)+P('M1-17Q4-8 10-11M-10-14Q-3-16-2-9','none',ink,1.8);
  else if(gesture==='pinch') h=P('M-11 1Q-21-15-11-28Q-4-35 12-30Q19-25 11-22L-2-21Q-5-17-1-13L11-14Q18-11 12-5Q-1 5-11 1Z',skin)+P('M-10-17Q-4-18-2-12L-8-8','none',ink,2);
  else h=P('M-12-2Q-18-10-10-18Q-6-23-2-20Q4-24 7-19Q16-18 14-10Q13 3 3 4Q-5 6-12-2Z',skin)+
    P('M-11-13Q-3-17 1-12Q3-8-5-7M7-18L8-13M-2-20L-2-17','none',ink,1.9)+P('M-7 0Q-1 3 5 0','none',shade,2);
  return G(x,y,a,h,side*size,size);
}
export function actor(o) { return jacket(o)+head(o); }
