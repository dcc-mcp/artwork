// Read-only rollout check. Run with an explicit checkout and no network access.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { read } from '../art.mjs';
import { digest } from '../snapshot.mjs';

const [type, checkout] = process.argv.slice(2);
if (!checkout || !['maya','blender'].includes(type)) {
  throw Error('Usage: node tools/adapters/verify-consumer.mjs <maya|blender> <checkout>');
}
const {sha256,subjects,product}=JSON.parse(read('adapters/manifest.json'));
const title = `${product} for ${subjects[type].name}`;
const bytes = path => readFileSync(resolve(checkout,path));
const prefix = `docs/assets/dcc-buddy-${type}`;
const headers = {
  'lockup-light.svg': `docs/assets/dcc-mcp-${type}.svg`,
  'lockup-dark.svg': prefix+'-dark.svg',
  'compact-light.svg': prefix+'-compact.svg',
  'compact-dark.svg': prefix+'-compact-dark.svg',
};
const other = type === 'maya' ? {
  'workflow-light.svg':'docs/public/dcc-buddy-rig-light.svg',
  'workflow-dark.svg':'docs/public/dcc-buddy-rig-dark.svg',
  'icon-dark.svg':'docs/public/logo.svg',
} : {
  'icon-light.svg':prefix+'-icon.svg',
  'icon-dark.svg':prefix+'-icon-dark.svg',
};
for(const [name,target] of Object.entries({...headers,...other})) {
  const source = type+'/'+name;
  assert.equal(digest(read('adapters/'+source)),sha256[source],source);
  assert.equal(digest(bytes(target)),sha256[source],target);
}
for (const doc of type==='maya'?['README.md','README_zh.md']:['README.md']) {
  const md=bytes(doc).toString();
  assert.equal(md.split(/\r?\n/)[0],'# '+title,doc);
  const banner=md.match(/<picture>[\s\S]*?<\/picture>/)?.[0];
  assert.ok(banner?.includes(`alt="${title}`),doc);
  for(const target of Object.values(headers)) assert.ok(banner.includes(`="${target}"`),target);
  assert.ok(banner.includes('prefers-color-scheme: dark') && banner.includes('max-width: 540px'),doc);
}
const project=bytes('pyproject.toml').toString();
assert.ok(project.includes(`name = "dcc-mcp-${type}"`));
assert.ok(project.includes(`description = "${title}`));
console.log(title+' · local copies, README variants and package identity verified');
