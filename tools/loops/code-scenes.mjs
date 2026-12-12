
import {ink,paper,blue,cobalt,ice,red,rose,sun,mint,pine,plum,berry,violet,TAU,ease,gate,peak,bell,part,
  oval,dot,box,path,line,word,star,bang,drop,burst,confetti,mitten,shoe,crown,sugar,terminal,bug,check,keycap} from './code-draw.mjs';
import {duckFragment} from '../team.mjs';
const wave=(t,n=1,offset=0)=>Math.sin((t*n+offset)*TAU);
const wobble=(t,hit)=>wave((t-hit),6)*bell(t,hit-.04,hit,hit+.015,hit+.27);
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const ground=(x=120,w=66,y=167)=>oval(x,y,w,5,'#b1c7d8','none');
const sign=(x,y,kind,s=1)=>part(x,y,0,s,s,dot(0,0,16,red)+
  line(kind==='minus'?'M-9 0H9':'M-6 -6L6 6M6 -6L-6 6',paper,5));
const zig=(x,y,a,s)=>part(x,y,a,s,s,path('M-4 -17L7 -17L2 -5H11L-9 19L-4 2H-12Z',sun,ink,2.2));
const file=(x,y,a,s=1,color=sun)=>part(x,y,a,s,s,path('M-31 -13V-24H-6L0 -17H32V21H-31Z',color)+box(-34,-11,70,35,5,color)+line('M-26 -6H14',paper,2.5));
function run(t){
  const gait=wave(t,3), up=Math.abs(gait), wob=wave(t,6), y=88-up*10;
  const speed=seq(5,i=>{
    const u=(t*4+i*.22)%1;
    return part(51-u*27,59+i*21,-3,Math.sin(u*Math.PI),1,line('M-17 0H18',i%2?cobalt:ink,3.6));
  });
  const strides=[-1,1].map(side=>{
    const x=114+side*33*gait, h=152-18*up+side*5*wob;
    return line('M'+(111+side*18)+' '+(y+28)+'L'+x+' '+h,ink,9)+shoe(x,h,32*gait*side,1.12);
  }).join('');
  return ground(120,69)+speed+strides+sugar({x:109,y,s:.91,a:9+4*gait,tilt:-9-8*gait,
    pose:'focus',look:3,scarf:1+gait,squash:.12*(1-up),lift:4*up})
    +drop(44,39+9*gait,.83,-44)+terminal(174,112+4*gait,.71,8+5*gait,'tape',t)
    +mitten(144,122+7*gait,-20)+mitten(203,126+6*gait)+bang(194,52,.72+.17*wob,22);
}
function mine(t){
  const tech=bell(t,.27,.4,.79,.97), bob=wave(t,2), hit=peak(t,.39,.11);
  return ground(118,95)+sugar({x:92+12*tech,y:66+2.6*bob-4*tech,s:.91,a:6-12*tech,
    pose:tech>.55?'wink':'smug',squash:hit*.14,look:tech>.5?3:-2,tilt:hit*18})
    +terminal(188+3*wobble(t,.37),124,.68,-7,'bad')+sign(209,91,'x',.8+hit*.32)
    +terminal(79+tech*7,138-tech*6,.95+tech*.09,-7+8*tech,'ok')
    +mitten(31+5*tech,140-7*tech,-28,.92)+mitten(125+10*tech,141-8*tech,20,.94)
    +star(148,54,12*tech)+star(36,68,8*tech,ice,15)+bang(179,62,hit,10,red);
}
function feature(t){
  const reveal=bell(t,.2,.38,.78,.95), whack=peak(t,.35,.1), q=wave(t,2);
  const sparkle=seq(5,i=>star(180+34*Math.cos(i*1.26),98+35*Math.sin(i*1.26),reveal*(6+i%3),i%2?sun:ice,i*13));
  return ground(112,89)+shoe(60,157)+shoe(107,157)+sugar({x:78,y:98-7*reveal+2*q,s:.93,a:-4+9*reveal,pose:reveal>.45?'wink':'shock',look:4,lift:whack*8})
    +mitten(31,113-19*reveal,-18,1,reveal>.6)
    +part(174,119-27*reveal,-18+25*reveal,1,1,
      path('M-14 11L-20 41L0 32L16 43L13 9Z',red,ink,2.8)+
      dot(0,0,30,sun)+dot(0,0,24,paper,ink,2.1)+bug(0,0,1.05,t,4,violet)+
      crown(0,-30,0,.9*reveal))
    +mitten(143,142-18*reveal,8)+sparkle+bang(142,29,whack*.8,-16);
}
function oneLine(t){
  const a=gate(t,.12,.32), back=1-gate(t,.73,.96), shock=bell(t,.35,.44,.76,.9);
  const blocks=seq(5,i=>{
    const p=gate(t,.21+i*.064,.38+i*.064)*back;
    return part(116+i*20,146-(i%2)*4,68*p,1,1,
      box(-9,-62,18,64,4,[ice,sun,mint,rose,violet][i])+line('M-4 -51H4M-4 -44H2',ink,2.4)
      +dot(0,-14,3,p?'#ef6e56':ink));
  });
  return ground(130,102)+sugar({x:63-7*shock,y:84+4*wave(t)-8*shock,s:.8,a:4-14*shock,
    pose:shock>.35?'panic':'focus',dy:3,look:4,lift:9*shock})
    +terminal(53,137,.69,1,'code',t)+blocks+mitten(79+24*a*back,126-31*a*back,15,1.05)
    +mitten(24,135-9*shock)+burst(184,91,peak(t,.48,.12),1.1)+bang(80,22,shock,-8,red)
    +drop(31,54,shock*.82,-55);
}
function legacy(t){
  const alarm=bell(t,.22,.34,.72,.94),pulse=peak(t,.34,.11),reach=bell(t,.04,.25,.34,.61);
  const stack=seq(3,i=>part(166+wave(t,3+i)*2,130-i*25,(i-1)*4+8*wobble(t,.32),
    1,1,box(-39,-14,80,27,4,[berry,cobalt,pine][i])+box(-28,-9,66,16,3,'#ffe0a0',ink,2)+
    line('M-20 -4H29M-18 2H15','#b68155',1.9)));
  const net=line('M130 62Q143 66 145 41Q144 54 162 56Q143 57 137 77M146 48L142 66M138 55L153 57','#967252',1.6);
  return ground(127,96)+stack+net+part(175,58,7*wave(t,2),1,1,
    path('M-23 -9H22L14 16H-16Z',sun)+word(0,9,'{ }',18,ink))+sugar({x:68,y:101-7*pulse,s:.88,a:12-21*alarm,pose:alarm>.48?'panic':'sleep',lift:pulse*12,tilt:-13*alarm})
    +mitten(221-31*reach,86+17*reach,42,1.13)
    +mitten(31,136-13*alarm,-15,1)+mitten(109+19*alarm,121-44*alarm,24,1+.39*alarm,alarm>.28)
    +sign(167,46,'minus',alarm*1.05)+bang(41,42,alarm,-29,red);
}
function conflict(t){
  const tug=bell(t,.12,.39,.66,.93),crash=peak(t,.48,.125),shake=wobble(t,.5);
  const branch=side=>{
    const x=120+side*(75-40*tug);
    const d='M120 155V133Q120 123 '+(121+side*26)+' 123H'+x+'V71';
    return line(d,ink,14)+line(d,side>0?mint:rose,7)+dot(x,70,12,side>0?mint:rose)
      +line('M'+x+' 65v10',ink,2.6);
  };
  return ground()+sugar({x:121+shake*6,y:83+tug*8,s:.89,pose:tug>.7?'mad':'wince',a:wave(t,2)*7,
      squash:.14*tug,lift:crash*15,tilt:22*shake})+branch(-1)+branch(1)
      +dot(120,155,12,sun)+mitten(45+tug*31,113,-10,1.13)+mitten(195-tug*31,113,10,1.13)
      +burst(120,121,crash,1.08)+zig(34,40,-27,tug*.85)+zig(209,38,37,tug*.85)
      +part(124,132,6*shake,tug,tug,box(-15,-19,30,38,6,red)+word(0,11,'!',31,paper));
}
function friday(t){
  const no=bell(t,.18,.34,.76,.94),blast=peak(t,.31,.16),shake=wave(t,4)*no;
  const rocket=part(181+11*shake,120-59*no,25-47*no,.96,1,
    path('M-9 10L-22 27H22L9 10Z',red)+path('M-12 20Q-18 -10 0 -36Q18 -10 12 20Z',paper)+
    path('M-8 -21L0 -36L9 -21Z',red)+dot(0,-5,6.5,ice)+
    path('M-7 23L0 '+(41+wave(t,7)*8)+'L7 23Z',sun,ink,2.5));
  return ground(103,83)+rocket+sugar({x:85+5*shake,y:86,s:.9,a:10*shake,pose:no>.25?'mad':'focus',tilt:14*shake})
    +box(25,104,79,61,9,paper)+box(25,103,79,19,5,red)+
    line('M43 96V111M85 96V111',ink,6)+word(66,152,'FRI',31,berry)
    +mitten(34,134,-24)+part(149,113-30*no,-14+18*no,1,1,line('M0 -5V47',ink,7)+sign(0,0,'minus',1.8))
    +mitten(145,147-31*no,-22,1.1)+bang(209,67,blast,-15,red);
}
function reboot(t){
  const hit=peak(t,.31,.11),off=bell(t,.33,.39,.56,.63),on=peak(t,.67,.16);
  const knob=part(168,125+10*hit,0,1,1,oval(0,13,44,19,ink)+
    box(-36,-8,72,20,6,off>.4?'#72809a':red)+oval(0,-6,36,14,on>.2?mint:off>.4?'#a4b5c5':rose)+
    line('M-7 -12 C-25 -8 -9 3 5 0Q24 -4 8 -12M0 -15V-7',ink,3.8));
  return ground(119,95)+sugar({x:84,y:85+7*hit,s:.93,a:6+15*hit-9*on,
      pose:off>.35?'dizzy':on>.25?'stars':'focus',dy:3,squash:hit*.18,lift:13*on})
     +mitten(34,124)+knob+mitten(168,56+60*hit+4*wave(t),19,1.52,hit<.6)
     +burst(170,109,peak(t,.32,.095),.8)+bang(192,39,on,12,mint)+star(41,43,10*on);
}
function duck(t){
  const nod=wave(t,3,.08),help=bell(t,.19,.38,.66,.93),spark=peak(t,.6,.18);
  return ground(116,91)+sugar({x:77+11*help,y:90-7*nod+1.8*wave(t,2),s:.9,a:-9+18*help,
    pose:spark>.5?'stars':help>.45?'tear':'wince',look:4,dy:2,lift:spark*13})
   +terminal(66,145,.67,-3,'bad')
   +part(167-7*help,111+3*nod,4*nod,.95,.95,part(-64,-64,0,1,1,duckFragment('look',nod,false)))
   +mitten(112,121-7*nod,8,1)+mitten(194,135-11*help,-5,1)
   +drop(26,79,help,-33)+part(154,37-10*spark,4,spark,spark,dot(0,0,14,sun)+box(-6,10,12,9,2,ink)+line('M0 -22V-27M18 -12L25 -17M-18 -12L-24 -18',ink,3));
}
export const firstScenes=[run,mine,feature,oneLine,legacy,conflict,friday,reboot,duck];

function vim(t){
  const out=bell(t,.54,.66,.84,.98), shake=wobble(t,.59), jump=peak(t,.62,.14);
  const frame=box(30,23,182,126,13,ink)+box(36,42,170,94,5,'#214566','none')+
    dot(45,33,3.7,red)+dot(56,33,3.7,sun)+dot(67,33,3.7,mint)+word(183,38,'Vim',15,mint);
  const bars=seq(4,i=>{
    const x=54+44*i+(i<2?-30:30)*out;
    return part(x,40,shake*17,1,1-out,box(-4,0,8,94,3,'#b1c8dc',ink,2));
  });
  const hero=sugar({x:118+wave(t,3)*4,y:99-jump*42+3*wave(t,2),s:.74+out*.15,a:wave(t,3)*6+10*shake,pose:out>.4?'laugh':'panic',look:4*wave(t,3),tilt:19*wave(t,3)});
  return ground()+frame+hero+bars+
    mitten(84-33*out,97-jump*39,-20,1.15)+mitten(154+36*out,97-jump*40,20,1.15)
    +keycap(122,148+8*jump,89,':q!',37,1,6*shake,mint)
    +drop(23,81,1-out,-24)+bang(205,41,jump,15);
}
function compiling(t){
  const weary=bell(t,.25,.46,.8,.98), y=84+11*weary+3*wave(t,2);
  const big=peak(t,.78,.14);
  const clock=part(188,56,14*wave(t,2),1,1,dot(0,0,28,paper)+dot(0,0,23,ice,ink,1.5)+
     part(0,0,t*1080,1,1,line('M0 0V-18M0 0H13',ink,3.5))+dot(0,0,4,red,ink,1.5));
  return ground(119,83)+sugar({x:90,y,a:-5-12*weary,s:1,pose:weary>.53?'sleep':'wince',squash:weary*.23,lift:big*8,tilt:-26*weary})+clock+
    box(22,127,195,34,10,ink)+box(29,134,130,20,4,'#66809f','none')+
    box(29,134,115+13*gate(t,.04,.29)*(1-gate(t,.94,1)),20,4,mint,'none')+word(187,151,'99%',19,paper)+
    mitten(46,129+2*wave(t,2))+mitten(134,129-2*wave(t,2))+
    part(131,54-16*weary,12,weary,weary,word(0,0,'Z',24,cobalt))+
    part(142,36-18*weary,-12,big,big,word(0,0,'Z',28,cobalt));
}
function versions(t) {
  const k=bell(t,.15,.56,.8,.975),w=wave(t,4);
  const cascade=seq(8,i=>{
    const step=bell(t,.06+.059*i,.15+.059*i,.72+.022*i,.82+.022*i);
    const angle=(i%2?4:-4)+wave(t,2,i*.1)*2;
    return part(166+(i%2?6:-6),140-step*(13*i+5),angle,step,step,
      file(0,0,0,1.1,[sun,rose,mint,ice,violet][i%5])+word(2,9,'v'+(i+1),16,ink));
  });
  return ground(113,89)+sugar({x:72-8*k,y:90+15*k,a:-3-10*k+2*w,s:.9,pose:k>.7?'tear':'smug',
     look:3,squash:k*.19,lift:5*k,tilt:16*k})+cascade+mitten(32,128)+mitten(117,132-18*k,3,1.08)+
     drop(36,60,k,-22)+bang(199,23,peak(t,.56,.13),31);
}
function bugs(t){
  const slam=bell(t,.17,.3,.38,.6),pop=peak(t,.31,.085),oh=bell(t,.34,.49,.75,.96);
  const one=bug(176,145,1.08*(1-gate(t,.275,.332)+gate(t,.9,1)),t,6*wave(t,3));
  const many=seq(3,i=>{
    const p=bell(t,.34+.045*i,.50+.05*i,.79,.96);
    return bug(176-32*p+i*30*p,145-(58+30*(i%2))*p+10*wave(t,3,i*.19)*p,p*.96,t,15*wave(t,4,i*.25),[red,violet,mint][i]);
  });
  return ground(112,91)+shoe(57,157)+shoe(100,156)+
    sugar({x:78-7*oh,y:90+slam*8,s:.9,a:11*slam-12*oh,pose:oh>.4?'shock':slam>.6?'mad':'focus',look:3,
      dy:4-8*oh,lift:13*oh,tilt:12*wave(t,2)})+
    one+part(120,100+18*slam,13+76*slam-1*oh,1,1,
      box(-5,-53,10,62,5,'#c78045')+box(-25,-70,52,35,7,red)+
      box(-28,-70,9,35,3,rose)+box(19,-70,9,35,3,rose))
    +mitten(120,104+18*slam)+mitten(36,128-24*oh,-21,1,oh>.5)+burst(176,138,pop,.98)+many+bang(202,30,oh*.82,5,red);
}
function tests(t) {
  const win=bell(t,.35,.52,.82,.97),fly=peak(t,.54,.22),land=peak(t,.8,.11);
  const lights=seq(3,i=>{
    const x=76+44*i, ok=bell(t,.04+i*.157,.115+i*.157,.82,.95);
    const k=peak(t,.12+i*.157,.11);
    return ok>.45?check(x,142-k*5,1.05+k*.25):dot(x,142,12,'#7993b5',ink);
  });
  return ground(120,79)+confetti(116,106,(t-.31)/.65,1.09)+
    sugar({x:120,y:90-fly*24+3*wave(t,2),a:6*wave(t,2),s:.93,squash:land*.22,pose:win>.45?'laugh':'focus',dy:3,lift:fly*8})+
    box(48,120,144,44,15,pine)+lights+mitten(54,119-win*57,-26,1.12,win>.3)+mitten(186,119-win*59,26,1.12,win>.3)+
    star(201,39,win*11)+star(32,37,win*9,ice,10);
}
function paste(t){
  const left=peak(t,.18,.15),right=peak(t,.54,.14),copy=bell(t,.19,.29,.73,.99);
  const type=seq(3,i=>{
    const d=bell(t,.51+i*.058,.64+i*.061,.82,.98);
    return part(192+(i-1)*21*d,128-d*(53+i*29),-8+i*16,d,d,file(0,0,0,.55,[sun,rose,mint][i]));
  });
  return ground(119,95)+sugar({x:109-8*left+12*right,y:83+9*(left+right),s:.93,
      a:-10*left+10*right,pose:copy>.4?'wink':'focus',look:4*wave(t,1,-.43),dy:2,scarf:wave(t,2)})+
    file(36,68,-12,.59,ice)+type+keycap(71,144+9*left,85,'C',38,1,-3,ice)+
    keycap(167,144+9*right,85,'V',38,1,3,sun)+mitten(71,107+27*left,-10,1.14)+mitten(167,107+27*right,12,1.14)+
    burst(41,134,left,.64)+burst(198,133,right,.64)+star(218,52,copy*8);
}
function blame(t) {
  const zoom=bell(t,.17,.42,.74,.96),oh=bell(t,.37,.47,.78,.95), bump=peak(t,.43,.1),tremor=wave(t,6)*oh;
  const lens=part(161+12*zoom,105-23*zoom,13-22*zoom,1+.4*zoom,1+.4*zoom,
    line('M18 25L40 51',ink,13)+line('M18 25L40 51',sun,7)+dot(0,0,31,'#accae4',ink,4)+
    dot(0,0,26,paper,ink,1.7)+sugar({x:1,y:4,a:-3,s:.346,pose:'smug'})+
    line('M-19 -7Q-17 -17 -8 -20','white',4));
  return ground(110,88)+sugar({x:77+3*tremor,y:87+18*oh+2*wave(t,3),a:10-18*oh,s:.95,pose:oh>.4?'dot':'focus',look:4*zoom,dy:1,lift:12*oh+2*wave(t,3),tilt:12*oh+3*wave(t,2)})+
    terminal(79,142,.81,3,'code',t)+mitten(33,135)+lens+mitten(193+17*zoom,149,-12)+
    drop(40,72,oh,-14)+bang(166,30,bump,2,red);
}
export const scenes=[...firstScenes,vim,compiling,versions,bugs,tests,paste,blame];
