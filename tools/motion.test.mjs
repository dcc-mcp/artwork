import assert from 'node:assert/strict';
import {test} from 'node:test';
import {join} from 'node:path';
import {readdirSync} from 'node:fs';
import {root,read,json,digest} from './snapshot.mjs';

const dir='studio/portraits/';
const people=['classic','fold','chick'];
const staticStates=['idle','thinking','searching','executing','waiting','success','failed','speaking','blink'];
test('portrait sheets retain shoulder framing and nine named expressions',()=>{
  const sources=json(dir+'prompts.json');
  for(const entry of sources.assets){
    read(dir+entry.output);
    for(const file of entry.inputs)read(dir+file);
    assert.ok(entry.prompt.length>120);
  }
  for(const person of people){
    const portrait=json(dir+person+'.json');
    assert.deepEqual(Object.keys(portrait.poses),staticStates);
    assert.equal(portrait.sha256,digest(read(dir+portrait.source)));
    for(const [state,pose] of Object.entries(portrait.poses)){
      assert.equal(pose.image,person+(state==='idle'?'':'-'+state));
      const p=read(dir+pose.image+'.png');
      assert.equal(p.readUInt32BE(16),256);
      assert.equal(p.readUInt32BE(20),256);
      assert.equal(p[25],6);
      assert.equal(read(dir+pose.image+'.webp').toString('ascii',8,12),'WEBP');
    }
  }
});
test('ten real 60 Hz actions per person, deterministic one-shots and explicit dispatch',()=>{
  const data=json(dir+'motion/manifest.json');
  assert.equal(data.product,'DCC Buddy');
  assert.equal(data.parent,json('studio/system.json').version);
  assert.equal(data.durationMs,2000);
  assert.equal(data.fps,60);
  assert.equal(data.cell,128);
  assert.equal(data.layout,'row-major');
  assert.equal(data.columns*data.rows,120);
  assert.equal(data.frames,data.fps*data.durationMs/1000);
  assert.deepEqual(data.oneShot,['success','failed']);
  assert.deepEqual(data.dispatch,['mcp','cua']);
  assert.deepEqual(Object.keys(data.actors),people);
  const expected=[...staticStates.slice(0,-1),'mcp','cua'].sort();
  const hashes=new Set();
  for(const id of people){
    const states=data.actors[id];
    assert.deepEqual(Object.keys(states).sort(),expected);
    for(const [name,entry] of Object.entries(states)){
      const webp=read(dir+'motion/'+id+'/'+name+'.webp');
      assert.equal(webp.toString('ascii',8,16),'WEBPVP8X');
      assert.ok(webp[20]&16,'Alpha');
      assert.equal(webp.readUIntLE(24,3)+1,data.cell*data.columns);
      assert.equal(webp.readUIntLE(27,3)+1,data.cell*data.rows);
      assert.equal(webp.length,entry.bytes);
      assert.equal(digest(webp),entry.sha256);
      hashes.add(entry.sha256);
      assert.equal(entry.unique,120);
      if(!data.oneShot.includes(name))assert.ok(entry.seamDelta<=Math.max(2,1.8*entry.p95Delta));
    }
  }
  assert.equal(hashes.size,30);
  const preview=json(dir+'motion.json');
  assert.equal(preview.fps,60);
  assert.equal(preview.framesPerState,120);
  assert.equal(preview.states.length,10);
  assert.equal(preview.seconds,20);
  assert.equal(read(dir+'states.mp4').toString('ascii',4,8),'ftyp');
});
test('all included Maya documents have source receipts and full, decoded orbit samples',()=>{
  const folder='studio/production/maya/';
  const ledger=json(folder+'review/orbits.json');
  const records=json(folder+'verification.json');
  const names=readdirSync(join(root,folder,'scenes')).sort();
  assert.deepEqual(names,Object.keys(ledger.files).sort());
  assert.equal(names.length,5);
  assert.equal(Object.keys(records).length,12);
  for(const name of names){
    const record=records[name];
    assert.equal(record.sha256,ledger.files[name]);
    assert.equal(digest(read(folder+'scenes/'+name)),record.sha256);
    const cast=Object.values(record.actors);
    assert.equal(cast.length,name.startsWith('DccBuddy')?3:1);
    for(const subject of cast){
      assert.equal(subject.parts,21);
      assert.equal(subject.joints,29);
      assert.equal(subject.controllers,35);
      assert.equal(subject.skinClusters,21);
      assert.equal(subject.faceTargets,19);
      assert.ok(subject.weightedEntries>0);
    }
  }
  assert.deepEqual(ledger.groups.map(t=>t.take),['figures','props','ensemble','cycles']);
  for(const {take,captures} of ledger.groups){
    assert.equal(captures[0].stage,'before');
    assert.equal(captures.at(-1).stage,'after');
    assert.notEqual(captures[0].sha256,captures.at(-1).sha256);
    for(const c of captures){
      assert.equal(c.probe.codec_name,'h264');
      assert.equal(c.samples.length,12);
      assert.equal(Number(c.probe.nb_read_frames),take==='cycles'?120:180);
      if(c.stage!=='before'||take==='cycles')assert.equal(c.sourceSha256,ledger.files[c.source]);
      assert.equal(digest(read(folder+'review/'+c.video)),c.sha256);
      assert.equal(digest(read(folder+'review/'+c.proof)),c.proofSha256);
      c.samples.forEach(({frame,degree,sha256},i)=>{
        assert.equal(frame,i*Number(c.probe.nb_read_frames)/12);
        assert.equal(degree,30*i);
        assert.match(sha256,/^[a-f0-9]{64}$/);
      });
    }
  }
  const capture=json(folder+'lessons/window.json');
  assert.equal(capture.provider,'dcc-cua');
  assert.equal(capture.events.length,13);
  const last=capture.events.at(-1);
  assert.equal(last.mesh,63);
  assert.equal(last.skin,63);
  assert.equal(last.controls,105);
  assert.equal(last.end,capture.durationMs);
  for(const [index,e] of capture.events.entries()){
    assert.ok(e.shots>=4);
    assert.equal(e.start,index?capture.events[index-1].end:0);
    assert.ok(e.end>e.start);
  }
});
