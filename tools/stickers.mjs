import gifenc from 'gifenc';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { base, group, path, oval, rect, save, svg, system, png } from './art.mjs';
import { petFragment } from './pets.mjs';

const {plum,ink,paper}=system.color;
const {GIFEncoder,quantize,applyPalette}=gifenc;
const font={fontFiles:[base+'font/BuddyInkDisplay.ttf'],loadSystemFonts:false,defaultFontFamily:'Buddy Ink Display'};
const captions=[
  ['chick','在听呢','倾听','look'], ['model','搭好了','准备好','work'],
  ['rig','接上了','连接','work'], ['skin','稳住','鼓励','work'],
  ['anim','动起来','出发','work'], ['param','调一下','调整','work'],
  ['lookdev','好漂亮','赞美','happy'], ['code','记下了','记录','work'],
];
const spin=(x,y,a,content)=>`<g transform="translate(${x} ${y}) rotate(${a})">${content}</g>`;

function frame([id,label,,pose],f) {
  const phase=f*2*Math.PI/10;
  const t=Math.sin(phase);
  const duck=id==='chick';
  const lift=pose==='happy'?2-7*t:duck?4*t:-3*t;
  const lean=(duck || pose==='happy'?5:2.5)*Math.cos(phase);
  const drawing=petFragment(id,pose,phase,!duck && f===6);
  const width=duck?176:184;
  const buddy=spin(120,94+lift,lean,group(-width/2,-width/2,drawing,width/128));
  const sound=duck?spin(30,49,t*9,path('M0 0Q-9 -10 1 -18M-8 6Q-28 -10 -9 -26','none',ink,4)):'';
  const words=`<text x="120" y="222" text-anchor="middle" font-family="Buddy Ink Display" font-size="39" stroke="${plum}" stroke-width="0.8" fill="${plum}">${label}</text>`;
  return svg(label,240,240,buddy+sound+words);
}

// The rasterizer returns premultiplied RGBA. Composite covered edges onto the white
// sticker rim before reducing GIF transparency to one bit, leaving the exterior clear.
function outlined(pixels) {
  const rgba=new Uint8Array(pixels.length);
  const offsets=[-480,-241,-240,-239,-2,-1,1,2,239,240,241,480];
  for(let i=0;i<240*240;i++) {
    const p=i*4, alpha=pixels[p+3];
    if(alpha<110) continue;
    if(i%240<3||i%240>236||i<720||i>=56880) throw Error('Sticker touches edge at '+i);
    for(let c=0;c<3;c++) rgba[p+c]=Math.min(255,pixels[p+c]+255-alpha);
    rgba[p+3]=255;
    for(const d of offsets) {
      const q=p+d*4;
      if(pixels[q+3]<110) rgba.fill(255,q,q+4);
    }
  }
  return rgba;
}

const index=[];
const previews=[];
let board=rect(0,0,1120,560,0,system.theme.light.inset);
for(const [i,entry] of captions.entries()){
  const name=String(i+1).padStart(2,'0'),gif=GIFEncoder();
  const [id,caption,meaning]=entry;
  index.push([name,system.profiles[id].pet,caption,meaning]);
  for(let f=0;f<10;f++){
    const source=frame(entry,f);
    if(f===1) save('wechat/crew/thumb/'+name+'.png',png(source,120,font));
    const rgba=outlined(new Resvg(source,{font}).render().pixels);
    const palette=quantize(rgba,96,{format:'rgba4444',oneBitAlpha:true});
    const data=applyPalette(rgba,palette,'rgba4444');
    const transparentIndex=palette.findIndex(c=>c[3]===0);
    if(transparentIndex<0) throw Error('Missing transparent color in '+name);
    gif.writeFrame(data,240,240,{palette,transparent:true,transparentIndex,delay:120,repeat:0,dispose:2});
  }
  gif.finish();
  const buf=Buffer.from(gif.bytes());
  if(buf.length>500000) throw Error('Oversized sticker '+name);
  save('wechat/crew/gif/'+name+'.gif',buf);
  // Show the decoded, quantized second frame exactly as the album ships.
  const x=i%4*280,y=Math.floor(i/4)*280;
  const theme=i%4===1||i%4===2?system.theme.dark:system.theme.light;
  board+=rect(x+6,y+6,268,268,18,theme.panel);
  const input=await sharp(buf,{page:1,pages:1}).png().toBuffer();
  previews.push({input,left:x+20,top:y+20});
  console.log(name,caption,buf.length);
}
const backing=png(svg('聊天表情',1120,560,board),1120);
save('proofs/crew-stickers.png',await sharp(backing).composite(previews).png().toBuffer());
save('wechat/crew/meanings.csv','编号,角色,画面文案,含义词\n'+index.map(row=>row.join(',')).join('\n'));
save('wechat/crew/cover.png',png(svg('小C',128,128,petFragment('chick','idle')),240));
save('wechat/crew/icon.png',png(svg('小C',128,128,petFragment('chick','idle')),50));
const banner=rect(0,0,750,400,0,paper)+oval(377,418,560,169,'#F9D494')+
  oval(134,324,73,8,'#E7AD7C')+oval(616,324,73,8,'#E7AD7C')+
  oval(375,324,145,17,'#E7AD7C')+group(199,12,petFragment('chick','happy'),2.72)+
  group(30,144,petFragment('model','work'),1.62)+group(512,144,petFragment('code','work'),1.62);
save('wechat/crew/banner.png',png(svg('小C与伙伴',750,400,banner),750));
