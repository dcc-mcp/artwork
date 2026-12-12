/** StageCut edit for verified DCC-CUA window footage. Retain source files privately. */
import {readdirSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import {png,svg,base,group,rect,path,oval} from '../art.mjs';
import {symbol} from '../identity.mjs';

const [source,production,events,dest]=process.argv.slice(2).map(p=>resolve(p));
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const info=JSON.parse(readFileSync(join(production,'evidence.json')));
const movie=join(source,'showcase.mp4');
const linked=readFileSync(join(source,'showcase.capture.jsonl'),'utf8').trim().split('\n').map(row=>JSON.parse(row));
const log=readFileSync(events,'utf8');
const receipts=info.events.filter(e=>e.id==='verified');
const starts=[...log.matchAll(/^BEGIN (\d+) (\d+\.\d+)$/gm)].map(m=>[Number(m[1]),Number(m[2])*1000]);
const ends=[...log.matchAll(/^RECEIPT (\d+) (\d+\.\d+) /gm)].map(m=>[Number(m[1]),Number(m[2])*1000]);
if(starts.length!==13||ends.length!==13||receipts.length!==13)throw Error('All chapters must succeed');
const bound=linked[0].capture_provenance;
const probe=JSON.parse(execFileSync('ffprobe',['-loglevel','error','-count_frames','-show_entries',
  'stream=codec_name,width,height,nb_read_frames,duration','-of','json',movie])).streams[0];
if(Number(probe.nb_read_frames)!==linked.length||probe.width!==1314||probe.height!==900)throw Error('Review the exact crop');
for(let i=0;i<linked.length;i++){
  const {capture_provenance:r,media_sample_index:k,encoded_width:w,encoded_height:h}=linked[i];
  if(k!==i||w!==1314||h!==900||r.kind!=='native_exact_window'||r.source!=='wgc'||
    r.process_id!==bound.process_id||r.window_handle!==bound.window_handle||
    JSON.stringify(r.native_instance)!==JSON.stringify(bound.native_instance)||
    JSON.stringify(r.source_rect)!==JSON.stringify(bound.source_rect))throw Error('Changed frame source '+i);
}
const offset=(ts)=>Math.round(ts-linked[0].captured_at_ms);
const initial=Math.floor((offset(starts[0][1])-1750)/100)*100;
const length=Math.ceil((offset(ends.at(-1)[1])+850-initial)/100)*100;
if(initial<0||initial+length>1000*Number(probe.duration))throw Error('Missing preroll or tail');
const chapters=[
  ['VOLUME','面部结构','先定下颌和眼线，再放置眉眼与嘴。','三位角色'],
  ['SILHOUETTE','发型与头饰','顺着头骨铺出发束，转到侧面检查折签。','金冠   ·   折签   ·   耳机'],
  ['COSTUME','衣服与道具','按层构建外套、四肢与手持道具。','63 个网格'],
  ['SKELETON','骨骼朝向','转动镜头，检查关节链与左右对应关系。','每人 29 个变形关节'],
  ['MORPHS','表情变形','先在蒙皮前测试眼睛和嘴形。','每人 19 个变形目标'],
  ['SKIN','蒙皮权重','从左肘的蒙皮节点读权重，再直接测试屈肘。','蓝色 0    →    红色 1'],
  ['CONTROLLERS','控制曲线','分离几何和控制层，逐一检查操作范围。','每人 35 个控制器'],
  ['MASTER','全身控制','旋转和缩放整套绑定，再移动重心。','全局比例   ·   骨盆'],
  ['IK   /   FK','从肩到手腕','先转动右臂，再让左手追随目标。','正向与反向动力学'],
  ['FOOT   /   GAZE','支撑与视线','检查脚掌翻转，随后让双眼跟随视线目标。','脚尖   ·   眼神'],
  ['REACTIONS','八种表情','依次试思考、搜索、专注、惊讶、担心、说话、大笑和眨眼。','三人同台'],
  ['ATTACHMENTS','换装与挂点','轻转发饰，关闭道具后重新显示，检查握点。','六件配饰与道具'],
  ['ACTING','表演回放','从头回放，三人错开两帧做出回应。','144 帧    /    24 fps']
];
const data={provider:'dcc-cua',capture:'WGC exact window',sourceSha256:sha(movie),
  sidecarSha256:sha(join(source,'showcase.capture.jsonl')),sourceFrames:linked.length,sourceResolution:[probe.width,probe.height],
  clock:'Wall interval mapped to media start of WGC frames',trimStartMs:initial,durationMs:length,
  view:'Entire editor, apart from title and status strips, with a simultaneous enlarged crop of the viewport.',
  animationFps:24,exportFps:30,events:[]};
const font={loadSystemFonts:false,fontFiles:['msyh.ttc','msyhbd.ttc','consolab.ttf'].map(f=>join(process.env.WINDIR,'Fonts',f))};
const ink='#0D1728',light='#F1F7FC',muted='#B2C4D9',cyan='#57D4F3',gold='#FFCB46';
function tx(x,y,str,s,fg=light,weight=400,face='Microsoft YaHei',where='start'){
  return '<text x="'+x+'" y="'+y+'" font-size="'+s+'" fill="'+fg+'" font-weight="'+weight+
    '" font-family="'+face+'" text-anchor="'+where+'">'+str+'</text>';
}
const edit={version:1,recording:{path:'matte.mp4',platform:'windows',dimensions:{width:1920,height:1080},events:[]},
    edit:{clips:[{start_ms:0,end_ms:length}],cover:{at_ms:0},graphics:[]},render:{width:1920,height:1080,fit:true,fps:30}};
mkdirSync(dest,{recursive:false});mkdirSync(join(dest,'titles'));
let subs='';
const stamp=n=>new Date(n).toISOString().slice(11,23).replace('.',',');
for(const [i,[tag,title,copy,metric]] of chapters.entries()){
  if(i!==starts[i][0]||i!==ends[i][0]||receipts[i].data.index!==i)throw Error('Chapter index');
  const start=i?offset(starts[i][1])-initial:0,end=i===12?length:offset(starts[i+1][1])-initial;
  const times=linked.filter(r=>r.media_start_ms>=start+initial&&r.media_start_ms<end+initial);
  if(end<=start||times.length<4)throw Error('Missing capture in chapter '+i);
  const event={...receipts[i].data,shots:times.length,start,end};
  data.events.push(event);
  const nth=String(i+1).padStart(2,'0');
  function graphic(label,body,x,y,w,h){
    const file='titles/'+nth+'-'+label+'.png';
    const xml=svg(label,w,h,rect(0,0,w,h,0,ink)+body);
    writeFileSync(join(dest,file),png(xml,w,font));
    edit.edit.graphics.push({start_ms:start,end_ms:end,source:{kind:'image',path:file},rect:{x,y,width:w,height:h}});
  }
  graphic('header',group(42,20,symbol('buddy','dark'),.66)+tx(124,68,'DCC Buddy',38,light,700)+
    tx(460,65,'MAYA  2026    /    '+nth+'   '+tag,33,cyan,700,'Consolas')+
    tx(1870,67,'DCC-MCP 驱动   ·   Maya 窗口实录',29,muted,400,undefined,'end'),0,0,1920,102);
  graphic('chapter',tx(3,66,nth+'    /    13',31,cyan,700,'Consolas')+
     tx(2,134,title,47,light,700)+tx(2,193,metric,28,muted,400),1330,115,570,211);
  graphic('caption',rect(48,26,7,48,3,gold)+tx(78,64,copy,33,light,700)+
    tx(1870,61,'右侧为同帧视口放大',25,muted,400,undefined,'end')+
    rect(49,100,1824,5,2,'#243751')+rect(49,100,1824*(i+1)/13,5,2,cyan),0,931,1920,149);
  subs+=[i+1,stamp(start)+' --> '+stamp(end),copy,'',''].join('\n')
}
writeFileSync(join(dest,'take.json'),JSON.stringify(data,null,2)+'\n');
writeFileSync(join(dest,'screenplay.json'),JSON.stringify(edit,null,2)+'\n');
writeFileSync(join(dest,'zh-CN.srt'),subs.trimEnd()+'\n');
// A low-rate, variable-frame-rate capture remains source evidence. Only
// the presentation clock is constant; never synthesize gestures or source frames.
const filter='[0:v]fps=30:start_time=0,trim=start='+(initial/1000).toFixed(3)+
  ':duration='+(length/1000).toFixed(3)+',setpts=PTS-STARTPTS,split=2[left][right];'+
  '[left]crop=1306:798:4:46,scale=1266:774:flags=lanczos,pad=1920:1080:40:120:0x0D1728[bg];'+
  '[right]crop=488:438:430:276,scale=550:494:flags=lanczos[detail];'+
  '[bg][detail]overlay=x=1330:y=370:shortest=1,crop=1920:1080:0:0,setsar=1,format=yuv420p[output]';
execFileSync('ffmpeg',['-loglevel','error','-nostdin','-i',movie,
  '-t',(length/1000).toFixed(3),'-filter_complex',filter,'-map','[output]','-an',
  '-c:v','libx264','-threads','6','-preset','fast','-crf','13','-movflags','+faststart',join(dest,'matte.mp4')]);
console.log('Verified native session',data.events.length,'chapters',data.sourceFrames,'frames',length,'ms');
