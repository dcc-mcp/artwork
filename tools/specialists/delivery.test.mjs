import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import sharp from 'sharp';
import { Resvg } from '@resvg/resvg-js';
import { read, system } from '../art.mjs';
import { petFragment } from '../pets.mjs';
import { roles } from './index.mjs';

const hash = data=>createHash('sha256').update(data).digest('hex');
const source = path=>read(path).toString('utf8');
const draw = (svg,width)=>new Resvg(svg,{fitTo:{mode:'width',value:width},font:{loadSystemFonts:false}}).render();

test('M/K/P 04–10 embed the exact R2 drawing at the existing print scale',()=>{
  for (const role of roles) {
    const {sku} = system.profiles[role];
    const art=petFragment(role,'idle');
    const cases=[
      ['flat/M'+sku+'-print',62,62,8,8,46,29],
      ['flat/K'+sku+'-print',54,62,9.5,16.5,35,21.8],
      ['plush/P'+sku+'-print',152,152,19,19,114,69],
      ['plush/P'+sku+'-pattern',420,297,-57,-57,114,69],
    ];
    for(const [id,w,h,x,y,size,radius] of cases){
      const svg=source('merch/'+id+'.svg');
      assert.ok(svg.includes(`width="${w}mm" height="${h}mm"`),id);
      assert.ok(svg.includes(`<g transform="translate(${x} ${y}) scale(${size/128})">${art}</g>`),id);
      assert.equal(svg.split('data-part="face"').length,2,id);
      assert.doesNotMatch(svg,/<image|href=|url\(|<defs/);
      if(id.endsWith('-pattern')){
        assert.ok(svg.includes('translate(97 136)'));
        continue;
      }
      const stand=draw(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">${art}</svg>`,size*8);
      const pixels=stand.pixels;
      let count=0;
      for(let i=3;i<pixels.length;i+=4) {
        if(!pixels[i]) continue;
        const px=((i>>2)%stand.width+.5)/8-size/2, py=(Math.floor((i>>2)/stand.width)+.5)/8-size/2;
        assert.ok(Math.hypot(px,py)<radius,id+' clipping');
        count++;
      }
      assert.ok(count>stand.width**2*.25,id+' blank art');
      if(w===152) continue;
      assert.ok(svg.includes(system.color.paper));
      const cut=source('merch/'+id.replace('-print','-cut')+'.svg');
      const contour=cut.match(/<g id="CutContour">.*<\/g>/s)[0];
      const composite=svg.replace('</svg>',contour+'</svg>');
      const proof=read('merch/'+id.replace('-print','-proof')+'.png');
      assert.equal(hash(draw(composite,w*16).asPng()),hash(proof),id+' artwork plus cut contour');
    }
  }
});

test('F04–10 reliefs and their own 360 degree proof match the current print inspection',()=>{
  const audit=JSON.parse(source('merch/review/after/audit.json'));
  for(const role of roles) {
    const name='F'+system.profiles[role].sku+'-'+role+'.stl';
    assert.equal(hash(read('merch/print/'+name)),audit.files[name],name);
  }
  assert.equal(hash(read('merch/review/after/medals.mp4')),audit.video.medals.sha256);
});

test('the eight crew GIFs retain 54 distinct frames, 1.8 s loops, alpha and visible captions',async()=>{
  const album='wechat/crew/';
  const rows=source(album+'meanings.csv').trim().split('\n').slice(1);
  assert.equal(rows.length,8);
  const proof=await sharp(read('proofs/crew-stickers.png')).ensureAlpha().raw().toBuffer();
  for(const [i,row] of rows.entries()){
    const [number,name,caption]=row.split(',');
    const role=['chick',...roles][i];
    assert.equal(name,system.profiles[role].pet);
    const buf=read(album+'gif/'+number+'.gif');
    assert.ok(buf.length<=500000);
    const gif=sharp(buf,{animated:true});
    const m=await gif.metadata();
    assert.deepEqual([m.width,m.pageHeight,m.pages,m.loop,m.hasAlpha],[240,240,54,0,true]);
    assert.deepEqual(m.delay,Array.from({length:54},(_,i)=>[30,30,40][i%3]));
    const pixels=await gif.ensureAlpha().raw().toBuffer();
    const variants=new Set();
    const tileX=i%4*280+20, tileY=Math.floor(i/4)*280+20;
    const panel=Buffer.from(system.theme[i%4===1||i%4===2?'dark':'light'].panel.slice(1),'hex');
    for(let f=0;f<m.pages;f++){
      const frame=pixels.subarray(f*240*240*4,(f+1)*240*240*4);
      variants.add(hash(frame));
      let letters=0, rim=0, occupied=0;
      for(let j=0;j<frame.length;j+=4){
        const x=(j>>2)%240,y=Math.floor(j/960);
        const a=frame[j+3];
        if(a){
          assert.equal(a,255);
          assert.ok(Math.min(x,239-x,y,239-y)>=3,number+' edge');
          occupied++;
          if(y>184 && frame[j]<100) letters++;
          if(frame[j]>247 && frame[j+1]>247 && frame[j+2]>247) rim++;
        }
        if(f===1){
          const offset=((y+tileY)*1120+x+tileX)*4;
          for(let c=0;c<3;c++) assert.equal(proof[offset+c],a?frame[j+c]:panel[c],number+' proof');
        }
      }
      assert.ok(occupied>12000 && rim>1000 && letters>350,number+' '+caption);
    }
    assert.equal(variants.size,m.pages,number+' duplicate frame');
    const thumb=await sharp(read(album+'thumb/'+number+'.png')).metadata();
    assert.deepEqual([thumb.width,thumb.height,thumb.hasAlpha],[120,120,true]);
  }
});
