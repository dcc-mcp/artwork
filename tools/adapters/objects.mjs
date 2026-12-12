// Shared construction tools for the isometric and orthographic studies.
import {at,b,blue,spot,deep,each,enamel,ice,mid,navy,o,p,paper,pin,repeat,s,sky,white} from './drawing.mjs';

export function block(x,y,r,h,top=paper,left=mid,right=blue,edge=navy,w=4) {
  const a = r/2;
  return at(x,y,p(`M-${r} 0L0 ${a}V${a+h}L-${r} ${h}Z`,left,edge,w) +
    p(`M${r} 0L0 ${a}V${a+h}L${r} ${h}Z`,right,edge,w) +
    p(`M0 -${a}L${r} 0L0 ${a}L-${r} 0Z`,top,edge,w));
}
export function landscape(x,y,w,h,edge=navy) {
  const k=w/240, tall=h/k;
  return at(x,y,b(0,0,240,tall,10,ice,edge,5) + o(167,tall*.3,19,spot) +
    p(`M4 ${tall*.71}L70 ${tall*.25}L134 ${tall*.74}L202 ${tall*.46}L236 ${tall*.72}V${tall-4}H4Z`,mid) +
    p(`M4 ${tall*.91}L99 ${tall*.48}L153 ${tall*.8}L186 ${tall*.69}L236 ${tall*.86}V${tall-3}H4Z`,enamel),k);
}
export function swatch(x,y,n,k=1) {
  return at(x,y,repeat(n,i=>repeat(n,j=>b(16*i,16*j,16,16,0,(i+j)%2?white:sky))),k);
}
export function waveform(x,y,w,h,color=spot,phase=0) {
  const count=Math.round(w/10);
  return at(x,y,repeat(count,i=>{
    const size = Math.round(h * (.13 + .86 * Math.abs(Math.sin(.75*i+phase) * Math.cos(.18*i+phase))));
    return s(`M${10*i} -${size}v${2*size}`,color,6);
  }));
}
export function frame(x,y,w,h,color=blue) {
  return at(x,y,b(0,0,w,h,0,'none',color,4)+
    each([[0,0],[w,0],[0,h],[w,h],[w/2,0],[w/2,h]],(u,v)=>b(u-7,v-7,14,14,1,white,color,4)));
}
export function brush(x,y,angle,k=1) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${k})">`+
    p('M0 0Q-25 -60 3 -83H37Q46 -21 0 0Z',deep,navy,5)+
    p('M0 0Q10 -35 0 -45Q28 -40 29 -20Q16 -4 0 0Z',spot)+
    p('M3 -81L8 -139Q24 -295 41 -279Q58 -271 38 -80Z',enamel,navy,5)+
    s('M22 -159Q30 -239 40 -258',ice,5)+
    p('M3 -80L8 -139H43L38 -80Z',paper,navy,5)+
    s('M6 -118H39M5 -107H39',blue,4)+'</g>';
}
export function link(a,b,c,d,color=blue) {
  const mid=(a+c)/2;
  return s(`M${a} ${b}C${mid} ${b} ${mid} ${d} ${c} ${d}`,color,6)+pin(a,b,8,spot)+pin(c,d,8,spot);
}
export function node(x,y,w,h,body,bar=blue) {
  return at(x,y,b(0,7,w,h,13,deep,navy,4)+b(0,0,w,h,13,paper,navy,5)+
    p(`M2 27V14Q2 2 14 2H${w-14}Q${w-2} 2 ${w-2} 14V27Z`,bar)+
    o(16,15,5,white)+s('M30 15H58',white,4)+body);
}
