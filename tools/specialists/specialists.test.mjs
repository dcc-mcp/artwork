import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { fragment, product, roles, skin, sprite, states, tool, view } from './index.mjs';
import { at, palette, sheet, studio, system } from './vector.mjs';
import { guide, guideSize, proof, proofSize, samples, stateSize } from './boards.mjs';
import { pet, petFragment } from '../pets.mjs';
import { duck } from '../team.mjs';
import { svg as studioSheet } from '../art.mjs';

const dir = new URL('specialists/',studio);
const file = name => readFileSync(new URL(name,dir));
const text = name => file(name).toString();
const hash = data => createHash('sha256').update(data).digest('hex');
const manifest = JSON.parse(text('review.json'));
const raster = (src,width) => new Resvg(src,{fitTo:{mode:'width',value:width},font:{loadSystemFonts:false}}).render();

function checkLocalSVG(svg) {
  assert.doesNotMatch(svg, /<script|<image|href=|@import|file:|\b[A-Z]:[\\/]/i);
  assert.doesNotMatch(svg,/\bid=|url\(|<defs|<filter|Gradient|<use\b/);
}
function dimensions(png, [w,h]) {
  assert.equal(png.toString('ascii',1,4),'PNG');
  assert.equal(png.readUInt32BE(16),w);
  assert.equal(png.readUInt32BE(20),h);
}

test('seven active skins retain the R2 protocol, anchors, roles and relative paths',()=>{
  assert.equal(product,'DCC Buddy');
  assert.deepEqual(roles,['model','rig','skin','anim','param','lookdev','code']);
  assert.deepEqual(states,['idle','look','work','happy','warn']);
  for(const role of roles) {
    const profile = system.profiles[role];
    const active = readFileSync(new URL(profile.skin,studio));
    const packet = JSON.parse(text(role+'/'+role+'.skin.json'));
    assert.deepEqual(packet,skin(role));
    assert.equal(active.toString(),JSON.stringify(skin(role),null,2)+'\n');
    assert.equal(packet.brand.hud_title,product);
    assert.equal(packet.schema,'agent-buddy.skin.v1');
    assert.equal(packet.id,'dcc-mcp.voxy.team.'+role);
    assert.equal(profile.anchor,'tab.L');
    assert.equal(profile.role,role);
    assert.equal(packet.palette.primary,system.roles[role]);
    assert.equal(packet.sprites.flip_with_gaze,false);
    assert.equal(packet.sprites.scale,1);
    const expected = [role+'.skin.json',...states.flatMap(s=>[s+'.svg',s+'.png'])].sort();
    assert.deepEqual(readdirSync(new URL('pets/'+role+'/',studio)).sort(),expected);
    assert.deepEqual(readdirSync(new URL(role+'/',dir)).sort(),expected);
    for(const s of states) assert.equal(packet.sprites[s],s+'.png');
  }
});

test('all 35 masters are local vectors with visible transparent margins and matching 256 px skins',()=>{
  for(const role of roles) {
    const hashes = new Set();
    for(const state of states) {
      const key = role+'/'+state;
      const svg = text(key+'.svg');
      assert.equal(svg,sprite(role,state),key);
      assert.equal(svg,pet(role,state),key+' / standard build');
      assert.equal(fragment(role,state),petFragment(role,state),key+' / embedded');
      checkLocalSVG(svg);
      assert.doesNotMatch(svg,/<text/);
      assert.match(svg,/viewBox="0 0 128 128"/);
      for(const part of ['body','tab.L','face']) assert.ok(svg.includes('data-part="'+part+'"'));
      assert.equal((svg.match(/data-part="tool"/g)??[]).length,state==='work'?1:0);
      const face = svg.split('data-part="face"')[1].split('data-part="tool"')[0];
      assert.equal((face.match(/<ellipse/g)??[]).length,2);
      assert.deepEqual(new Set(svg.match(/#[A-F0-9]{6}/g)), new Set(Object.values(palette(role))));
      if (state==='idle') {
        assert.doesNotMatch(svg, /stroke=|opacity=|<rect/);
        assert.equal((svg.match(/<path/g)??[]).length,2);
      }
      const png = file(key+'.png');
      dimensions(png,[256,256]);
      assert.equal(png[25],6);
      assert.ok(png.length<=256*1024);
      const result = raster(svg,256);
      assert.equal(hash(png),hash(result.asPng()),key);
      hashes.add(hash(png));
      const pixels = result.pixels;
      let area = 0;
      for(let j=3;j<pixels.length;j+=4){
        if (!pixels[j]) continue;
        const x = (j>>2)%256, y = j>>10;
        assert.ok(Math.min(x,y,255-x,255-y)>=4,key+' margin at '+x+','+y);
        area++;
      }
      assert.ok(area>16500 && area<46000,key);
    }
    assert.equal(hashes.size,5,role);
  }
});

test('orthographic plates, expression rows and tool sources are complete',()=>{
  for(const role of roles){
    const board = text('guides/'+role+'.svg');
    assert.equal(board,guide(role));
    assert.ok(board.includes(product));
    checkLocalSVG(board);
    dimensions(file('guides/'+role+'.png'),guideSize);
    for(const angle of ['front','side','back','tool']) {
      const study = text('studies/'+role+'/'+angle+'.svg');
      const part = angle==='tool'?tool(role):view(role,angle);
      checkLocalSVG(study);
      assert.ok(study.includes(part) && board.includes(part),role+' / '+angle);
      assert.equal(study.includes('data-part="face"'),angle==='front'||angle==='side');
    }
    for(const state of states) assert.ok(board.includes(fragment(role,state)));
  }
});

test('24 and 32 pixel proof samples use exported RGBA poses on both studio panels',async()=>{
  dimensions(file('proof.png'),proofSize);
  const lineup = proof();
  for(const role of roles) assert.ok(lineup.includes(fragment(role)));
  assert.doesNotMatch(lineup,/data-part="tool"/);
  dimensions(file('states.png'),stateSize);
  const board = await sharp(file('states.png')).ensureAlpha().raw().toBuffer();
  const layers = samples();
  assert.equal(layers.length,7*5*2*2);
  const thumbnails = new Map();
  for (const {left,top,size,role,state,panel} of layers){
    const k = [role,state,size].join('/');
    if(!thumbnails.has(k)){
      const chip = await sharp(file(role+'/'+state+'.png')).resize(size,size).raw().toBuffer();
      thumbnails.set(k,chip);
    }
    const chip = thumbnails.get(k);
    const paper = Buffer.from(panel.slice(1),'hex');
    let opaque=0;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i = (y*size+x)*4;
      const j = ((top+y)*stateSize[0]+left+x)*4;
      if(chip[i+3]>224) opaque++;
      for(let c=0;c<3;c++){
        const expected = paper[c]+(chip[i+c]-paper[c])*chip[i+3]/255;
        assert.ok(Math.abs(expected-board[j+c])<2,k+' sample');
      }
    }
    assert.ok(opaque>size*size*.23,k);
  }
  assert.equal(new Set([...thumbnails.values()].map(hash)).size,70);
});

test('standalone solids can repeat in a sheet without ID collisions',()=>{
  for(const role of roles){
    const repeated = [0,1].map(i=>at(i*128,0,fragment(role))).join('');
    const page = sheet('repeat',256,128,repeated);
    checkLocalSVG(page);
    const paired = raster(page,512);
    assert.equal(paired.height,256);
    const bytes = Buffer.from(paired.pixels);
    for(let y=0;y<256;y++) {
      const start=y*512*4;
      assert.equal(bytes.compare(bytes,start+1024,start+2048,start,start+1024),0,role+' row '+y);
    }
    const original = Buffer.from(raster(sprite(role),256).pixels);
    assert.ok(original.some(n=>n!==0));
    for (let y=0;y<256;y++)
      assert.equal(bytes.compare(original,y*1024,(y+1)*1024,y*2048,y*2048+1024),0,role);
  }
  assert.throws(()=>fragment('lead'));
  assert.throws(()=>fragment('model','other'));
});

test('the frozen R2 receipt matches the reference set and all 77 active files',()=>{
  assert.equal(hash(file('review.json')),'9000bde7fe149760f316a22f3143e601902ec38011b5cec84b3519d13d4f8e53');
  assert.equal(manifest.parentVersion,system.version);
  assert.equal(manifest.design,'dcc-buddy-artisans-r2');
  assert.equal(Object.keys(manifest.sha256).length,121);
  let count=0;
  for(const [path,expected] of Object.entries(manifest.sha256)) {
    assert.equal(hash(file(path)),expected,path);
    if(!roles.includes(path.split('/')[0])) continue;
    assert.equal(hash(readFileSync(new URL('pets/'+path,studio))),expected,path);
    count++;
  }
  assert.equal(count,77);
});

test('mixed artwork and a repeated role render like individual PNGs',()=>{
  const all=['classic','fold','chick',...roles,'model'];
  for(const state of states) {
    assert.equal(duck(state,0,false),pet('chick',state));
    const mixed=studioSheet(state,all.length*128,128,
      all.map((role,i)=>at(128*i,0,petFragment(role,state))).join(''));
    checkLocalSVG(mixed);
    const row=Buffer.from(raster(mixed,all.length*256).pixels);
    for(const [i,role] of all.entries()) {
      const svg=readFileSync(new URL('pets/'+role+'/'+state+'.svg',studio),'utf8');
      assert.equal(svg,pet(role,state),role+' '+state);
      const standalone=Buffer.from(raster(svg,256).pixels);
      // Large translations can round a curve to the next antialiasing sample.
      // Across a full 256 px tile allow at most one solid pixel of aggregate RGBA error.
      let difference=0;
      for(let y=0;y<256;y++){
        const start=(y*all.length+i)*1024;
        for(let x=0;x<1024;x++) difference+=Math.abs(row[start+x]-standalone[y*1024+x]);
      }
      assert.ok(difference<4*255,role+' '+state+' aggregate difference '+difference);
    }
  }
});
