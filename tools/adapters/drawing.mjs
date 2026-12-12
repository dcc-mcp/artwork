// The illustration field is 540 x 440. Small diagrams have a separate 32 x 32 grid.
import { system, path, rect, oval } from '../art.mjs';
import { blend, contrast } from '../hosts/palette.mjs';

export const { ink: navy, cobalt: blue, signal: cyan } = system.color;
export const white = system.theme.light.panel;
// The surrounding workflow group owns the host selection color.
export const spot = 'currentColor';
export const ice = '#D5F3FF', sky = '#93DFF9', mid = '#629FEF', deep = '#153D86';
export const paper = 'url(#paper)', enamel = 'url(#enamel)', water = 'url(#water)';
export const p = path, b = rect, e = oval;
export const s = (d, color = navy, w = 5) => p(d, 'none', color, w);
export const o = (x,y,r,fill,color,w) => e(x,y,r,r,fill,color,w);
export const g = (transform, body) => `<g transform="${transform}">${body}</g>`;
export const at = (x,y,body,k = 1) => g(`translate(${x} ${y}) scale(${k})`, body);
export const fade = (opacity,body) => `<g opacity="${opacity}">${body}</g>`;
export const dash = (d, color, w = 3, pattern = '9 10') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-dasharray="${pattern}"/>`;
export const repeat = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
export const each = (points, fn) => points.map(pt => fn(...pt)).join('');
export const pin = (x,y,r = 8,fill = white,edge = navy) => o(x,y,r,fill,edge,4);
export const diamond = (x,y,r,fill = cyan,edge = navy,w = 4) =>
  at(x,y,p(`M0 -${r}L${r} 0L0 ${r}L-${r} 0Z`,fill,edge,w));
export const arrow = (x,y,angle,color = blue,size = 1) =>
  g(`translate(${x} ${y}) rotate(${angle}) scale(${size})`,p('M0 0L-23 -11L-18 0L-23 11Z',color,color,2));
export const shadow = (x,y,width) => fade(.14, e(x,y,width,13,navy));
export const clip = (id,d,body) =>
  `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${id})">${body}</g>`;
export const mirror = body => g('translate(540 0) scale(-1 1)',body);
// Derive a readable ink from the object highlight without changing the brand master.
function captionColor(highlight,bg,target) {
  for(let i=0; i<=20; ++i) {
    const color = blend(highlight,target,i/20);
    if(contrast(color,bg)>=4.75) return color;
  }
  throw Error('No accessible caption ink for ' + highlight);
}
export function colors(mode,highlight,hostAccent) {
  const dark = mode === 'dark';
  if (!dark && mode !== 'light') throw Error('Unknown color mode ' + mode);
  const {canvas:bg, text:fg} = system.theme[mode];
  return {
    bg,fg,highlight,
    accent:captionColor(highlight,bg,dark ? fg : '#000000'),
    reference:captionColor(hostAccent,bg,fg),
    guide: dark ? '#6585B0' : '#89AACE',
    rim: dark ? sky : navy, grid: dark ? '#284362' : '#D6E4F1',
  };
}
export const paints = `<defs>
<linearGradient id="paper" x2=".3" y2="1"><stop stop-color="${white}"/><stop offset="1" stop-color="${ice}"/></linearGradient>
<linearGradient id="enamel" x1=".2" y1="0" x2=".65" y2="1"><stop stop-color="${mid}"/><stop offset=".55" stop-color="${blue}"/><stop offset="1" stop-color="${deep}"/></linearGradient>
<linearGradient id="water" x2=".2" y2="1"><stop stop-color="${ice}"/><stop offset=".46" stop-color="${cyan}"/><stop offset="1" stop-color="${blue}"/></linearGradient>
</defs>`;
