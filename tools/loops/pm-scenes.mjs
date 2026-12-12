import {ink,hair,glint,cream,skin,shade,red,gold,mint,teal,white,milk,berry,shadow,pink,
  many,P,E,C,R,G,L,fill,sparkle,drop,rays,anger,actor,arm,hand,hit,ramp,bell,sin,cos,tau} from './pm-actor.mjs';

const clock=(x,y,angle,scale,turn,alarm=false)=>G(x,y,angle,
  (alarm?many(2,i=>G(0,0,i?35:-35,P('M-15-31Q0-58 15-31Z',gold)+L(0,-30,0,-21,ink,4)+
    L(0,23,0,32,ink,5))):'')+
  C(0,0,29,alarm?red:gold,ink,3)+C(0,0,23,milk,ink,2)+
  many(12,i=>G(0,0,30*i,L(0,-19,0,i%3?-17:-15,ink,i%3?1.3:2.4)))+
  G(0,0,turn/2-40,L(0,0,0,-11,ink,3.6))+G(0,0,turn,L(0,3,0,-16,berry,2.8))+C(0,0,2.6,ink),scale);

function glass(x,y,a,s,sand,t) {
  const cap=R(-25,-40,50,9,3,gold)+L(-19,-37,14,-37,milk,2);
  const pile=f=>P('M-15 30Q-13 '+(30-32*f)+' 0 '+(30-24*f)+'Q15 '+(30-23*f)+' 15 30Z',gold,'none',0);
  return G(x,y,a,L(-20,-33,-20,32,ink,5)+L(20,-33,20,32,ink,5)+
    L(-20,-31,-20,31,shade,2)+L(20,-31,20,31,shade,2)+
    P('M-16-32Q-21-13-3 0Q-22 14-16 32H16Q22 14 3 0Q22-14 16-32Z','#D7F7EF')+
    G(0,0,180,pile(1-sand))+pile(sand)+
    many(6,i=>C(.55*sin(t*tau*6+i),((t*72+4*i)%24)-12,1.3,gold,ink,0))+
    P('M-13-25Q-14-16-9-13M10 13L12 17','none',white,3)+cap+G(0,0,180,cap),s);
}

function calendar(x,y,a,k,cross){
  const slash=(x1,y1,u,v,z)=>z<=0?'':L(x1,y1,x1+(u-x1)*z,y1+(v-y1)*z,white,12)+L(x1,y1,x1+(u-x1)*z,y1+(v-y1)*z,red,7);
  return G(x,y,a,R(-38,-30,81,65,4,'#9A7191')+R(-41,-34,81,65,4,milk)+
    R(-41,-34,81,13,4,red)+many(3,i=>R(-30+i*25,-41,8,13,4,gold))+
    many(4,i=>L(-32,-14+i*12,32,-14+i*12,'#B79186',1.6))+
    many(5,i=>L(-32+16*i,-14,-32+16*i,22,'#B79186',1.6))+
    slash(-18,-15,18,21,ramp(cross,0,.52))+slash(18,-15,-18,21,ramp(cross,.4,1)),k);
}

const coin=(x,y,r,a)=>r<.41?'':G(x,y,a,C(0,0,10,gold)+C(0,0,6.7,'#FFDB66','#E0862B',1.2)+
  G(0,0,45,R(-2.7,-2.7,5.4,5.4,.7,ink,ink,1)),r*Math.max(.28,Math.abs(cos(a*.03))),r);
const wallet=(x,y,a,opening)=>G(x,y,a,P('M-36 5Q-49-23-20-26Q0-34 20-26Q45-25 36 5Z',red,ink,3)+
  P('M-29-9Q-25-20-16-20M-8-23L-6-24','none',pink,4)+
  E(0,6,36,8+opening*8,gold,ink,2.8)+E(0,6,30,3+opening*7,'#552244',ink,2)+
  C(-6,14+opening*7,5,gold)+C(6,14+opening*7,5,gold));
const notes=(x,y,a,k=1)=>G(x,y,a,R(-28,-29,56,62,4,teal)+R(-25,-33,50,61,3,milk)+
  many(3,i=>R(-17+i*14,-38,6,11,3,gold,ink,2))+
  many(3,i=>L(-16,-13+i*13,15,-13+i*13,'#AB8A95',2.3)),k);
const pencil=(x,y,a,k=1)=>G(x,y,a,R(-6,-55,12,46,3,red)+P('M-6-11L0 2L6-11Z',cream,ink,2)+
  L(-4,-45,4,-45,cream,3)+L(0,-2,0,1,ink,2.5),k);
const tick=(x,y,z,k=1)=>G(x,y,-8,L(-16,0,-16+11*ramp(z,0,.4),10*ramp(z,0,.4),red,6)+
  (z>.35?L(-5,10,-5+22*ramp(z,.35,1),10-22*ramp(z,.35,1),red,6):''),k);
const star=(x,y,r,a)=>G(x,y,a,P('M0-14L4-5L14-4L7 3L9 13L0 8L-9 13L-7 3L-14-4L-4-5Z',gold,ink,1.8),r);
const burst=(x,y,a,k)=>k<.24?'':G(x,y,a,many(5,i=>G(0,0,45*i-90,
  P('M-3-15L-6-32L0-26L4-39L3-16Z',gold,ink,1.8))),k);
const wave=(x,y,a,k)=>k<.28?'':G(x,y,a,P('M6-11Q17 0 6 11M13-16Q28 0 13 16','none',ink,2.8),k);

export const scenes=[
  ['闹钟响到手心里，伸掌讨交付',54,15],['翻转沙漏，掐着秒数追问',57,17],
  ['翻日历，怒划双线大叉',51,16],['倒空钱包，仅剩一枚硬币弹走',57,18],
  ['从屏幕后探头，敲进度条',48,14],['电量掉到底，摊手求解释',51,14],
  ['左右两表抢秒，赶末班上线',54,15],['电话响起，抄起听筒召集',57,18],
  ['推近放大镜，睁大单眼检查',54,15],['文件摞成山，压得直打晃',57,17],
  ['双手交叉，紧急叫停',48,14],['两指只差一点，星光爆开',51,16],
  ['红笔连圈，退回修改',57,17],['摇响金铃，叫人来同步',48,13],
  ['一锤盖章，亮出红勾',54,19],['高举奖杯，喜极而泣',57,16]
];

// Each routine has a separate beat sheet. One unit is a whole seamless loop.
export function draw(id,t) {
  const w=t*tau, b=sin(w), v=cos(w), q=sin(2*w), f=sin(3*w);
  const B=(c,width)=>bell(t,c,width);
  const H=(a,b,c,d)=>hit(t,a,b,c,d);
  const o={x:120,y:81-2*b,cx:120,cy:130-1.5*b,tilt:0,lean:0,lookX:0,lookY:0,
    open:1,brow:0,lift:0,blink:B(.84,.049),wink:0,talk:.04,smile:false,squash:0,flick:q*.55};
  const pose=props=>Object.assign(o,props);
  const A=(...args)=>arm(o,...args);
  let back='',front='';
  switch(id){
    case 1:{
      const grab=H(.095,.24,.48,.71), reach=B(.25,.135), ring=sin(9*w)*H(.025,.14,.54,.8);
      const x=58-13*grab+3*ring,y=135-25*grab+3*cos(9*w)*grab;
      pose({x:125+8*grab,y:81+5*B(.09,.09)-9*reach+3*ring,tilt:6-16*grab+ring*3,
        lookX:-.6+.8*grab,lookY:.58-.5*grab,brow:.3+.62*grab,lift:reach,
        talk:.16+1.08*reach+.87*B(.47,.135),open:1+.15*grab,flick:1.5*ring+q,squash:.05*ring});
      const k=.83+.22*grab;
      front=A(-1,x-4,y+23,-15)+clock(x,y,12*ring-10,k,720*t,true)+
        hand(x-11,y+29,-29,'fist',.84,-1)+
        A(1,167+7*grab,159-18*grab-6*reach,40+24*grab,'palm',.76+.56*grab+.2*reach);
      front+=rays(31,67,-118,grab*.92)+wave(16,106,178,grab*.65)+rays(203,92,-42,reach*.96,red);
      break;
    }
    case 2:{
      const flip=H(.045,.29,.65,.925),lift=H(.02,.18,.58,.88),think=B(.55,.17);
      const x=180+9*lift+10*sin(Math.PI*flip),y=126-43*lift+4*q;
      pose({x:103-5*lift,y:82+3*q,tilt:-9+22*flip,lookX:.95,lookY:.75-1.42*lift,
        open:1+.18*lift,brow:-.6-.3*think,talk:.18+.44*B(.32,.12),lift:.5*lift,blink:B(.69,.055)});
      const a=180*flip+10*q;
      const sand=.86-.73*H(.17,.53,.75,.98);
      front=A(1,x-5,y+32,11)+glass(x,y,a,.89,sand,t)+hand(x-10,y+42,23,'fist',.85)+
        A(-1,88+6*think,150-9*think,23+10*q,'point',.96);
      front+=rays(206,49,-47,lift*.78)+wave(155,91,180,Math.abs(q)*flip*.75);
      const ask=P('M-9-6C-9-20 14-20 11-6Q10-2 4 0Q0 2 1 7','none',ink,9)+
        P('M-9-6C-9-20 14-20 11-6Q10-2 4 0Q0 2 1 7','none',gold,5)+C(1,16,4,gold);
      const askScale=H(.11,.29,.5,.79);
      if(askScale>.22)front+=G(32,43,-18+14*q,ask,askScale);
      break;
    }
    case 3:{
      const punch=H(.06,.225,.57,.86),crash=B(.24,.12),shake=sin(w*7)*H(.18,.22,.48,.7);
      const y=151-5*punch+3*shake, x=160+12*punch;
      pose({x:108-11*punch,y:82+6*crash-7*punch+2*shake,tilt:-7+11*punch+shake*2,
        brow:.7+.55*punch,lookY:.42*(1-punch),fangs:true,talk:.07+.9*crash+.42*B(.42,.085)+.33*punch,
        open:1-.28*punch,squash:.083*crash,flick:shake+q});
      front=A(1,191,y+9,23)+calendar(x,y,-10+16*punch+3*shake,.83+.32*punch,H(.14,.32,.57,.74))+
        hand(x+36,y+12,18,'fist',.89)+A(-1,65-23*punch,165-37*punch-8*crash+6*shake,-18,'fist',1+.38*punch)+
        anger(40,49,punch,12*shake)+rays(23,137,151,crash*.77,red);
      back=burst(x,y-25,28,crash*1.46);
      break;
    }
    case 4:{
      const lift=H(.02,.18,.53,.86),shake=sin(7*w)*H(.04,.12,.35,.48),panic=B(.35,.145);
      const x=98-33*lift+5*shake,y=160-50*lift+4*shake;
      pose({x:139+12*lift,y:80-9*panic+6*shake,tilt:8*lift-4+3*shake,lookX:-.82,
        lookY:.78,brow:-.84,open:1+.2*panic,shock:panic>.66,talk:.14+1.17*panic+.44*B(.52,.12),
        stress:G(1,-7,0,many(5,i=>L(i*4-9,-6,i*4-9,4-(i%2)*4,'#8D6798',2)),panic),squash:-.05*panic});
      const fall=ramp(t,.18,.52),bounce=B(.59,.068);
      front=A(-1,x-31,y-1,-12)+A(1,x+31,y,14)+wallet(x,y,11*shake-7,lift)+
        hand(x-28,y-1,2,'fist',.84,-1)+hand(x+28,y-1,16,'fist',.84)+
        coin(66-28*fall-9*bounce,130+45*fall-18*bounce,H(.17,.23,.61,.72)*1.26,t*670)+
        drop(198,83+25*panic,lift,8)+burst(56,73,-35,panic*.84)+rays(31,171,222,B(.515,.058)*.72);
      break;
    }
    case 5:{
      const peek=H(.035,.22,.52,.79), tap=B(.29,.083)+B(.48,.085);
      pose({y:95-20*peek+6*tap,x:120+10*sin(2*w)*peek,tilt:5*q,brow:1,open:.92-.25*peek,
        lookX:sin(2*w),lookY:.65,blink:B(.64,.06)});
      const y=114+8*peek+3*tap;
      const lid=G(120,y,0,R(-67,0,134,65,5,glint,ink,3.5)+
        P('M-63 4H43L-20 60H-63Z','#7367A4','none',0)+R(-75,58,150,8,4,hair)+
        G(0,19,45,R(-8,-8,16,16,1,gold))+R(-37,37,74,11,5,milk,ink,2)+
        R(-34,40,14+44*peek-7*tap,5,2,teal,teal,0));
      front=A(-1,75,y+22,4)+A(1,165,y+22,4)+lid+
        many(2,i=>G(i?163:77,y+1-(i===0?6*peek*(1-tap):0),0,
          many(3,j=>R(-15+j*10,-6+(j===1?-3:0),10,16,5,skin,ink,2))));
      front+=rays(45,y,-150,tap)+sparkle(205,79,11*peek,q*20);
      break;
    }
    case 6:{
      const low=H(.055,.28,.55,.85),ask=H(.12,.27,.48,.77),jolt=B(.24,.1);
      const x=60-14*ask,y=135-28*ask-6*jolt+q*2;
      pose({x:125+5*ask,tilt:4-14*low,brow:.55-.94*low,talk:.2+.66*jolt+.36*B(.5,.1),
        lift:ask,lookX:-.95,lookY:.47-.4*ask,open:1+.17*jolt});
      front=A(-1,x+4,y+23,-12)+A(1,178,154-25*ask,22+41*ask,'palm',.8+ask*.12)+
        G(x,y,7*q,R(26,-7,11,14,2,milk)+R(-31,-17,63,34,5,milk,ink,3)+
        R(-26,-12,53,24,2,hair,ink,0)+R(-23,-9,46-39*low,18,2,low>.78?red:mint,ink,0)+
        many(3,i=>L(-12+i*12,-9,-12+i*12,9,hair,2)))+
        rays(x-13,y-24,-121,low,red)+drop(185,78+10*ask,ask*.85,-12);
      break;
    }
    case 7:{
      const hurry=H(.04,.22,.62,.87), glance=sin(w*2)*hurry;
      pose({tilt:glance*12,lookX:glance,lookY:.89,y:81-8*hurry+3*q,brow:-.63,
        lift:hurry,open:1+hurry*.18,talk:.22+.7*hurry-.33*B(.43,.115),shock:B(.34,.08)>.55});
      for(const side of [-1,1]){
        const x=120+side*(58-23*hurry),y=151-20*hurry-15*side*glance;
        front+=A(side,x,y+4,-side*43,'fist',1.08)+hand(x-side*17,y+14,-side*78,'fist',.8,side)+G(x,y,side*18,
          R(-25,-13,50,26,8,side<0?berry:teal)+clock(0,0,0,.72+side*glance*.13,t*720*side+side*80));
        back+=wave(x+35*side,y,side>0?0:180,hurry);
      }
      front+=drop(179,77+16*hurry,hurry,-9)+rays(44,50,-133,B(.34,.18));
      break;
    }
    case 8:{
      const pick=H(.04,.26,.59,.91),call=H(.28,.39,.62,.72);
      const x=161+26*pick,y=150-64*pick+4*q;
      pose({x:106+9*pick,y:85-6*pick,tilt:13*pick+4*q,open:.93,brow:-.36,
        lookX:-.68,lookY:.7-.9*pick,talk:.06+call*(.55+.26*sin(6*w)),blink:B(.225,.05)});
      const phone=G(x,y,74-54*pick+6*sin(5*w),
        P('M-14-26Q8 0-14 26L-2 38Q29 0-2-38Z',teal,ink,3)+
        many(2,i=>G(-8,i?30:-30,i?34:-34,R(-15,-11,31,22,7,teal)+L(-9,-6,9,-6,mint,3)+
          R(-18,-9,6,18,2,shadow,ink,2))));
      back=G(x-22,y+25,0,many(8,i=>E(5*sin(i+w),i*(170-y-25)/8,8,3,'none',ink,2)));
      front=A(1,x+7,y+19,5)+phone+hand(x+10,y+10,22,'fist',.88)+
        A(-1,76,153-16*call,-12-22*call,'point',.92)+rays(52,107,185,call*.83)+wave(210,77,0,pick*.85);
      break;
    }
    case 9:{
      const zoom=H(.05,.23,.58,.82),focus=B(.25,.1);
      pose({tilt:5-6*zoom,x:130,y:79,brow:.92,lookX:-.5+.5*zoom,lookY:.65-.7*zoom,
        wink:zoom,talk:.08+.37*focus,open:.97+.14*zoom});
      const x=68+38*zoom,y=128-39*zoom;
      front=A(1,169,163,9)+notes(166,154,12,.9)+hand(180,167,7,'fist',.75)+
        A(-1,x-31,y+44,23)+G(x,y,34,L(0,26,0,59,ink,14)+L(0,27,0,57,berry,8)+C(0,0,31,gold,ink,3)+C(0,0,26,zoom>.6?milk:'#C5EDEB')+P('M-20-5Q-18-16-6-20M-13 14L15-14','none',white,3),.82+.36*zoom)+
        G(x+q*3,y,5,E(0,0,16,21,'#562D48')+E(-2,-3,11,16,ink)+C(-6,-10,6,white,white,0)+
          C(6,9,3.6,gold,ink,0)+P('M-22-6Q-20-20-7-22','none',white,4),zoom*1.05)+
        hand(x-32,y+49,24,'fist',.89,-1)+sparkle(x-26,y-23,14*zoom,30*b)+rays(50,65,197,focus);
      break;
    }
    case 10:{
      const stack=H(.02,.28,.46,.83),wobble=sin(3*w)*stack;
      pose({x:146+17*stack,y:78+12*stack+3*wobble,tilt:5+13*stack+5*wobble,cx:137,
        open:1-.46*stack,brow:-.95,talk:.12+.6*stack-.27*B(.4,.1),lookX:-.85,lookY:-stack});
      front=A(1,114,169,-44)+A(-1,51,171,-33);
      for(let i=0;i<6;i++){
        const k=i<2?1:H(.02+.034*i,.09+.034*i,.54+.04*(5-i),.7+.04*(5-i));
        if(k<.11)continue;
        front+=G(74+sin(i*4)*4+i*wobble*1.6,156-19*i-(1-k)*34,5*cos(i*3)+i*wobble,
          R(-38,-11,76,24,3,[teal,gold,glint,red][i%4])+R(-29,-8,66,17,2,milk,ink,1.7)+
          L(-22,-2,30,-2,'#BF9F92',1.3)+L(-15,3,28,3,'#BF9F92',1.4)+
          R(-27+9*(i%5),-3,14,14,1,i%2?mint:pink,ink,1.6),k);
      }
      front+=hand(50,174,-16,'fist',.94,-1)+hand(111,172,25,'fist',.93)+
        drop(208,91+16*stack,.97*stack)+rays(64,42,-126,stack*.82,red);
      break;
    }
    case 11:{
      const cross=H(.055,.24,.55,.83),impact=B(.235,.095);
      pose({brow:1.22,blink:Math.max(H(.16,.22,.35,.5),B(.85,.042)),tilt:-6+7*cross,
        y:79+6*impact-3*cross,open:.88,talk:.06+.74*impact,squash:.07*impact});
      for(const s of [-1,1]){
        const x=120+s*(57-81*cross),y=157-26*cross-4*impact+3*s*q;
        const d='M'+(120+s*36)+' 148Q'+(120+s*55)+' 198 '+x+' '+y;
        front+=P(d,'none',ink,32)+P(d,'none',mint,26)+P(d,'none',shadow,1.5)+
          G(x,y,-s*(4+39*cross),R(-14,-2,28,11,4,teal))+
          hand(x,y,-s*(12+45*cross),'palm',.7,s)+rays(120+s*66,153,s>0?0:180,cross,red);
      }
      back=burst(120,103,0,2.6*impact);
      break;
    }
    case 12:{
      const tiny=H(.065,.28,.54,.84),ping=B(.3,.135)+.65*B(.5,.09);
      pose({x:131,y:83-7*ping,tilt:10*tiny,stars:tiny>.59,smile:true,lookX:-.83,brow:.62,
        talk:.29+.6*ping,lift:tiny,open:1+.18*tiny});
      const x=58-9*tiny,y=153-40*tiny;
      front=A(1,173,166-14*ping,12,'fist',1)+A(-1,x,y,-17+21*tiny,'pinch',1+.32*tiny,8)+
        sparkle(x+5,y-18-5*tiny,4+5*ping,b*33)+rays(30,89,-113,ping*.91)+
        sparkle(202,80,14*ping,b*20)+sparkle(215,96,9*tiny,q*20);
      break;
    }
    case 13:{
      const z=H(.31,.375,.6,.85),write=H(.04,.17,.56,.8),a=ramp(t,.16,.33)*tau,second=ramp(t,.345,.52)*tau;
      pose({x:112+8*write,tilt:-6+write*17+q*3,lookY:.88,lookX:sin(a)*.8-.3+.64*z,
        brow:1,y:79+4*sin(a)-4*write,blink:B(.7,.049)});
      const x=113+32*z+15*cos(a+second)-27*(1-write),y=151+13*z+9*sin(a+second)-4*(1-write);
      const circle=(u,v,frac)=>G(u,v,-6,E(0,0,15,9,'none',red,3).replace('<ellipse','<ellipse stroke-dasharray="'+(78*frac)+' 100"'));
      front=A(1,186,165,9)+G(136,153,3,P('M-41-27H63L40 33H-63Z',milk)+
        many(4,i=>L(-31-i*4,-15+i*12,42-i*4,-15+i*12,'#BC9BA0',2)))+
        circle(113,151,H(.16,.33,.62,.83))+circle(145,164,H(.345,.52,.62,.83))+
        hand(187,166,17,'fist',.88)+A(-1,x-31,y-13,13,'fist',.86)+
        pencil(x,y,-54+6*q,1.08)+hand(x-26,y-15,-18,'fist',.84,-1)+rays(48,117,206,write*.8,red);
      break;
    }
    case 14:{
      const shake=H(.04,.17,.62,.86), swing=sin(w*4)*shake;
      const x=64-10*shake+8*swing,y=128-43*shake+6*cos(w*4)*shake;
      pose({x:138+6*shake,y:82+4*swing,tilt:6-11*swing,lookX:-.81,brow:.17,
        smile:true,talk:.14+.56*shake+.18*swing,flick:swing});
      front=A(1,180,162-8*shake,-7)+A(-1,x,y,-14)+
        G(x,y,164+27*swing,L(0,6,0,-30,ink,11)+L(0,6,0,-30,shade,6)+
          G(0,-52,-32*swing,C(0,-4,8,shade))+
          P('M-30-55Q-20-51-18-30Q-14-12 0-12Q14-12 18-30Q20-51 30-55Z',gold,ink,3)+
          R(-32,-58,64,8,4,'#FFDF64')+P('M-12-31Q-12-22-6-22','none',milk,4)+
          G(0,-54,24*swing,C(0,-10,7,shade)))+
        hand(x,y+10,-4,'fist',.92,-1)+wave(18,132,180,shake*.72)+wave(101,131,0,shake*.75)+
        sparkle(42,45,12*Math.abs(swing),16*q);
      break;
    }
    case 15:{
      const slam=H(.09,.21,.28,.43),lift=H(.295,.43,.55,.88),recoil=B(.225,.085),ok=H(.22,.29,.66,.85);
      const y=141+25*slam-28*lift,x=81-26*lift+4*v;
      pose({x:145,y:80+8*recoil-7*lift,tilt:-9+13*recoil+6*q,smile:true,
        talk:.12+.71*ok,brow:.4,wink:ok,lookX:-.6,lookY:.6-.5*ok,flick:recoil*2+q});
      front=A(1,179,164-27*ok,11)+P('M55 141L181 150L151 192L25 183Z',milk)+
        G(99,167,3,E(0,0,32,17,'none',red,3)+tick(0,0,1),ok)+
        A(-1,x-10,y-28,-5)+G(x,y,-15*lift,R(-9,-39,18,30,4,berry)+
          R(-26,-17,52,13,5,red)+R(-29,-7,58,8,2,ink)+R(-15,-44,30,11,4,red)+
          P('M-18-12H-9','none',pink,3))+
        hand(x-3,y-26,7,'fist',.89,-1)+rays(49,152,201,recoil)+rays(144,152,-25,recoil)+sparkle(210,72,12*ok,23*q);
      break;
    }
    case 16:{
      const cheer=H(.045,.225,.56,.86),hop=B(.23,.14)+.62*B(.47,.125);
      const x=71-15*cheer+4*q,y=154-53*cheer-10*hop;
      pose({x:146+6*cheer,cx:136,y:87-13*hop,cy:133-8*hop,smile:true,
        tilt:5+8*q,blink:Math.max(H(.135,.205,.58,.76),B(.9,.042)),talk:.27+.53*cheer+.2*hop,
        stars:true,flick:hop*1.8-q,lookX:-.74});
      const cup=many(2,i=>G(0,0,0,P('M25-45 C53-57 43-16 18-19','none',ink,9)+
        P('M25-45 C53-57 43-16 18-19','none',gold,4),i?1:-1,1))+
        R(-7,-17,14,29,3,gold)+R(-21,10,42,12,2,berry)+R(-13,12,26,7,1,gold,ink,1.3)+
        P('M-28-54H28Q28-13 0-10Q-28-12-28-54Z',gold,ink,3)+
        R(-31,-59,62,9,4,'#FFEA84')+P('M-21-45Q-20-32-15-28','none',white,3.5)+star(2,-32,.94,-9);
      front=A(-1,x,y,0,'fist',1,5)+G(x,y,-9+7*q,cup)+hand(x,y+8,-10,'fist',1,-1)+
        A(1,186+5*hop,160-26*hop,9,'fist',1.07)+sparkle(x-28,y-59,12*cheer,q*25)+
        sparkle(x+11,y-72,9*hop,24*b)+drop(204,102+14*hop,cheer*.78,-42);
      back=many(10,i=>{
        const progress=ramp(t,.12+.014*(i%3),.69+.024*(i%4));
        const dir=i%2?1:-1;
        return G(122+dir*(42+(i%5)*12)*sin(progress*2.12),139-(125+16*(i%3))*sin(Math.PI*progress),
          i*37+progress*284,R(-3,-6,6,12,1,[teal,red,gold][i%3],ink,1.4),sin(Math.PI*progress)>.35?sin(Math.PI*progress):0);
      });
      break;
    }
  }
  return back+actor(o)+front;
}
