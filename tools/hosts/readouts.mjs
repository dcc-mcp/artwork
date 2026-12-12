import { group, rect, path } from '../art.mjs';

// Public, fictional small examples of HostAppearance.fields for each layout.
const examples = {
  maya: [['RX','18°'],['RY','0°'],['RZ','−6°']],
  blender: [['镜像','X 轴'],['细分','2 级']],
  '3dsmax': [['02','扭曲'],['01','倒角']],
  c4d: [['克隆','11'],['高度','42 cm']],
  houdini: [['对象','geo1'],['网络','popnet1'],['输入','source1']],
  nuke: [['上游','Read4'],['节点','Merge1'],['通道','rgba']],
  katana: [['组','Studio'],['灯光','RimLight'],['强度','0.82']],
  comfyui: [['输入','512 × 512'],['采样','768 × 512']],
  photoshop: [['图层','叶片'],['不透明度','78%']],
  krita: [['笔刷','铅笔'],['直径','18 px']],
  zbrush: [['笔刷','Clay'],['强度','26']],
  illustrator: [['路径','叶片'],['锚点','8']],
  unreal: [['对象','CineCamera'],['轨道','Transform']],
  unity: [['场景','Studio'],['实例','Wing']],
  godot: [['场景','Main'],['子节点','Wing']],
  'roblox-studio': [['模型','Bridge'],['步长','0.5']],
  excel: [['范围','A2:B18'],['行数','17']],
  powerpoint: [['幻灯片','02'],['版式','图文']],
  word: [['章节','第三章'],['样式','标题 1']],
  freecad: [['实体','Body001'],['草图','Sketch002']],
};

export function readout(p,c,{text,mono,rule}) {
  const fields=examples[p.id], w=p.width;
  const collapsible=['rollout','properties','tray','tree'].includes(p.surface);
  const grid=['channels','attributes','grid','inspector','slides'].includes(p.surface);
  const network=p.input==='node', pen=p.input==='pen';
  const h=collapsible?92:grid?40:network?58:pen?50:64;
  const size=p.uiSize;
  let s=rect(0,0,w,h,0,c.panel);
  if(collapsible) s+=path('M13 12l5 5 5 -5','none',c.muted,1.7)+text(31,20,p.panel+' · '+fields.length,size,c.text,true);
  fields.forEach(([key,value],i)=>{
    const col=(w-24)/fields.length,x=12+col*i;
    if(grid || pen) {
      const h0=pen?34:26;
      if(grid||p.surface==='shelf')s+=rect(x+2,(h-h0)/2,col-5,h0,p.radius,c.inset);
      else s+=rule(x+2,h-6,x+col-4,h-6,c.line);
      s+=text(x+9,h/2+5,key,size,c.muted)+text(x+col-13,h/2+5,value,size,c.text,true,'end');
    } else if(network) {
      if(i)s+=rule(x-4,9,x-4,h-9,c.line);
      s+=text(x+4,21,key,12,c.muted)+mono(x+4,43,value,15,c.link);
    } else {
      const y=(collapsible?30:3)+i*28;
      if(p.surface==='details'||p.surface==='tree')s+=rule(12+i*16,y+1,12+i*16,y+26,c.line,2);
      else if(i===0||p.surface==='properties')s+=rect(10,y,w-20,26,p.radius,c.canvas);
      s+=text(20+(p.surface==='tree'||p.surface==='details'?i*16:0),y+18,key,size,c.muted)+text(w-20,y+18,value,size,c.text,false,'end');
    }
  });
  return [group(0,153,s+rule(0,h,w,h,c.line)),h];
}
