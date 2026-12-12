export const ink='#251932',white='#fffdf7', gold='#ffbd23', teal='#65d3d2', skin='#ffddbc', blue='#39315d';
const paint=(f,s,w)=>` fill="${f}" stroke="${w?s:'none'}" stroke-width="${w}"/>`;
export const P=(d,f,s=ink,w=2.7)=>`<path d="${d}"`+paint(f,s,w);
export const F=(d,f)=>P(d,f,f,0);
export const L=(d,s=ink,w=2)=>P(d,'none',s,w);
export const E=(x,y,r,h,f,s=ink,w=0)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}"`+paint(f,s,w);
export const C=(x,y,r,f,s,w)=>E(x,y,r,r,f,s,w);
export const R=(x,y,a,b,r,f,s=ink,w=2)=>`<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${r}"`+paint(f,s,w);
export const G=(x,y,r,art,k=1,h=k)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${k} ${h})">${art}</g>`;
export const pivot=(x,y,r,art)=>G(x,y,r,G(-x,-y,0,art));
export const pair=f=>f(-1)+f(1);
export const map=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
export const clip=(id,shape,art)=>`<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})">${art}</g>`;
const grad=(id,...colors)=>`<linearGradient id="${id}" x2="0" y2="1">`+colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')+'</linearGradient>';
export function svg(art,w=256){
  const defs=grad('hair','#504370','#30274f','#241d3f')+grad('face','#ffc39c','#ffdebe','#fff1d9','#ffd4ad')+
    grad('iris','#22132a','#49243b','#a65752')+grad('blond','#fff8de','#ffddac','#ffd19c')+
    grad('cyan','#baf6ff','#43bbff','#0372e0')+grad('gem','#fff495','#ffc31b','#f38c13')+
    grad('cloth','#add3cf','#769ca2','#547b80')+
    '<radialGradient id="rouge"><stop stop-color="#ff8c79"/><stop offset="1" stop-color="#ff9978" stop-opacity="0"/></radialGradient>';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="${w}" height="${w}" stroke-linecap="round" stroke-linejoin="round"><defs>${defs}</defs>${art}</svg>`;
}
export const {sin,cos}=Math;
export const ease=(t,a,b)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)};
export const beat=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d));
export const wave=(t,n=1,phase=0)=>sin(2*Math.PI*(n*t+phase));
