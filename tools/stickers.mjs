import gifenc from 'gifenc';
import { Resvg } from '@resvg/resvg-js';
import { base, group, path, oval, rect, save, svg, system, png } from './art.mjs';
import { pet } from './pets.mjs';

const {plum,coral,gold,ivory,ink,tab,signal}=system.color;
const {GIFEncoder,quantize,applyPalette}=gifenc;
const fontFile=base+'font/BuddyInkDisplay.ttf';

const font={fontFiles:[fontFile],loadSystemFonts:false,defaultFontFamily:'Buddy Ink Display'};
const captions=[
  ['在听呢','倾听','look','listen'],['搭好了','准备好','work','build'],
  ['接上了','连接','work','link'],['稳住','鼓励','work','steady'],
  ['动起来','出发','work','go'],['调一下','调整','work','tune'],
  ['好漂亮','赞美','happy','shine'],['记下了','记录','work','memo']
];
const idFor = i=>['chick','model','rig','skin','anim','param','lookdev','code'][i];
const body = (id,pose,r=0,blink=false) => pet(id,pose,r,blink).split('</title>')[1].split('</svg>')[0];
const line=(d,c=plum,w=5)=>path(d,'none',c,w);
const disk=(x,y,r,fill)=>oval(x,y,r,r,fill,plum,3);
const star=(x,y,s)=>group(x,y,path('M0 -17L5 -5L16 0L4 5L0 17L-5 5L-16 0L-5 -5Z',gold,plum,2.5),s);
const heart=(x,y,s)=>group(x,y,path('M0 15Q-22 -1 -13 -10Q-6 -16 0 -9Q9 -18 15 -9Q21 0 0 15Z','#FF7385',plum,2.5),s);
const spin=(x,y,a,content)=>`<g transform="translate(${x} ${y}) rotate(${a})">${content}</g>`;
function ornament(k,a) {
  const t=Math.sin(a), b=Math.cos(a);
  switch(k) {
    case 'listen':return spin(30,49,t*9,line('M0 0Q-9 -10 1 -18M-8 6Q-28 -10 -9 -26',ink,4));
    case 'build':return group(36,46-t*7,rect(-19,-17,30,30,4,tab,ink,4)+line('M-13 -2L-6 5L5 -8',ink,4));
    case 'link':return spin(41,48,42+t*14,rect(-12,-33,24,32,9,'none',ink,5)+rect(-12,-12,24,32,9,'none',coral,5));
    case 'steady':return group(41,48+t*6,path('M-22 9Q0 -29 22 9Z',gold,ink,4)+line('M-14 12V19M14 12V19M0 -16V0',ink,4));
    case 'go':return group(41+9*t,52,line('M-18 -16L-4 0L-18 16M2 -16L16 0L2 16',coral,8));
    case 'tune':return group(41,47,line('M-18 -18V18M0 -18V18M18 -18V18',ink,4)+disk(-18,t*9,6,gold)+disk(0,b*9,6,tab)+disk(18,-t*9,6,coral));
    case 'shine':return star(31,45,1+.24*t)+star(63,25,.66)+heart(176,145+9*b,1.1);
    case 'memo':return spin(46,39,t*9,rect(-20,-19,38,38,4,gold,ink,3)+line('M-12 -8H9M-12 1H9M-12 10H1',ink,3));
  }
}
function frame(i,r) {
  const [label,,pose,k]=captions[i],t=Math.sin(r),b=Math.cos(r);
  const lift=pose==='happy'?5-9*Math.abs(t):pose==='work'?t*1.5:t*4;
  const x=120,lean=k==='listen'?5*t:0;
  const drawing=body(idFor(i),pose,r,k==='sleep'||(r===Math.PI&&pose==='idle'));
  const buddy=spin(x,94+lift,lean,group(-88,-88,drawing,176/128));
  return buddy+ornament(k,r)+`<text x="120" y="222" text-anchor="middle" font-family="Buddy Ink Display" font-size="39" stroke="${plum}" stroke-width="0.8" fill="${plum}">${label}</text>`;
}
// Reserve two white pixels around the silhouette for dark chat backgrounds.
function outline(rgba) {
  const original=Uint8Array.from(rgba);
  for(let i=0;i<240*240;i++) {
    const p=i*4;
    if(original[p+3]<110) continue;
    if(i%240<3||i%240>236||i<720||i>56879) throw Error('Sticker touches edge at '+i);
    for(const d of [-480,-241,-240,-239,-2,-1,1,2,239,240,241,480]) {
      const q=p+d*4;
      if(original[q+3]<110) rgba.fill(255,q,q+4);
    }
  }
}
const index=[];
let board=rect(0,0,1120,560,0,'#EAF0F5');
for(let i=0;i<captions.length;i++){
  const name=String(i+1).padStart(2,'0'),gif=GIFEncoder();
  const [caption,meaning]=captions[i];
  index.push([name,system.profiles[idFor(i)].pet,caption,meaning]);
  for(let f=0;f<10;f++){
    const r=f*2*Math.PI/10;
    const content=frame(i,r);
    const source=svg(caption,240,240,content);
    if(f===1) {
      save('wechat/crew/thumb/'+name+'.png',png(source,120,font));
      const x=i%4*280,y=Math.floor(i/4)*280;
      board+=rect(x+6,y+6,268,268,18,i%4===1||i%4===2?'#233449':'#FFFFFF');
    }
    const raw=new Resvg(source,{font}).render().pixels;
    outline(raw);
    const palette=quantize(raw,64,{format:'rgba4444',oneBitAlpha:110});
    const data=applyPalette(raw,palette,'rgba4444');
    const transparentIndex=palette.findIndex(c=>!c[3]);
    gif.writeFrame(data,240,240,{palette,transparent:true,transparentIndex,delay:120,repeat:0,dispose:2});
    if(f===1) {
      const still=gifPreview(content);
      board+=`<image x="${i%4*280+20}" y="${Math.floor(i/4)*280+20}" width="240" height="240" href="data:image/png;base64,${still.toString('base64')}"/>`;
    }
  }
  gif.finish();
  const buf=gif.bytes();
  save('wechat/crew/gif/'+name+'.gif',buf);
  console.log(name,caption,buf.length);
}
function gifPreview(content){
  const offsets=[[-2,0],[2,0],[0,2],[0,-2],[-1,1],[1,1],[-1,-1],[1,-1]];
  const filter='<filter id="stroke"><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter>';
  return png(svg('preview',240,240,filter+'<g filter="url(#stroke)">'+offsets.map(([x,y])=>group(x,y,content)).join('')+'</g>'+content),240,font);
}
save('proofs/crew-stickers.png',png(svg('聊天表情',1120,560,board),1120,font));
save('wechat/crew/meanings.csv','编号,角色,画面文案,含义词\n'+index.map(row=>row.join(',')).join('\n'));
save('wechat/crew/cover.png',png(svg('小C',128,128,body('chick','idle')),240));
save('wechat/crew/icon.png',png(svg('小C',128,128,body('chick','idle')),50));
const banner=rect(0,0,750,400,0,'#9FE0E3')+oval(377,418,560,169,'#F9D494')+
  oval(375,324,145,17,'#E7AD7C')+group(199,12,body('chick','happy'),2.72)+
  group(45,152,body('model','work'),1.59)+group(498,152,body('code','work'),1.59)+
  heart(161,89,1.28)+star(610,91,1.2)+star(692,128,.8)+star(53,160,.8);
save('wechat/crew/banner.png',png(svg('小C与伙伴',750,400,banner),750));