// Decode the finished Cycles orbit, keeping a receipt for every review angle.
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {writeFileSync,readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const dir=resolve(process.argv[2]);
const video=join(dir,'turn.mp4');
const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const run=(...args)=>execFileSync('ffmpeg',['-v','error','-nostdin',...args]);
if (existsSync(video)) throw Error('Choose a new review directory');
run('-framerate','30','-i',join(dir,'orbit','%03d.png'),'-vf','scale=out_color_matrix=bt709',
    '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-c:v','libx264','-preset','fast',
    '-crf','14','-an','-pix_fmt','yuv420p','-movflags','+faststart',video);
const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-count_frames','-show_entries',
  'stream=codec_name,nb_read_frames,duration,width,height',video])).streams[0];
if (Number(probe.nb_read_frames)!==120 || Number(probe.duration)!==4) throw Error(JSON.stringify(probe));
const samples=[];
for(let i=0;i<12;i++){
  const file=join(dir,'view-'+('0'+i).slice(-2)+'.png');
  run('-i',video,'-vf','select=eq(n\\,'+(i*10)+')','-frames:v','1',file);
  samples.push({frame:i*10,degree:i*30,sha256:sha(file)});
}
if(new Set(samples.map(x=>x.sha256)).size!==12) throw Error('Duplicate samples');
const {source,sha256:sourceSha256}=JSON.parse(readFileSync(join(dir,'..','motion','scene.json')));
writeFileSync(join(dir,'review.json'),JSON.stringify({source,sourceSha256,engine:'Blender Cycles',
  take:'studio',pose:'frame 1',fps:30,camera:'orthographic',units:'m',probe,sha256:sha(video),samples},null,2)+'\n');
console.log('Verified',probe.width,probe.height,probe.nb_read_frames,'frames',samples.length,'angles');
