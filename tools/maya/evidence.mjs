// Build only from completed films. All paths written to the ledgers are relative.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const project = fileURLToPath(new URL('../../studio/production/maya/', import.meta.url));
const [mode, input, baseline, replay] = process.argv.slice(2);
const build = mode === '--build';
if (!(mode === '--verify' || (build && input && baseline && replay))) {
  throw Error('Use --verify or --build <captures> <previous-review> <camera-replay>');
}
const out = join(project, 'review');
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const sum = file => hash(readFileSync(file));
const save = (path, record) => writeFileSync(path, JSON.stringify(record, null, 2)+'\n');
const run = (cmd, ...args) => execFileSync(cmd, args, {windowsHide: true, maxBuffer: 64*1024*1024});
const verification = json(join(project,'verification.json'));
const files = {};
const retained = ['DccBuddy_performance.mb','DccBuddy_rig.mb','XiaoC_rig.mb','XiaoL_rig.mb','XiaoX_rig.mb'];
const all = ['DccBuddy','XiaoL','XiaoX','XiaoC'].flatMap(id =>
  ['model','rig','performance'].map(kind=>id+'_'+kind+'.mb')).sort();
const present = readdirSync(join(project,'scenes')).sort();
assert.deepEqual(Object.keys(verification).sort(),all);
// Kit 09 also contains the seven other verified files. Reject partial supersets.
assert.deepEqual(present,present.length===5?retained:all);
for (const name of present) {
  const actual = sum(join(project,'scenes', name));
  assert.equal(actual, verification[name].sha256, name);
  if(retained.includes(name))files[name] = actual;
}
assert.equal(Object.keys(files).length,5);
assert.equal(Object.keys(verification).length,12);
const takes = ['figures', 'props', 'ensemble', 'cycles'];
const four = ['trio-r2','props-r2','ensemble-r2','clay-c-r4'];
const singles = ['turn02','single-fit1','regular-r2','active-r2'];
const bodyIds = ['regular-before','active-before','regular-after','active-after'];

function decode(video, entry, dir, frames, fps, square, legacy720=false) {
  assert.equal(sum(video),entry.sha256,video);
  const probe = JSON.parse(run('ffprobe','-v','error','-count_frames','-show_entries',
    'stream=codec_name,width,height,nb_read_frames,duration,avg_frame_rate','-of','json',video)).streams;
  assert.equal(probe.length,1);
  const {avg_frame_rate, ...stream} = probe[0];
  assert.deepEqual(stream,entry.probe,video);
  assert.deepEqual([stream.codec_name,stream.width,stream.height,+stream.nb_read_frames,+stream.duration,
    avg_frame_rate,entry.fps,entry.samples.length], ['h264',square?1080:legacy720?1280:1920,legacy720?720:1080,frames,frames/fps,fps+'/1',fps,12]);
  const stride = frames/12;
  const pack = run('ffmpeg','-v','error','-xerror','-nostdin','-i',video,'-vf',
    'select=not(mod(n\\,'+stride+'))','-fps_mode','passthrough','-f','image2pipe','-c:v','png','-');
  let offset = 0;
  const pngs = entry.samples.map(({frame,degree,sha256},i)=>{
    const start=offset;
    assert.equal(pack.readUInt32BE(offset),0x89504e47);
    offset+=8;
    while(offset<pack.length) {
      const tag=pack.toString('ascii',offset+4,offset+8);
      offset+=pack.readUInt32BE(offset)+12;
      if(tag==='IEND') break;
    }
    const png=pack.subarray(start,offset);
    assert.deepEqual([frame,degree,sha256],[i*stride,i*30,hash(png)],video+' '+degree);
    if(dir)assert.equal(sum(join(dir,'view-'+String(i).padStart(2,'0')+'.png')),sha256);
    return png;
  });
  assert.equal(offset,pack.length);
  assert.equal(new Set(pngs.map(hash)).size,12);
  console.log('Verified',entry.video,frames,fps,'fps',entry.sha256.slice(0,12));
  return pngs;
}

async function sheet(images, file, square) {
  const [width,height,cols] = square?[476,476,4]:[624,351,3];
  const tiles=[];
  for(const [i,image] of images.entries()){
    const left=10+(width+10)*(i%cols),top=10+Math.floor(i/cols)*(height+10);
    tiles.push({input:await sharp(image).resize(width,height).png().toBuffer(), left,top});
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="79" height="32"><rect width="79" height="32" rx="5" fill="#102544"/><text fill="white" x="39" y="23" text-anchor="middle" font-family="Consolas" font-size="20">'+i*30+'°</text></svg>';
    tiles.push({input:Buffer.from(svg),left:left+6,top:top+6});
  }
  await sharp({create:{width:(width+10)*cols+10,height:(height+10)*(12/cols)+10,channels:3,background:'#F0F5FA'}})
    .composite(tiles).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(file);
}

function audit(dir, entry, take, source, expectedFit, old=false) {
  const square=take==='single', cycles=take==='cycles';
  assert.equal(entry.sourceSha256,source,entry.video);
  assert.equal(entry.take,square?'figures':cycles?'studio':take);
  assert.equal(entry.engine,cycles?'Blender Cycles':'Maya Hardware 2.0');
  assert.equal(entry.pose,'frame 1');
  assert.equal(entry.camera,'orthographic');
  if(expectedFit!==undefined)assert.equal(entry.bodyFit,expectedFit);
  if(square)assert.deepEqual(entry.cast,['XiaoC']);
  if(!cycles)assert.equal(entry.normalizedParts,take==='props');
  const frames=cycles?120:square&&!old?360:180;
  decode(join(dir,entry.video),entry,null,frames,square&&!old?60:30,square,old&&cycles&&entry.stage==='before');
  assert.equal(sum(join(dir,entry.proof)),entry.proofSha256);
  if(!old && !cycles)assert.equal(entry.widthCm,square?265:take==='figures'?495:510);
}

async function promote(from, dir, id, take, source, digest, fit, previous=false) {
  const raw=json(join(from,'review.json'));
  const square=take==='single', cycles=take==='cycles';
  assert.equal(raw.source,source);
  assert.equal(raw.sourceSha256,digest);
  if(!cycles)assert.equal(raw.bodyFit,fit);
  const {engine, version, pose, camera, units, fps, probe, sha256, sourceSha256, samples} = raw;
  const entry={take:raw.take,engine,version,source,sourceSha256,pose,camera,units,fps,probe,sha256,samples,
    bodyFit:fit,stage:id.endsWith('before')?'before':'after',video:id+'.mp4',proof:id+'.jpg'};
  if(cycles){
    Object.assign(entry,{lighting:'Cyclorama, four softboxes, AgX',widthMetres:previous?5.2:5.4,elevation:previous?9:10.4,
      comparison:previous?'Previous camera replayed on current performance':'Current camera on current performance'});
    if(previous){
      const meta=json(join(from,'camera.json'));
      assert.equal(meta.sourceSha256,digest);
      assert.equal(meta.stageSha256,sum(fileURLToPath(new URL('../promo/stage.py',import.meta.url))));
      entry.replay=meta;
    }
  }else{
    Object.assign(entry,{cast:raw.cast,normalizedParts:raw.normalizedParts,lighting:raw.lighting,background:raw.background,
      widthCm:square?265:take==='figures'?495:510,elevation:take==='props'?7:take==='ensemble'?12:3});
  }
  const frames=cycles?120:square&&!previous?360:180;
  const images=decode(join(from,'turn.mp4'),entry,from,frames,square&&!previous?60:30,square);
  mkdirSync(dir,{recursive:true});
  copyFileSync(join(from,'turn.mp4'),join(dir,entry.video));
  await sheet(images,join(dir,entry.proof),square);
  entry.proofSha256=sum(join(dir,entry.proof));
  return entry;
}

const body=join(out,'body'), history=join(out,'history');
if(build){
  const previous=json(join(baseline,'orbits.json'));
  const historical=previous.version===2?json(join(baseline,'history','orbits.json')):previous;
  const main={version:2,files,groups:[]};
  const archive={version:1,files:historical.files,groups:[]};
  mkdirSync(history,{recursive:true});
  // Keep the original Maya baselines in place. Never reassign an earlier
  // render to a replacement binary, even when only the camera has changed.
  for(const [i,take] of takes.entries()){
    const old=previous.version===2
      ? [...previous.groups.find(g=>g.take===take).captures.filter(c=>c.stage==='before'&&take!=='cycles'),
         ...historical.groups.find(g=>g.take===take).captures]
      : previous.groups.find(g=>g.take===take).captures;
    const captures=[],kept=[];
    for(const c of old){
      const retain=take!=='cycles' && c.stage==='before';
      const expected=retain?c.sourceSha256:historical.files[c.source];
      const prior=previous.version===2&&!retain?join(baseline,'history'):baseline;
      audit(prior,c,take,expected,undefined,true);
      for(const file of [c.video,c.proof])copyFileSync(join(prior,file),join(retain?out:history,file));
      (retain?captures:kept).push(c);
    }
    archive.groups.push({take,captures:kept});
    const src=take==='cycles'?'DccBuddy_performance.mb':'DccBuddy_rig.mb';
    if(take==='cycles')captures.push(await promote(replay,out,'cycles-before',take,src,files[src],0,true));
    captures.push(await promote(join(input,four[i]),out,take+'-after',take,src,files[src],0));
    main.groups.push({take,captures});
  }
  const one='XiaoC_rig.mb';
  const oldBody=previous.version===2?json(join(baseline,'body','orbits.json')):null;
  const older=oldBody?oldBody.formerRigSha256:sum(join(input,'one01','C',one));
  const shots=[];
  mkdirSync(body,{recursive:true});
  for(const [i,name] of singles.entries()){
    if(i<2 && oldBody){
      const c=oldBody.captures[i];
      audit(join(baseline,'body'),c,'single',older,i,true);
      for(const f of [c.video,c.proof])copyFileSync(join(baseline,'body',f),join(body,f));
      shots.push(c);
      continue;
    }
    shots.push(await promote(join(input,name),body,bodyIds[i],'single',one,i<2?older:files[one],i%2,i<2));
  }
  for(const [src,dst] of [['body-fit.json','measurements.json'],['contacts.json','contacts.json']]){
    copyFileSync(join(dirname(replay),src),join(body,dst));
  }
  save(join(body,'orbits.json'),{version:1,formerRigSha256:older,currentRigSha256:files[one],captures:shots});
  save(join(history,'orbits.json'),archive);
  save(join(out,'orbits.json'),main);
}else{
  const main=json(join(out,'orbits.json'));
  assert.deepEqual(main.files,files);
  assert.deepEqual(main.groups.map(g=>g.take),takes);
  for(const {take,captures} of main.groups){
    assert.deepEqual(captures.map(c=>c.stage),['before','after']);
    assert.notEqual(captures[0].sha256,captures[1].sha256);
    for(const c of captures){
      const old=take!=='cycles' && c.stage==='before';
      if(!old)assert.equal(c.source,take==='cycles'?'DccBuddy_performance.mb':'DccBuddy_rig.mb');
      audit(out,c,take,old?c.sourceSha256:files[c.source],old?undefined:0,old);
    }
  }
  const cycle=main.groups.at(-1).captures;
  assert.deepEqual(cycle.map(c=>[c.widthMetres,c.elevation]),[[5.2,9],[5.4,10.4]]);
  assert.equal(cycle[0].replay.sourceSha256,files['DccBuddy_performance.mb']);
  const archive=json(join(history,'orbits.json'));
  assert.deepEqual(archive.groups.map(g=>[g.take,g.captures.length]),
    [['figures',1],['props',1],['ensemble',1],['cycles',3]]);
  for(const {take,captures} of archive.groups)for(const c of captures)
    audit(history,c,take,archive.files[c.source],undefined,true);
  const special=json(join(body,'orbits.json'));
  assert.equal(special.currentRigSha256,files['XiaoC_rig.mb']);
  assert.notEqual(special.formerRigSha256,special.currentRigSha256);
  assert.deepEqual(special.captures.map(c=>c.video),bodyIds.map(id=>id+'.mp4'));
  special.captures.forEach((c,i)=>audit(body,c,'single',
    i<2?special.formerRigSha256:special.currentRigSha256,i%2,i<2));
  const contacts=json(join(body,'contacts.json'));
  assert.equal(contacts.sourceSha256,files['DccBuddy_performance.mb']);
  assert.equal(contacts.samples.length,144);
  contacts.samples.forEach((s,i)=>{
    assert.equal(s.frame,i+1);
    assert.ok(s.grip>0 && s.leftAnkle>0 && s.rightAnkle>0 && s.recorderVisible);
    assert.equal(s.head+s.otherHand+s.torso,0);
  });
  assert.deepEqual(contacts.earInterfaces.R,contacts.earInterfaces.L);
  assert.ok(Object.values(contacts.earInterfaces.R).every(count=>count>0));
  const fit=json(join(body,'measurements.json'));
  for(const name of ['XiaoC_rig.mb','XiaoC_performance.mb','DccBuddy_rig.mb','DccBuddy_performance.mb']){
    const receipt=fit[name];
    assert.equal(receipt.sha256,verification[name].sha256);
    assert.deepEqual(receipt.samples.map(s=>s.bodyFit),[0,.25,.5,.75,1,0]);
    for(const s of receipt.samples){
      const size=receipt.samples[0].bandSizeCm;
      assert.ok(Math.abs(s.bandSizeCm[0]/size[0]-1+.15*s.bodyFit)<.00002);
      assert.ok(Math.abs(s.bandSizeCm[2]/size[2]-1+.10*s.bodyFit)<.00002);
      for(const [part,travel] of Object.entries(s.maxDisplacementCm))
        if(part!=='Tunic'||s.bodyFit===0)assert.ok(travel<.0001);
    }
    assert.ok(receipt.ears.mirrorMaxCm<.001);
    assert.equal(receipt.node,'XiaoC_Master_CTRL.bodyFit');
    assert.deepEqual(receipt.bandYcm,[49,70]);
    assert.ok(receipt.bandVertices > 100);
    for(const side of ['L','R']){
      const ear=receipt.ears[side];
      assert.ok(ear.openingXYZ[2]>.70 && ear.openingXYZ[0]*(side==='R'?1:-1)>.65);
      assert.ok(ear.capToRailEndCm<.001 && Math.min(...ear.rimCenterInsetCm)>0);
    }
    if(name.endsWith('_performance.mb')){
      assert.equal(receipt.performance.length,11);
      assert.ok(receipt.performance.every(s=>s.nonTunicMaxCm<.0001 && s.tunicMaxCm>1));
    }
  }
}
