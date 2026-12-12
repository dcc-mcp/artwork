import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { png as render, read, save, system } from '../art.mjs';
import { pet, skin } from '../pets.mjs';
import { product, roles, states, tool, view } from './index.mjs';
import { fonts, guide, guideSize, proof, proofSize, samples, stateProof, stateSize } from './boards.mjs';
import { sheet } from './vector.mjs';

const args=process.argv.slice(2);
if(args.length>1 || (args.length && args[0]!=='--active')) throw new Error('Usage: node tools/specialists/build.mjs [--active]');
const active=args[0]==='--active';

async function rasterProof(skins) {
  const chips = new Map();
  const layers = [];
  for (const {role,state,size,left,top} of samples()) {
    const key = [role,state,size].join('/');
    if (!chips.has(key)) {
      const data = await sharp(skins.get(role+'/'+state)).resize(size,size).png().toBuffer();
      chips.set(key,data);
    }
    layers.push({ input:chips.get(key), left, top });
  }
  return sharp(render(stateProof(),stateSize[0],fonts)).composite(layers).png().toBuffer();
}

// Generate through the same public entry points as tools/build.mjs. The review receipt stays immutable.
async function build() {
  const files = new Map();
  const skins = new Map();
  for (const role of roles) {
    for (const state of states) {
      const key = role+'/'+state;
      const svg = pet(role,state);
      const data = render(svg,256);
      files.set(key+'.svg',svg);
      files.set(key+'.png',data);
      if (!active) skins.set(key,data);
    }
    files.set(role+'/'+role+'.skin.json',JSON.stringify(skin(role),null,2)+'\n');
    if (active) continue;
    const studies = 'studies/'+role+'/';
    for (const angle of ['front','side','back','tool']) {
      const art = angle==='tool' ? tool(role) : view(role,angle);
      files.set(studies+angle+'.svg',sheet(system.profiles[role].pet+' / '+angle,128,128,art));
    }
    const board = guide(role);
    files.set('guides/'+role+'.svg',board);
    files.set('guides/'+role+'.png',render(board,guideSize[0],fonts));
  }
  if (active) {
    const {sha256}=JSON.parse(read('specialists/review.json'));
    for (const [name,data] of files) {
      const hash=createHash('sha256').update(data).digest('hex');
      if (sha256[name]!==hash) throw new Error('R2 artwork mismatch: '+name);
    }
  } else {
    files.set('proof.png',render(proof(),proofSize[0],fonts));
    files.set('states.png',await rasterProof(skins));
  }
  const target=active?'pets/':'specialists/';
  for(const [name,data] of files) save(target+name,data);
  console.log(product+' / '+roles.length*states.length+' poses, '+files.size+' files in studio/'+target);
}

await build();
