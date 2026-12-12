/** Start in frames and audio bars at 120 bpm. End points are exclusive. */
import {readFileSync} from 'node:fs';
import {base} from '../art.mjs';
import {join} from 'node:path';

export const actors=[
  {id:'classic',key:'L',name:'小L',verb:'用代码搭起骨架',skill:'CODE',alt:'Code the rig',nameEn:'Xiao L'},
  {id:'fold',key:'X',name:'小X',verb:'让表情讲故事',skill:'ART',alt:'Direct the performance',nameEn:'Xiao X'},
  {id:'chick',key:'C',name:'小C',verb:'跟着节拍找动作',skill:'RHYTHM',alt:'Find the rhythm',nameEn:'Xiao C'},
];
export const poses=['idle','thinking','searching','executing','waiting','success','failed','speaking','blink'];
export const specialists=['model','rig','skin','anim','param','lookdev','code'];
export const studios=[
  ['maya','Maya','调节翅膀的骨骼','Pose the wing','通道盒','Channel Box'],
  ['blender','Blender','镜像模型，细分曲面','Mirror and subdivide','修改器','Modifiers'],
  ['houdini','Houdini','沿曲线发射粒子','Emit a particle trail','节点参数','Node parameters'],
  ['godot','Godot','把角色放进关卡','Build a playable scene','场景树','Scene tree'],
];
export const profiles=JSON.parse(readFileSync(join(base,'ui','hosts','profiles.json'))).hosts;
export const shots=[
  // Main film time, source in/out (Maya capture seconds), main and secondary copy.
  [18,20.5,10.83,15.65,'让画稿走进 Maya','From drawing to Maya','发束与折签','Hair and ribbon'],
  [20.5,22,15.73,18.23,'辨得出每个角色','Distinct from every angle','卷发与耳机','Curl and headset'],
  [22,25,19.4,26.96,'穿上戏服','Dress the cast','服装与道具','Wardrobe and props'],
  [25,27,0,0,'配好道具','Pick the props','六件可复用配件','6 reusable pieces','props'],
  [27,30,0,0,'转过来，再看一眼','Check every angle','三位角色独立转台','Individual turntables','figures'],
  [30,32,30.84,34.85,'从骨骼开始','Build the skeleton','每人 29 个变形关节','29 deform joints each'],
  [32,34,42.57,45.62,'看清每一点权重','Inspect skin weights','肘部权重热图','Elbow influence'],
  [34,35.5,52.54,55.33,'控制器就位','Rig the controls','每人 35 个控制器','35 controls each'],
  [35.5,37.5,68.63,71.53,'一抬手','Raise a hand','手臂反向动力学','Arm IK'],
  [37.5,38.5,76.9,78.97,'一个眼神','Shift the gaze','视线控制','Eye target'],
  [38.5,40,0,0,'笑起来了','There’s that smile','表情绑定','Facial rig','smile']
];
export const captions=[
 [0,2,'怎么让画里的她笑起来？','How do you make a drawing smile?'],
 [2,4,'DCC Buddy，你的 AI 创作搭档。','Meet DCC Buddy, your AI creative partner.'],
 [4,6,'小L用代码搭起骨架。','Xiao L codes the rig.'],
 [6,8,'小X让表情讲故事。','Xiao X directs the performance.'],
 [8,10,'小C跟着节拍找动作。','Xiao C finds the rhythm.'],
 [10,14,'把这三位做成动画，让他们一起笑起来。','Turn these drawings into an animation. Make them smile together.'],
 [14,18,'工具调用时桌宠出动，在 Maya 里生成可编辑的模型。','Your companion steps in to build an editable Maya model.'],
 [18,22,'从发束到耳机，把画稿做成 Maya 模型。','Build each detail in Maya, from hair to headphones.'],
 [22,25,'穿好戏服，拿上道具。','Dress the cast and add the props.'],
 [25,27,'六件配件，可以换装复用。','Six accessories to reuse across shots.'],
 [27,30,'每个角色转一圈，逐个角度检查轮廓。','Turn each character around and check the silhouette.'],
 [30,32,'每位角色有二十九个变形关节。','Each character has 29 deform joints.'],
 [32,34,'用热图检查肘部权重。','Inspect the elbow weights.'],
 [34,35.5,'三十五个控制器。','35 controls per character.'],
 [35.5,37.5,'一抬手。','Raise a hand.'],
 [37.5,38.5,'一个眼神。','Shift the gaze.'],
 [38.5,40,'笑起来了。','There’s that smile.'],
 [40,44,'在 Maya 调整骨骼，在 Blender 细分曲面。','Pose in Maya. Subdivide in Blender.'],
 [44,48,'在 Houdini 做粒子，在 Godot 组装场景。','Create particles in Houdini. Assemble scenes in Godot.'],
 [48,50,'绕场一圈，检查构图。','Check the composition from every angle.'],
 [50,52,'让动作连成一场戏。','Bring the cast together.'],
 [52,54,'再把角色带进下一幕。','Take the characters into a new scene.'],
 [54,60,'用 DCC Buddy 开始你的第一幕。访问 dcc-mcp.github.io。','Start your first scene with DCC Buddy at dcc-mcp.github.io.']
];
const stamp=s=>new Date(s*1000).toISOString().slice(11,23).replace('.',',');
export const srt=en=>captions.map(([a,b,zh,eng],i)=>[i+1,stamp(a)+' --> '+stamp(b),en?eng:zh,''].join('\n')).join('\n');
