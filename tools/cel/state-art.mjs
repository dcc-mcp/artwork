// The poster and film both sample the approved, decoded 128 px cels. No pose synthesis.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const root=fileURLToPath(new URL('../../',import.meta.url));
const art=resolve(process.env.CEL_ART||root);
const studio=join(art,'studio');
const motion=resolve(process.env.CEL_ATLAS||join(studio,'portraits/motion'));
export const target=join(root,'studio/portraits');
const {createCanvas,GlobalFonts,loadImage}=createRequire(join(art,'tools/promo/package.json'))('@napi-rs/canvas');
const {Resvg}=createRequire(join(art,'package.json'))('@resvg/resvg-js');
export const digest=b=>createHash('sha256').update(b).digest('hex');
function pinned(name,sha){
  const bytes=readFileSync(name);
  assert.equal(digest(bytes),sha,'Unexpected input '+name);
  return bytes;
}
const manifest=JSON.parse(pinned(join(motion,'manifest.json'),'b92904c6c74f3e0cc8a25d2c7dcefde75c6cc3d576f1772ddf2991cb7c3967d1'));
const script=JSON.parse(pinned(join(studio,'portraits/motion.json'),'1f8ab95cc7a9497b8f669aa481a42f30d08979e9b7d534b2e585e4f14d664b3f'));
const system=JSON.parse(pinned(join(studio,'system.json'),'61b17ee077983f508677704f4c7c2b9d21bb7b165eb5ef31b9f7512eafbc52d6'));
export const {states,fps,framesPerState:frames,seconds}=script;
const {cell,columns,rows}=manifest;
const ids=['classic','fold','chick'];
assert.deepEqual([fps,frames,seconds,states.length,cell,columns,rows],[60,120,20,10,128,12,10]);
assert.deepEqual(states.map(s=>s.id),['idle','thinking','searching','executing','waiting','mcp','failed','cua','success','speaking']);
assert.deepEqual([manifest.parent,manifest.fps,manifest.frames,manifest.layout],[system.version,fps,frames,'row-major']);
assert.deepEqual(manifest.dispatch,['mcp','cua']);
assert.deepEqual(manifest.oneShot,['success','failed']);

const win=join(process.env.WINDIR||'','Fonts');
const fonts=[
  ['Caption',process.env.BUDDY_CN_REGULAR||join(win,'msyh.ttc')],
  ['Heading',process.env.BUDDY_CN_BOLD||join(win,'msyhbd.ttc')],
  ['Letter',join(studio,'font/BuddyInkDisplay.ttf')]
];
const charset=readFileSync(join(studio,'font/charset.txt'),'utf8');
for(const [family,path] of fonts){
  const hash=digest(readFileSync(path));
  if(family==='Letter')assert.equal(hash,'2156c139321a720d581512380e415ee0e0450d76fb6ebbcd234e9b7fb47d3684');
  assert(GlobalFonts.registerFromPath(path,family),family);
  console.log(family,hash);
}
const logoSource=pinned(join(studio,'brand/buddy/lockup-light.svg'),'c7109a79396b1a8d65cab7b51c8e19ad40cca4fdc1624cbfb9aa9f5b91f64cd5');
const logo=await loadImage(new Resvg(logoSource,{fitTo:{mode:'width',value:842}}).render().asPng());
const {ink,cobalt,gold,tab,paper}=system.color;
const {secondary,line,action,success,danger}=system.theme.light;
const colors=['#e2f2ff','#e0f5ef','#fff0bf'];
const accents=[cobalt,'#0a716c','#98530c'];
const num=n=>String(n).padStart(2,'0');
const isPet=state=>manifest.dispatch.includes(state.id);
const tone=state=>state.id==='failed'?danger:state.id==='success'?success:isPet(state)?'#87520e':action;
const names=ids.map(id=>system.profiles[id].person);
const pets=ids.map(id=>system.profiles[id].pet);
export const width=1440,height=810;
export const centers=[268,720,1172],top=218,size=320;

export async function sheets(state){
  return Promise.all(ids.map(async id=>{
    const pin=manifest.actors[id][state.id];
    const buf=pinned(join(motion,id,state.id+'.webp'),pin.sha256);
    assert.equal(buf.length,pin.bytes);
    assert.equal(pin.unique,frames);
    const sheet=await loadImage(buf);
    assert.deepEqual([sheet.width,sheet.height],[cell*columns,cell*rows]);
    return sheet;
  }));
}
function text(g,copy,x,y,px,color=ink,font='Heading',align='left'){
  if(font==='Letter')assert([...copy].every(c=>charset.includes(c)),copy);
  g.font=px+'px "'+font+'"';
  g.textAlign=align;
  g.fillStyle=color;
  g.fillText(copy,x,y);
}
function box(g,x,y,w,h,color){
  g.fillStyle=color;
  g.fillRect(x,y,w,h);
}
function dot(g,x,y,r,color){
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=color;g.fill();
}
function rule(g,x,y,end,color=line){
  box(g,x,y,end-x,2,color);
}
function cel(g,sheet,i,x,y,w){
  g.drawImage(sheet,i%columns*cell,Math.floor(i/columns)*cell,cell,cell,x-w/2,y,w,w);
}
function brand(g,x,y){
  g.drawImage(logo,x,y,237,54);
}
function label(g,copy,x,y,px,color=ink,font='Heading'){
  text(g,copy,x,y,px,color,font,'center');
}
function stage(k){
  const state=states[k],tint=tone(state),busy=isPet(state);
  const bg=createCanvas(width,height),g=bg.getContext('2d');
  box(g,0,0,width,height,'#fffcf5');
  brand(g,62,30);
  text(g,'二维对话头像',339,68,25);
  text(g,'离线取帧演示',1376,67,24,secondary,'Caption','right');
  text(g,'60 FPS',1189,67,24,ink,'Heading','right');
  rule(g,64,102,1376);
  text(g,num(k+1),62,178,61,tint,'Letter');
  text(g,state.title,180,178,51);
  if(!busy)text(g,state.id.toUpperCase(),208+g.measureText(state.title).width,174,24,tint);
  text(g,state.note,1376,174,26,secondary,'Caption','right');
  centers.forEach((x,j)=>{
    if(j)box(g,x-226,239,2,356,line);
    dot(g,x,380,147,colors[j]);
    label(g,busy?pets[j]:names[j],x,586,43,ink,'Letter');
    const hint=busy?(j===2?'小C  /  双耳黄鸭':names[j]+'  /  桌宠'):['金冠与蓝色挑染','折签与浅色刘海','耳机两侧的青弧朝内'][j];
    label(g,hint,x,622,20,accents[j],'Caption');
  });
  box(g,0,654,width,height-654,ink);
  text(g,'示例',65,703,23,'#9ee6f6');
  text(g,state.example,146,705,28,paper);
  text(g,manifest.oneShot.includes(state.id)?'单次播放':busy?'工具运行中 · 桌宠':'循环播放',1110,702,22,'#c4d9eb','Caption','right');
  states.forEach((entry,j)=>{
    const x=64+j*132;
    box(g,x,734,124,5,j<k?tab:'#3e5676');
    label(g,entry.title,x+62,779,20,j===k?gold:'#d3e1f2',j===k?'Heading':'Caption');
  });
  return bg;
}

export function scene(k,images){
  const base=stage(k);
  const canvas=createCanvas(width,height),g=canvas.getContext('2d');
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality='high';
  return i=>{
    g.drawImage(base,0,0);
    for(const [j,x] of centers.entries())cel(g,images[j],i,x,top,size);
    text(g,'F '+String(i).padStart(3,'0')+' / 119',1375,703,23,paper,'Heading','right');
    box(g,64+k*132,734,124*(i+1)/frames,5,gold);
    return canvas;
  };
}

export async function poster(){
  const canvas=createCanvas(1680,960),g=canvas.getContext('2d');
  g.imageSmoothingQuality='high';
  box(g,0,0,1680,960,'#fffcf5');
  brand(g,55,38);
  text(g,'三位搭档的十种状态',57,160,50);
  text(g,'二维图集   /   离线取帧演示   /   60 FPS',59,220,24,secondary,'Caption');
  const picks=[21,47,40,23,42,24,60,21,37,47];
  for(const [k,state] of states.entries()){
    const images=await sheets(state);
    if(!k){
      // Both details are untouched crops of the same idle cel, left and right as seen.
      const i=picks[k],ox=i%columns*cell,oy=Math.floor(i/columns)*cell;
      const mid=1290;
      cel(g,images[2],i,mid,8,246);
      for(const s of [-1,1]){
        const x=mid+s*231;
        dot(g,x,126,80,'#c7efec');
        g.save();g.beginPath();g.arc(x,126,75,0,Math.PI*2);g.clip();
        g.fillStyle=colors[2];g.fillRect(x-76,50,152,152);
        g.drawImage(images[2],ox+64+s*35-19,oy+47,38,38,x-76,50,152,152);
        g.restore();
        rule(g,Math.min(mid+s*107,mid+s*151),126,Math.max(mid+s*107,mid+s*151),'#359d9c');
      }
      label(g,'小C的两侧耳机都朝脸颊开口',mid,278,22,'#0a716c');
    }
    const x=245+k*145;
    if(isPet(state))box(g,x-71,318,142,550,'#fff2ce');
    label(g,num(k+1),x,352,21,tone(state));
    label(g,state.title,x,388,23);
    for(const [j,sheet] of images.entries())cel(g,sheet,picks[k],x,415+j*151,140);
    label(g,'F '+String(picks[k]).padStart(3,'0'),x,897,17,secondary,'Caption');
  }
  for(const [j,name] of names.entries()){
    label(g,name,102,489+j*151,38,ink,'Letter');
    label(g,pets[j],102,522+j*151,20,accents[j],'Caption');
  }
  rule(g,55,308,1625);
  rule(g,55,407,1625);
  return canvas.toBuffer('image/png');
}