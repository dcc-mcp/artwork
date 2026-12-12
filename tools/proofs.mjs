import { join } from 'node:path';
import { group, oval, path, png, read, rect, save, svg, system } from './art.mjs';
import { motif, symbol } from './identity.mjs';
import { pet } from './pets.mjs';
import { vignette } from './vignettes.mjs';
import { palette } from './hosts/palette.mjs';

const { color, theme, hosts }=system;
const fonts={loadSystemFonts:false,fontFiles:['msyh.ttc','msyhbd.ttc','consola.ttf','consolab.ttf'].map(f=>join(process.env.WINDIR||'C:/Windows','Fonts',f)),defaultFontFamily:'Microsoft YaHei'};
const text=(x,y,s,size,fill,bold=false,mono=false,align='start')=>
  `<text x="${x}" y="${y}" font-family="${mono?'Consolas':'Microsoft YaHei'}" font-weight="${bold?700:400}" font-size="${size}" text-anchor="${align}" fill="${fill}">${s}</text>`;
const img=(file,x,y,w,h)=>`<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet" href="data:image/png;base64,${read(file).toString('base64')}"/>`;
function vector(source,x,y,w) {
  const [,width]=source.match(/viewBox="0(?:\.0)? 0(?:\.0)? ([\d.]+)/);
  return group(x,y,source.slice(source.indexOf('>',source.indexOf('<svg'))+1,source.indexOf('</svg>')),w/Number(width));
}
function proof(id,w,h,content) {
  const source=svg(id,w,h,content);
  save('proofs/'+id+'.png',png(source,w,fonts));
}
const rule=(x,y,x1,y1,c,w=1)=>path('M'+x+' '+y+'L'+x1+' '+y1,'none',c,w);
const centered=(x,y,s,size,c,b=false)=>text(x,y,s,size,c,b,false,'middle');
const tiny=(x,y,s,c)=>text(x,y,s,14,c,true,true);
const status=(x,y,label,c)=>oval(x,y-5,4,4,c)+text(x+13,y,label,14,c,true);
const icon=(type,x,y,s,c)=>group(x,y,motif(type,c),s/48);
const petAt=(id,state,x,y,w)=>vector(pet(id,state),x,y,w);
const button=(x,y,w,s,t,primary=true) => rect(x,y,w,44,8,primary?t.action:t.inset)+centered(x+w/2,y+28,s,15,primary?t.onAction:t.text,true);

function identity() {
  const {ink,signal,ivory}=color;
  let out=rect(0,0,1440,928,0,'#F2F6FA')+tiny(56,53,'DCC-MCP    /    IDENTITY     01',ink)
    +text(54,116,'品牌与产品标识',42,ink,true)+text(1040,108,'桌面端与伴侣共用轮廓粗细和留白',19,ink);
  for(const [i,id] of ['family','desktop','buddy'].entries()){
    const x=56+i*448;
    out+=text(x,172,['DCC-MCP  ·  组织','DCC Buddy  ·  桌面应用','DCC Buddy  ·  对话助理'][i],21,ink,true);
    for(const [j,mode] of ['light','dark'].entries()) {
      const y=196+j*174;
      const file=id==='family'?'brand/family/dcc-mcp-wordmark-'+mode+'.svg':'brand/'+id+'/lockup-'+mode+'.svg';
      const width=id==='family'?324:366;
      const source=read(file).toString();
      const height=width*96/Number(source.match(/width="(\d+)/)[1]);
      out+=rect(x,y,432,166,12,j?ink:'#FFFFFF')+vector(source,x+(432-width)/2,y+(166-height)/2,width);
    }
    {
      out+=img('brand/'+id+'/app-128.png',x+12,574,96,96)+vector(read('brand/'+id+'/mark-mono.svg').toString(),x+134,574,94);
      for(const [j,n] of [48,32,16].entries()) {
        const cx=x+273+j*58;
        out+=img('brand/'+id+'/app-'+n+'.png',cx-n/2,630-n/2,n,n)+tiny(cx-8,680,n,ink);
      }
    }
  }
  out+=rule(56,726,1384,726,'#CAD7E3');
  for(const [i,id] of ['ink','signal','cobalt','tab','milk','amber','coral','plum'].entries()){
    const x=56+i*168;
    out+=rect(x,762,152,76,8,color[id])+text(x,869,id,17,ink,true)+tiny(x,895,color[id],ink);
  }
  proof('identity',1440,928,out);
}
function pets(){
  const {ink}=color;
  let out=rect(0,0,1440,934,0,'#FFFAF0')+tiny(56,56,'DCC BUDDY    /    SPRITES     02',ink)
    +text(54,119,'小L 与小X的桌宠形态',42,ink,true)+text(1070,113,'同一状态，各自的表演方式',19,ink);
  const poses=['idle','look','work','happy','warn'];
  for(const [i,id] of ['classic','fold'].entries()){
    const p=system.profiles[id], y=160+i*244;
    out+=rect(56,y,1328,228,16,i?ink:'#DCEFF7')+text(90,y+99,p.pet,31,i?'white':ink,true)
      +text(90,y+135,p.person+'  /  '+(i?'美术':'程序'),17,i?'white':ink);
    poses.forEach((pose,j)=>{
      const x=268+j*220;
      out+=petAt(id,pose,x+27,y+12,160)+centered(x+107,y+202,['待机','观察','工作','开心','警示'][j],17,i?'white':ink,true);
    });
  }
  out+=text(56,712,'宿主工作流图形',25,ink,true)+text(288,711,'用操作辨认工具，让角色保留自己的个性。',17,ink);
  hosts.forEach((h,i)=>{
    const x=138+i*166;
    out+=icon(h.type,x-30,756,60,ink)+centered(x,853,h.name,17,ink,true)+centered(x,886,h.motif,16,'#53677C');
  });
  proof('pets',1440,934,out);
}
function desktop(mode){
  const t=theme[mode], {panel,canvas,inset,text:fg,secondary:muted,action,line}=t;
  const T=(x,y,s,size=15,c=fg,b=false)=>text(x,y,s,size,c,b);
  const m=(x,y,s)=>tiny(x,y,s,muted);
  let out=rect(0,0,1360,864,0,canvas)+rect(0,0,234,864,0,panel)
    +group(22,22,symbol('desktop',mode),.39)+T(72,46,'DCC Buddy',20,fg,true)
    +T(72,66,'桌面工作区',13,muted)+rule(234,0,234,864,line)
    +T(27,128,'工作区',13,muted,true);
  const nav=['M5 5H18V18H5ZM5 10H18M10 10V18','M4 6H20V18H4ZM9 10L14 12L9 14Z',
    'M5 6H19M5 12H16M5 18H13','M6 6H18V18H6ZM3 9H6M18 15H21M9 3V6M15 18V21'];
  ['项目总览','镜头审阅','任务队列','设备连接'].forEach((s,i)=>{
    const y=144+i*48;
    out+=(i===1?rect(16,y,202,44,8,inset):'')+group(26,y+10,path(nav[i],'none',i===1?action:muted,1.8))
      +T(65,y+28,s,15,i===1?action:fg,i===1)+(i===2?m(187,y+28,'03'):'');
  });
  out+=rule(24,364,210,364,line)+T(27,405,'本集镜头',13,muted,true);
  const shots=[['010','起稿'],['020','试翼'],['030','点灯'],['040','起飞']];
  shots.forEach(([n,title],i)=>{
    const y=420+i*48;
    out+=(i===1?rect(16,y,202,44,8,inset):'')+m(34,y+27,'SH'+n)+T(104,y+28,title,15,fg,i===1);
  });
  out+=rule(24,764,210,764,line)+img('portraits/classic.png',22,784,48,48)+T(82,803,'小L',15,fg,true)+T(82,827,'技术助理',13,muted)
    +T(268,47,'纸鹤剧场',17,fg,true)+T(366,47,'/     第一集     /     试翼',15,muted)
    +m(1168,46,'EP01    /    SH020')
    +rule(234,78,1360,78,line)+T(268,140,'检查纸鹤的右翅',30,fg,true)
    +T(268,177,'对照参考姿势，确认抬翅时关节没有穿过纸面。',16,muted)
    +img('art/sources/rig.png',268,208,740,417)
    +rect(268,625,740,70,0,panel)
    +path('M294 652L309 661L294 670Z',fg)+rect(336,659,448,4,2,line)+rect(336,659,220,4,2,action)
    +oval(556,661,6,6,action)+text(815,667,'0048  /  0096',16,fg,true,true)
    +group(962,649,path(nav[0],'none',muted,1.8))
    +T(268,751,'镜头记录',20,fg,true)+status(279,798,'已生成预览',t.success)
    +T(404,798,'第 4 版已就绪，可与第 3 版对照。',15,muted)
    +rect(1032,208,296,590,12,panel)
    +T(1056,251,'审阅',21,fg,true)+status(1234,249,'待确认',t.warning)
    +rule(1056,274,1304,274,line);
  [['宿主','Maya'],['版本','v004'],['帧率','24 fps'],['时长','4 秒']].forEach(([k,v],i)=>{
    const y=311+i*40;
    out+=T(1056,y,k,14,muted)+T(1204,y,v,15,fg,true);
  });
  out+=rule(1056,460,1304,460,line)+img('portraits/fold-speaking.png',1053,483,55,55)+T(1119,507,'小X',16,fg,true)+T(1119,531,'美术审阅建议',13,muted)
    +T(1056,579,'重点看第 48 帧。右翅抬起时，',15)+T(1056,605,'翅尖和纸面之间要留一点空隙。',15)
    +button(1056,661,248,'确认此版本',t)+button(1056,719,248,'标记需要修改',t,false)
    +m(271,846,'DESIGN STUDY    /    '+mode.toUpperCase()+'    /    1360 × 864');
  proof('desktop-'+mode,1360,864,out);
}
identity(); pets(); desktop('light'); desktop('dark');


function workflowSheet(){
  let g=rect(0,0,1440,1040,0,'#FFFAF0')+tiny(56,50,'DCC-MCP    /    APPLICATIONS     03',color.ink)
    +text(54,110,'同一对搭档，八种工作',40,color.ink,true);
  hosts.forEach(({type,name,task},i)=>{
    const x=56+(i%2)*676,y=144+Math.floor(i/2)*214;
    g+=rect(x,y,652,196,10,i%4===0||i%4===3?'#E1F1F0':'#F8E8D9')+
      group(x+8,y+5,vignette(type))+
      text(x+447,y+90,name,22,color.ink,true)+text(x+447,y+124,task,17,color.ink);
  });
  proof('workflows',1440,1040,g);
}
function panels(){
  const profiles=JSON.parse(read('ui/hosts/profiles.json')).hosts;
  let g=rect(0,0,1440,820,0,'#E2EBF4')+tiny(56,50,'DCC-MCP    /    HOST PANELS     04',color.ink)
    +text(54,110,'窄栏里，一次只做一个决定',38,color.ink,true);
  ['连接中','等待确认','未能保存'].forEach((title,i)=>{
    const x=56+448*i;
    const host=hosts[[1,0,2][i]], code=['SH010','SH020','SH030'][i];
    const profile=profiles.find(row=>row.id===host.type);
    const colors=palette(profile[profile.defaultTheme],profile.defaultTheme);
    const t={...colors,secondary:colors.muted};
    const a=(u,v,s,size=15,c=t.text,b=false)=>text(x+u,v,s,size,c,b);
    g+=rect(x,159,424,600,12,t.panel)+icon(host.type,x+26,185,32,t.text)+a(72,208,host.name,19,t.text,true)
      +tiny(x+321,206,code,t.secondary)+rule(x+24,240,x+400,240,t.line)
      +img('portraits/'+['classic-searching','fold-waiting','chick-failed'][i]+'.png',x+144,265,136,136)
      +centered(x+212,452,title,26,[t.link,t.warning,t.danger][i],true)
      +a(32,511,['正在查找本机的 Blender 会话。','即将把右翅的姿势存为第 4 版。','缓存目录不可写，已保留当前设置。'][i],16)
      +a(32,545,['取消后可以从设备列表重新连接。','第 3 版会保留，可随时返回。','请选择另一个目录后重试。'][i],16,t.secondary)
      +button(x+32,605,360,['取消连接','保存为新版本','选择缓存目录'][i],t)
      +button(x+32,665,360,['查看设备','继续检查','返回镜头'][i],t,false);
  });
  proof('panels',1440,820,g);
}
workflowSheet();
panels();

function ensemble(){
  let out=rect(0,0,1440,980,0,color.paper)+tiny(56,54,'DCC BUDDY    /    SUPPORTING CAST',color.ink)
    +text(54,116,'小C 和七位工种伙伴',42,color.ink,true)
    +text(941,112,'工种决定工具，形象不改变权限。',19,color.ink);
  Object.entries(system.profiles).slice(2).forEach(([id,p],i)=>{
    const x=56+i%4*336,y=160+Math.floor(i/4)*398;
    out+=rect(x,y,318,376,16,p.shell||'#BCECE8')
       +tiny(x+20,y+36,p.sku+'  /  '+(p.role||'guest').toUpperCase(),color.ink)
       +petAt(id,'idle',x+56,y+47,206)
       +centered(x+159,y+280,p.pet,25,color.ink,true)
       +centered(x+159,y+316,id==='chick'?'听反馈 · 陪审片':p.specialty+'  /  '+['','拓扑笼','骨链','权重笔','关键帧','旋钮','光球','括号'][i],16,color.ink)
       +rect(x+114,y+340,90,7,3,system.roles[p.role]||color.butter);
  });
  proof('crew',1440,980,out);
}
ensemble();

function conversation(){
  let art=rect(0,0,1440,990,0,'#E3EBF2')+tiny(44,47,'DCC-MCP    /    SHARED CONVERSATION     05',color.ink)
    +text(44,105,'同一段对话，两个工作空间',36,color.ink,true)+text(1064,98,'组件设计稿    /    示例内容',17,color.ink);
  for(const [i,x] of [44,943].entries()){
    const compact=i===1,t=compact?theme.light:theme.dark,w=compact?453:875;
    const a=compact?22:68,inner=w-2*a;
    const label=(left,top,string,size=15,c=t.text,b=false)=>text(x+left,top,string,size,c,b);
    const stroke=(d)=>path(d,'none',t.secondary,2);
    const title='DCC Buddy';
    art+=rect(x,143,w,806,16,t.canvas)+group(x+23,165,symbol(compact?'buddy':'desktop',compact?'light':'dark'),.36)
      +label(70,188,title,17,t.text,true)+label(w-145,188,'纸鹤剧场   /   01',14,t.secondary)
      +rule(x+1,216,x+w-1,216,t.line)
      +rect(x+w-a-305,249,305,53,14,t.inset)
      +label(w-a-285,282,'对比一下这两版，哪一版更适合开场？',15)
      +img('portraits/fold-speaking.png',x+a-3,337,37,37)+label(a+46,361,'小X',16,t.text,true)
      +label(a+90,361,'已对比 2 张图',13,t.secondary)
      +label(a,410,'建议用第一版开场。',20,t.text,true)
      +label(a,445,'先让观众看清小L与小X如何修好翅膀，再让纸鹤飞起来。',15);
    const cell=(inner-12)/2,ph=cell*9/16;
    for(const [j,id] of ['rig','fx'].entries()){
      const left=a+j*(cell+12);
      const name=j?'02  星灯与粒子':'01  纸鹤与控制环';
      art+=img('art/sources/'+id+'.png',x+left,472,cell,ph)+label(left,500+ph,name,13,t.secondary);
      if(!compact)art+=label(left+cell-87,500+ph,'1672 × 941',13,t.secondary);
    }
    art+=group(x+a,527+ph,rect(0,4,12,14,2,'none',t.secondary,1.5)+rect(5,0,12,14,2,t.canvas,t.secondary,1.5))
      +label(a+26,542+ph,'复制',13,t.secondary);
    if(compact)art+=label(a,716,'预览时用方向键切换图片，按 Esc 返回。',14,t.secondary);
    art+=rect(x+a,799,inner,117,15,t.panel,t.line,1.2)+label(a+20,835,'继续调整这个镜头…',16,t.secondary)
      +group(x+a+20,865,stroke('M0 10H20M10 0V20'))+label(a+57,883,'添加参考',13,t.secondary)
      +oval(x+w-a-35,877,21,21,t.action)+group(x+w-a-35,877,path('M0 9V-9M-8 -1L0 -9L8 -1','none',t.onAction,2.5));
  }
  proof('conversation',1440,990,art);
}
conversation();
