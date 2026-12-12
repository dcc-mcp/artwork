import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

export const base = fileURLToPath(new URL('../studio/', import.meta.url));
export const read = name => readFileSync(join(base, name));
export const system = JSON.parse(read('system.json'));
export function save(name, data) {
  const dest = join(base, name);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, typeof data === 'string' ? data.trim() + '\n' : data);
}
export function svg(title, width, height, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" stroke-linejoin="round" stroke-linecap="round">
<title>${title}</title>
${body}
</svg>\n`;
}
export const group = (x,y,content,scale=1) => `<g transform="translate(${x} ${y}) scale(${scale})">${content}</g>`;
export const path = (d,fill='none',stroke='none',w=0) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
export const rect = (x,y,w,h,r,fill,stroke='none',s=0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${s}"/>`;
export const oval = (x,y,rx,ry,fill,stroke='none',s=0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${s}"/>`;
export const png = (source, width, font={loadSystemFonts:false}) =>
  new Resvg(source, {fitTo:{mode:'width',value:width}, font}).render().asPng();
