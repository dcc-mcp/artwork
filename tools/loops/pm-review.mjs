// Independent file readback. Run again with: node tools/loops/pm-review.mjs <review-folder>
import {readFileSync as read, writeFileSync, readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const sha=b=>createHash('sha256').update(b).digest('hex');
const raw={width:240,height:240,channels:4}, frameSize=240*240*4;
const names=['pm-actor','pm-scenes','pm-render','pm-review'].map(n=>'tools/loops/'+n+'.mjs');
const sources=['studio/system.json','studio/wechat/pm/meanings.csv','studio/font/BuddyInkDisplay.ttf',
  ...[1,2,3,4].map(n=>'studio/art/pm'+n+'.webp'),
  ...Array.from({length:16},(_,i)=>'studio/wechat/pm/png/'+String(i+1).padStart(2,'0')+'.png'),
  ...names,'package-lock.json'];

function inspect(frame,prev) {
  let minX=240,minY=240,maxX=0,maxY=0,occupied=0,white=0,edge=0,changed=0,letters=0;
  for(let i=0;i<frameSize;i+=4){
    const x=(i/4)%240,y=Math.floor(i/960);
    const alpha=frame[i+3];
    if(y<186&&(alpha!==prev[i+3]||Math.abs(frame[i]-prev[i])+
      Math.abs(frame[i+1]-prev[i+1])+Math.abs(frame[i+2]-prev[i+2])>78))changed++;
    if(!alpha) continue;
    assert.equal(alpha,255);
    occupied++;
    if(y>=186&&frame[i+1]<110)letters++;
    minX=Math.min(x,minX);maxX=Math.max(x,maxX);minY=Math.min(y,minY);maxY=Math.max(y,maxY);
    if(!frame[i-1]||!frame[i+7]||!frame[i-957]||!frame[i+963]){
      edge++;
      if(Math.min(frame[i],frame[i+1],frame[i+2])>=242)white++;
    }
  }
  assert(minX>0&&minY>0&&maxX<239&&maxY<239,'clipped border');
  assert(letters>350&&occupied>11000&&occupied<52000,'coverage');
  assert(white/edge>.995,'missing white outline');
  assert(changed>0,'frozen frame');
  return {bounds:[minX,minY,maxX,maxY],occupied,letters,changed,whiteRatio:white/edge};
}

async function audit(root,manifest){
  const check={format:'GIF89a',size:[240,240],loop:0,delayCs:[3,3,4],avgFps:30,thumb:'PNG 120×120',
    frameHashes:'SHA-256 of sRGB RGBA after GIF disposal and composition. Index starts at zero.',
    diff:'Changed art pixels from previous frame, including final to first. Alpha differs or RGB L1 > 78.',
    files:[]};
  const pm=join(root,'studio/wechat/pm');
  assert.equal(manifest.items.length,16);
  for(const [file,hash] of Object.entries(manifest.sources))assert.equal(sha(read(join(root,file))),hash,file);
  const rows=read(join(pm,'meanings.csv'),'utf8').trim().split(/\r?\n/).slice(1);
  assert.equal(rows.length,16);
  for(const [folder,ext] of [['gif','.gif'],['gif-thumb','.png']]){
    const actual=readdirSync(join(pm,folder)).filter(f=>f.endsWith(ext)).sort();
    assert.deepEqual(actual,manifest.items.map(item=>item.num+ext));
  }
  const sheets=[],thumbs=[],heroes=[],demo=[];
  for(const [i,item] of manifest.items.entries()){
    const {num,text,meaning,count,peak,frames}=item;
    assert.equal([num,text,meaning].join(','),rows[i]);
    assert.equal(num,String(i+1).padStart(2,'0'));
    const bytes=read(join(pm,'gif',num+'.gif')),thumb=read(join(pm,'gif-thumb',num+'.png'));
    assert.equal(bytes.subarray(0,6).toString(),'GIF89a');
    assert.equal(bytes.at(-1),59);
    assert.equal(sha(bytes),item.sha256);
    assert.equal(sha(thumb),item.thumbSha256);
    assert.equal(bytes.length,item.bytes);
    assert(bytes.length<=500000);
    const meta=await sharp(thumb).metadata();
    assert.deepEqual([meta.format,meta.width,meta.height,meta.hasAlpha],['png',120,120,true]);
    const decoder=sharp(bytes,{animated:true,failOn:'warning'});
    const m=await decoder.metadata();
    assert.deepEqual([m.format,m.width,m.pageHeight,m.pages,m.loop,m.hasAlpha],['gif',240,240,count,0,true]);
    const ms=m.delay.reduce((a,b)=>a+b,0);
    assert(count%3===0&&count*1000===ms*30&&ms>=1600&&ms<=2000);
    assert.deepEqual(m.delay,Array.from({length:count},(_,j)=>j%3===2?40:30));
    assert.equal(new Set(frames).size,count);
    const data=await decoder.ensureAlpha().raw().toBuffer();
    assert.equal(data.length,count*frameSize);
    const frame=j=>data.subarray(j*frameSize,(j+1)*frameSize);
    const title=sha(frame(0).subarray(186*960));
    const details=[];
    for(let j=0;j<count;j++){
      const image=frame(j);
      assert.equal(sha(image),frames[j],num+'/'+j);
      assert.equal(sha(image.subarray(186*960)),title);
      details.push(inspect(image,frame((j+count-1)%count)));
    }
    const delta=details.map(row=>row.changed);
    const max=Math.max(...delta),median=delta.slice().sort((a,b)=>a-b)[count>>1];
    assert(delta[0]<=Math.max(median*2,max*.72),'loop cut '+num);
    const indices=i<4?[0,Math.round(peak*.48),peak,Math.round(count*.48),Math.round(count*.68),count-1]:[];
    check.files.push({num,bytes:bytes.length,ms,decoded:count,distinct:new Set(frames).size,within460KiB:bytes.length<=471040,
      minBorderWhite:Math.min(...details.map(r=>r.whiteRatio)),firstLastPixels:delta[0],medianPixels:median,
      maxPixels:max,endpointChannelsOver24:item.seam,proofFrames:indices,details});
    sheets.push({input:frame(peak),raw});
    thumbs.push({input:thumb});
    if(i<4) for(const j of indices)heroes.push({input:frame(j),raw});
    demo.push('<picture><source media="(prefers-reduced-motion: reduce)" srcset="data:image/png;base64,'+
      thumb.toString('base64')+'"><img alt="'+text+'" width="240" height="240" src="data:image/gif;base64,'+
      bytes.toString('base64')+'"></picture>');
  }
  check.totalFrames=check.files.reduce((n,c)=>n+c.decoded,0);
  check.totalBytes=check.files.reduce((n,c)=>n+c.bytes,0);
  check.status='pass';
  return {check,sheets,thumbs,heroes,demo};
}

async function sheet(cells,cols,size,mode,output){
  const side=size+12;
  const height=Math.ceil(cells.length/cols)*side;
  const layers=[];
  for(const [i,cell] of cells.entries()){
    const left=(i%cols)*side,top=Math.floor(i/cols)*side;
    const dark=mode==='dark'||(mode==='both'&&(i%cols+Math.floor(i/cols))%2===1);
    layers.push({input:{create:{width:side,height:side,channels:3,background:dark?'#10111A':'#FFFFFF'}},left,top});
    layers.push({...cell,left:left+6,top:top+6});
  }
  await sharp({create:{width:side*cols,height,channels:3,background:'#FFFFFF'}}).composite(layers).png().toFile(output);
}
export async function proof(root,dir,items){
  const system=JSON.parse(read(join(root,'studio/system.json')));
  const manifest={product:'DCC Buddy',collection:'团团催进度',character:'小X / PM',studio:system.version,
    review:'候选，待复核，未投稿',node:process.version,sharp:sharp.versions.sharp,resvg:'2.6.2',gifenc:'1.0.3',
    sources:Object.fromEntries(sources.map(path=>[path,sha(read(join(root,path)))])),items};
  const {check,sheets,thumbs,heroes,demo}=await audit(root,manifest);
  const save=(name,data)=>writeFileSync(join(dir,name),data);
  for(const mode of ['light','dark'])await sheet(sheets,4,240,mode,join(dir,'pm-'+mode+'.png'));
  await sheet(thumbs,4,120,'both',join(dir,'pm-120.png'));
  await sheet(heroes,6,240,'both',join(dir,'pm-first-four.png'));
  for(let i=0;i<4;i++)await sheet(heroes.slice(i*6,i*6+6),3,240,'both',join(dir,'pm-'+items[i].num+'-frames.png'));
  save('demo.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<meta http-equiv="Content-Security-Policy" content="default-src '+ "'none'; img-src data:; style-src 'unsafe-inline'" +'">'+
    '<title>DCC Buddy · 团团催进度</title><style>body{margin:0 auto;max-width:1008px;background:#222636;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr))}picture{display:grid;place-items:center;padding:6px;background:#fff}picture:nth-child(4n+2),picture:nth-child(4n+3){background:#10111a}img{max-width:100%;height:auto}</style><body>'+demo.join('')+'</body></html>');
  save('manifest.json',JSON.stringify(manifest,null,2)+'\n');
  save('check.json',JSON.stringify(check,null,2)+'\n');
  save('README.md',[
    '# DCC Buddy · 团团催进度','',
    'Studio '+system.version+' 的独立动画候选。小X客串 PM，全部画面由新绘矢量部件逐帧生成。原 PNG 与 pm1–4 只作造型、动作和场景参考。文字逐字读取原 CSV，排印只载入项目的 Buddy Ink Display。深靛线条配奶油刘海、青色折签、琥珀扣和薄荷绗缝衣，保留 03、04、11、13 的红色强调。尚待人工复核，未投稿。','',
    '## 复核入口','',
    '- demo.html 内嵌 16 个原始 GIF，无脚本、无外链。系统减弱动效时使用静态缩略图。',
    '- pm-light.png 和 pm-dark.png 为全部 240 px 抽帧。pm-120.png 为 120 px 预览。',
    '- pm-first-four.png 按行展示前四条。pm-01-frames.png 至 pm-04-frames.png 各有六帧，抽帧号从 0 起算。',
    '- manifest.json 记录源文件、GIF、缩略图和逐帧 RGBA 摘要。check.json 记录实际解码、时序、边界、白边占比、画面差异和循环接缝。','',
    '## 离线重建','',
    '在安装过锁定依赖的 art-r4 根目录运行以下命令。第一条只生成图包，第二条同时导出校样，第三条只回读验证。','',
    '    node tools/loops/pm-render.mjs','    node tools/loops/pm-render.mjs --review ../pm-gif-review','    node tools/loops/pm-review.mjs ../pm-gif-review','',
    '全部 '+check.totalFrames+' 帧按 30、30、40 ms 分配，平均 30 fps。首帧留存固定字幕，后续帧清除重绘上方 186 行。编码前后的 RGBA 摘要逐帧一致。GIF 为单比特透明，主体外沿约 3 px 白边。独立解码用 Sharp，未启动微信或浏览器。客户端实际播放节奏、平台审核、字体及素材对外授权仍需单独确认。','',
    '| 编号 | 原句 | 含义 | 表演 | 帧 | 毫秒 | 字节 | 校样帧 |','|---|---|---|---|---:|---:|---:|---|',
    ...items.map((item,i)=>'| '+[item.num,item.text,item.meaning,item.story,item.count,check.files[i].ms,item.bytes,check.files[i].proofFrames.join('、')||item.peak].join(' | ')+' |'),'',
  ].join('\n'));
  console.log('Readback OK',check.totalFrames,'frames',check.totalBytes,'bytes');
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const root=fileURLToPath(new URL('../../',import.meta.url));
  assert(process.argv[2],'Specify a review folder with manifest.json');
  const {check}=await audit(root,JSON.parse(read(join(process.argv[2],'manifest.json'))));
  assert.deepEqual(check,JSON.parse(read(join(process.argv[2],'check.json'))));
  console.log('Verified',check.files.length,'GIFs',check.totalFrames,'frames and all source hashes');
}
