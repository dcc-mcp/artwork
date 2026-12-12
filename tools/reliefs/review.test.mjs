import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { read, json, digest } from '../snapshot.mjs';

const review='studio/merch/review/';
const r2=review+'r2/';
const manifest=json(r2+'provenance.json');
const measurements=json(r2+'measurements.json').files;
const sample=json(r2+'footprints.json');
const stages={before:review+'before/',second:r2+'second/',after:review+'after/'};
const roles=['model','rig','skin','anim','param','lookdev','code'];

test('P1 history and R2 receipts identify the exact sources and output files',()=>{
  const p1=json(review+'p1/manifest.json');
  assert.equal(p1.revision,'030216521c4c469b5995483e2d723612f8d93b18');
  assert.equal(manifest.prior,p1.revision);
  for(const name of ['before','after'])for(const suffix of ['jpg','mp4']){
    const key=name+'/medals.'+suffix;
    assert.equal(digest(read(review+'p1/'+key)),p1.files[review+key]);
  }
  for(const [path,expected] of Object.entries({...manifest.sourceSha256,...manifest.resultSha256}))
    assert.equal(digest(read(path)),expected,path);
  for(const [i,role] of roles.entries()){
    const name='F'+String(i+4).padStart(2,'0')+'-'+role+'.stl';
    assert.equal(name,manifest.sku[i]);
    assert.notEqual(p1.files['studio/merch/print/'+name],measurements[name].after.stl_sha256);
    for(const ext of ['svg','png'])assert.equal(digest(read('studio/pets/'+role+'/idle.'+ext)),measurements[name][ext+'_sha256']);
  }
});

test('binary F04–10 files have paired edges, upward relief, planar seats and matching volumes',()=>{
  const inspection=json('studio/merch/print/inspection.json');
  for(const name of manifest.sku){
    const bytes=read('studio/merch/print/'+name), report=measurements[name];
    const entry=inspection.find(row=>row.file===name);
    assert.equal(bytes.length,84+50*entry.triangles);
    assert.equal(bytes.readUInt32LE(80),entry.triangles);
    const vertices=new Map(),edges=new Map();
    let volume=0,top=0,bottom=Infinity,seat=0,extent=0;
    for(let i=0;i<entry.triangles;i++){
      const ids=[],p=[];
      for(let k=0;k<3;k++){
        const offset=96+i*50+k*12;
        const x=bytes.readFloatLE(offset),y=bytes.readFloatLE(offset+4),z=bytes.readFloatLE(offset+8);
        const key=[x,y,z].join(',');
        if(!vertices.has(key))vertices.set(key,vertices.size);
        ids.push(vertices.get(key)); p.push([x,y,z]);
        const radius=Math.hypot(x,y);
        if(z===0)seat=Math.max(seat,radius);
        extent=Math.max(extent,radius);
        top=Math.max(z,top);bottom=Math.min(z,bottom);
      }
      const [[ax,ay,az],[bx,by,bz],[cx,cy,cz]]=p;
      volume+=(ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx))/6;
      for(let k=0;k<3;k++){
        const a=ids[k],b=ids[(k+1)%3],key=Math.min(a,b)*100000+Math.max(a,b);
        assert.notEqual(a,b);
        const pair=edges.get(key)??[0,0];
        pair[0]++;pair[1]+=a<b?1:-1;edges.set(key,pair);
      }
    }
    assert.ok([...edges.values()].every(([n,d])=>n===2&&d===0),name);
    assert.equal(vertices.size-edges.size+entry.triangles,2);
    assert.ok(Math.abs(extent-29)<.00001&&Math.abs(seat-28.55)<.00001);
    assert.equal(bottom,0);assert.ok(Math.abs(top-4.74)<.001);
    assert.ok(Math.abs(volume/1000-report.after.volume_cm3)<.00001);
    assert.equal(+(volume/1000).toFixed(2),entry.volume_cm3);
    assert.ok(report.after.contour_max_mm<.05&&report.after.contour_max_mm<report.second.contour_max_mm);
    assert.equal(report.after.cap_nonpositive_faces,0);
    assert.equal(report.after.eye_openings_at_z4_23_mm.length,2);
    assert.equal(report.after.horizontal_sections.count,95);
    assert.equal(report.after.horizontal_sections.detached_components,0);
    assert.ok(report.after.relief_to_rim_mm>1.5&&report.after.eye_delta_mm.every(x=>x<-.96));
  }
});

test('three R2 films are complete and linked to their own 7 meshes and 12 decoded views',async()=>{
  const opts={windowsHide:true,maxBuffer:48*1024*1024};
  const films=new Set();
  for(const [stage,base] of Object.entries(stages)){
    const audit=json(base+'audit.json'), media=audit.video.medals;
    const movie=new URL('../../'+base+'medals.mp4',import.meta.url);
    const filename=fileURLToPath(movie);
    const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries',
      'stream=codec_name,width,height,avg_frame_rate,nb_read_frames,duration','-of','json',filename],opts)).streams[0];
    assert.deepEqual([probe.codec_name,probe.width,probe.height,probe.avg_frame_rate,+probe.nb_read_frames,+probe.duration],['h264',1440,720,'24/1',96,4]);
    assert.equal(digest(read(base+'medals.mp4')),media.sha256);
    assert.deepEqual([media.start,media.axis,media.pivotMm,media.pixelsPerMm],['+Z, +Y up','+Y',[0,0,2],5.45]);
    if(stage==='second')assert.equal(audit.start,media.start);
    films.add(media.sha256);
    assert.equal(media.angles.length,12);
    for(const name of manifest.sku)assert.equal(audit.files[name],measurements[name][stage].stl_sha256);
    const raw=execFileSync('ffmpeg',['-v','error','-i',filename,'-vf','select=not(mod(n\\,8))',
      '-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','-'],opts);
    const bytes=1440*720*3;
    assert.equal(raw.length,bytes*12);
    for(let j=0;j<12;j++){
      const key=String(j*30).padStart(3,'0'),view=sample[key][stage],angle=media.angles[j];
      assert.deepEqual([angle.deg,angle.frame,angle.pngSha256],[j*30,j*8,view.pngSha256]);
      const frame=raw.subarray(j*bytes,(j+1)*bytes);
      assert.equal(digest(frame),view.rgb24Sha256,stage+' '+key+' decoded pixels');
      assert.equal(view.cells.length,7);
      for(const [k,cell] of view.cells.entries()){
        const width=measurements[manifest.sku[k]][stage].projected_width_mm_0_to_330[j]*5.45;
        assert.ok(Math.abs(cell.width-width)<3.5,key+' '+stage+' '+k);
      }
      if(stage!=='after')continue;
      const png=read(r2+'frames/'+key+'.png');
      assert.equal(digest(png),angle.pngSha256);
      const data=await sharp(png).removeAlpha().raw().toBuffer();
      assert.ok(data.equals(frame),key+' is not a decoded movie frame');
    }
  }
  assert.equal(films.size,3);
});

test('medals orbit index uses R2 exports and the two independently decoded sample sets',()=>{
  const group=json('studio/production/review/orbits.json').groups.find(g=>g.name==='medals');
  assert.deepEqual(group.files,Object.fromEntries(manifest.sku.map(name=>[name,measurements[name].after.stl_sha256])));
  assert.deepEqual(group.captures.map(c=>c.stage),['before','after']);
  for(const clip of group.captures){
    const movie='studio/'+clip.path;
    assert.equal(movie,stages[clip.stage]+'medals.mp4');
    assert.equal(digest(read(movie)),clip.sha256);
    const filename=fileURLToPath(new URL('../../'+movie,import.meta.url));
    const bytes=320*180*3;
    const raw=execFileSync('ffmpeg',['-v','error','-i',filename,'-vf','select=not(mod(n\\,8)),scale=320:180',
      '-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','-'],{windowsHide:true,maxBuffer:bytes*13});
    assert.equal(raw.length,bytes*12);
    assert.equal(clip.decoded.length,12);
    for(const [i,sample] of clip.decoded.entries()){
      assert.deepEqual(sample,{degree:i*30,frame:i*8,sampleSha256:digest(raw.subarray(i*bytes,(i+1)*bytes))});
    }
  }
});

test('each delivered relief follows its STL silhouette through all 96 frames and the loop seam',()=>{
  // Check frames between the 30° plates too. Half-size luma keeps the whole film under 25 MiB.
  const filename=fileURLToPath(new URL('../../'+stages.after+'medals.mp4',import.meta.url));
  const pixels=execFileSync('ffmpeg',['-v','error','-i',filename,'-vf','scale=720:360:flags=area',
    '-pix_fmt','gray','-f','rawvideo','-'],{windowsHide:true,maxBuffer:26*1024*1024});
  const {frameCount,pixelsPerMm}=manifest.orbit;
  assert.equal(pixels.length,720*360*frameCount);
  for(const [k,name] of manifest.sku.entries()){
    const stl=read('studio/merch/print/'+name);
    const xz=new Float32Array(stl.readUInt32LE(80)*6);
    let p=0;
    for(let face=96;face<stl.length;face+=50)for(let v=face;v<face+36;v+=12){
      xz[p++]=stl.readFloatLE(v);
      xz[p++]=stl.readFloatLE(v+8)-2;
    }
    const cx=180*(k%4+(k<4?.5:1)),cy=k<4?94:266;
    const widths=[];
    for(let i=0;i<frameCount;i++){
      const a=i*2*Math.PI/frameCount,cos=Math.cos(a),sin=Math.sin(a);
      let lo=Infinity,hi=-Infinity;
      for(let j=0;j<xz.length;j+=2){
        const u=xz[j]*cos+xz[j+1]*sin;
        lo=Math.min(lo,u);hi=Math.max(hi,u);
      }
      let left=720,right=0,top=360,bottom=0;
      for(let y=cy-85;y<cy+85;y++)for(let x=cx-87;x<=cx+87;x++){
        if(pixels[(i*360+y)*720+x]<64)continue;
        left=Math.min(left,x);right=Math.max(right,x);
        top=Math.min(top,y);bottom=Math.max(bottom,y);
      }
      const message=name+' frame '+i;
      assert.ok(Math.abs(bottom-top+1-58*pixelsPerMm/2)<2,message);
      assert.ok(Math.abs(left-cx-lo*pixelsPerMm/2)<2 && Math.abs(right+1-cx-hi*pixelsPerMm/2)<2,message);
      widths.push(right-left+1);
    }
    assert.ok(Math.abs(widths.at(-1)-widths[0])<=1,name+' seam');
  }
});
