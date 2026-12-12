import {ink,plum,ivory,blush,gold,butter,coral,bill,tab,cobalt,oval,shape,disk,
  stroke,group,actor,sin,cos,phase,ease,beat,keys,xy,map,sides,eye,spark,burst,drop,mix} from './crew-ink.mjs';

// The C openings are opposed: both always face the cheeks, even at full extension.
function cup(s) {
  return oval(0,0,12.6,15.2,ink,plum,2.1)+oval(0,0,10.8,13.2,'#35466A')
    +stroke(s<0?'M4 -8A9.4 9.4 0 1 0 4 8':'M-4 -8A9.4 9.4 0 1 1 -4 8','#84B5B6',2.8);
}
export function listen(t,solo=false) {
  const p=phase(t), lean=beat(t,3,11,22,32), answer=beat(t,30,35,39,47);
  const pull=keys(t,0,0,4,-.14,10,1.1,14,.84,20,1,28,0,32,.16,38,0,54,0);
  const bounce=sin(phase(t,2)), flick=beat(t,8,11,12,17), flap=sin(phase(t,4))*(.6*lean+answer);
  const tilt=2*sin(p)-10*lean+5*answer, stretch=1+.024*bounce+.06*answer-.045*lean;
  const ears=sides(s=>{
    const extend=s>0?pull:.06*flap;
    return group(4+s*(35+extend*12),-15-extend*4,cup(s),-extend*8,1+extend*.27);
  });
  const d='M-40 3Q-49 -34 -11 -43C17 -50 41 -30 38 -4C67 28 42 51 4 51C-53 51 -60 24 -40 3Z';
  const head=shape(d,butter,plum,2.6)+oval(5,26,30,21,'#FFE89C')
    +stroke('M-31 -14 C-33 -49 '+[32+pull*10,-60-pull*7]+' '+[39+pull*12,-15-pull*4],ink,4.4)
    +group(0,-42,shape('M-9 -1C-21 -8 -6 -21 5 -13Q13 -6 5 1Q4 -10 -5 -7L-3 -2Z',butter,plum,2.5),11*bounce-16*flick);
  const lid=1-beat(t,25,27,28,30)-beat(t,36,39,40,43);
  const eyes=sides(s=>group(s*15.5,0,eye(s,{duck:true,gaze:lean,look:-lean+.7*answer,
      lid,brow:-7-10*lean,surprise:flick*.75})+oval(5*s,11,6,3.5,blush)));
  const gape=lean*.35+answer*(.75+.25*sin(phase(t,7)));
  const beak=group(0,11,group(0,0,shape('M-9 0Q0 24 9 0Z',coral,plum,2.4),0,1,.46+gape*.95)
    +shape('M-10 0Q0 -9 10 0Q10 5 0 3Q-11 6 -10 0Z',bill,plum,2.3),.8*bounce,1+.16*answer,1);
  const face=group(5+lean*2.4,-17-bounce+answer*2.2,eyes+beak);
  const feet=sides(s=>group(3+24*s,46+2*sin(p+s)-answer*(s>0?4:0),oval(0,0,11,6.5,bill,plum,2.4),s*(6+10*answer)));
  const wing=s=>group(s<0?-38-5*answer:42+pull*9,s<0?17-9*lean-10*answer:17-13*pull,
      oval(0,0,10.6,17.5,butter,plum,2.5)+stroke('M-4 7L-3 11','#E99D2F',2.3),
      s<0?-12-55*lean-49*answer+16*flap:12+24*pull+18*answer);
  const body=group(110+4*lean,97-4*answer,head+feet+ears+face+wing(-1)+wing(1),tilt,1.35/stretch,1.35*stretch);
  if(solo)return body;
  const waves=map(3,i=>{
    const k=beat(t,3+2*i,9+2*i,14+2*i,21+2*i)+beat(t,30+i,34+i,36+i,42+i);
    if(k<.15)return '';
    return group(207+10*i+sin(p*3)*2,53,stroke('M-4 -10Q4 0 -4 10',i===1?ink:tab,4.5),-14,k,1.2*k);
  });
  const note=group(29+5*cos(p),39+9*sin(p),disk(-2,8,6,ink)+stroke('M3 8V-12Q13 -12 13 -4',ink,4),-18+10*bounce,.8+.3*lean);
  return body+waves+note+spark(193,117,11*answer,20);
}

function block(x,y,k,a,size,face=false){
  const [top,front,right]=k;
  return group(x,y,
    shape('M-17 -9L0 -18L17 -9V10L0 19L-17 10Z',front)
    +shape('M-17 -9L0 -18L17 -9L0 0Z',top)
    +shape('M0 0L17 -9V10L0 19Z',right)
    +(face?stroke('M-12 0v4M-5 3v4',ink,3):''),a,size);
}
const blue=['#E0F3FF','#ABCFF7','#6498DA'], yellow=['#FFF6BF',butter,'#E9AD55'];
export function build(t) {
  const p=phase(t),wind=beat(t,0,4,5,9),snap=beat(t,10,15,16,22),joy=beat(t,13,18,31,43);
  const wave=beat(t,19,23,24,29)-beat(t,26,30,31,37);
  const dx=sin(p*2)*2.1+2*wave;
  const l=[17-13*joy,114-62*joy+8*sin(p*3)+11*wave],r=[143+12*joy,133-25*joy+7*snap];
  const a=actor('model',{x:81-4*wind+dx,y:100+6*wind+6*snap-6*joy,size:1.2,tilt:-6*wind+8*joy-5*wave,feet:50,
    stretch:1-.11*wind-.09*snap+.055*joy,wide:1+.06*snap,faceX:5+3*joy,faceY:-2-4*wind,
    left:l,right:r,gaze:1,look:.75*cos(p),brow:16*wind-7*joy,
    lid:1-beat(t,14,16,18,21)-beat(t,45,47,47,49),open:.19+.64*joy,smirk:6*joy});
  // A four-cube character assembles along three isometric axes, feet first.
  const stack=[[159,140,141,88,-48],[197,140,206,92,35],[178,108,163,60,-28],[178,72,205,31,37]];
  const blocks=map(4,i=>{
    const [x,y,fromX,fromY,rot]=stack[i];
    const k=beat(t,1+2*i,7+2.6*i,34+2*(3-i),46+2*(3-i));
    const h=beat(t,6+i*2.6,8+i*2.6,8+i*2.6,12+i*2.6);
    return block(mix(fromX+3*sin(p+i),x,k),mix(fromY+5*cos(p+i),y,k)+h*3+snap*3-(i===3?6*wave:0),
      i===3?yellow:blue,rot*(1-k)+2*h+(i===3?10*wave:0),.68+.47*k,i===3);
  });
  return a.base+blocks+a.hands+burst(178,48-4*wave,-137,-43,15,19,joy,ink,3)
    +spark(133,51,10*joy,20)+spark(210,78,8*joy,-16);
}

export function joint(t){
  const p=phase(t),blow=beat(t,2,9,12,20),close=beat(t,13,20,34,44),impact=beat(t,17,21,21,26);
  const size=1.23, x=120+sin(p*2)*3;
  const flex=beat(t,25,31,32,38)-beat(t,34,39,40,48);
  const outer=68+18*ease(blow,0,.39)-11*close,down=137-37*blow+3*sin(p*2)+4*impact;
  const cy=129-106*blow-6*close+4*impact+flex*3;
  const cx=120+sin(p*3)*blow*12+58*sin(Math.PI*blow)+flex*7;
  const grip=s=>[120+s*outer,down+s*flex*10];
  const a=actor('rig',{x,y:91+5*blow+4*impact,size,stretch:1-.06*blow-.09*impact,wide:1+.05*impact,
    tilt:-6*blow+6*close+2*sin(p)+5*flex,feet:52,left:grip(-1),right:grip(1),
    faceY:-9-3*blow,faceX:2+2*sin(p),gaze:sin(Math.PI*blow),look:-blow,brow:12*close-19*blow,lid:1-beat(t,19,21,22,25),
    surprise:blow,pin:beat(t,6,8,10,13),grin:1-blow,open:.12+.86*blow+.45*close});
  const pieces=sides(s=>{
    const [hx,hy]=grip(s);
    // Open sideways first, so neither swinging link wipes across the eyes.
    const swing=ease(blow,0,.68);
    const dx=mix(120+flex*7,hx+s*9,swing)-hx;
    const dy=mix(129-6*close+4*impact+flex*3,hy-65,swing*swing)-hy;
    const angle=Math.atan2(dy,dx)/Math.PI*180;
    const len=Math.hypot(dx,dy)-6;
    return group(hx,hy,shape('M0 -9L'+[len,-4]+'V4L0 9Z',ivory)
       +disk(0,0,13,'#CAB7F1',ink,3.5)+disk(0,0,5,ink)
       +disk(len,0,7,'#9781D2',ink,2.7),angle);
  });
  const node=group(cx,cy,disk(0,0,12+2*impact,gold,ink,3.4)+disk(0,0,4,ink)
     +burst(0,0,-144,-36,17,10,blow,ink),-12*sin(p*3));
  return a.base+pieces+node+sides(s=>oval(120+s*(outer+2),down+11+s*flex*10,10,7,'#CAB7F1',ink,3))
    +sides(s=>burst(120+outer*s,down,s>0?-58:194,s>0?-12:238,20,14,impact,ink,2))
    +spark(141,130,9*close)+spark(98,131,6*close);
}

export function paint(t) {
  const p=phase(t), recoil=beat(t,9,14,15,24), aim=beat(t,1,6,7,11), dry=beat(t,27,33,35,46);
  const fling=keys(t,0,0,7,-.3,13,1.12,18,.9,27,1,36,.56,44,.22,54,0);
  const x=91-7*recoil+3*sin(p), y=95+6*aim-6*recoil+5*dry;
  const hand=[149+11*fling,115-9*aim+4*recoil-20*dry];
  const angle=3+34*fling+sin(p*3)*dry*16;
  const a=actor('skin',{x,y,size:1.22,tilt:-4-12*recoil+9*dry,feet:52,stance:19,wide:1+.08*aim,
    stretch:1-.08*aim+.057*recoil,faceX:4,faceY:-6+2*aim, left:[21-6*fling,126-43*fling+5*cos(3*p)],
    right:hand, gaze:1,look:-.8,brow:24-20*recoil+9*aim,lid:1-beat(t,11,13,14,18),open:.28+recoil*.69,grin:-.7+1.7*dry});
  const brush=group(...hand,shape('M-5 -26L-4 23Q0 32 4 23L6 -26Z',bill)
    +shape('M-9 -37H9L7 -19H-7Z',ivory)
    +shape('M-9 -37Q-14 -49 3 -65Q3 -57 9 -52Q14 -44 9 -37Z',tab)
    +stroke('M-5 -40Q-7 -48 0 -54',ivory,2.7),angle);
  const tip=xy(hand[0],hand[1],60,angle-90);
  const spray=map(6,i=>{
    const t0=8+i*.8, u=Math.max(0,Math.min(1,(t-t0)/19));
    const k=beat(t,t0,t0+3,t0+10,t0+19);
    const color=[tab,coral,butter,cobalt][i%4];
    const dx=[-35,-12,9,33,40,46][i], rise=[-29,-51,-44,-42,-20,2][i];
    return drop(mix(tip[0],192+dx,Math.min(1,1.9*u)),mix(tip[1],69+rise,4*u*(1-u))+24*u*u,
      k*(i%2?.64:.82),Math.atan2(dx,-rise)*180/Math.PI-20+u*66,color);
  });
  const paint=map(3,i=>{
    const k=beat(t,10+i,15+i,21+i,31+i);
    return group(...tip,stroke('M0 0Q10 -24 25 -24',[cobalt,tab,coral][i],7-i),-50+i*45,k*.87);
  });
  return paint+spray+a.base+brush+a.hands+drop(38+5*sin(p*3),52+5*dry,.85*dry,-20,tab)
    +burst(62,57,195,235,24,15,recoil,ink,2);
}
