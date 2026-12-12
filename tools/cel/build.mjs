import {out,draw,sharp,ids,states,root} from './env.mjs';
import {G} from './ink.mjs';
import {human} from './actor.mjs';
import {pet} from './pets.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

sharp.concurrency(2);
const jobs=ids.flatMap(id=>states.map(state=>[id,state]));
const seen=new Set();
async function build(id,state){
  const actor=['mcp','cua'].includes(state)?pet:human;
  if(!['success','failed'].includes(state)){
    // t=1 is tested, never written to the sheet.
    const ends=await Promise.all([0,1].map(t=>draw(actor(id,state,t)).raw().toBuffer()));
    const max=ends[0].reduce((n,v,i)=>Math.max(n,Math.abs(v-ends[1][i])),0);
    assert(max<=1,`Discontinuous pose ${id}/${state}: ${max}`);
  }
  const sheet=Buffer.alloc(1536*1280*4);
  for(let i=0;i<120;i++){
    const art=G(5,5,0,actor(id,state,i/120),246/256);
    const tile=await draw(art,384).resize(120).raw().toBuffer();
    for(let j=0;j<120;j++){
      for(const p of [j,j+119*120,j*120,j*120+119]){
        assert.ok(tile[p*4+3]<90,`Clipping ${id}/${state}/${i}: ${p}`);
      }
      const offset=((128*Math.floor(i/12)+4+j)*1536+128*(i%12)+4)*4;
      tile.copy(sheet,offset,j*480,j*480+480);
    }
    const hash=createHash('sha256').update(tile).digest('hex');
    assert(!seen.has(hash),`Duplicate raw cel ${id} ${state} ${i}`);
    seen.add(hash);
  }
  const bytes=await sharp(sheet,{raw:{width:1536,height:1280,channels:4}})
    .webp({quality:82,alphaQuality:100,smartSubsample:true,effort:5}).toBuffer();
  mkdirSync(join(out,id),{recursive:true});
  writeFileSync(join(out,id,state+'.webp'),bytes);
  console.log(id,state,bytes.length);
}
async function worker(){
  while(jobs.length)await build(...jobs.shift());
}
await Promise.all([worker(),worker(),worker(),worker()]);
assert.equal(seen.size,3600);
// Use the existing byte-for-byte manifest and seam contract. Never invoke Maya frame conversion.
execFileSync(process.execPath,['tools/atlas.mjs','.','ledger'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['tools/cel/check.mjs'],{cwd:root,stdio:'inherit'});