import { system } from '../art.mjs';
export { system };

export const studio = new URL('../../studio/', import.meta.url);
export const { ink } = system.color;
export const roles = ['model', 'rig', 'skin', 'anim', 'param', 'lookdev', 'code'];
export const states = [...new Set(Object.values(system.statusArt))];

// The second ink describes the return of the same surface. No gradients or paint servers.
const returns = {
  model:'#6498DA', rig:'#9781D2', skin:'#58B599', anim:'#DD708A',
  param:'#DC9847', lookdev:'#E78050', code:'#CF689F',
};

export function palette(role) {
  if (!roles.includes(role)) throw new RangeError('Unknown specialist '+role);
  return { shell:system.profiles[role].shell, shade:returns[role], ink };
}

const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export const part = (name,art) => `<g data-part="${name}">${art}</g>\n`;
export const group = (transform,art) => `<g transform="${transform}">${art}</g>`;
export const at = (x,y,art,scale=1) => group(`translate(${x} ${y}) scale(${scale})`,art);
export const path = (d,color) => `<path fill="${color}" d="${d}"/>`;
export const oval = (x,y,rx,ry,color) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}"/>`;
export const line = (d,color=ink,width=3) => `<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
export const box = (x,y,w,h,c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
export const sheet = (title,w,h,art) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<title>${escape(title)}</title>
${art}
</svg>\n`;
