import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { read, system } from '../art.mjs';
import { digest } from '../snapshot.mjs';
import { featured, subjects } from './assets.mjs';
import { render } from './build.mjs';
import { contrast } from '../hosts/palette.mjs';
import { icons } from './icons.mjs';
import { illustrations } from './illustrations.mjs';
import { catalog, host, hosts, masterPath, paletteFor, product, themes, workflow } from './layout.mjs';
import { ink } from './lettering.mjs';

const data = path => read('adapters/'+path);
const manifest = JSON.parse(data('manifest.json'));
const raster = (source,width) => new Resvg(source,{
  font:{loadSystemFonts:false}, fitTo:{mode:'width',value:width},
}).render();

test('catalog keys, aliases and multi-adapter references stay lossless',()=>{
  const keys=catalog.dcc_types.map(row=>row.dcc_type);
  assert.equal(keys.length,catalog.total);
  assert.deepEqual(keys.toSorted(),Object.keys(hosts).sort());
  assert.deepEqual(subjects.toSorted(),Object.keys(illustrations).sort());
  assert.deepEqual(subjects.toSorted(),Object.keys(icons).sort());
  assert.equal(host('roblox').id,'roblox-studio');
  for(const row of catalog.dcc_types) {
    const target=hosts[row.dcc_type].aliasOf;
    if(target) {
      assert.deepEqual(row.adapters,catalog.dcc_types.find(r=>r.dcc_type===target).adapters);
      for(const mode of themes) for(const kind of ['icon','lockup']) {
        const suffix=`/${kind}-${mode}.svg`;
        assert.deepEqual(data(row.dcc_type+suffix),data(target+suffix));
      }
    }
    assert.ok(row.adapters.length);
  }
  assert.deepEqual(catalog.dcc_types.find(r=>r.dcc_type==='unreal').adapters.map(a=>a.name).sort(),
    ['dcc-mcp-epic','dcc-mcp-unreal']);
  assert.throws(()=>host('unknown'));
  assert.throws(()=>ink('missing ☃', '#000',0,0,200));
});

test('companion artwork is byte-preserved and all lettering is outlined',()=>{
  assert.equal(product,'DCC Buddy');
  for(const type of subjects) for(const mode of themes) {
    const master=read(masterPath(mode)).toString();
    const {id,name,caption}=host(type);
    for(const item of ['lockup','icon',...(featured.includes(type)?['compact','workflow']:[])]) {
      const file=`${type}/${item}-${mode}.svg`;
      const src=data(file).toString();
      assert.doesNotMatch(src,/<(?:script|text|image|foreignObject|use|style)\b|(?:href|onload)=|url\((?!#)|undefined|NaN|DCC[- ]MCP|DCC Body/i,file);
      assert.ok(src.includes(`<title>DCC Buddy for ${name}`),file);
      assert.ok(src.includes(caption),file);
      if(item==='icon' || item==='workflow') continue;
      assert.equal(src.split(master).length,2,file);
      assert.ok(src.includes(`aria-label="for ${name}"`),file);
      assert.ok(src.includes(`data-workflow="${id}"`),file);
      if(item==='lockup') {
        assert.ok(src.includes('viewBox="0 0 1200 560"'),file);
        assert.equal(raster(src,600).height,280);
      } else assert.equal(raster(src,320).height,232);
    }
  }
});

test('distinct host treatments, legible inks and shared interface tokens',()=>{
  const css=read('ui/tokens.css').toString();
  for (const key of ['name','accent','caption','interaction','scene']) {
    assert.equal(new Set(subjects.map(type=>hosts[type][key])).size,subjects.length,key);
  }
  for(const type of subjects) for(const mode of themes) {
    const {accent:highlight} = host(type);
    assert.match(highlight,/^#[0-9A-F]{6}$/);
    const {fg,bg,accent,reference}=paletteFor(type,mode);
    assert.equal(manifest.subjects[type].reference[mode],reference);
    assert.ok(host(type).profile.input && host(type).profile.focus);
    assert.ok(css.includes('--dcc-canvas: '+bg) && css.includes('--dcc-text: '+fg));
    for(const color of [fg,accent,reference]) assert.ok(contrast(color,bg)>=4.5,type+' '+mode);
    assert.equal(manifest.subjects[type][mode],accent);
  }
});

// Isolate the illustration from the full-bleed canvas. A single painted pixel on
// the outer guard band catches cropped paths, including rotated brush handles.
test('every distinct drawing occupies the illustration field without clipping',()=>{
  const distinct=new Set();
  for(const type of subjects) for(const mode of themes) {
    const src=workflow(type,mode,illustrations[type]);
    const {pixels,width,height}=raster(src,560);
    let count=0;
    for(let i=3;i<pixels.length;i+=4) {
      if(!pixels[i]) continue;
      const x=(i>>2)%width, y=Math.floor((i>>2)/width);
      if(x<8||y<8||x>=width-8||y>=height-8) assert.fail(`${type} ${mode} cropped at ${x},${y}`);
      count++;
    }
    assert.ok(count>4200,type);
    const geometry=illustrations[type](paletteFor(type,mode));
    distinct.add(digest(geometry.replace(/#[A-F0-9]{6}/gi,'#')));
  }
  assert.equal(distinct.size,subjects.length);
});

test('icons survive 16, 32 and 48 px rasterization, even without host color',()=>{
  const distinct=new Set();
  for(const type of subjects) {
    distinct.add(icons[type]('#111','#111','#fff'));
    for(const mode of themes) for(const size of [16,32,48]) {
      const source=data(`${type}/icon-${mode}.svg`);
      const image=raster(source,size);
      const {pixels}=image;
      const bg=mode==='dark'?16:255;
      let visible=0;
      for(let i=0;i<pixels.length;i+=4) {
        if(pixels[i+3]===255 && Math.abs(pixels[i]-bg)>55) visible++;
      }
      assert.ok(visible>size*size*.05 && visible<size*size*.65,`${type} ${mode} ${size} ${visible}`);
      if(featured.includes(type)) assert.deepEqual(image.asPng(),data(`${type}/icon-${mode}-${size}.png`));
    }
  }
  assert.equal(distinct.size,subjects.length);
});

test('all generated SVGs, PNG proofs and source digests reproduce without a network',async()=>{
  const files=await render();
  assert.equal(Object.keys(manifest.sha256).length,files.size-1);
  for(const [name,value] of files) {
    const expected=digest(data(name));
    assert.equal(digest(value),expected,name);
    if(name!=='manifest.json') assert.equal(manifest.sha256[name],expected,name);
  }
});
