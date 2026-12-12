// Run after a human or visual agent has compared both contact sheets.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { digest, json, root } from './snapshot.mjs';

const remote='2b47c247af86a706c1b675fe41564946640d0c25';
const medalsOnly=process.argv[2]==='--medals';
const dir=medalsOnly?null:resolve(process.argv[2]);
if(!medalsOnly && execFileSync('git',['-C',dir,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!==remote)throw Error('Select reviewed showcase revision');
const source=medalsOnly?null:join(dir,'docs/showcase/voxy-crane-theatre');
const proofs={showcaseRevision:remote,groups:[]};
for (const [name,assetDir,movie,sources,frames] of [
  ['heroes','production/models','production/review/heroes_REV',['xiao_l.glb','xiao_x.glb'],72],
  ['props','production/models','production/review/pm_REV',['pm_clock.glb','pm_sand_timer.glb','pm_calendar.glb','pm_coin_purse.glb'],72],
  ['cast','native/cast','qa/REV/cast',['chick.glb','classic.glb','fold.glb','crane.glb'],72],
  ['stage','native/cast','qa/REV/stage',['theatre.glb','chick.glb','classic.glb','fold.glb','crane.glb'],72],
  ['figures','merch/print','merch/review/REV/figures',['F01-classic.stl','F02-fold.stl','F03-chick.stl'],96],
  ['medals','merch/print','merch/review/REV/medals',['F04-model.stl','F05-rig.stl','F06-skin.stl','F07-anim.stl','F08-param.stl','F09-lookdev.stl','F10-code.stl'],96],
]){
  if(medalsOnly && name!=='medals')continue;
  const external=assetDir==='native/cast';
  const base=external?source:join(root,'studio');
  const record={name,repository:external?'showcase':'artwork',assetDir,files:{},captures:[]};
  for(const file of sources)record.files[file]=digest(readFileSync(join(base,assetDir,file)));
  for(const stage of ['before','after']){
    const stem=movie.replace('REV',stage);
    const file=join(base,stem+'.mp4');
    const info=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries',
      'stream=width,height,nb_read_frames,duration','-of','json',file])).streams[0];
    if(+info.nb_read_frames!==frames)throw Error(file);
    const sample=execFileSync('ffmpeg',['-v','error','-i',file,'-vf',
      'select=not(mod(n\\,'+(frames/12)+')),scale=320:180','-fps_mode','passthrough',
      '-f','rawvideo','-pix_fmt','rgb24','-'],{maxBuffer:3000000});
    const bytes=320*180*3;
    if(sample.length!==bytes*12)throw Error(file+' missing samples');
    const decoded=Array.from({length:12},(_,i)=>({degree:i*30,frame:i*frames/12,
      sampleSha256:digest(sample.subarray(i*bytes,(i+1)*bytes))}));
    if(new Set(decoded.map(v=>v.sampleSha256)).size<10)throw Error('Repeated views in '+file);
    const sha256=digest(readFileSync(file));
    if(name==='medals'){
      const audit=json('studio/merch/review/'+stage+'/audit.json');
      if(sha256!==audit.video.medals.sha256)throw Error('Unreviewed relief film: '+stage);
      if(stage==='after' && sources.some(key=>record.files[key]!==audit.files[key]))
        throw Error('Rebuild and review the reliefs before refreshing their orbit record');
    }
    record.captures.push({stage,path:stem+'.mp4',sha256,...info,decoded});
  }
  if(name==='figures'){
    const variant='variants/F03-Active.stl';
    const sha=digest(readFileSync(join(base,assetDir,variant)));
    const checks={};
    for(const [id,key] of [['standard','F03-chick.stl'],['active',variant]]){
      const path='merch/review/f03/final/'+id;
      const audit=json('studio/'+path+'/audit.json');
      const video=digest(readFileSync(join(base,path,'orbit.mp4')));
      if(audit.stl_sha256!==(id==='active'?sha:record.files[key]) || audit.mp4_sha256!==video || audit.angles.length!==12)
        throw Error('Unreviewed '+key);
      checks[key]={audit:path+'/audit.json',sha256:video};
    }
    record.files[variant]=sha;
    record.f03=checks;
  }
  proofs.groups.push(record);
}
const index=join(root,'studio/production/review/orbits.json');
if(medalsOnly){
  // Read after decoding. Replace only the medals record, preserving all other groups verbatim.
  const current=readFileSync(index,'utf8');
  const groups=JSON.parse(current).groups.filter(group=>group.name==='medals');
  const block=group=>JSON.stringify(group,null,2).replaceAll('\n','\n    ');
  if(groups.length!==1 || !current.includes(block(groups[0])))throw Error('Unexpected medals record');
  const updated=current.replace(block(groups[0]),block(proofs.groups[0]));
  if(updated!==current)writeFileSync(index,updated);
}else writeFileSync(index,JSON.stringify(proofs,null,2)+'\n');
