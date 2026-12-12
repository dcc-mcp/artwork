// Drawing and articulation for the eight original WeChat performances.
import { oval, path, rect, system } from '../art.mjs';
import { shell } from '../specialists/shells.mjs';
import { palette } from '../specialists/vector.mjs';

export const {ink, plum, paper, ivory, blush, gold, butter, coral, bill, tab, cobalt} = system.color;
export const N=54, tau=2*Math.PI, rad=Math.PI/180;
export const sin=a=>Math.sin(a), cos=a=>Math.cos(a), clamp=x=>Math.max(0,Math.min(1,x));
export const mix=(a,b,k)=>a+(b-a)*k;
export function ease(t,a,b) {
  const u=clamp((t-a)/(b-a));
  return u*u*(3-2*u);
}
export const beat=(t,start,peak,hold,end)=>ease(t,start,peak)*(1-ease(t,hold,end));
export function keys(t,...pairs) {
  for(let k=2;k<pairs.length;k+=2)
    if(t<=pairs[k])return mix(pairs[k-1],pairs[k+1],ease(t,pairs[k-2],pairs[k]));
  return pairs.at(-1);
}
export const phase=(t,n=1)=>t*tau*n/N;
export const xy=(x,y,r,a)=>[x+r*cos(a*rad),y+r*sin(a*rad)];
export const map=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
export const sides=fn=>fn(-1)+fn(1);
export const group=(x,y,body,r=0,s=1,sy=s)=>s===0||sy===0?'':
  '<g transform="translate('+x+' '+y+') rotate('+r+') scale('+s+' '+sy+')">'+body+'</g>';
export const stroke=(d,c=ink,w=3.4)=>path(d,'none',c,w);
export const disk=(x,y,r,c,b='none',w=0)=>oval(x,y,r,r,c,b,w);
export const shape=(d,c,b=ink,w=3)=>path(d,c,b,w);
export const box=(x,y,a,b,r,c,s=ink,w=3)=>rect(x,y,a,b,r,c,s,w);
export {oval};
export function spark(x,y,r,color=gold,a=0) {
  if(r<.6)return '';
  return group(x,y,shape('M0 -11Q2 -2 9 0Q2 2 0 11Q-2 2 -9 0Q-2 -2 0 -11Z',color,ink,1.9),a,r/10);
}
export function heart(x,y,r,angle,color=coral) {
  if(r<.6)return '';
  return group(x,y,shape('M0 9C-3 6 -12 1 -10 -5Q-7 -13 0 -6Q7 -13 10 -5C12 1 3 7 0 9Z',color,ink,2.3),angle,r/10);
}
export function burst(x,y,start,end,inner,length,k,c=ink,n=3,w=4) {
  if(k<.23)return '';
  return map(n,i=>{
    const a=mix(start,end,i/(n-1)), d=length*(i%2?.73:1);
    return stroke('M'+xy(x,y,inner,a)+'L'+xy(x,y,inner+d*k,a),c,w*k);
  });
}
export function drop(x,y,size,angle,fill) {
  return size<.1?'':group(x,y,shape('M0 -12C-2 -8 -8 -2 -7 3Q-6 9 0 9Q6 9 7 3C8 -2 2 -8 0 -12Z',fill,ink,2.1)
    +oval(-2.8,2.2,1.45,2.8,ivory),angle,size);
}

// Eyelids, pupils and eyebrows follow independent tracks. Squints close as arcs.
export function eye(s,{gaze=0,look=0,lid=1,brow=0,surprise=0,pin=0,shine=0,duck=false}) {
  const col=duck?plum:ink;
  const height=(duck?9.1:10.7)*(1+.2*surprise), width=(duck?7.2:7.6)*(1+.12*surprise);
  const arch=stroke('M-7 1Q0 '+(lid<0?8:-10)+' 7 1',col,3.2);
  const radius=1-.68*pin;
  const normal=duck
    ?oval(0,0,width,height,ivory,col,1.65)
      +oval(gaze*1.9,look*1.1,4.9,6.8,col)
      +disk(-1.65+gaze*1.9,-2.6+look*1.1,1.8,ivory)
    :oval(0,0,width,height,col)+group(gaze*2,look*2,
      shine>.1?spark(0,0,5.1+1.7*shine,ivory,12*s):disk(-1.8,-3.4,2.35,ivory)+disk(2,3.3,1.05,ivory));
  const brows=group(0,-height-4.1-2.7*surprise,stroke('M-5.6 0Q0 -2.3 5.6 0',col,2.65),-s*brow);
  return brows+(Math.abs(lid)<.32?arch:group(0,0,normal,0,radius,Math.abs(lid)*radius));
}
function mouth(open,grin=1) {
  const w=5.5+open*2.7;
  if(open<.1)return stroke('M-6 0Q0 '+(7*grin)+' 6 0',ink,3);
  const h=3.5+open*8;
  return shape('M-'+w+' 0Q0 '+(-3+4*grin)+' '+w+' 0Q'+(w-.3)+' '+h+' 0 '+h+'Q-'+(w-.3)+' '+h+' -'+w+' 0Z',ink,ink,1.7)
    + (open>.33?oval(0,h*.72,w*.62,h*.24,blush):'');
}
const centers={model:[-12,0],rig:[-7,0],skin:[-4,7],anim:[-3,0],param:[-3,-2],lookdev:[-4,9],code:[-1,-2]};

// Keep both original R2 shell planes, then pose the face and solve the hands in stage space.
export function actor(id, p) {
  const {x,y,size=1.2,tilt=0,stretch=1,wide=1,feet=0,kick=0,faceX=0,faceY=0}=p;
  const color=palette(id);
  const sx=size*wide,sy=size*stretch,c=cos(tilt*rad),s=sin(tilt*rad);
  const loc=(u,v)=>[x+u*sx*c-v*sy*s,y+v*sy*c+u*sx*s];
  const [fx,fy]=centers[id];
  const face=group(fx+faceX,fy+faceY,
    sides(side=>group(side*14.7,0,eye(side,p)))+
    group(0,10+2*(p.surprise||0),mouth(p.open||0,p.grin??1),p.smirk||0));
  const body=group(x,y,group(-64,-64,shell(id))+face,tilt,sx,sy);
  const legs=sides(side=>{
    const [a,b]=loc(side*19,32);
    const [u,v]=loc(side*((p.stance??24)+kick*6),feet-side*kick*5);
    return stroke('M'+[a,b]+' Q'+[u+side*2,b+6]+' '+[u,v],ink,5)
      +group(u,v,oval(0,0,10,6.7,color.shade,ink,2.65),side*(6+kick*26));
  });
  function arm(side,hand,bend) {
    const [hx,hy,angle=0]=hand;
    const [a,b]=loc(side*35,id==='anim'?8:13);
    const d='M'+[a,b]+' Q'+[(a+hx)/2+side*bend,(b+hy)/2+Math.abs(bend)*.8]+' '+[hx,hy];
    const grip=group(hx,hy,oval(0,0,9,8,color.shell,ink,2.8),angle);
    return {limb:stroke(d,ink,6.5),grip};
  }
  const l=arm(-1,p.left,p.elbow??10),r=arm(1,p.right,p.elbow??10);
  return {base:legs+l.limb+(p.ownRight?'':r.limb)+body, hands:l.grip+r.grip};
}
