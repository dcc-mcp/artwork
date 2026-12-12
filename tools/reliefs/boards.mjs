// Decode-derived proof sheets. The first row contains the actual vector references.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';
import { png, read, rect, svg, system } from '../art.mjs';

const work=fileURLToPath(new URL('./.work/',import.meta.url));
const files=Object.keys(JSON.parse(readFileSync(join(work,'measurements.json'))).files);
const names=files.map(file=>file.slice(4,-4));
const stages=['prior','before','second','after'],labels=['P1','R2 / 01','R2 / 02','R2 / 03'];
const fonts={loadSystemFonts:false,fontFiles:['msyh.ttc','msyhbd.ttc'].map(s=>join(process.env.WINDIR||'C:/Windows','Fonts',s)),defaultFontFamily:'Microsoft YaHei'};
const label=(x,y,s,size=19,c='#DCE9ED',align='start')=>
  `<text x="${x}" y="${y}" fill="${c}" font-family="Microsoft YaHei" font-size="${size}" text-anchor="${align}">${s}</text>`;
const cx=i=>252+215*i;
const frame=(stage,angle)=>join(work,stage,String(angle).padStart(3,'0')+'.png');
const center=i=>[360*(i%4+(i<4?.5:1)),i<4?187:533];
const layers=[];
let bg=rect(0,0,1668,1120,0,'#16273A')+rect(0,0,1668,236,0,'#F1F5F9')
  +label(26,49,'R2',23,system.color.ink)+label(26,146,'待机原稿',19,system.color.ink);
for(const [i,name] of names.entries()){
  const p=system.profiles[name];
  bg+=label(cx(i),49,'F'+p.sku+'  '+p.pet,21,system.color.ink,'middle');
  layers.push({left:cx(i)-84,top:57,input:png(read('pets/'+name+'/idle.svg').toString(),168)});
  const [x,y]=center(i);
  for(const [j,stage] of stages.entries()){
    const input=await sharp(frame(stage,0)).extract({left:x-168,top:y-168,width:336,height:336}).resize(196).png().toBuffer();
    layers.push({input,left:cx(i)-98,top:244+j*210});
    if(!i)bg+=label(26,353+j*210,labels[j],21);
  }
}
bg+=label(26,1104,'同角度对照   /   各轮成片第 0 帧，等比例缩放。上方原稿只作造型参照。',16);
await sharp(png(svg('F04–10',1668,1120,bg),1668,fonts)).composite(layers).png().toFile(join(work,'compare/front.png'));

// Native pixel-scale side views; cropping only the empty space between coins.
const profiles=[];
let title=rect(0,0,1668,824,0,'#16273A');
for(const [i,name] of names.entries()) {
  const [x,y]=center(i);
  title+=label(cx(i),33,'F'+system.profiles[name].sku+'   '+name,20,'#F1F7FC','middle');
  for(const [row,angle] of [90,270].entries()){
    for(const [col,stage] of stages.entries()){
      const input=await sharp(frame(stage,angle)).extract({left:x-24,top:y-166,width:48,height:332}).png().toBuffer();
      const left=cx(i)-96+48*col, top=78+row*376;
      profiles.push({input,left,top});
      title+=label(left+24,top-9,['P1','01','02','03'][col],15,'#B2C4D9','middle');
    }
    if(!i)title+=label(30,242+row*376,angle+'°',24);
  }
}
title+=label(26,809,'侧视   /   成片原始像素，保留完整厚度与上下边缘。每组依次为 P1、R2 第 1、2、3 轮。',16);
await sharp(png(svg('Profile',1668,824,title),1668,fonts)).composite(profiles).png().toFile(join(work,'compare/edges.png'));
