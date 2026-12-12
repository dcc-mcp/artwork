// Editorial annotations for captured Maya frames, using Studio timing evidence.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {base, read, rect, oval, group, png, svg} from '../art.mjs';
import {symbol} from '../identity.mjs';

const d=resolve(process.argv[2]);
const take=JSON.parse(readFileSync(join(d,'evidence.json')));
const capture=JSON.parse(readFileSync(join(d,'plates.json')));
const total=Math.round(capture.stopEpochSeconds*1000);
const font={loadSystemFonts:false,fontFiles:[
  join(process.env.WINDIR,'Fonts','msyh.ttc'),join(process.env.WINDIR,'Fonts','msyhbd.ttc'),
  join(process.env.WINDIR,'Fonts','consolab.ttf'),join(base,'font','BuddyInkDisplay.ttf')]};
const colors={bg:'#0D1728',fg:'#F1F7FC',secondary:'#B2C4D9',accent:'#57D4F3',gold:'#FFCB46'};
const text=(x,y,copy,size,color=colors.fg,f='Microsoft YaHei',bold=false)=>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${bold?700:400}" font-family="${f}" fill="${color}">${copy}</text>`;
const proof=[
 ['start','01','MODEL','头部体积','从三个头部轮廓开始，先对齐下颌和眼线。','3 HEADS'],
 ['face','01','MODEL','五官建模','让眼睛、眉毛和脸颊贴合曲面，侧面也要自然。','FACE SURFACE'],
 ['cap','01','MODEL','发型分层','先盖住头顶，再沿颅骨生长方向铺出后发。','HAIR CAP'],
 ['fringe','01','MODEL','刘海与折签','让浅色发束顺着头部曲面落下，露出眉眼。','XIAO X'],
 ['insignia','01','MODEL','角色特征','检查折签的回折，再看小C的卷发和耳机如何衔接。','ACCESSORIES'],
 ['coat','01','MODEL','服装剪裁','小L穿夹克，小X穿绗缝罩衫，小C穿背带裤。','WARDROBE'],
 ['arms','01','MODEL','手与道具','依次装配手臂、键盘、铅笔和录音机。','HAND PROPS'],
 ['model','01','VERIFY','网格检查','确认变换已归零，网格和 UV 校验通过，再存下模型。','63 MESHES'],
 ['skeleton','02','SKELETON','骨骼与朝向','按身体结构放置关节，让局部 X 轴对齐下一个关节。','29 JOINTS EACH'],
 ['morphs','03','BLEND SHAPE','表情变形','在蒙皮前，用同一套顶点生成眼部和嘴部形态。','19 TARGETS EACH'],
 ['skin','04','SKIN','检查肘部权重','从皮肤节点读回权重。蓝色靠近零，红色靠近一。','ELBOW  /  0 – 1'],
 ['stress','04','VERIFY','直接测试关节','不用控制器，先曲肘、复位，再检查袖口的连续性。','RESET  /  0.0 CM'],
 ['rig','05','CONTROL RIG','生成控制器','通过骨骼测试后，再为每位角色生成曲线控制器。','35 CONTROLS EACH'],
 ['control_only','05','CONTROL RIG','单独检查控制层','分开看身体、四肢、视线和道具的操作范围。','NURBS CURVES'],
 ['isolation','06','MASTER','整体变换','转动根控制器并调整比例，检查手持物是否跟随。','MASTER'],
 ['cog','06','SPINE','身体重心','下压骨盆、倾斜胸腔，观察双脚支撑。','PELVIS + CHEST'],
 ['fk','07','ARM FK','从肩到手','转动上臂和前臂，让铅笔沿手腕的弧线运动。','FK'],
 ['ik','07','ARM IK','从手到肩','抬起左手目标，检查肘关节是否沿预期方向弯曲。','IK + POLE'],
 ['foot','07','FOOT','脚掌与脚尖','保持一侧支撑，另一侧抬脚并绕前脚掌翻转。','ROLL + BANK'],
 ['gaze','08','EYES','视线控制','移动双眼的视线目标，观察瞳孔跟随与回中。','GAZE'],
 ['face_think','08','FACE','思考与搜索','眼神先上移，再横向寻找目标。','THINK + SEARCH'],
 ['face_focus','08','FACE','专注与惊讶','眉峰收紧，再展开眼睛和嘴形。','FOCUS + SURPRISE'],
 ['face_worry','08','FACE','担心与回应','先让眉尾下沉，再打开嘴形开始说话。','WORRY + TALK'],
 ['face_laugh','08','FACE','笑眼与眨眼','眼睑和瞳孔同步收合，保持中间帧自然。','LAUGH + BLINK'],
 ['secondary','09','DETAILS','附属动作','分别检查刘海、金冠、折签和耳机的旋转。','HAIR + BADGE'],
 ['prop_switch','09','DETAILS','替换道具','切换道具可见性，手部姿势保持不变。','PROP SWITCH'],
 ['animation','10','PERFORMANCE','表演回放','三个人错开两个画格，依次思考、尝试和回应。','144 F  /  24 FPS']
];
function cueLabel(entry){
  const [id,number,type,headline,copy,metric]=entry;
  const top=rect(0,0,1920,86,0,colors.bg)+group(47,12,symbol('buddy','dark'),.62)+
     text(122,57,'DCC Buddy',39,colors.fg,'Buddy Ink Display')+
     text(415,54,'MAYA 2026    /    '+number+'     '+type,27,colors.accent,'Consolas',true)+
     text(1435,54,'Maya 硬件渲染  ·  脚本制作记录',26,colors.secondary);
  const bottom=rect(0,0,1920,118,0,colors.bg)+rect(54,32,6,55,3,colors.gold)
    +text(84,74,headline,37,colors.fg,'Microsoft YaHei',true)+
     text(478,73,copy,31,colors.fg)+text(1519,70,metric,27,colors.accent,'Consolas',true);
  return {top,bottom};
}
function file(dir,name,body,w,h){
  writeFileSync(join(dir,name+'.png'),png(svg(name,w,h,body),w,font));
}
function clipSheet(name,cut,finish){
  const output=join(d,name+(process.argv[3]||'')),art=join(output,'labels');
  mkdirSync(art,{recursive:true});
  const graphics=[],timeline=[];
  function graphic(start,end,file,top,height) {
    graphics.push({start_ms:start,end_ms:end,source:{kind:'image',path:'labels/'+file+'.png'},
      rect:{x:0,y:top,width:1920,height}});
  }
  const stamp=t=>new Date(t).toISOString().slice(11,23).replace('.',',');
  const time=entry=>{
    const e=entry[0]==='prop_switch'?take.events.findLast(r=>r.id==='prop'):take.events.find(r=>r.id===entry[0]);
    return Math.round(e.frame*1000/take.fps);
  };
  for(const [i,cue] of proof.entries()){
    const start=Math.max(0,time(cue)-cut),end=Math.min(finish-cut,i+1<proof.length?time(proof[i+1])-cut:total-cut);
    if(end<=start)continue;
    if(timeline.length && timeline.at(-1)[1]!==start) throw Error('Gap or overlap in '+cue[0]);
    const {top,bottom}=cueLabel(cue);
    file(art,cue[0]+'-top',top,1920,86);
    file(art,cue[0]+'-bottom',bottom,1920,118);
    graphic(start,end,cue[0]+'-top',0,86);
    graphic(start,end,cue[0]+'-bottom',962,118);
    timeline.push([start,end,cue[4]]);
  }
  for(const [tag,start,end] of [['in',0,400],['out',finish-cut-600,finish-cut]]){
    const folder=join(output,tag);
    mkdirSync(folder,{recursive:true});
    const count=(end-start)*30/1000;
    for(let i=0;i<count;i++){
      const t=i/(count-1);
      const rgb=Buffer.alloc(4*4*4);
      for(let k=0;k<rgb.length;k+=4)rgb[k+3]=Math.round(255*(tag==='in'?1-t:t));
      const src=svg('fade',4,4,'<rect width="4" height="4" fill="#0D1728" opacity="'+(tag==='in'?1-t:t)+'"/>');
      writeFileSync(join(folder,String(i).padStart(3,'0')+'.png'),png(src,4));
    }
    graphics.push({start_ms:start,end_ms:end,source:{kind:'sequence',directory:tag,fps:30},rect:{x:0,y:0,width:1920,height:1080}});
  }
  const story={version:1,recording:{path:'../matte.mp4',platform:'windows',dimensions:{width:1920,height:1080},events:[]},
    edit:{clips:[{start_ms:cut,end_ms:finish}],cover:{at_ms:0},graphics},render:{width:1920,height:1080,fit:true,fps:30}};
  writeFileSync(join(output,'screenplay.json'),JSON.stringify(story,null,2)+'\n');
  writeFileSync(join(output,'zh-CN.srt'),timeline.map(([a,b,s],i)=>[i+1,stamp(a)+' --> '+stamp(b),s,''].join('\n')).join('\n'));
}
clipSheet('production',0,total);
clipSheet('technical',Math.round(take.events.find(e=>e.id==='skeleton').frame*1000/take.fps),total);
