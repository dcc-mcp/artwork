import { group, rect, oval, path, system } from '../art.mjs';
import { muted, accent, line, ink, hosts, byId, pageTop, text, label, mono, strip, saveSheet, rule,
  actor, illustration, sidePanel, composer } from './draw.mjs';
import { pages, scenes } from './scenes.mjs';
import { palette } from './palette.mjs';

const positions={left:'左侧',right:'右侧',bottom:'底部',floating:'浮动'};
const paper=system.theme.light.panel;
const keys=p=>p.reserve.slice(0,3).join('   ');
function side(p,mode,idx) {
  const x=(432-p.width)/2;
  let out=label(x,31,p.name,24)+mono(x+p.width,30,p.width+' px',16,muted,'end');
  out+=group(x,56,sidePanel(p,mode,713,idx===0));
  out+=strip(x,792,p.width,16,p[mode]);
  out+=text(x,845,p.panel+'   /   '+positions[p.dock],17,ink,true)+mono(x+p.width,845,p[mode].accent,16,muted,'end');
  out+=text(x,877,'留给宿主',15,muted)+mono(x+79,877,keys(p),16,ink);
  return out;
}
function timeline(p) {
  const c=palette(p.dark,'dark'),w=884,h=305;
  const [who,pose,prompt,first,second,time]=scenes[p.id];
  let out=rect(0,0,w,h,0,c.canvas)+rect(0,0,w,59,0,c.panel);
  out+=actor(who,pose,12,5,48)+text(69,25,system.profiles[who].person,15,c.text,true)+text(69,46,p.example,13,c.muted);
  out+=text(260,36,p.panel,15,c.muted)+mono(416,37,time,18,c.link);
  out+=text(w-218,36,'对话模式',14,c.muted)+rect(w-144,9,77,40,4,c.inset,c.line,1)+text(w-106,35,'简洁',14,c.text,false,'middle');
  out+=path('M'+(w-20)+' 25v10h-17m5 -6l-6 6 6 6','none',c.link,2);
  out+=rule(0,59,w,59,c.accent,2)+rule(550,61,550,h,c.line);
  out+=rect(255,78,276,37,p.radius,c.inset)+text(516,102,prompt,15,c.text,false,'end');
  out+=text(20,158,first,16,c.text,true)+text(20,187,second,14,c.text);
  out+=illustration(p.id,'dark',310,122,215,164);
  out+=rule(20,220,285,220,c.line);
  out+=mono(20,254,time,15,c.muted)+oval(144,249,4,4,pose==='waiting'?c.warning:c.link)+text(158,254,pose==='waiting'?'等待确认':'片段对照',14,c.text);
  out+=composer(p,c,566,82,w-584,202,p.id==='aftereffects');
  return label(0,-18,p.name,23)+mono(w,-18,keys(p),17,muted,'end')+out;
}
for (const [index,[key,title,sub,ids]] of pages.entries()) {
  const w=1920,h=key==='timeline'?1136:1216;
  let s=pageTop(w,h,index+1,title,sub);
  if(key==='timeline') {
    ids.forEach((id,i)=> {s+=group(54+(i%2)*928,274+Math.floor(i/2)*400,timeline(byId(id)));});
  } else {
    ids.forEach((id,i)=> {const p=byId(id);s+=group(53+i*460,228,side(p,p.defaultTheme,i));});
  }
  saveSheet(String(index+1).padStart(2,'0')+'-'+key,title,w,h,s);
}

// A dark/light pair per product. No company colors or marks are sampled from logos.
for (let page=0;page<2;page++) {
  const w=2048,h=1584;
  const rows=hosts.slice(page*32,(page+1)*32);
  const title='宿主配色与输入索引  '+(page+1)+' / 2';
  let s=pageTop(w,h,page+7,title,'每组依次为画布、面板、输入底色和强调色。数值为设计回退值，实际应用优先读取宿主。');
  for (let col=0;col<2;col++) {
    const x=54+col*984;
    for (const [pos,name] of [[0,'软件'],[241,'深色'],[435,'浅色'],[630,'停靠与输入'],[814,'字号与宽度']]) s+=text(x+pos,247,name,17,muted,true);
  }
  rows.forEach((p,i)=>{
    const x=54+Math.floor(i/16)*984,y=268+(i%16)*77;
    s+=rule(x,y,x+952,y,line);
    s+=label(x,y+29,p.name,18)+mono(x,y+53,p.id,15,muted);
    s+=strip(x+241,y+13,161,23,p.dark)+strip(x+435,y+13,161,23,p.light);
    s+=mono(x+241,y+58,p.dark.accent,15)+mono(x+435,y+58,p.light.accent,15);
    s+=text(x+630,y+29,p.panel,16,ink)+text(x+630,y+55,positions[p.dock],14,muted);
    s+=mono(x+675,y+55,p.submitMode==='enter'?'Enter':'Ctrl+Enter',14,accent);
    s+=mono(x+814,y+29,p.uiSize+' / '+p.width+' px',16,ink)+text(x+814,y+55,p.font,14,muted);
  });
  saveSheet('0'+(page+7)+'-palettes',title,w,h,s);
}
// Compare the same interaction rules across compact, pen and shallow transport surfaces.
{
  const w=1920,h=1192;
  const title='面板尺寸与焦点交接';
  let s=pageTop(w,h,9,title,'控制尺寸按逻辑像素计算。界面缩放与键位设置由宿主提供，不按屏幕分辨率猜测。');
  const narrow={...byId('maya'),width:320}, pen={...byId('krita'),width:390};
  for (const [p,x,mode,caption,meta] of [
    [narrow,54,'dark','窄栏 · Maya','320 px    /    100%'],
    [pen,430,'light','手写笔 · Krita','390 px    /    150%'],
  ]) {
    s+=text(x,266,caption,22,ink,true)+mono(x+p.width,266,meta,15,muted,'end');
    s+=group(x,292,sidePanel(p,mode,700,true));
  }
  s+=text(54,1036,'Esc 交还视口，不触发停止。',17,muted);
  s+=text(430,1036,'48 px 笔触目标，保留右键调色板。',17,muted);
  s+=group(932,293,timeline(byId('davinci')))+text(932,638,'宽底栏 · 560 px 起并排显示，收窄时回到单列。',18,muted);
  s+=rule(932,681,1816,681,line)+text(932,730,'输入与状态',24,ink,true)+text(1816,730,'三种状态示例',17,muted,false,'end');
  const states=[['classic','thinking','小L · 思考中','输入法选字时不发送'],['fold','speaking','小X · 正在回复','保留草稿和停止按钮'],['chick','waiting','小C · 等待确认','授权操作留在宿主']];
  for (const [i,[id,pose,name,detail]] of states.entries()) {
    const x=1074+i*298;
    s+=actor(id,pose,x-64,765,128)+text(x,931,name,20,ink,true,'middle')+text(x,970,detail,17,muted,false,'middle');
  }
  s+=rule(932,1006,1816,1006,line)+text(932,1048,'减少动态效果时保留静态表情和文字。只有真实的 MCP 或 CUA 调用才使用工作桌宠。',17,muted);
  saveSheet('09-input',title,w,h,s);
}
console.log('Rendered 24 host studies, 62 palette pairs and the input comparison.');
