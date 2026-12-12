import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { read, save, system } from '../art.mjs';
import { digest } from '../snapshot.mjs';
import { assets, subjects } from './assets.mjs';
import { catalog, host, masterPath, paletteFor, product, themes } from './layout.mjs';
import { baseline, collection, comparison, sizes } from './proofs.mjs';

const here = fileURLToPath(new URL('.',import.meta.url));
const prefix = 'adapters/';
function provenance(files) {
  const inputs = [masterPath('light'), masterPath('dark'), 'font/BuddyInkDisplay.ttf',
    'adapters/catalog.json','adapters/hosts.json','ui/hosts/profiles.json','system.json'];
  const tools = readdirSync(here).filter(f=>f.endsWith('.mjs') && !f.endsWith('.test.mjs')).sort();
  return {
    product, id:'dcc-buddy', parent:system.version, status:'candidate', signoff:'pending',
    space:system.space, catalogRevision:catalog.catalog.source_revision,
    typeCount:catalog.total, hostCount:subjects.length,
    inputs:Object.fromEntries(inputs.map(path=>[path,digest(read(path))])),
    sharedTools:Object.fromEntries(['art.mjs','hosts/palette.mjs'].map(path=>[path,digest(readFileSync(join(here,'..',path)))])),
    generator:Object.fromEntries(tools.map(name=>[name,digest(readFileSync(join(here,name)))])),
    comparisonOnly:['houdini','3dsmax'].map(id=>{
      const {local_path,commit,sha256,repository} = baseline(id).entry;
      return {local_path,repository,commit,sha256};
    }),
    subjects:Object.fromEntries(catalog.dcc_types.map(({dcc_type})=>{
      const {id,name,accent} = host(dcc_type);
      const [light,dark] = themes.map(mode=>paletteFor(id,mode));
      return [dcc_type,{id,name,highlight:accent,light:light.accent,dark:dark.accent,
        reference:{light:light.reference,dark:dark.reference}}];
    })),
    sha256:Object.fromEntries([...files].map(([name,data])=>[name,digest(data)])),
  };
}

export async function render() {
  const files = new Map(assets());
  for (const proof of [collection,comparison,sizes]) {
    files.set(proof.name+'.png', await proof(files));
  }
  files.set('manifest.json',JSON.stringify(provenance(files),null,2)+'\n');
  return files;
}

if (import.meta.main) {
  const check = process.argv.includes('--check');
  const files = await render();
  for (const [name,bytes] of files) {
    if (!check) save(prefix+name,bytes);
    else if (!read(prefix+name).equals(Buffer.from(bytes))) throw Error('Stale artwork ' + name);
  }
  console.log(`${check?'Verified':'Rendered'} ${files.size} local files for ${subjects.length} hosts (${catalog.total} type keys).`);
}
