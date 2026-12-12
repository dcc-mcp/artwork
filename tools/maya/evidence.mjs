/** Assemble review evidence only after the completed turntables have been decoded. */
import sharp from 'sharp';
import {join,resolve} from 'node:path';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {base} from '../art.mjs';
import {execFileSync} from 'node:child_process';

const work=resolve(process.argv[2]), root=join(base,'production/maya');
const dst=join(root,'review');
mkdirSync(dst,{recursive:true});
const receipt=JSON.parse(readFileSync(join(root,'verification.json')));
const sum=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const groups=[['figures','base-figures','proof-figures'],['props','base-props','proof-props'],
  ['ensemble','base-ensemble','proof-ensemble'],['cycles','sweep-a','final-clay','sweep-c']];
const records={version:1,appearance:'Three rigged assistants, a set of six accessories, and assembled views',
  camera:'Orthographic, positive Y spin for individual subjects, orbit around the assembled cast',
  source:'The three single rigs use the same neutral meshes as the three-subject assembly.',
  files:{},groups:[]};
for(const name of ['DccBuddy_rig','DccBuddy_performance','XiaoL_rig','XiaoX_rig','XiaoC_rig']){
  const file=name+'.mb';
  const sha=sum(join(root,'scenes',file));
  if(sha!==receipt[file]?.sha256)throw Error('Changed scene '+file);
  records.files[file]=sha;
}
for(const [take,...versions] of groups){
  const captures=[];
  for(const [idx,sub] of versions.entries()){
    const src=join(work,sub);
    const entry=JSON.parse(readFileSync(join(src,'review.json')));
    const stage=idx===0?'before':idx===versions.length-1?'after':'interim';
    const id=take+'-'+stage;
    const original=join(src,'turn.mp4');
    const sourceSha=stage==='before'&&take!=='cycles'?sum(join(work,'baseline.mb')):records.files[entry.source];
    if(!sourceSha||sourceSha!==entry.sourceSha256||sum(original)!==entry.sha256)throw Error(id);
    const info=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries',
      'stream=width,height,nb_read_frames,duration,codec_name','-of','json',original])).streams[0];
    if(Object.keys(info).some(k=>info[k]!==entry.probe[k]))throw Error(id+' metadata');
    const tiles=[];
    for(let i=0;i<12;i++){
      const sample=entry.samples[i];
      const name=join(src,'view-'+String(i).padStart(2,'0')+'.png');
      if(sum(name)!==sample.sha256||sample.degree!==30*i||sample.frame!==i*Number(info.nb_read_frames)/12)throw Error(name);
      const input=await sharp(name).resize(624,351).png().toBuffer();
      const left=10+634*(i%3),top=10+Math.floor(i/3)*361;
      tiles.push({input,left,top});
      const s='<svg xmlns="http://www.w3.org/2000/svg" width="96" height="37"><rect fill="#102544" width="96" height="37" rx="5"/><text fill="#FFFFFF" x="48" y="26" font-size="21" text-anchor="middle" font-family="Consolas" font-weight="700">'+sample.degree+'°</text></svg>';
      tiles.push({input:Buffer.from(s),left:left+7,top:top+7});
    }
    await sharp({create:{width:1912,height:1454,channels:3,background:'#F0F5FA'}})
      .composite(tiles).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(join(dst,id+'.jpg'));
    copyFileSync(original,join(dst,id+'.mp4'));
    const record={...entry,stage,video:id+'.mp4',proof:id+'.jpg',proofSha256:sum(join(dst,id+'.jpg'))};
    if(take==='cycles'){
      record.lighting='Studio cyclorama, four softboxes, AgX';
      record.elevation=[9,7,10.4][idx];
      record.widthMetres=[5.2,5.4,5.4][idx]
    }else{
      record.elevation={figures:3,props:7,ensemble:12}[take];
      record.widthCm=take==='figures'?495:510
    }
    captures.push(record);
  }
  records.groups.push({take,captures});
}
writeFileSync(join(dst,'orbits.json'),JSON.stringify(records,null,2)+'\n');
console.log('Bound',Object.keys(records.files).length,'Maya documents to',records.groups.flatMap(g=>g.captures).length,'orbit proofs');
