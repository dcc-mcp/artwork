import sharp from 'sharp';
import { png, read, svg, system } from '../art.mjs';
import { digest } from '../snapshot.mjs';
import { subjects } from './assets.mjs';
import { catalog, host, masterPath, themes } from './layout.mjs';
import { at, b, blue, navy, s, white } from './drawing.mjs';
import { ink, lettering } from './lettering.mjs';

const archive = '../backup/2026-12-12/collections/adapters/';
const inventory = JSON.parse(read(archive+'families.json'));
export function baseline(id) {
  const path = `families/${id}/svg/light.svg`;
  const entry = inventory.assets.find(row => row.local_path === path);
  const bytes = read(archive + path);
  if (!entry || digest(bytes)!==entry.sha256) throw Error('Unverified archive artwork ' + id);
  return {entry,bytes};
}

function sheet(width,height,title) {
  const layers = [];
  let lines = '';
  const place = (source,px,left,top) => layers.push({input:png(source,px),left,top});
  const add = src => {lines+=src;};
  const finish = () => sharp(png(svg(title,width,height,b(0,0,width,height,0,white)+lines),width))
    .composite(layers).png({compressionLevel:9}).toBuffer();
  return {add,place,finish};
}

function label(text,x,y,size,limit=Infinity,color=navy) {
  const {svg:body,width} = lettering(text,color,5.3);
  return at(x,y,body,Math.min(size/32,limit/width));
}

export function collection(files) {
  const rows = Math.ceil((subjects.length-4)/5);
  const page=sheet(2544,1392+rows*244,'DCC Buddy adapter studies');
  page.place(read(masterPath('light')),544,32,24);
  page.add(ink('Adapter workflows',blue,656,109,902,80)+
    label(`${subjects.length} hosts`,1760,65,31,286)+s('M2080 58V108',system.theme.light.line,4)+
    label(`${catalog.total} catalog keys`,2124,65,31,366));
  subjects.forEach((id,i)=>{
    const hero = i<4;
    const mode = themes[(hero ? i+Math.floor(i/2) : i)%2];
    const x = hero ? 32+(i%2)*1280 : 32+((i-4)%5)*500;
    const y = hero ? 192+Math.floor(i/2)*590 : 1384+Math.floor((i-4)/5)*244;
    page.place(files.get(id+'/lockup-'+mode+'.svg'),hero?1200:480,x,y);
  });
  return page.finish();
}

export function comparison(files) {
  const page=sheet(1304,1760,'DCC Buddy adapter review');
  page.add(ink('Adapter review',navy,40,80,710,65)+label('600 px',949,46,35,271,blue));
  ['maya','blender','houdini','3dsmax'].forEach((id,i)=>{
    themes.forEach((mode,j)=>page.place(files.get(id+'/lockup-'+mode+'.svg'),600,36+j*632,121+i*304));
  });
  page.add(s('M36 1345H1268',system.theme.light.line,3)+
    label('Archive',36,1377,24,173,blue)+label('Houdini and 3ds Max',238,1377,24,548)+
    label('Family v2',1021,1377,24,208));
  ['houdini','3dsmax'].forEach((id,i)=>page.place(baseline(id).bytes,600,36+i*632,1441));
  return page.finish();
}

export function sizes(files) {
  const rows=Math.ceil(subjects.length/3);
  const page=sheet(1740,394+rows*72,'DCC Buddy compact and small sizes');
  page.add(ink('Compact layouts',navy,32,74,633,56)+label('320 px',727,43,27,184,blue)+
    label('16   32   48 px',1260,43,27,382,blue));
  ['maya','blender'].forEach((id,i)=>themes.forEach((mode,j)=>
    page.place(files.get(id+'/compact-'+mode+'.svg'),320,32+i*848+j*338,111)));
  subjects.forEach((id,i)=>{
    const x=27+Math.floor(i/rows)*567, y=375+i%rows*72;
    page.add(label(host(id).name,x,y+20,17,205));
    themes.forEach((mode,j)=>{
      const base=x+222+j*158;
      page.add(b(base,y,153,60,8,system.theme[mode].canvas));
      [16,32,48].forEach((px,k)=>page.place(files.get(id+'/icon-'+mode+'.svg'),px,
        base+[12,47,94][k],y+30-px/2));
    });
  });
  return page.finish();
}
