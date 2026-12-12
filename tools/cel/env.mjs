import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {readFileSync} from 'node:fs';
import {svg} from './ink.mjs';
export const root=fileURLToPath(new URL('../../',import.meta.url));
export const art=resolve(process.env.CEL_ART||root);
const dep=createRequire(join(art,'package.json'));
export const sharp=dep('sharp');
export const {Resvg}=dep('@resvg/resvg-js');
export const system=JSON.parse(readFileSync(join(art,'studio/system.json')));
export const ids=['classic','fold','chick'];
export const states=['idle','thinking','searching','executing','waiting','success','failed','speaking','mcp','cua'];
export const out=join(root,'studio/portraits/motion');
export function draw(body,w=256){
  const rgba=new Resvg(svg(body,w),{font:{loadSystemFonts:false}}).render().pixels;
  return sharp(rgba,{raw:{width:w,height:w,channels:4}});
}