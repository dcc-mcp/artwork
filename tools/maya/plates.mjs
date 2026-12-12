// Linear Maya hardware plates → display-ready sRGB PNGs for StageCut.
import sharp from 'sharp';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {Resvg} from '@resvg/resvg-js';
import {availableParallelism} from 'node:os';

const root=resolve(process.argv[2]);
const orbit=process.argv.includes('--orbit');
const timeline=orbit? {frames:readdirSync(join(root,'plates')).filter(f=>/^shot-\d+\.png$/.test(f)).sort()
  .map(f=>({file:'plates/'+f}))}:JSON.parse(readFileSync(join(root,'manifest.json')));
const take=orbit? await (async()=>{
  const {width,height}=await sharp(join(root,timeline.frames[0].file)).metadata();
  return {dimensions:[width,height]};
})():JSON.parse(readFileSync(join(root,'evidence.json')));
const [width,height]=take.dimensions;
const name=process.argv[3]||'display';
const dest=join(root,name);
const hasBoneMesh=take.events?.some(e=>e.id==='bone_view');
if(existsSync(dest)) throw Error('Use a fresh display directory');
mkdirSync(dest);
const start=Date.now();
const curve=Array.from({length:256},(_,i)=>{
  const f=i/255;
  return Math.round(255*(f<.0031308?12.92*f:1.055*f**(1/2.4)-.055));
});
const backdrop=new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice"><defs>
  <radialGradient id="sky" cx=".5" cy=".36" r=".84"><stop stop-color="#526988"/><stop offset="1" stop-color="#132744"/></radialGradient>
  <pattern id="dots" patternUnits="userSpaceOnUse" width="40" height="40"><circle cx="1.2" cy="1.2" r="1.1" fill="#D9F4FF" opacity=".16"/></pattern>
  </defs><rect width="1920" height="1080" fill="url(#sky)"/>
  <rect width="1920" height="1080" fill="url(#dots)"/>
  </svg>`).render().pixels;
let current=0;
sharp.concurrency(2);
async function render(){
  while(current<timeline.frames.length){
    const item=timeline.frames[current++];
    const {data,info}=await sharp(join(root,item.file)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    if(info.width!==width || info.height!==height)throw Error(item.file);
    const jointOnly=!orbit && !hasBoneMesh && item.epochSeconds>=take.events.find(e=>e.id==='skeleton').frame/take.fps &&
      item.epochSeconds<take.events.find(e=>e.id==='morphs').frame/take.fps-1.32-.5/take.fps;
    for(let k=0;k<data.length;k+=4){
      const opacity=data[k+3]/255;
      if(!opacity){
        data[k]=backdrop[k];data[k+1]=backdrop[k+1];data[k+2]=backdrop[k+2];
      } else if(jointOnly) {
        const v=Math.min(1,opacity*1.8);
        for(let j=0;j<3;j++)data[k+j]=Math.round([113,231,255][j]*v+(1-v)*backdrop[k+j]);
      } else {
        for(let j=k;j<k+3;j++)data[j]=Math.round(curve[data[j]]*opacity+(1-opacity)*backdrop[j]);
      }
      data[k+3]=255;
    }
    item.file=item.file.replace(orbit?'plates/':'raw/',name+'/');
    await sharp(data,{raw:{width,height,channels:4}}).removeAlpha().png({compressionLevel:2}).toFile(join(root,item.file));
  }
}
await Promise.all(Array.from({length:Math.min(4,availableParallelism())},render));
writeFileSync(join(root,name==='display'?'plates.json':name+'.json'),JSON.stringify(timeline,null,2));
console.log('Verified sRGB plate dimensions',width,height,timeline.frames.length,(Date.now()-start)/1000);
