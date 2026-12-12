// Keep trial renders outside studio. Review their decoded frames before explicitly installing.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const work=join(root,'tools/reliefs/.work');
const stages=['before','second','after'];
const run=(app,args,output='inherit')=>execFileSync(app,args,{cwd:root,windowsHide:true,stdio:['ignore',output,'inherit']});
const node=(file,...args)=>run(process.execPath,['tools/'+file+'.mjs',...args]);
const figures=(...args)=>run('uv',['run','--offline','--python','3.12','tools/figures.py',...args]);
const digest=b=>createHash('sha256').update(b).digest('hex');
const packed=data=>Buffer.from(JSON.stringify(data,null,2)+'\n');
const read=path=>readFileSync(join(root,path));
const trial=path=>readFileSync(join(work,path));
const review='studio/merch/review/';
const proof=review+'r2/';
const target=stage=>stage==='second'?proof+'second/':review+stage+'/';

function prepare() {
  node('reliefs/history');
  for(const stage of stages) {
    figures('--medals',stage);
    node('turntable',stage,'--medals');
  }
  node('reliefs/compare','after');
  figures('--inspect-medals');
  node('reliefs/boards');
  node('reliefs/plate','--trial');
  console.log('Review .work/compare, the 90/270 degree sources and .work/after/proof.png before installation.');
}

function assemble(){
  const output=new Map();
  const history=JSON.parse(trial('prior/archive.json'));
  assert.equal(history.revision,'030216521c4c469b5995483e2d723612f8d93b18');
  output.set(review+'p1/manifest.json',packed(history));
  // Preserve both original movies and contact sheets; the previous meshes remain in Git.
  for(const stage of ['before','after'])for(const filename of ['medals.jpg','medals.mp4']){
    const path=stage+'/'+filename;
    const bytes=trial('prior/'+path);
    assert.equal(digest(bytes),history.files[review+path]);
    output.set(review+'p1/'+path,bytes);
  }
  const metrics=JSON.parse(trial('measurements.json'));
  const footage=JSON.parse(trial('compare/footprints.json'));
  const ids=['model','rig','skin','anim','param','lookdev','code'];
  const names=ids.map((id,i)=>'F'+String(i+4).padStart(2,'0')+'-'+id+'.stl');
  assert.deepEqual(Object.keys(metrics.files),names);
  for(const [i,name] of names.entries()){
    const sample=metrics.files[name];
    const base='studio/pets/'+ids[i]+'/idle.';
    assert.equal(digest(read(base+'svg')),sample.svg_sha256);
    assert.equal(digest(read(base+'png')),sample.png_sha256);
    assert.ok(sample.after.contour_max_mm<sample.second.contour_max_mm && sample.after.contour_max_mm<.05);
    assert.ok(sample.before.near_minus_return_mm<0 && sample.after.near_minus_return_mm>.75);
    assert.ok(sample.after.cap_nonpositive_faces===0 && sample.after.relief_to_rim_mm>1.5);
    assert.equal(sample.after.eye_openings_at_z4_23_mm.length,2);
  }
  for(const stage of stages) {
    const clip=trial(stage+'/medals.mp4');
    const audit=JSON.parse(trial(stage+'/audit.json'));
    const media=audit.video.medals;
    assert.equal(audit.start,'+Z, +Y up');
    assert.deepEqual([media.start,media.axis,media.pivotMm,media.pixelsPerMm],[audit.start,'+Y',[0,0,2],5.45]);
    assert.equal(digest(clip),media.sha256);
    assert.deepEqual([media.codec,media.frameRate,media.width,media.height,+media.nb_read_frames,+media.duration],
      ['h264','24/1',1440,720,96,4]);
    assert.equal(media.angles.length,12);
    assert.deepEqual(Object.keys(audit.files),names);
    const dest=target(stage);
    output.set(dest+'medals.mp4',clip);
    output.set(dest+'medals.jpg',trial(stage+'/medals.jpg'));
    for(const [i,angle] of media.angles.entries()){
      const number=String(30*i).padStart(3,'0');
      const raw=trial(stage+'/'+number+'.png');
      assert.deepEqual([angle.deg,angle.frame],[30*i,8*i]);
      assert.equal(digest(raw),angle.pngSha256);
      assert.equal(footage[number][stage].pngSha256,angle.pngSha256);
      if(stage==='after')output.set(proof+'frames/'+number+'.png',raw);
    }
    for(const name of names){
      const bytes=trial(stage+'/'+name);
      assert.equal(digest(bytes),audit.files[name]);
      assert.equal(audit.files[name],metrics.files[name][stage].stl_sha256);
      if(stage==='after') output.set('studio/merch/print/'+name,bytes);
    }
    if(stage==='second')output.set(dest+'audit.json',packed(audit));
    else{
      // Only the seven medal entries in these two local, mixed-SKU receipts may change.
      const combined=JSON.parse(read(dest+'audit.json'));
      for(const name of names)combined.files[name]=audit.files[name];
      combined.video.medals=media;
      output.set(dest+'audit.json',packed(combined));
    }
  }
  const inspection='studio/merch/print/inspection.json';
  const rows=JSON.parse(trial('after/inspection.json'));
  assert.deepEqual(rows.map(r=>r.file),names);
  const records=JSON.parse(read(inspection));
  assert.deepEqual(records.slice(3).map(r=>r.file),names);
  const source=read(inspection).toString('utf8');
  const at=source.indexOf('  {\n    "file": "F04-');
  assert.ok(at>0);
  // Keep the literal F01–03 text, including values such as 54.0.
  output.set(inspection,Buffer.concat([Buffer.from(source.slice(0,at)),trial('after/inspection.json').subarray(2)]));
  assert.deepEqual(JSON.parse(output.get(inspection)),[...records.slice(0,3),...rows]);
  output.set('studio/proofs/medals.png',trial('after/proof.png'));
  output.set(proof+'measurements.json',trial('measurements.json'));
  for(const path of ['footprints.json','front.png','edges.png','angles-0.jpg','angles-3.jpg','angles-6.jpg','angles-9.jpg'])
    output.set(proof+path,trial('compare/'+path));

  const scripts=['figures.py','turntable.mjs','render_print.py',...['model.py','assess.py','history.mjs',
    'compare.mjs','boards.mjs','plate.mjs','review.mjs'].map(s=>'reliefs/'+s)].map(s=>'tools/'+s);
  const evidence={version:'R2',sku:names,prior:history.revision,
    orbit:{engine:'CPU triangle rasterization',shot:'orthographic',pixelsPerMm:5.45,axis:'STL +Y',initial:'relief faces camera',
      light:[-.49,-.62,.61],frameCount:96,fps:24,frameStepDegrees:3.75,sampleStepFrames:8},
    node:process.version,ffmpeg:run('ffmpeg',['-version'],'pipe').toString().split(' ')[2],
    sourceSha256:Object.fromEntries(scripts.map(f=>[f,digest(read(f))])),
    resultSha256:Object.fromEntries([...output].filter(([path])=>!path.endsWith('/inspection.json')&&!path.endsWith('/audit.json'))
      .map(([path,data])=>[path,digest(data)]))};
  output.set(proof+'provenance.json',packed(evidence));
  return output;
}

function verifyOrInstall(install){
  const files=assemble();
  const changes=[];
  const old=JSON.parse(trial('prior/archive.json')).files;
  for(const [name,data] of files){
    const path=join(root,name);
    const previous=existsSync(path)?readFileSync(path):null;
    if(previous?.equals(data)) continue;
    if(previous && old[name] && digest(previous)!==old[name] && !existsSync(join(root,proof,'provenance.json')))
      throw Error('Changed outside trial: '+name);
    changes.push(name);
  }
  if(!install && changes.length)throw Error('Unmatched outputs: '+changes.join(', '));
  for(const name of changes){
    const path=join(root,name);
    mkdirSync(dirname(path),{recursive:true});
    writeFileSync(path,files.get(name));
  }
  for(const [name,bytes] of files)assert.ok(read(name).equals(bytes),name);
  console.log('R2: '+files.size+' verified outputs, '+changes.length+' written.');
}
switch(process.argv[2]){
  case '--prepare': prepare(); break;
  case '--install': verifyOrInstall(true); break;
  case '--verify': verifyOrInstall(false); break;
  default: throw Error('Expected --prepare, --verify or --install');
}
