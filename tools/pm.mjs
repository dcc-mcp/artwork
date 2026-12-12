import sharp from 'sharp';

import {base,read,save,png,svg,rect,oval,path} from './art.mjs';

const font={fontFiles:[base+'font/BuddyInkDisplay.ttf'],loadSystemFonts:false,defaultFontFamily:'Buddy Ink Display'};
const captions=[
  ['什么时候给我','催交'],['这个需求需要多久','估时'],['你怎么又延期了','延期'],['这个超预算了','超预算'],
  ['进度呢','进度'],['还剩多少','剩余'],['今天能上吗','上线'],['拉个会吧','开会'],
  ['我看下细节','检查'],['还有个小需求','加需求'],['这版先别动','暂停'],['就改一点点','微调'],
  ['这里再改改','修改'],['来对一下','同步'],['验收通过','通过'],['终于交付了','交付']
];
const draw=(buffer,x,y,w,h)=>`<image x="${x}" y="${y}" width="${w}" height="${h}" href="data:image/png;base64,${buffer.toString('base64')}"/>`;
const book=[];
const alphaBorder='<defs><filter id="key" x="-20%" y="-20%" width="140%" height="140%"><feMorphology operator="dilate" radius="2.4"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter></defs>';
let sheet=rect(0,0,1104,1104,0,'#DCE4EE');
for(let n=1;n<=4;n++){
  const bytes=read('art/sources/pm'+n+'.png');
  const {width,height,hasAlpha}=await sharp(bytes).metadata();
  if(width!==height||!hasAlpha||width%2) throw Error('Expected four square transparent cells');
  save('art/pm'+n+'.webp',await sharp(bytes).webp({quality:90}).toBuffer());
  const size=width/2;
  for(let q=0;q<4;q++){
    const i=book.length,num=String(i+1).padStart(2,'0');
    const image=await sharp(bytes).extract({left:(q%2)*size,top:Math.floor(q/2)*size,width:i===14?size-20:size,height:size})
      .png().toBuffer();
    const prepared=await sharp(image).trim({threshold:24}).resize(480,480,{fit:'inside'}).png().toBuffer();
    book.push(prepared);
    const [words]=captions[i],fs=Math.min(37,Math.floor(220/words.length));
    const figure=draw(prepared,10,5,220,181);
    const caption=(fill,stroke,w)=>`<text x="120" y="223" text-anchor="middle" fill="${fill}" font-family="Buddy Ink Display" font-size="${fs}" stroke="${stroke}" stroke-width="${w}">${words}</text>`;
    const fg=[2,3,10,12].includes(i)?'#9A243B':'#221D39';
    const art=alphaBorder+'<g filter="url(#key)">'+figure+'</g>'+figure+caption('white','white',7)+caption(fg,fg,.55);
    const main=await sharp(png(svg(words,240,240,art),480,font)).resize(240,240).png().toBuffer();
    save('wechat/pm/png/'+num+'.png',main);
    save('wechat/pm/thumb/'+num+'.png',await sharp(main).resize(120).png().toBuffer());
    const x=(i%4)*276,y=Math.floor(i/4)*276;
    sheet+=rect(x+5,y+5,266,266,16,(Math.floor(i/4)+i)%2?'#213551':'#FFFFFF')+draw(main,x+18,y+18,240,240);
  }
}
save('proofs/wechat.png',png(svg('团团催进度',1104,1104,sheet),1104));
save('wechat/pm/meanings.csv','编号,画面文案,含义词\n'+captions.map((pair,i)=>String(i+1).padStart(2,'0')+','+pair.join(',')).join('\n'));
save('wechat/pm/cover.png',png(svg('团团催进度',240,240,draw(book[0],5,5,230,230)),240));
save('wechat/pm/icon.png',png(svg('小X',50,50,draw(book[10],1,1,48,48)),50));
const bg=rect(0,0,750,400,0,'#FFE4A9')+oval(368,431,600,246,'#79D8CE')+
  path('M20 290Q176 94 362 180T728 100','none','#FFF3D0',14);
const banner=bg+draw(book[1],10,64,209,271)+draw(book[9],232,8,284,370)+draw(book[15],530,63,209,274);
save('wechat/pm/banner.png',await sharp(png(svg('估时、加需求和交付',750,400,banner),750)).removeAlpha().png({palette:true,quality:98}).toBuffer());
