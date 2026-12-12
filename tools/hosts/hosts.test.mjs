import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { read, system } from '../art.mjs';
import { effectivePolicy } from './policies.mjs';
import { contrast, palette } from './palette.mjs';
import { pages, scenes } from './scenes.mjs';

const data = name => read('ui/hosts/'+name);
const profiles = JSON.parse(data('profiles.json'));
const hosts = new Map(profiles.hosts.map(p=>[p.id,p]));
const catalog = JSON.parse(read('adapters/catalog.json'));
const identities = JSON.parse(read('adapters/hosts.json'));

test('all adapter keys and the additional Desktop hosts resolve to curated products', () => {
  assert.equal(profiles.version, system.version);
  assert.equal(profiles.catalogRevision,catalog.catalog.source_revision);
  assert.equal(catalog.total,catalog.dcc_types.length);
  assert.equal(hosts.size,62);
  for(const entry of catalog.dcc_types) {
    const id=entry.dcc_type;
    assert.equal(profiles.aliasIds[id],identities[id]?.aliasOf);
    const canonical=profiles.aliasIds[id] || id;
    assert.equal(hosts.get(canonical)?.name,identities[canonical]?.name, id);
    assert.ok(hosts.has(canonical));
  }
  for(const id of ['davinci','rhino','modo','marvelous','o3de','gaffer','embergen','clarisse','omniverse','cascadeur','blockbench','nomad','clo3d']) {
    assert.ok(hosts.has(id),id);
  }
});

test('every host has a matching presentation identity without turning a skin into a protocol role', () => {
  const identities = JSON.parse(data('assistants.json'));
  assert.deepEqual(Object.keys(identities).sort(),[...hosts.keys()].sort());
  for (const p of hosts.values()) {
    const assigned = identities[p.id];
    assert.ok(['classic','fold','chick'].includes(assigned.profile), p.id);
    assert.ok(Object.hasOwn(system.roles,assigned.specialty), p.id);
    if (scenes[p.id]) assert.equal(assigned.profile,scenes[p.id][0],p.id);
    const effective = effectivePolicy(p);
    assert.ok(!p.reserve.includes(effective.submitMode === 'enter' ? 'Enter' : 'Ctrl+Enter'));
  }
  for (const {type,role} of system.hosts) assert.equal(identities[type].specialty, role, type);
  assert.equal(hosts.get('epic').submitMode,'ctrlEnter');
  assert.equal(effectivePolicy({...hosts.get('epic'), submitMode:'enter'}).submitMode,'ctrlEnter');
});

test('every dark and light fallback has sufficient text, focus and action contrast', () => {
  const palettes = new Set();
  for(const p of hosts.values()) for (const mode of ['dark','light']) {
    const c=palette(p[mode],mode);
    palettes.add(JSON.stringify(c));
    for (const b of ['canvas','panel','inset']) {
      for (const [key,min] of Object.entries({text:7,muted:4.5,link:4.5,success:4.5,warning:4.5,danger:4.5,action:3,focus:3})) {
        assert.ok(contrast(c[key],c[b]) >= min, [p.id,mode,key,b].join('/'));
      }
    }
    assert.ok(contrast(c.action,c.onAction)>=4.5);
  }
  assert.equal(palettes.size,2*hosts.size);
});

test('host style and keyboard policies are scoped, typed and documented', () => {
  const css=data('host.css').toString(), refs=data('sources.md').toString();
  assert.doesNotMatch(css, /:root|url\(|@import|--dcc-brand|!important/);
  assert.match(css, /--uxp-host-background-color/);
  assert.match(css, /@container dcc-buddy-pane/);
  assert.match(css, /prefers|forced-colors/);
  for (const p of hosts.values()) {
    assert.ok(css.includes('[data-dcc-host="'+p.id+'"]'));
    assert.ok(refs.includes('`'+p.id+'`'), p.id);
    assert.ok(p.reserve.length && p.design && p.panel && p.focus && p.font);
    assert.ok(p.uiSize>=12 && p.width>=300 && p.compactBelow>p.width);
    assert.ok(['ctrlEnter','enter'].includes(p.submitMode));
    assert.ok(!p.reserve.includes('Ctrl+Enter') || p.submitMode!=='ctrlEnter');
  }
  assert.equal(new Set(profiles.hosts.map(p=>p.surface)).size,26);
});

test('proofs cover actual Studio source artwork and minimum dimensions',()=>{
  assert.equal(pages.flatMap(p=>p[3]).length,24);
  for (const [id,[actor,pose]] of Object.entries(scenes)) {
    assert.ok(hosts.has(id));
    const bytes=read('portraits/'+actor+(pose==='idle'?'':'-'+pose)+'.png');
    assert.equal(bytes.readUInt32BE(16),256);
    assert.equal(bytes.readUInt32BE(20),256);
  }
  const manifest=JSON.parse(data('manifest.json'));
  const sheets=Object.keys(manifest.files).filter(key=>key.startsWith('proofs/'));
  assert.equal(sheets.length,9);
  for (const sheet of sheets) {
    const bytes=data(sheet);
    assert.ok(bytes.readUInt32BE(16)>=1920 && bytes.readUInt32BE(20)>=1100);
  }
});

test('manifest pins every source and generated output except the manifest itself',()=>{
  const m=JSON.parse(data('manifest.json'));
  for(const [entries,reader] of [[m.inputs,read],[m.files,data],[m.generators,name=>readFileSync(new URL('../'+name,import.meta.url))]]) {
    for(const [name,expected] of Object.entries(entries)) {
      const bytes=reader(name);
      const value=/\.(?:mjs|css|in|ts|svg|md|json)$/.test(name) ? bytes.toString('utf8').replaceAll('\r\n','\n') : bytes;
      assert.equal(createHash('sha256').update(value).digest('hex'),expected,name);
    }
  }
});
