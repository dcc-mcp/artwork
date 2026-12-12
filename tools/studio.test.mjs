import assert from 'node:assert/strict';
import {test} from 'node:test';
import {existsSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {reviewedRainModels} from './rain/orbits.mjs';
import {root,read,json,snapshot,digest} from './snapshot.mjs';
import {checkIco,frames} from '../backup/2026-12-12/tools/icons.mjs';

const s=json('studio/system.json');
const parseLedger=txt=>txt.trimEnd().split('\n').sort();
const text=p=>read(p).toString();
function png(p,w,h=w) {
  const buf=read(p);
  assert.equal(buf.toString('ascii',1,4),'PNG',p);
  assert.deepEqual([buf.readUInt32BE(16),buf.readUInt32BE(20)],[w,h],p);
  return buf;
}
test('archive has the original files and no silent substitutions',()=>{
  const files=parseLedger(text('backup/SHA256SUMS'));
  assert.equal(files.length,719);
  assert.deepEqual(parseLedger(snapshot('backup/2026-12-12')),files);
});
test('review manifest covers every studio asset',()=>{
  assert.equal(digest(snapshot('studio')),digest(read('studio.sha256')));
  for(const entry of json('studio/art/prompts.json').entries) {
    for (const p of [entry.source,entry.preview,...entry.reference]) {
      if(p.startsWith('user-supplied:')) continue;
      assert.ok(existsSync(join(root,'studio/art',p)),p);
    }
    if(entry.transparent) assert.equal(read('studio/art/'+entry.source)[25],6);
  }
});

test('conversation evidence keeps local crop dimensions, pinned media and one DPI conversion',()=>{
  const dir='studio/ui/reading/';
  const data=json(dir+'contract.json');
  assert.equal(data.studio, s.version);
  assert.equal(data.capture.provider,'dcc-cua');
  assert.equal(data.capture.mayaAuto.sceneSha256,digest(read('studio/production/maya/scenes/DccBuddy_performance.mb')));
  assert.equal(digest(read(dir+data.matrix.file)),data.matrix.sha256);
  const rows=text(dir+data.matrix.file).trim().split(/\r?\n/).slice(1);
  assert.equal(rows.length,128);
  const screens=new Set();
  for(const line of rows) {
    const [x,y,pct,mode,w,h,dock,hint,logicalW,logicalH]=line.split(',');
    const scale=mode.endsWith('-physical')?Number(pct)/100:1;
    assert.ok(Number(dock)<=Number(w)*.4 && Number(hint)<=Number(h)*.8);
    assert.ok(Math.abs(Number(dock)/scale-Number(logicalW))<.01);
    assert.ok(Math.abs(Number(hint)/scale-Number(logicalH))<.01);
    screens.add([x,y,pct,mode].join('/'));
  }
  assert.equal(screens.size,128);
  for(const proof of data.proofs) {
    const {file,source,imageSha256,crop}=proof;
    assert.match(data.capture[source].webSha256,/^[a-f0-9]{64}$/);
    const bytes=read(dir+file);
    assert.equal(digest(bytes),imageSha256,file);
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],crop.slice(2),file);
  }
  assert.equal(json('studio/ui/activity/contract.json').atlas.sha256,digest(read('studio/portraits/motion/manifest.json')));
});
test('companions resolve five local poses and use existing roles',()=>{
  const roster=Object.entries(s.profiles);
  assert.equal(roster.length,10);
  assert.equal(new Set(roster.map(([,p])=>p.sku)).size,roster.length);
  assert.equal(new Set(roster.map(([,p])=>p.id)).size,roster.length);
  for(const [id,p] of roster) {
    if(p.role) assert.ok(s.roles[p.role]);
    const skin=json('studio/'+p.skin);
    assert.equal(skin.id,'dcc-mcp.'+p.id);
    assert.equal(skin.sprites.flip_with_gaze,false);
    for(const name of ['idle','look','work','happy','warn']) {
      const base='studio/pets/'+id+'/'+name;
      assert.equal(skin.sprites[name],name+'.png');
      const data=png(base+'.png',256);
      assert.equal(data[25],6);
      assert.ok(data.length<=256*1024);
      assert.doesNotMatch(text(base+'.svg'),/<(?:script|image)|href=/);
    }
  }
  for(const {type} of s.hosts) {
    read('studio/art/workflows/'+type+'.svg');
    for(const mode of ['light','dark']) read('studio/ui/workflows/'+type+'-'+mode+'.svg');
  }
});
test('platform icons and wordmarks',()=>{
  for(const id of ['family','desktop','buddy']) {
    const prefix='studio/brand/'+id+'/';
    const icons=Object.fromEntries(frames.map(n=>['app-'+n+'.png',png(prefix+'app-'+n+'.png',n)]));
    checkIco(read(prefix+'app.ico'),icons);
    for(const mode of ['light','dark','mono']) {
      const src=text(prefix+'lockup-'+mode+'.svg');
      assert.ok(src.includes('<title>'+s.products[id]+'</title>'));
      assert.doesNotMatch(src,/<(?:text|image|script)|href=/);
    }
  }
});
test('contrast and CSS bindings',()=>{
  function lum(hex) {
    return hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255)
      .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
      .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
  }
  for(const t of Object.values(s.theme)) {
    const check=(a,b,min=4.5)=>{
      const l=lum(t[a]),m=lum(t[b]);
      assert.ok((Math.max(l,m)+.05)/(Math.min(l,m)+.05)>=min,a+' on '+b);
    };
    for(const bg of ['canvas','panel','inset']) {
      for(const a of ['secondary','text','success','danger','warning','action']) check(a,bg);
      check('focus',bg,3);
    }
    for(const a of ['action','hover','pressed']) check('onAction',a);
    for(const color of Object.values(t)) assert.ok(text('studio/ui/tokens.css').includes(color));
  }
});
test('all three animated WeChat albums and the PM print sources keep their order and payload limits',()=>{
  for(const [album,n,format] of [['pm',16,'png'],['pm',16,'gif'],['code',16,'gif'],['crew',8,'gif']]){
    const dir='studio/wechat/'+album+'/';
    const entries=text(dir+'meanings.csv').trim().split('\n').slice(1).map(l=>l.split(','));
    assert.equal(entries.length,n);
    assert.equal(readdirSync(join(root,dir,format)).length,n);
    assert.equal(new Set(entries.map(r=>r.at(-1))).size,n);
    if(album==='pm') assert.deepEqual(entries.slice(0,4).map(r=>r[1]),['什么时候给我','这个需求需要多久','你怎么又延期了','这个超预算了']);
    if(album==='code') assert.deepEqual(entries.slice(0,2).map(r=>r[1]),['能跑就行','It works on my machine']);
    for (const row of entries) {
      assert.ok(row.at(-1).length<=4);
      const p=dir+format+'/'+row[0]+'.'+format;
      assert.ok(read(p).length<=500000);
      if(format==='png') assert.equal(png(p,240)[25],6);
      else {
        const buf=read(p);
        assert.equal(buf.readUInt16LE(6),240);
        assert.equal(buf.readUInt16LE(8),240);
        assert.ok(buf.includes('NETSCAPE2.0'));
      }
      const thumbs = album==='pm' && format==='gif' ? 'gif-thumb' : 'thumb';
      png(dir+thumbs+'/'+row[0]+'.png',120);
    }
    for(const [name,w] of [['cover',240],['icon',50]]) {
      const buf=png(dir+name+'.png',w);
      assert.equal(buf[25],6);
      assert.ok(buf.length<=(w===50?100000:500000));
    }
    assert.ok(png(dir+'banner.png',750,400).length<=500000);
  }
});
test('factory files, registration and STL dimensions',()=>{
  const records=json('studio/merch/print/inspection.json');
  assert.equal(records.length,10);
  for(const {sku} of Object.values(s.profiles)) {
    const r=records.find(x=>x.file.startsWith('F'+sku+'-'));
    const buf=read('studio/merch/print/'+r.file);
    assert.equal(buf.length,84+50*r.triangles);
    assert.equal(r.shells,1);
    assert.equal(r.euler,2);
    assert.equal(r.watertight,true);
    for(const id of ['M','K']) {
      const prefix='studio/merch/flat/'+id+sku+'-';
      for(const suffix of id==='M'?['cut','print']:['cut','print','white']) {
        const svg=text(prefix+suffix+'.svg');
        assert.ok(svg.includes('width="'+(id==='M'?62:54)+'mm" height="62mm"'));
        assert.equal(svg.includes('#FF00AA'),suffix==='cut');
      }
    }
    assert.ok(text('studio/merch/plush/P'+sku+'-pattern.svg').includes('width="420mm" height="297mm"'));
    assert.ok(read('studio/merch/plush/P'+sku+'-pattern.pdf').length>1000);
  }
});
test('shot continuity, props and character rigs',()=>{
  const ep=json('studio/production/episode.json');
  let start=1;
  for(const shot of ep.shots) {
    assert.equal(shot.frames[0],start);
    assert.ok(existsSync(join(root,'studio/production',shot.art)));
    start=shot.frames[1]+1;
  }
  assert.equal(start-1,16*ep.fps);
  const {jumpSpeed,gravity,speed}=ep.game.player;
  assert.ok(jumpSpeed**2/(2*gravity)>=.8);
  assert.ok(2*jumpSpeed*speed/gravity<6);
  for(const file of ['xiao_l','xiao_x','pm_clock','pm_sand_timer','pm_calendar','pm_coin_purse']) {
    const data=read('studio/production/models/'+file+'.glb');
    assert.equal(data.toString('ascii',0,4),'glTF');
    const info=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
    if (file.startsWith('xiao')) {
      assert.equal(info.animations.length,2);
      for(const name of ['Socket_Keyboard','Socket_Pencil']) assert.ok(info.nodes.find(n=>n.name===name));
    }
  }
});

test('every reviewed model is bound to matching before and after movies',()=>{
  const {groups}=json('studio/production/review/orbits.json');
  assert.deepEqual(groups.map(g=>g.name),['heroes','props','cast','stage','figures','medals']);
  const covered=new Set(reviewedRainModels());
  for(const group of groups) {
    assert.deepEqual(group.captures.map(c=>c.stage),['before','after']);
    assert.notEqual(group.captures[0].sha256,group.captures[1].sha256);
    for(const clip of group.captures) {
      assert.equal(clip.decoded.length,12);
      clip.decoded.forEach(({degree,frame},i)=>{
        assert.equal(degree,i*30);
        assert.equal(frame,i*Number(clip.nb_read_frames)/12);
      });
      if(group.repository==='artwork')assert.equal(digest(read('studio/'+clip.path)),clip.sha256);
    }
    if(group.repository==='artwork')for(const [file,sha] of Object.entries(group.files)){
      const rel=group.assetDir+'/'+file;
      assert.equal(digest(read('studio/'+rel)),sha,'Stale review for '+rel);
      covered.add(rel);
    }
  }
  for(const file of readdirSync(join(root,'studio'),{recursive:true})){
    if(/\.(glb|stl)$/i.test(file)) assert.ok(covered.has(file.replaceAll('\\','/')),file);
  }
});
