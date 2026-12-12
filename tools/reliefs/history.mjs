// Reopen P1 without checking it out, touching the index or consulting a remote.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const revision='030216521c4c469b5995483e2d723612f8d93b18';
const directory=fileURLToPath(new URL('./.work/prior/',import.meta.url));
const root=fileURLToPath(new URL('../../',import.meta.url));
const opts={cwd:root,windowsHide:true,maxBuffer:32*1024*1024};
const blob=path=>execFileSync('git',['cat-file','blob',revision+':'+path],opts);
const hash=b=>createHash('sha256').update(b).digest('hex');
const review='studio/merch/review/';
const audit=JSON.parse(blob(review+'after/audit.json'));
const src=['tools/figures.py','tools/turntable.mjs','tools/render_print.py','studio/merch/print/inspection.json','studio/proofs/medals.png',review+'README.md'];
const medals=Object.keys(audit.files).filter(file=>/^F(0[4-9]|10)-/.test(file));
if(medals.length!==7) throw Error('Missing P1 SKU');
for(const file of medals) {
  const role=file.slice(4,-4);
  const path='studio/merch/print/'+file;
  if(hash(blob(path))!==audit.files[file]) throw Error('Invalid P1 inventory for '+file);
  src.push(path,'studio/pets/'+role+'/idle.png');
}
for(const stage of ['before','after']){
  for(const file of ['audit.json','medals.mp4','medals.jpg']) src.push(review+stage+'/'+file);
}
mkdirSync(directory,{recursive:true});
for(const stage of ['before','after']){
  mkdirSync(join(directory,stage),{recursive:true});
  for(const file of ['medals.mp4','medals.jpg']) writeFileSync(join(directory,stage,file),blob(review+stage+'/'+file));
}
const inventory={revision,units:'mm',version:'P1',files:Object.fromEntries(src.map(path=>[path,hash(blob(path))]))};
writeFileSync(join(directory,'archive.json'),JSON.stringify(inventory,null,2)+'\n');
const movie=join(directory,'medals.mp4');
const bytes=blob(review+'after/medals.mp4');
if(hash(bytes)!==audit.video.medals.sha256) throw Error('P1 video differs from original receipt');
writeFileSync(movie,bytes);
const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries','stream=codec_name,width,height,nb_read_frames,avg_frame_rate,duration','-of','json',movie],opts)).streams[0];
if(probe.nb_read_frames!=='96'||probe.avg_frame_rate!=='24/1'||probe.width!==1440||probe.height!==720) throw Error('Unexpected P1 timeline');
for(let i=0;i<12;i++){
  execFileSync('ffmpeg',['-v','error','-y','-i',movie,'-vf','select=eq(n\\,'+(i*8)+')','-frames:v','1',join(directory,String(i*30).padStart(3,'0')+'.png')],opts);
}
console.log(revision,medals.length,'original reliefs verified',probe);
