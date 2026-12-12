/** Conform, mix and check the one-minute product film. FFmpeg 8. */
import {join,resolve} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,copyFileSync,existsSync} from 'node:fs';
import {captions} from './story.mjs';

const [picture,dest,language,option,reference,...extra]=process.argv.slice(2);
if(!picture||!dest||!['zh','en'].includes(language)||extra.length||
   (option!==undefined && (option!=='--approved-film'||!reference))){
  throw new Error('master.mjs <picture-directory> <film-root> zh|en [--approved-film <directory>]');
}
const root=resolve(dest);
const source=join(resolve(picture),'picture.mp4');
const audio=join(root,'audio');
const tag=language==='zh'?'zh-CN':'en';
const prefix='DCC-Buddy-60s-'+tag;
const out=join(root,prefix+'.mp4');
const music=join(audio,'DCC-Buddy-60s.wav'),foley=join(audio,'DCC-Buddy-Foley-60s.wav');
const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
function probe(name){
  return JSON.parse(execFileSync('ffprobe',['-loglevel','error','-count_frames','-of','json','-show_entries',
  'format=duration,size:stream=codec_type,codec_name,width,height,nb_read_frames,avg_frame_rate,duration,start_time,sample_rate,channels,pix_fmt,color_space',name]));
}
function inspectVideo(name){
  const info=probe(name);
  const v=info.streams.find(s=>s.codec_type==='video');
  if(v.width!==1920||v.height!==1080||v.avg_frame_rate!=='60/1'||Number(v.nb_read_frames)!==3600||
     Number(v.duration)!==60||Number(v.start_time)!==0||Number(info.format.duration)!==60)throw Error(JSON.stringify(info));
  return info
}
if(!existsSync(root))throw new Error('Missing soundtrack directory');
if(existsSync(out))throw new Error('Choose a fresh output');
inspectVideo(source);
const srt=join(resolve(picture),language+'.srt');
if(captions.at(0)[0]!==0||captions.at(-1)[1]!==60||!captions.every((x,i)=>x[0]<x[1]&&(!i||captions[i-1][1]===x[0])))throw Error('Caption gap');
const title=language==='zh'?'DCC Buddy · 开始你的第一幕':'DCC Buddy · Direct your first scene';
// R4 reuses the approved, already limited AAC stream without decoding it for the mux.
function soundtrack(){
  if(reference){
    const base=join(resolve(reference),prefix);
    const meta=JSON.parse(readFileSync(base+'.json','utf8'));
    if(meta.language!==tag||digest(base+'.mp4')!==meta.sha256||
       digest(base+'.srt')!==meta.subtitlesSha256||digest(srt)!==meta.subtitlesSha256){
      throw Error('Approved picture or captions do not match the reference receipt');
    }
    const {scoreSha256,fxSha256}=meta.audio;
    return {args:['-i',base+'.mp4','-map','0:v:0','-map','1:a:0','-c:a','copy'],
      receipt:{scoreSha256,fxSha256,sourceFilmSha256:meta.sha256}};
  }
  const qa=JSON.parse(readFileSync(join(audio,'QA.json')));
  const scoreSha256=digest(music),fxSha256=digest(foley);
  if(qa.files['DCC-Buddy-60s.wav'].sha256!==scoreSha256||
     qa.files['DCC-Buddy-Foley-60s.wav'].sha256!==fxSha256)throw Error('Source audio drift');
  return {args:['-i',music,'-i',foley,
    '-filter_complex','[1:a]volume=0.94[score];[2:a]volume=0.51[fx];[score][fx]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.79:level=0:latency=1,apad=whole_len=2880000,atrim=end_sample=2880000,asetpts=N/SR/TB[mix]',
    '-map','0:v:0','-map','[mix]','-c:a','aac','-b:a','256k','-ar','48000','-ac','2'],
    receipt:{scoreSha256,fxSha256}};
}
const sound=soundtrack();
execFileSync('ffmpeg',['-loglevel','error','-nostdin','-i',source,...sound.args,'-map_metadata','-1','-c:v','copy',
  '-metadata','title='+title,'-metadata','artist=DCC Buddy','-metadata','album=DCC-MCP',
  '-metadata','comment=Score and sound design: Keyframe Flight','-movflags','+faststart','-t','60.000',out]);
copyFileSync(srt,join(root,prefix+'.srt'));
const info=inspectVideo(out);
const track=info.streams.find(s=>s.codec_type==='audio');
if(track.codec_name!=='aac'||track.channels!==2||track.sample_rate!=='48000'||Math.abs(Number(track.duration)-60)>.0001)throw Error(JSON.stringify(track));
if(reference){
  const audioHash=file=>execFileSync('ffmpeg',['-v','error','-nostdin','-i',file,'-map','0:a:0',
    '-c:a','copy','-f','hash','-hash','sha256','-'],{encoding:'utf8'}).trim().split('=')[1];
  const expected=audioHash(join(resolve(reference),prefix+'.mp4'));
  if(!expected||audioHash(out)!==expected)throw Error('AAC packet hash mismatch');
  sound.receipt.aacSha256=expected;
}
// FFmpeg writes measurement data to stderr.
const volume=spawnSync('ffmpeg',['-hide_banner','-nostats','-nostdin','-i',out,'-vn','-af',
  'loudnorm=I=-14:TP=-1.2:LRA=9:print_format=json','-f','null','-'],{encoding:'utf8',windowsHide:true});
if(volume.status!==0)throw Error(volume.stderr.slice(-250));
const scan=JSON.parse(volume.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/s)[0]);
if(+scan.input_tp>-.8||+scan.input_i<-16||+scan.input_i>-12)throw Error('Check audio levels '+JSON.stringify(scan));
const result={title,language:tag,sha256:digest(out),subtitlesSha256:digest(srt),captions:captions.length,...info,
   masterSha256:digest(source),audio:{...sound.receipt,
     integratedLUFS:Number(scan.input_i),rangeLU:Number(scan.input_lra),truePeakDBTP:Number(scan.input_tp)}};
writeFileSync(join(root,prefix+'.json'),JSON.stringify(result,null,2)+'\n');
const stamp=language==='zh'?'4.90':'7.33';
execFileSync('ffmpeg',['-v','error','-nostdin','-ss',stamp,'-i',out,'-frames:v','1','-q:v','2',join(root,prefix+'.jpg')]);
console.log(prefix,info.format,result.audio);
