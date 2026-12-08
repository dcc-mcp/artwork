// Render the review sheet from the archived parents, current geometry and actual export pixels.
// Run after `node tools/export.mjs`. No origin outside the artwork tree is needed.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const read = (path) => readFileSync(new URL('../' + path, import.meta.url));
const catalog = JSON.parse(read('catalog.json'));
const { colors } = JSON.parse(read('palette.json'));
const { ink, process: cyan, ice, signal, ground } = colors;
const shape = (svg, body, insert) => {
  const ds = [...String(svg).matchAll(/<path\b[^>]*?\sd="([^"]+)"/g)].map((m) => m[1]);
  if (ds.length !== 2) throw Error('Proof expects exactly two filled paths');
  return `<path fill="${body}" d="${ds[0]}"/><path fill="${insert}" d="${ds[1]}"/>`;
};
const place = (piece, x, y, size) => `<g transform="translate(${x} ${y}) scale(${size / 96})">${piece}</g>`;
const type = (x, y, size, value, fill = ink, weight = 400, spacing = 0) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" letter-spacing="${spacing}">${value}</text>`;
const minor = (x,y,s) => type(x,y,11,s,'#4D6373',600,1.05);
const raster = (role, size, x,y) => `<image x="${x}" y="${y}" width="${size}" height="${size}" xlink:href="data:image/png;base64,${read(`exports/${role}/app-${size}.png`).toString('base64')}"/>`;
const cols = ['server','client'].map((role,i) => {
  const meta = catalog.roles[role], master = read(meta.source), parent = read(meta.parent), x = 42 + 533 * i;
  return `<g transform="translate(${x} 0)">
    ${minor(0,145,`0${i+1}  /  ${meta.name.toUpperCase()}`)}${type(0,186,37,i ? 'Client' : 'Server',ink,700,-1.15)}
    <rect y="204" width="515" height="195" fill="${ground}"/>${place(shape(master,ice,signal),174,212,176)}
    ${minor(0,430,'ORIGINAL')}${minor(123,430,'ONE INK')}${minor(257,430,'NATIVE APP ICONS')}
    ${place(shape(parent,ink,cyan),5,448,66)}${place(shape(master,ink,ink),127,448,66)}
    ${[16,32,48].map((size,j)=>raster(role,size,[261,326,412][j],505-size) + type([258,326,418][j],525,11,`${size} px`,'#4D6373')).join('')}
    <path d="M102 424v91m127-91v91" stroke="#D8E2E7"/>
  </g>`;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1132" height="612" viewBox="0 0 1132 612">
  <rect width="1132" height="612" fill="#FFFFFF"/><g font-family="DejaVu Sans,Segoe UI,Arial,sans-serif">
  ${minor(42,40,'DCC-MCP   /   ARTWORK LIBRARY')}${type(42,89,36,'One family, two roles',ink,700,-1.45)}${type(873,85,12,`ROLE PROOF   /   ${catalog.revision}`,'#4D6373',600)}
  <path d="M42 110h1048M42 551h1048" stroke="#BDCBD2"/>${cols.join('')}
  ${minor(42,583,'ROLE PALETTE')}${['ink','process','ground','ice','signal'].map((key,j)=>`<rect x="${184+j*154}" y="568" width="22" height="22" fill="${colors[key]}"/>`+type(214+j*154,584,12,key.toUpperCase(),'#4D6373')).join('')}
  </g></svg>`;
const output = fileURLToPath(new URL('role-pair.png', import.meta.url));
const r = spawnSync('magick', ['-background','white','svg:-','-colorspace','sRGB','-strip','-depth','8',output], { input: svg, encoding: 'utf8' });
if (r.error || r.status !== 0) throw (r.error || Error(r.stderr));
console.log(output);
