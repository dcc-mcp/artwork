// No renderer or Git dependency. Check the exact bytes visible to consumers.
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

export const root=fileURLToPath(new URL('../',import.meta.url));
export const read=p=>readFileSync(join(root,p));
export const digest=b=>createHash('sha256').update(b).digest('hex');
export const json=p=>JSON.parse(read(p));

export function snapshot(dir) {
  const files=readdirSync(join(root,dir),{recursive:true,withFileTypes:true});
  if (files.some(f=>!f.isFile()&&!f.isDirectory())) throw Error('Unexpected file type');
  return files.filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name).slice(join(root,dir).length+1)
    .replaceAll('\\','/')).sort().map(name=>digest(read(dir+'/'+name))+' *'+name+'\n').join('');
}

if (process.argv[1]===fileURLToPath(import.meta.url)&&process.argv[2]==='--write') {
  writeFileSync(join(root,'studio.sha256'),snapshot('studio'));
}
