import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { read, save } from '../art.mjs';
import { pages, scenes } from './scenes.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = (file, bytes) => sha(/\.(?:mjs|css|in|ts|svg|md|json)$/.test(file) ?
  bytes.toString('utf8').replaceAll('\r\n','\n') : bytes);
const inputs = ['system.json', 'ui/tokens.css', 'adapters/catalog.json', 'adapters/hosts.json',
  'brand/buddy/lockup-light.svg', 'font/BuddyInkDisplay.ttf'];
for (const [id,pose] of Object.values(scenes)) inputs.push('portraits/' + id + (pose==='idle' ? '' : '-'+pose) + '.png');
const tools = new URL('../', import.meta.url);
const sources = ['art.mjs', ...['hosts','adapters'].flatMap(dir =>
  readdirSync(new URL(dir+'/', tools)).filter(name=>/\.(?:mjs|in)$/.test(name) && !name.includes('.test.'))
    .map(name=>dir+'/'+name))];
const product = JSON.parse(read('ui/hosts/profiles.json'));
const proofs = pages.map(([key],i) => String(i+1).padStart(2,'0') + '-' + key);
proofs.push('07-palettes','08-palettes','09-input');
const files = ['profiles.json','assistants.json','sources.md','HostTheme.ts','host.css', ...proofs.map(key=>'proofs/'+key+'.png')];
const hashes = (paths, fn) => Object.fromEntries([...new Set(paths)].sort().map(name=>[name,digest(name,fn(name))]));
const manifest = {
  product:'DCC Buddy', version:product.version, status:'candidate', signoff:'pending',
  adapterRevision:product.catalogRevision, profiles:product.hosts.length, aliases:product.aliasIds,
  purpose:'Offline embedded conversation design, fallbacks and illustrative layout proofs only',
  color:'sRGB. Host surfaces and accents are curated per product. Inputs retain their original colors.',
  contrast:'Derived fallback text >= 7, secondary text >= 4.5, action surface >= 3 and focus >= 3 against all three surfaces.',
  sizes:'306–672 logical pixels for preferred docks, 320 px narrow proof, 44 px controls, 48 px for pen',
  verification:'Static render and model checks. No native host, DPI, or input session observed.',
  hashes:'SHA-256, LF-normalized text and exact binary bytes',
  inputs: hashes(inputs,read), generators: hashes(sources,name=>readFileSync(new URL(name,tools))),
  files: hashes(files,name=>read('ui/hosts/'+name)),
};
save('ui/hosts/manifest.json',JSON.stringify(manifest,null,2));
console.log('Recorded', files.length, 'host assets and', Object.keys(manifest.inputs).length, 'Studio inputs.');
