import {ink,ivory,coral,bill,gold,butter,tab,cobalt,oval,box,shape,disk,stroke,group,actor,
    sin,cos,phase,beat,keys,xy,map,sides,spark,burst,drop,heart,clamp} from './crew-ink.mjs';

export function jump(t) {
  // Ballistic arcs separated by two distinct contact poses.
  const p=phase(t);
  const flight=(a,b)=>{const u=clamp((t-a)/(b-a));return 4*u*(1-u);};
  const hop=flight(5,22), leap=flight(26,47),up=hop+leap;
  const squash=beat(t,0,3,3,7)+beat(t,19,23,24,28)+beat(t,44,48,48,54);
  const stretch=1-.25*squash+.13*(beat(t,4,7,8,12)+beat(t,24,27,28,32));
  const x=120-35*sin(p),y=97-35*hop-30*leap+13*squash;
  const a=actor('anim',{x,y,size:.99,stretch,wide:1+.27*squash+.07*up,
    tilt:-17*sin(p)*up,feet:53,kick:up*1.7*cos(p),left:[x-58-9*up,y+27-49*hop-42*leap],
    right:[x+60+10*up,y+25-63*leap-31*hop],faceY:-1-2*up,gaze:-cos(p),
    brow:-11*up+18*squash,lid:1-beat(t,21,23,24,26)-beat(t,46,48,49,52),open:.14+.78*up});
  const track=stroke('M26 164H214',ink,4)+map(5,i=>{
    const k=Math.max(0,1-Math.abs(x-44-i*38)/34);
    return group(44+i*38,164,box(-6,-6,12,12,1,k>.3?gold:ivory,ink,2.5),45,.8+.54*k);
  });
  return track+map(3,i=>group(x+(cos(p)>0?1:-1)*(24+i*19),y+28+i*9,
    box(-9,-9,18,18,3,['#DD708A','#F3B0BC',gold][i],ink,2.5),45,.67*up))
    +a.base+a.hands+sides(s=>burst(x+60*s,154,s>0?-47:191,s>0?-10:226,12,15,squash,ink,3,3.5))
    +spark(x+56,44,10*hop,19)+spark(x-55,32,12*leap,-10);
}

export function tune(t) {
  const p=phase(t), v=keys(t,0,-69,5,-99,13,125,17,83,21,105,27,40,32,65,37,35,41,44,48,-15,54,-69);
  const mx=172,my=121;
  const shock=beat(t,9,13,16,23),pull=beat(t,0,5,5,11),ok=beat(t,28,34,38,48);
  const hand=xy(mx,my,32,v-90);
  const a=actor('param',{x:86-7*shock+7*pull,y:99+8*pull-5*shock+3*sin(p*2),
    size:1.16,ownRight:true,tilt:7-20*shock+7*pull+ok*4*sin(p*7),stretch:1-.11*pull+.09*shock,
    feet:54,left:[12+6*pull,122-46*shock-15*ok+5*sin(p*3)],right:hand,
    gaze:1,look:.6,faceX:2,faceY:-1,brow:19+8*pull-31*shock,lid:1-beat(t,28,30,31,33),
    open:.12+.84*shock,grin:-1+2*ok,surprise:shock});
  const dial=group(mx,my,disk(0,0,40,ivory,ink,4)
    +map(11,i=>stroke('M'+xy(0,0,28,-210+24*i)+'L'+xy(0,0,34,-210+24*i),i>=9?coral:ink,3.5))
    +disk(0,0,22,'#DC9847',ink,3)+disk(-2,-3,18,butter)
    +group(0,0,stroke('M0 3V-18',ink,6)+disk(0,0,5,ink),v));
  const arm=stroke('M115 131Q'+[138+20*shock,198-32*ok]+' '+hand,ink,5.8);
  return a.base+arm+dial+a.hands+drop(6,43+7*shock,shock,-30,tab)
    +group(195,47,stroke('M0 -13L-1 3',coral,8)+disk(-1,13,4.6,coral),14,shock)
    +group(173,49,stroke('M-12 0L-3 9L14 -11',ink,9)+stroke('M-12 0L-3 9L14 -11',tab,4),-8,ok);
}

export function light(t) {
  const p=phase(t),on=beat(t,6,12,32,46), glow=beat(t,7,11,12,20),
    awe=beat(t,8,15,18,25), joy=beat(t,19,26,34,46);
  const x=181+3*sin(p),y=96-on*32+5*cos(p*2)+9*beat(t,0,4,5,8)-8*beat(t,44,48,48,54);
  const r=20+9*on+3*glow+sin(5*p)*on;
  const a=actor('lookdev',{x:82-5*awe+2*sin(p),y:102-7*on+5*sin(2*p),size:1.21,
    tilt:7-14*awe+5*sin(p)*joy,feet:50,stretch:1+.065*awe-.04*joy,faceX:6,faceY:-4-3*on,
    left:[13-10*joy,124-44*on+5*sin(p*5)*joy],right:[x-8,y+r+18],
    gaze:1,look:-1,shine:on,brow:-7-11*on,open:.13+.64*awe+.46*joy,
    surprise:awe,lid:1-beat(t,5,7,7,9)-beat(t,32,34,35,38)});
  const bulb=group(x,y,box(-10,r-6,20,20,5,tab)+stroke('M-10 '+(r+2)+'h20',ink,3)
    +disk(0,0,r,on>.38?butter:'#C4DBF7',ink,3.6)
    +group(0,0,stroke('M-5 19L-9 0L0 6L9 0L5 19',ink,2.7),0,1-on)
    +stroke('M'+[-r*.65,-r*.19]+'Q'+[-r*.53,-r*.61]+' '+[-r*.17,-r*.66],ivory,4.5)
    +group(2,1,shape('M0 -18Q2 -3 16 0Q2 3 0 18Q-2 3 -16 0Q-2 -3 0 -18Z',ivory,'#E9AD55',2.4),8*sin(p*3),on)
    +map(9,i=>{
      const dir= -170+i*33+3*sin(p*4), k=on*(.85+.15*sin(i+p*4));
      return stroke('M'+xy(0,0,r+7,dir)+'L'+xy(0,0,r+7+(9+3*cos(p*6+i))*k,dir),i%2?bill:gold,k*4.6);
    }));
  return a.base+bulb+a.hands+heart(48,54-27*joy,joy*14,-14)
    +heart(96,36-15*joy,joy*9,19)+spark(21,57,awe*9)+spark(204,133,11*on,-13);
}


function page(x,y,angle,w){
  return group(x,y,shape('M0 0Q-20 -12 -40 -5V30Q-20 24 0 35Z',ivory)
    +stroke('M-32 5l20 2M-32 12l14 2',ink,2.6),angle,w,1);
}
export function record(t){
  const p=phase(t),long=beat(t,3,16,30,48),rattle=long*sin(p*7), tilt=5*sin(p*2);
  const surprise=beat(t,6,12,16,24),focus=beat(t,21,26,39,47);
  const x=84+3*sin(p), y=88+5*focus-9*surprise, penX=62+13*sin(p*5), penY=136+rattle*4;
  const a=actor('code',{x,y,size:1.19,feet:54,tilt:tilt-9*surprise,wide:1-.06*surprise,
    stretch:1+.12*surprise-.09*focus,left:[penX-14,penY-16],right:[147+3*rattle,144],
    faceX:1+5*surprise,faceY:-6,gaze:sin(p*5)*focus+surprise,look:focus-surprise,brow:18*focus-22*surprise,
    pin:beat(t,10,12,13,16),open:.15+.73*surprise+.16*focus,grin:1-2*focus,
    lid:1-beat(t,41,43,44,47)});
  // Feed one continuous strip out of the right page. Its free edge bends after the spine.
  const len=17+96*long+3*rattle;
  const spine=u=>[142+34*Math.min(1,u/33)+10*sin(u/14+p*2)*Math.min(1,u/56),144-u];
  const edge=(u,s)=>{const [x,y]=spine(u);return [x+s*19,y+s*4*cos(u/15+p*2)]};
  const side=s=>Array.from({length:29},(_,i)=>edge(len*(s<0?i:28-i)/28,s));
  const trail=shape('M'+[...side(-1),...side(1)].join('L')+'Z',ivory,ink,3.2)
    +map(11,i=>{
      const u=len-10-10*i;if(u<3)return '';
      const [x,y]=spine(u);
      return group(x,y,stroke('M-11 0H'+(i%3?9:2),i%3?ink:coral,3),10*cos(u/15+p*2));
    });
  const flip=cos(p*6);
  const book=group(99,129+2*sin(p*3),shape('M0 0L-52 -6V32L0 42L53 33V-7Z',cobalt)
    +page(0,0,0,1.17)+page(0,0,0,-1.17)+page(0,0,0,flip)
    +stroke('M12 9L6 15L12 21M22 8L28 14L22 20',ink,3));
  const pen=group(penX+6,penY+5,shape('M-5 -8V-47H5V-8L0 0Z',butter)+stroke('M-5 -37h10',ink,3),-42+9*sin(p*5));
  return a.base+trail+book+pen+a.hands+burst(184,35,7,47,31,13,beat(t,7,11,14,19),ink,2)
    +spark(211,119,8*long,-4);
}
