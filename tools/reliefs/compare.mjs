// One row per azimuth. Only the 12 full-resolution video decodes are read here.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
const base=fileURLToPath(new URL('./.work/',import.meta.url));
const stages=['prior','before','second','after'];
const last=stages.indexOf(process.argv[2]);
if(last<1) throw Error('Expected before, second, or after');
stages.length=last+1;
const hash=b=>createHash('sha256').update(b).digest('hex');
const labels={prior:'P1',before:'R2   /   01',second:'R2   /   02',after:'R2   /   03'};
const probe={};
const width=stages.length===2?780:stages.length===3?600:540, height=width/2;
const caption=(a,b)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="29"><text x="10" y="21" fill="#D3E2ED" font-family="Consolas" font-size="17">${a} deg    ${labels[b]}</text></svg>`);
const out=join(base,'compare');
mkdirSync(out,{recursive:true});
for (let i=0;i<12;i+=3){
  const layers=[];
  for(let row=0;row<3;row++){
    const angle=(i+row)*30;
    const name=String(angle).padStart(3,'0');
    probe[name]={};
    for(const [j,stage] of stages.entries()){
      const f=readFileSync(join(base,stage,name+'.png'));
      const receipt=stage==='prior'?null:JSON.parse(readFileSync(join(base,stage,'audit.json')));
      if (receipt && receipt.video.medals.angles[i+row].pngSha256!==hash(f)) throw Error('Stale '+stage+'/'+name);
      const image=sharp(f);
      const {data,info}=await image.removeAlpha().raw().toBuffer({resolveWithObject:true});
      if(info.width!==1440||info.height!==720||info.channels!==3)throw Error('Wrong frame dimensions');
      const cells=[];
      for(let k=0;k<7;k++){
        const cx=(k%4+(k<4?.5:1))*360,cy=k<4?187:533;
        let xl=1440,xr=0,yt=720,yb=0,count=0;
        for(let y=cy-172;y<cy+172;y++)for(let x=cx-174;x<cx+174;x++){
          const n=(1440*y+x)*3;
          if(data[n]<56 || data[n]<data[n+2])continue;
          xl=Math.min(x,xl); xr=Math.max(x,xr); yt=Math.min(y,yt); yb=Math.max(y,yb); count++;
        }
        if(count<5000||xl<=cx-173||xr>=cx+173||yt<=cy-171||yb>=cy+171) throw Error('Check framing '+stage+'/'+name+'/'+k);
        cells.push({width:xr-xl+1,height:yb-yt+1,area:count});
      }
      probe[name][stage]={pngSha256:hash(f),rgb24Sha256:hash(data),cells};
      const left=j*width,top=row*(height+30);
      layers.push({input:caption(name,stage),left,top},{input:await image.resize(width).png().toBuffer(),left,top:top+29});
    }
  }
  await sharp({create:{width:stages.length*width,height:3*(height+30),channels:3,background:'#102544'}})
    .composite(layers).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(join(out,'angles-'+i+'.jpg'));
}
writeFileSync(join(out,'footprints.json'),JSON.stringify(probe,null,2)+'\n');
for (const key of Object.keys(probe).sort()) console.log(key,stages.map(s=>s+' '+probe[key][s].cells.map(c=>c.width).join('/')).join('  '));
