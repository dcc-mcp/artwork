
/** Ink, volume and articulated parts for Sugar's coding shorts. All poses in local space. */
export const ink='#152743', paper='#fffaf0', blue='#22c4e8', cobalt='#2858bd',
  ice='#84eafa', red='#f25b45', rose='#fc968b', sun='#ffcb46',
  mint='#52dfbc', pine='#128071', plum='#432841', berry='#aa2647', violet='#9f80e8';
export const TAU=2*Math.PI;
export const ease=x=>{const s=Math.max(0,Math.min(1,x));return s*s*(3-2*s)};
export const gate=(t,a,b)=>ease((t-a)/(b-a));
export const peak=(t,c,width)=>Math.pow(Math.max(0,1-((t-c)/width)**2),2);
export const bell=(t,a,b,c,d)=>gate(t,a,b)*(1-gate(t,c,d));
export const part=(x,y,angle=0,sx=1,sy=sx,body='')=>sx<=0||sy<=0?'':
  '<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+sx+' '+sy+')">'+body+'</g>';
const paint=(fill,edge,w)=>' fill="'+fill+'" stroke="'+edge+'" stroke-width="'+w+'"/>';
export const oval=(x,y,a,b,c,e=ink,w=3.1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'"'+paint(c,e,w);
export const dot=(x,y,r,c,e='none',w=2.8)=>oval(x,y,r,r,c,e,w);
export const box=(x,y,a,b,r,c,e=ink,w=3.1)=>'<rect x="'+x+'" y="'+y+'" width="'+a+'" height="'+b+'" rx="'+r+'"'+paint(c,e,w);
export const path=(d,c,e=ink,w=3)=>'<path d="'+d+'"'+paint(c,e,w);
export const line=(d,c=ink,w=3.4)=>path(d,'none',c,w);
export const word=(x,y,text,size,c=ink,e='none',w=0)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="middle" font-family="Buddy Ink Display" fill="'+c+'" stroke="'+e+'" stroke-width="'+w+'">'+text+'</text>';
export function star(x,y,size,c=sun,angle=0){
  return part(x,y,angle,size/10,size/10,path('M0 -11 Q1 -2 9 0 Q1 2 0 11 Q-1 2 -9 0 Q-1 -2 0 -11Z',c,ink,1.7));
}
export function bang(x,y,rise,a=5,c=sun){
  if(rise<=0)return '';
  return part(x,y,a,rise,rise,
     line('M-3 2L-7 -14M6 3L15 -12M12 10L26 6',ink,7)+
     line('M-3 2L-7 -14M6 3L15 -12M12 10L26 6',c,3.5));
}
export function drop(x,y,s=1,a=20){
  return part(x,y,a,s,s,path('M0 -13 Q12 1 5 7 Q0 11 -6 6Q-10 1 0 -13Z',ice,ink,2.3)+dot(-2,3,2,'white'));
}
export function burst(x,y,amount,size=1,c=sun){
  if(amount<=0)return '';
  const points=Array.from({length:20},(_,i)=>{
    const r=(i%2?18:30+i%3*3)*size;
    return [Math.cos(i*TAU/20)*r,Math.sin(i*TAU/20)*r].join(' ');
  });
  return part(x,y,12*amount,amount,amount,path('M'+points.join('L')+'Z',c)+
   path('M-18 2L-6 -2L-8 -15L3 -4L18 -9L10 3L12 14L-2 10L-11 17L-10 7Z',paper,'none',0));
}
export function confetti(x,y,t,size=1){
  if(t<=0||t>=1)return '';
  return Array.from({length:15},(_,i)=>{
    const dir=(i%2?-1:1)*(24+(i*19)%67);
    const height=48+(i*31)%57;
    const py=-height*3.3*t*(1-t)+15*t;
    const s=size*(1-gate(t,.66,1));
    return part(x+dir*t*size,y+py*size,65*i+410*t,s,s,
      i%3?box(-3,-5,5,11,1,[red,sun,mint,ice,violet][i%5],ink,1.4):star(0,0,7,paper));
  }).join('');
}
export function mitten(x,y,a=0,s=1,palm=false){
  const shape=palm?path('M-9 8Q-15 2 -12 -6L-10 -12Q-8 -15 -5 -11L-4 -17Q0 -21 2 -14Q6 -19 9 -13L10 -5Q15 -12 17 -4Q17 2 11 10Q2 16 -9 8Z',paper):
    oval(0,0,11.5,11,paper);
  return part(x,y,a,s,s,shape+line('M-6 5Q-2 9 5 7','#f2c29d',2.6));
}
export function shoe(x,y,a=0,s=1){
  return part(x,y,a,s,s,path('M-10 7L-11 -6Q-11 -12 0 -10L5 -7Q18 -9 19 5Q14 11 -10 7Z',red)+
    path('M-11 3Q2 6 19 1L19 7Q7 12 -11 8Z',paper,ink,2.3)+line('M0 -6L-1 -2M5 -6L4 -2',paper,2.4));
}
function eye(x,y,dir,pose,look,dy,blink){
  const shell=box(-15,-19,30,38,12,paper,ink,2.5);
  const pupil=(pose==='shock'?5.2:pose==='dot'?3.5:9);
  let detail=oval(look,dy+3,pupil,pupil*1.27,ink,'none',0)+dot(look-2.5,dy-1,pupil*.29,'white');
  if(blink||pose==='laugh'||pose==='sleep'||(pose==='wink'&&dir>0))
    detail=line(pose==='sleep'?'M-10 1Q-1 9 10 1':'M-10 4Q0 -9 10 4',ink,4.4);
  if(pose==='dizzy')detail=line('M-10 -6L9 10M-9 10L10 -6',ink,4.4);
  if(pose==='stars')detail=star(0,0,11);
  if(pose==='tear')detail+=path('M-13 9Q-6 6 0 10Q7 13 13 9L11 15Q0 22 -11 15Z',blue,ink,1.7);
  const tilt=['smug','focus','mad','wink'].includes(pose)?dir*-18:
    ['panic','cry','tear','wince'].includes(pose)?dir*21:dir*4;
  const eyebrow=pose==='dot'||pose==='sleep'||blink?'':
    part(0,['panic','shock','tear'].includes(pose)?-21:-16,tilt,1,1,line('M-9 0Q0 -2 9 0',ink,4.2));
  return part(x,y,0,1,1,shell+detail+eyebrow);
}
function mouth(pose) {
  if(['laugh','stars','wink'].includes(pose))
    return path('M-12 0Q0 3 12 -1Q11 17 0 17Q-10 16 -12 0Z',plum)+path('M-7 11Q0 6 8 10Q1 21 -7 11Z',rose,'none');
  if(['shock','panic','cry','tear'].includes(pose))
    return oval(0,5,7.4,9.5,plum,ink,2.5)+oval(0,9,4.6,3,rose,'none');
  if(pose==='dot'||pose==='sleep')return dot(0,4,4,plum);
  if(pose==='dizzy'||pose==='wince')
    return line('M-12 6L-7 1L0 6L6 2L12 6',ink,3.4);
  if(pose==='mad')return box(-12,-2,24,11,4,'white',ink,2.6)+line('M-4 0V7M4 0V7',ink,1.6);
  if(pose==='focus')return line('M-7 5L7 3',ink,3.8);
  return line('M-11 1 C-11 9 -3 9 0 3 C4 10 11 7 11 0',ink,3.3);
}
export function crown(x,y,a=0,s=1){
  return part(x,y,a,s,s,
   path('M-20 -10L-10 -4L0 -18L9 -4L20 -12L15 8Q0 5 -15 8Z',sun,ink,3)+
   line('M-13 3Q0 0 12 2','#ef9228',3)+dot(-20,-10,3,sun,ink,2)+dot(0,-18,3,sun,ink,2)+dot(20,-12,3,sun,ink,2));
}
/** The face, scarf, crown and eyes have independent animation controls. */
export function sugar({x=114,y=85,s=1,a=0,squash=0,pose='smug',look=0,dy=0,
  lift=0,tilt=0,blink=false,scarf=0,hat=true}={}) {
  const skin=path('M-57 -29Q-57 -45 -41 -46L32 -50Q48 -51 56 -36L60 30Q60 47 44 50L-26 53Q-35 53 -41 49L-54 36Q-57 32 -57 23Z',cobalt,ink,4)
    +path('M-54 -36Q-52 -43 -41 -44L32 -48Q41 -48 48 -41L-23 -29L-35 -20Z',ice,'none')
    +path('M-38 -15Q-38 -30 -22 -32L38 -39Q56 -41 57 -25L60 32Q59 46 44 49L-23 53Q-38 53 -38 38Z',blue,ink,3)
    +line('M-31 -17Q-31 -25 -20 -25L-5 -27','#b9f3ff',3)
    +line('M-53 -35L-36 -23',ink,2.4)
    +path('M-46 39Q-62 37 -78 '+(41-9*scarf)+'L-71 '+(32-8*scarf)+'L-79 '+(24-8*scarf)+'Q-56 24 -44 32Z',red,ink,2.8)
    +path('M-55 29Q-45 42 -31 42Q17 44 59 34L58 43Q58 50 46 52L-26 57Q-37 58 -43 52L-56 40Z',red,ink,3.2)
    +line('M-28 48Q10 49 49 42','#ffb786',2.9);
  const face=part(9,1,-4,1,1,
    eye(-19,-1,-1,pose,look,dy,blink)+eye(19,-1,1,pose,look,dy,blink)
    +oval(-28,22,8,4,rose,'none')+oval(28,22,8,4,rose,'none')+part(0,18,0,1,1,mouth(pose)));
  return part(x,y,a,s,s,
    part(0,36*squash,0,1+squash*.75,1-squash,skin+face)+
    (hat?crown(-6,-60-lift+74*squash,-8+tilt,.87):''));
}
export function terminal(x,y,s=1,a=0,mode='code',t=0) {
  let body=box(-47,-29,94,61,8,'#657a9f')+box(-41,-23,82,46,4,ink)+
    path('M-45 26L45 26L55 37Q55 41 49 41H-50Q-56 40 -55 36Z','#a4bad4')+
    line('M-12 34H12',ink,3);
  if(mode==='ok')body+=line('M-14 0L-4 10L17 -11',mint,8);
  else if(mode==='bad')body+=line('M-11 -12L12 9M11 -12L-12 9',red,8);
  else if(mode==='off')body+=line('M-9 0H9','#bcd4ed',2.5);
  else if(mode==='bug')body+=bug(0,-2,.68,t);
  else {
    for(let i=0;i<4;i++){
      const dx=i===0||i===3?-30:-20;
      body+=line('M'+dx+' '+(-14+9*i)+'h'+(10+((i*23+Math.floor(t*6))%32)),[mint,ice,sun,paper][i],3.5);
    }
    if(mode==='tape')body+=part(35,-21,37,1,1,box(-10,-6,25,12,1,'#ffd580',ink,1.5)+line('M-1 -4V5M6 -4V5','#cd8045',1.7));
  }
  return part(x,y,a,s,s,body);
}
export function bug(x,y,s=1,t=0,a=0,c=red) {
  let legs='';
  for(const k of [-1,1])for(let i=0;i<3;i++){
    const v=Math.sin(t*TAU*4+i)*4;
    legs+=line('M'+k*9+' '+(i*8-5)+'l'+k*10+' '+(v+(i-1)*4),ink,3);
  }
  return part(x,y,a,s,s,legs+line('M-4 -7L-9 -19M5 -7L11 -18',ink,3)+
    oval(0,4,13,14,c,ink,3)+line('M0 5V17',ink,2.1)+dot(-7,7,2,ink)+dot(7,11,2,ink)+
    oval(0,-6,12,9,ink)+dot(-5,-6,3.3,paper)+dot(5,-6,3.3,paper));
}
export const check=(x,y,s)=>part(x,y,0,s,s,dot(0,0,14,mint,ink,2.4)+line('M-7 0L-1 6L8 -6',ink,3.6));
export function keycap(x,y,w,text,h=30,s=1,a=0,c=paper){
  return part(x,y,a,s,s,box(-w/2,-h/2,w,h,5,c)+path('M'+(-w/2+2)+' '+(h/2-6)+'h'+(w-4)+'v3H'+(-w/2+2)+'Z','#91a9c9','none')+
    word(0,h*.12,text,Math.min(h*.58,(w-5)/(text.length*.7)),ink));
}
