/** Motion study with explicit synthetic events, entirely separate from live capture. */
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {resolve,join} from 'node:path';
import {writeFileSync,readFileSync} from 'node:fs';
import {loadImage} from '@napi-rs/canvas';
import {createHash} from 'node:crypto';
import {art,canvas,backdrop,g,rect,disc,diamond,label,picture,sans,bold,mono,
        white,aqua,navy,mist,inset,mint,gold,T,orbit,track,layer,ease} from './draw.mjs';
import {actors} from './story.mjs';
import {base} from '../art.mjs';

const phases=[
  ['idle','待机','可以开始了','轻轻呼吸，偶尔眨眼。'],
  ['thinking','思考','先看看画稿','视线上移，停一下再回应。'],
  ['searching','检索','查找场景参考','眼神先到，头部跟上。'],
  ['executing','执行','整理本地文件','普通命令保留人像。'],
  ['waiting','等待确认','需要你确认导出位置','收起忙碌提示，等你选择。'],
  ['mcp','调用 MCP','在 Maya 里检查骨骼','派出对应桌宠。'],
  ['failed','未完成','目录不可写，换个位置重试','保留上下文和重试入口。'],
  ['cua','调用 CUA','在预览窗口核对画面','桌宠跟随操作方向。'],
  ['success','完成','已核对预览','确认结果后，只庆祝一次。'],
  ['speaking','回应','预览好了，接着看哪一帧？','回答时回到人物形态。']
];
const out=resolve(process.argv[2]||join(base,'portraits'));
const file=join(out,'states.mp4');
await art('brand','brand/buddy/lockup-dark.svg',600);
const atlas=JSON.parse(readFileSync(join(out,'motion','manifest.json')));
const {fps:rate,frames,columns,cell}=atlas;
if(rate!==60||frames!==120)throw Error('Unexpected atlas');
async function loadState(pose){
  const sprites=new Map();
  for(const {id} of actors){
    const buf=readFileSync(join(out,'motion',id,pose+'.webp'));
    if(atlas.actors[id][pose].sha256!==createHash('sha256').update(buf).digest('hex'))throw Error('Stale atlas');
    sprites.set(id,await loadImage(buf))
  }
  return sprites
}
const enc=spawn('ffmpeg',['-nostdin','-loglevel','error','-f','rawvideo','-pixel_format','rgba',
  '-video_size','1920x1080','-framerate',String(rate),'-i','pipe:0','-an','-vf','scale=1440:810:out_color_matrix=bt709',
  '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-c:v','libx264','-threads','4','-crf','15',
  '-pix_fmt','yuv420p','-movflags','+faststart','-y',file],{stdio:['pipe','inherit','inherit'],windowsHide:true});
const status=once(enc,'close');
let sprites;
for(let i=0;i<frames*phases.length;i++){
  const k=Math.floor(i/frames),t=(i%frames)/rate;
  const [pose,name,line,detail]=phases[k];
  const idx=i%frames;
  if(!idx)sprites=await loadState(pose);
  const draw=(id,x,y,w)=>g.drawImage(sprites.get(id),idx%columns*cell,Math.floor(idx/columns)*cell,cell,cell,x,y,w,w);
  const busy=['mcp','cua'].includes(pose);
  const fg=busy?gold:pose==='failed'?'#FF9BAC':pose==='success'?mint:aqua;
  g.save();g.lineCap='round';
  backdrop(i/180);picture('brand',79,63,314);
  label('对话动效预览',1826,116,34,mist,sans,'right');
  label('60 FPS    /    120 FRAMES',1401,112,29,aqua,mono,'right');
  label(String(k+1).padStart(2,'0')+'   /   10',95,244,32,fg,mono);
  label(name,88,380,112,white);
  label(detail,92,473,41,mist,sans);
  const pulse=t*Math.PI*2;
  for(const [j,a] of actors.entries()){
    const x=918+j*348,y=316;
    disc(x,y+26,152,'#F0F5F9');
    if(busy)orbit(x,y+26,165,T*.71,fg,5,t*3+j);
    draw(a.id,x-130,y-106,260);
    label(busy?['方糖','折角团','小C'][j]:a.name,x,568,42,white,bold,'center');
  }
  rect(89,650,1735,218,27,navy,'#335D7B',2);
  draw('fold',141,691,131);
  label(busy?'折角团':'小X',313,736,35,fg);
  label(line,310,811,43,white,sans);
  if(pose==='failed'||pose==='waiting'){
    rect(1498,711,236,94,14,inset);
    label(pose==='failed'?'重试':'选择位置',1616,773,36,white,bold,'center');
  }else if(pose==='success'){
    diamond(1644,757,33,mint);
  }else if(busy){
    label(pose.toUpperCase(),1565,773,38,gold,mono,'right');
    orbit(1674,759,35,T*.74,gold,7,t*3);
  }else{
    for(let j=0;j<3;j++)disc(1585+j*39,767-9*ease((Math.sin(2*pulse-j)+1)/2),8.5,fg)
  }
  track(98,976,1711,i/(phases.length*frames-1),fg,11);
  g.restore();
  if(!enc.stdin.write(Buffer.from(canvas.data())))await once(enc.stdin,'drain')
}
enc.stdin.end();
if((await status)[0])throw Error('Portrait rendering failed');
writeFileSync(join(out,'motion.json'),JSON.stringify({variation:'motion atlas preview',fps:rate,
  seconds:20,framesPerState:frames,states:phases.map(([id,title,example,note])=>({id,title,example,note}))},null,2)+'\n');
