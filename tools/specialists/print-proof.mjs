// Preview the delivered plates. The garment panel is the flat, uncut front.
import sharp from 'sharp';
import { png, read, save, system } from '../art.mjs';
import { fonts } from './boards.mjs';
import { roles } from './index.mjs';
import { box, sheet } from './vector.mjs';

const width=1520, height=784;
const theme=system.theme.light;
const title=(x,y,words,align='start',bold=false) =>
  `<text x="${x}" y="${y}" text-anchor="${align}" font-family="Microsoft YaHei" font-weight="${bold?700:400}" font-size="${bold?20:16}" fill="${bold?theme.text:theme.secondary}">${words}</text>`;
let base=box(0,0,width,height,theme.panel)+box(0,300,width,212,theme.canvas)
  +title(36,52,system.products.buddy,'start',true)
  +title(36,177,'磁贴','start',true)+title(36,207,'M · 校样')
  +title(36,399,'挂件','start',true)+title(36,429,'K · 校样')
  +title(36,609,'抱枕','start',true)+title(36,639,'P · 正面')
  +title(36,754,'二维印刷稿  /  各行独立缩放，洋红刀线不印。抱枕展示裁切前的正面图。')
  +title(width-32,754,'R2   /   04 – 10','end');
const layers=[];
for(const [i,role] of roles.entries()) {
  const {pet,sku}=system.profiles[role];
  const cx=236+192*i;
  base+=title(cx,52,pet,'middle',true)+title(cx,79,sku,'middle');
  const inputs=[
    read('merch/flat/M'+sku+'-proof.png'),
    read('merch/flat/K'+sku+'-proof.png'),
    png(read('merch/plush/P'+sku+'-print.svg').toString(),672),
  ];
  for (const [row,src] of inputs.entries()){
    const {data,info}=await sharp(src).resize({height:168}).png().toBuffer({resolveWithObject:true});
    layers.push({input:data,left:cx-Math.floor(info.width/2),top:[108,322,536][row]});
  }
}
const background=png(sheet(system.products.buddy,width,height,base),width,fonts);
save('specialists/print.png',await sharp(background).composite(layers).png().toBuffer());
