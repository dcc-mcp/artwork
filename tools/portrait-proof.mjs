import {join} from 'node:path';
import {system,read,save,png,svg,rect,oval,group,path} from './art.mjs';
import {symbol} from './identity.mjs';

const {theme,color}=system;
const design={fontFiles:['msyh.ttc','msyhbd.ttc','consolab.ttf'].map(x=>join(process.env.WINDIR||'C:/Windows','Fonts',x)),loadSystemFonts:false,defaultFontFamily:'Microsoft YaHei'};
const poseNames=['idle','thinking','searching','executing','waiting','failed','speaking','success','blink'];
const titles=['待机','思考','检索','执行','等你确认','遇到问题','回应','完成','眨眼'];
const text=(x,y,s,size,fill,anchor='start',heading=false,mono=false)=>
  '<text x="'+x+'" y="'+y+'" font-family="'+(mono?'Consolas':'Microsoft YaHei')+'" text-anchor="'+anchor+
  '" font-size="'+size+'" font-weight="'+(heading||mono?700:400)+'" fill="'+fill+'">'+s+'</text>';
const img=(file,x,y,w)=>'<image x="'+x+'" y="'+y+'" width="'+w+'" height="'+w+'" href="data:image/png;base64,'+read(file).toString('base64')+'"/>';
const ids=['classic','fold','chick'];
let art=rect(0,0,1920,1210,0,'#F4F7FA')+group(74,53,symbol('buddy','light'),.55)
  +text(146,94,'DCC Buddy',33,color.ink,'start',true)
  +text(1844,92,'PERSONAS    /    01 – 03','27',theme.light.secondary,'end',true,true)
  +text(76,197,'对话里的三位搭档',65,color.ink,'start',true)
  +text(1844,187,'对话用半身像。调用 MCP 或 CUA 时，桌宠出动。',28,theme.light.secondary,'end');
for(const [i,title] of titles.entries()){
  const x=325+176*i;
  art+=text(x,290,title,26,color.ink,'middle',true);
}
for(const [i,id] of ids.entries()){
  const t=i===1?theme.dark:theme.light;
  const y=320+i*212;
  const master=JSON.parse(read('portraits/'+id+'.json'));
  art+=rect(66,y,1788,192,22,t.panel)
   +text(107,y+87,['小L','小X','小C'][i],38,t.text,'start',true)
   +text(107,y+133,['代码','美术','声音'][i],24,t.secondary);
  for(const [j,pose] of poseNames.entries()){
    art+=img('portraits/'+master.poses[pose].image+'.png',245+176*j,y+17,157);
  }
}
art+=text(84,1024,'工具执行中',29,color.ink,'start',true)
 +text(84,1073,'MCP / CUA',27,theme.light.secondary,'start',true,true);
for(const [i,id] of ids.entries()){
  const x=313+511*i;
  art+=img('portraits/'+id+'-executing.png',x,983,122)+path('M'+(x+151)+' 1046h89m-13 -14l14 14 -14 14','none',theme.light.action,4)
    +img('pets/'+id+'/work.png',x+268,981,126)
    +text(x+331,1143,['方糖','折角团','小C'][i],25,color.ink,'middle',true);
}
save('portraits/proof.png',png(svg('DCC Buddy',1920,1210,art),1920,design));
