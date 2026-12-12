/** Regenerate display sheets only. Never rewrite source art, rigs or capture receipts. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import sharp from 'sharp';
import {base, png, read, rect, save, svg, system} from './art.mjs';

const mode = process.argv[2] ?? '--check';
assert.ok(['--check','--write'].includes(mode), 'Use --check or --write');
const sha = data => createHash('sha256').update(data).digest('hex');
const json = path => JSON.parse(read(path));
const fonts = {loadSystemFonts:false, fontFiles:['msyh.ttc','msyhbd.ttc'].map(f =>
  join(process.env.ART_FONTS ?? join(process.env.WINDIR ?? 'C:/Windows','Fonts'), f))};
const {ink,paper,butter} = system.color;
const muted = system.theme.light.secondary;
const W = 1800;
const text = (x,y,t,size,color=ink,weight=400,anchor='start') =>
  `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-family="Microsoft YaHei" font-weight="${weight}" font-size="${size}">${t}</text>`;
function header(title, subtitle) {
  return rect(0,0,W,128,0,ink)+rect(48,40,8,48,4,butter)
    +text(80,80,title,44,paper,700)+text(W-48,78,subtitle,25,paper,400,'end');
}
async function sheet(title,h,layout,tiles) {
  const bg = png(svg(title,W,h,rect(0,0,W,h,0,paper)+layout),W,fonts);
  return sharp(bg).composite(tiles).webp({lossless:true,effort:5}).toBuffer();
}

// Decode the full turn and verify all twelve directions before selecting the cardinal views.
function angles(path, digest, records, stride) {
  assert.equal(sha(read(path)),digest,path);
  assert.equal(records.length,12);
  const dir = mkdtempSync(join(tmpdir(),'chick-proof-'));
  try {
    execFileSync(process.env.FFMPEG ?? 'ffmpeg',['-nostdin','-v','error','-xerror','-i',join(base,path),
      '-vf',`select=not(mod(n\\,${stride}))`,'-fps_mode','passthrough','-start_number','0',join(dir,'%02d.png')],
      {windowsHide:true});
    return records.map(({frame,degree,sha256},i)=>{
      const bytes = readFileSync(join(dir,String(i).padStart(2,'0')+'.png'));
      assert.deepEqual([frame,degree,sha256],[i*stride,i*30,sha(bytes)],path+' '+degree);
      return bytes;
    });
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
}
async function turns() {
  const body = 'production/maya/review/body/';
  const rig = json(body+'orbits.json').captures.find(r=>r.video==='regular-after.mp4');
  const duck = 'merch/review/f03/final/standard/';
  const audit = json(duck+'audit.json');
  assert.equal(rig.bodyFit,0);
  assert.equal(rig.sourceSha256,json('production/maya/verification.json')[rig.source].sha256);
  assert.equal(audit.stl_sha256,sha(read('merch/print/F03-chick.stl')));
  assert.deepEqual(audit.panels,['unpainted','paint suggestion']);
  const human = angles(body+rig.video,rig.sha256,rig.samples,30);
  const figure = angles(duck+'orbit.mp4',audit.mp4_sha256,audit.angles,8);
  let layout = header('小C  /  标准体型四视图','DCC Buddy     /     03     ·     造型校样');
  const tiles = [];
  for (const [i,label] of ['正面   0°','右侧   90°','背面   180°','左侧   270°'].entries()) {
    const left = 48 + i*429;
    layout += text(left+208,184,label,27,ink,700,'middle');
    tiles.push({left,top:210,input:await sharp(human[i*3]).resize(417).png().toBuffer()});
    // The right half is the entire painted panel including the base, with no mirror or retouch.
    tiles.push({left,top:695,input:await sharp(figure[i*3]).extract({left:960,top:0,width:960,height:960})
      .resize(417).png().toBuffer()});
  }
  layout += text(48,670,'人形   /   Maya 2026     ·     标准绑定     ·     60 fps',25,muted)
    + text(W-48,670,'左右按角色自身标注',23,muted,400,'end')
    + text(48,1155,'鸭形   /   F03 标准摆件     ·     数字涂装示意     ·     24 fps',25,muted)
    + text(W-48,1155,'两侧耳罩开口朝前，实物待签样',23,muted,400,'end');
  return sheet('小C四视图',1196,layout,tiles);
}

async function faces() {
  const portrait = json('portraits/chick.json');
  assert.equal(sha(read('portraits/'+portrait.source)),portrait.sha256);
  const human = ['idle','thinking','waiting','failed','success'];
  const pet = ['idle','look','work','warn','happy'];
  let layout = header('小C  /  表情与姿态','DCC Buddy     /     03     ·     二维校样');
  const tiles = [];
  for (const [row,labels] of [['待机','思考','等待','失败','完成'],['待机','观察','工作','警示','开心']].entries()) {
    const top = 208+row*437;
    layout += text(48,top-26,row?'鸭形   /   桌宠姿态':'人形   /   对话头像',28,ink,700);
    for (const [i,label] of labels.entries()) {
      const left = 48+344*i;
      const file = row?'pets/chick/'+pet[i]:'portraits/'+portrait.poses[human[i]].image;
      const input = read(file+'.png');
      assert.equal(input.readUInt32BE(16),256);
      assert.equal(input.readUInt32BE(20),256);
      layout += rect(left,top,328,336,20,row?system.theme.light.inset:'#FFFFFF')
        +text(left+164,top+309,label,26,ink,700,'middle');
      tiles.push({left:left+36,top:top+15,input});
    }
  }
  layout += text(48,1043,'两行各自独立。日常对话使用人像，只有当前会话真实执行 MCP 或 CUA 时才切换工作桌宠。',24,muted);
  return sheet('小C表情与姿态',1084,layout,tiles);
}

for (const [file,data] of [['cturn',await turns()],['cfaces',await faces()]]) {
  const path='portraits/'+file+'.webp';
  if(mode==='--write') save(path,data);
  else assert.equal(sha(read(path)),sha(data),path);
  console.log(path,sha(data));
}
