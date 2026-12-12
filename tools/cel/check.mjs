import {root,out,sharp,ids,states,system} from './env.mjs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

execFileSync(process.execPath,['tools/atlas.mjs','.','verify'],{cwd:root,stdio:'inherit'});
const manifest=readFileSync(join(out,'manifest.json'));
const data=JSON.parse(manifest);
assert.equal(data.parent,system.version);
assert.deepEqual(data.dispatch,['mcp','cua']);
assert.deepEqual(data.oneShot,['success','failed']);
let bytes=manifest.length,minMargin=128;
const hashes=new Set();
for(const id of ids)for(const state of states){
  const file=join(out,id,state+'.webp');
  const {data:rgba,info}=await sharp(file).raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height,info.channels],[1536,1280,4]);
  bytes+=data.actors[id][state].bytes;
  for(let i=0;i<120;i++){
    const tile=Buffer.alloc(128*128*4);
    let translucent=0;
    for(let y=0;y<128;y++){
      const pos=4*(1536*(128*Math.floor(i/12)+y)+128*(i%12));
      rgba.copy(tile,y*512,pos,pos+512);
      for(let x=0;x<128;x++){
        const j=y*512+x*4;
        const a=tile[j+3];
        if(a){
          minMargin=Math.min(minMargin,x,127-x,y,127-y);
          if(a<255)translucent++;
        }else tile.fill(0,j,j+3);
      }
    }
    assert(translucent>100);
    hashes.add(createHash('sha256').update(tile).digest('hex'));
  }
}
assert.equal(hashes.size,3600);
assert(minMargin>=2);
assert(bytes<20000000);
console.log(JSON.stringify({bytesWithManifest:bytes,uniqueVisibleRGBA:hashes.size,minMargin}));