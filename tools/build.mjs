import { read, save, system, png, svg } from './art.mjs';
import { symbol, wordmark, app, motif } from './identity.mjs';
import { pet, skin } from './pets.mjs';
import { makeIco, appSizes } from '../backup/2026-12-12/tools/icons.mjs';

for (const id of ['family','desktop','buddy']) {
  const base='brand/'+id+'/';
  for (const theme of ['light','dark','mono']) {
    save(base+'mark-'+theme+'.svg',svg(system.products[id],96,96,symbol(id,theme)));
    save(base+'lockup-'+theme+'.svg',wordmark(id,theme));
  }
  const tile=app(id);
  save(base+'app.svg',tile);
  const icons={};
  for (const size of appSizes) {
    const file='app-'+size+'.png';
    icons[file]=png(tile,size);
    save(base+file,icons[file]);
  }
  save(base+'app.ico',makeIco(icons));
}
for (const theme of ['light','dark','currentcolor']) {
  const master='dcc-mcp-wordmark-'+theme+'.svg';
  const src=wordmark('family',theme==='currentcolor'?'mono':theme);
  save('brand/family/'+master,theme==='currentcolor'?src.replaceAll(system.color.ink,'currentColor'):src);
}
for(const host of system.hosts) {
  for(const [theme, colors] of Object.entries(system.theme)) {
    save('ui/workflows/'+host.type+'-'+theme+'.svg',svg(host.task,48,48,motif(host.type,colors.text)));
  }
}
for(const id of Object.keys(system.profiles)) {
  for(const slot of new Set(Object.values(system.statusArt))) {
    const frame=pet(id,slot);
    save('pets/'+id+'/'+slot+'.svg',frame);
    save('pets/'+id+'/'+slot+'.png',png(frame,256));
  }
  save(system.profiles[id].skin,JSON.stringify(skin(id),null,2));
}

const declarations = (pairs) => Object.entries(pairs).map(([k,v]) =>
  '  --dcc-'+k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+': '+v+';').join('\n');
const px = (prefix,list) => Object.fromEntries(list.map(n=>[prefix+'-'+n,n+'px']));
const {layout,motion,theme}=system;
const dimensions={...px('space',layout.space),...px('radius',layout.radius),...px('type',layout.type),
  ...Object.fromEntries(layout.type.map((n,i)=>['leading-'+n,layout.lineHeight[i]+'px'])),
  target:layout.target+'px',focusWidth:layout.focusWidth+'px',focusOffset:layout.focusOffset+'px'};
const timing = reduced => ({press:(reduced?motion.reducedMs:motion.pressMs)+'ms',
  enter:(reduced?motion.reducedMs:motion.enterMs)+'ms',panelTime:(reduced?motion.reducedMs:motion.panelMs)+'ms'});
save('ui/tokens.css',`/* Generated from studio/system.json */
:root {
${declarations({...dimensions,...timing(false),ease:motion.ease})}
}
:root, [data-dcc-theme="light"] {
${declarations(theme.light)}
}
[data-dcc-theme="dark"] {
${declarations(theme.dark)}
}
@media (prefers-reduced-motion: reduce) {
  :root {
${declarations(timing(true))}
  }
}`);
