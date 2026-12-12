// Combine matching decoded frames into a single six-chapter technical reel.
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, readdirSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { base, group, png, rect, svg, oval } from './art.mjs';
import { symbol } from './identity.mjs';
import { digest } from './snapshot.mjs';
if(!process.argv[2]) throw Error('Expected the local showcase checkout');
const theatre=resolve(process.argv[2],'docs/showcase/voxy-crane-theatre');
const delivery=resolve(base,'../output/kits');
const master=join(base,'production/review/comparison.mp4');
const dest=join(delivery,'07-360-Review.mp4');
const receipt=readFileSync(join(base,'production/review/orbits.json'));
const {groups}=JSON.parse(receipt);
const r2=JSON.parse(readFileSync(join(base,'merch/review/r2/provenance.json')));
const item=(name,heading,detail)=>({name,heading,detail});
const chapters=[
  item('heroes','L + X    /    Character profiles','Hair volume, eye projection and sleeve clearance'),
  item('props','PM    /    Prop construction','Clock back, glass supports, calendar stand and purse seam'),
  item('cast','Voxy    /    Companions','Crown, folded tab, headset and paper crane'),
  item('stage','Theatre    /    Stage orbit','Sidewalls, canopy and reverse panel. Each stage is framed to its own bounds.'),
  item('figures','F01 - F03    /    Desk figures','Curved crown, seamless seed, duck tail and headband'),
  item('medals','F04 - F10    /    R2 reliefs','Recessed eyes, stepped faces, rounded rims and flat backs'),
];
const hash=path=>digest(readFileSync(path));
assert.deepEqual(groups.map(g=>g.name),chapters.map(c=>c.name));
assert.equal(r2.version,'R2');
// Match the actual content, including the external case, even in a newer checkout.
const sources=groups.map(({name,repository,assetDir,files,captures})=>{
  const external=['cast','stage'].includes(name);
  assert.equal(repository,external?'showcase':'artwork');
  const root=external?theatre:base;
  if(name==='medals')assert.deepEqual(Object.keys(files),r2.sku);
  for(const [file,expected] of Object.entries(files)){
    assert.equal(hash(join(root,assetDir,file)),expected,file);
    if(name==='medals')assert.equal(expected,r2.resultSha256['studio/'+assetDir+'/'+file],file);
  }
  assert.deepEqual(captures.map(c=>c.stage),['before','after']);
  return captures.map(c=>{
    const file=join(root,c.path);
    assert.equal(hash(file),c.sha256,file);
    if(name==='medals'){
      assert.equal(c.path,'merch/review/'+c.stage+'/medals.mp4');
      assert.equal(c.sha256,r2.resultSha256['studio/'+c.path],file);
    }
    return file;
  });
});
const run=(...args)=>execFileSync('ffmpeg',['-loglevel','error','-y','-filter_complex_threads','3',...args],{windowsHide:true});
const ink='#102544',blue='#93E6F9';
const txt=(x,y,msg,size,fill='white',weight=false)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="Buddy Ink${weight?' Display':''}">${msg}</text>`;
function render(scratch){
  const inputs=[];
  for(const [i,c] of chapters.entries()){
    const sec=i<4?6:4;
    const label=rect(0,0,1920,1080,0,ink)+group(60,28,symbol('family','dark'),.64)+txt(137,73,'DCC-MCP     /     360   REVIEW',28,blue)+
      txt(1690,73,'0'+(i+1)+'   /   06',31,blue)+txt(64,164,c.heading,56,'white',true)+
      txt(64,246,'01    BEFORE',27,'#FFA589',true)+txt(979,246,c.name==='medals'?'03    AFTER':'02    AFTER',27,blue,true)+
      rect(62,278,880,495,4,'#16273A')+rect(978,278,880,495,4,'#16273A')+
      txt(64,867,c.detail,30,'#E0F2F8')+rect(64,924,1792,2,0,'#61778D')+
      Array.from({length:13},(_,n)=>oval(64+n*149.3,925,5,5,blue)+txt(n===12?1800:64+n*149.3,990,String(n*30),23,blue)).join('');
    const bg=join(scratch,'bg.png');
    writeFileSync(bg,png(svg('Review',1920,1080,label),1920,{loadSystemFonts:false,
      fontFiles:['BuddyInk','BuddyInkDisplay'].map(s=>join(base,'font',s+'.ttf'))}));
    const clip=join(scratch,i+'.mp4');
    // Convert both panes and the RGB title plate before overlay so no chapter switches range.
    const format=':out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1';
    const filter=[0,1].map(n=>'['+n+':v]fps=24,scale=880:494:force_original_aspect_ratio=decrease'+format+'[a'+n+']').join(';')+
      ';[2:v]scale=1920:1080'+format+'[bg];[bg][a0]overlay=x=62:y=526-h/2:shortest=1[l];[l][a1]overlay=x=978:y=526-h/2:shortest=1[full];'+
      'color=c=0xFFCE4B:size=18x24:rate=24[c];[full][c]overlay=x=55+1792*t/'+sec+':y=913:shortest=1';
    run('-i',sources[i][0],'-i',sources[i][1],'-loop','1','-framerate','24','-i',bg,
      '-filter_complex',filter,'-frames:v',String(sec*24),'-c:v','libx264','-threads','4','-crf','16',
      '-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-an',clip);
    inputs.push("file '"+i+".mp4'");
  }
  const list=join(scratch,'reel.txt');
  writeFileSync(list,inputs.join('\n'));
  const movie=join(scratch,'comparison.mp4');
  const binding='F04-F10 R2 / 01 vs 03 / 28-32 s | orbits.json SHA-256 '+digest(receipt);
  run('-f','concat','-safe','0','-i',list,'-c','copy','-metadata','comment='+binding,'-movflags','+faststart',movie);
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries',
    'stream=codec_name,width,height,avg_frame_rate,nb_read_frames,duration:format_tags=comment:frame=pts_time,pix_fmt,color_range,color_space',
    '-of','json',movie],{windowsHide:true}));
  assert.equal(probe.format.tags.comment,binding);
  assert.equal(probe.streams.length,1);
  const video=probe.streams[0];
  assert.deepEqual([video.codec_name,video.width,video.height,video.avg_frame_rate,+video.nb_read_frames,+video.duration],
    ['h264',1920,1080,'24/1',768,32]);
  assert.equal(probe.frames.length,768);
  for(const [i,frame] of probe.frames.entries()){
    assert.deepEqual([frame.pix_fmt,frame.color_range,frame.color_space],['yuv420p','tv','bt709'],'Frame '+i);
    assert.ok(Math.abs(Number(frame.pts_time)-i/24)<1e-6,'Frame timestamp '+i);
  }
  // Delivery copies the Studio master. Keep the direct kit output identical.
  const bytes=readFileSync(movie);
  mkdirSync(delivery,{recursive:true});
  for(const path of [master,dest]){
    writeFileSync(path,bytes);
    assert.equal(hash(path),digest(bytes));
  }
  console.log(video,binding,digest(bytes));
}

const scratch=mkdtempSync(join(tmpdir(),'studio-reel-'));
try{render(scratch);}finally{
  for(const name of readdirSync(scratch))unlinkSync(join(scratch,name));
  rmdirSync(scratch);
}
