import { at, group, ink, line, oval, part, path } from './vector.mjs';

const node = (x,y,r) => oval(x,y,r,r,ink);
const glyph = {
  model: line('M-12 -7L0 -13L12 -7V7L0 13L-12 7ZM-12 -7L0 -1L12 -7M0 -1V13',ink,3.3),
  rig: line('M-12 6L0 -6L12 6',ink,4.2)+node(-12,6,4.5)+node(0,-6,5)+node(12,6,4.5),
  skin: path('M-4 0Q-3 -2 9 -13Q13 -15 14 -11Q14 -9 2 3Z',ink)
    + path('M-5 2Q0 2 0 7C0 14 -9 13 -15 13C-10 10 -12 3 -5 2Z',ink),
  anim: line('M-17 0H17',ink,3.5)+path('M-10 0L0 -10L10 0L0 10Z',ink),
  param: line('M-9 8A12 12 0 1 1 9 8M0 3L6 -5',ink,4),
  lookdev: path('M-12 0A12 12 0 1 1 12 0A12 12 0 1 1 -12 0M-7 -6A9.3 9.3 0 0 0 7 6A15 15 0 0 1 -7 -6',ink),
  code: line('M-6 -8L-14 0L-6 8M6 -8L14 0L6 8',ink,4),
};
export const prop = role => part('tool',glyph[role]);
// Only the tool moves within a work pose. Zero phase preserves the reviewed master.
function toolMotion(role,t) {
  switch(role) {
    case 'model': return `translate(0 ${-3*t}) rotate(${9*t})`;
    case 'rig': return `rotate(${16*t} -12 6)`;
    case 'skin': return `translate(${-3*t} ${2*t}) rotate(${-13*t})`;
    case 'anim': return `translate(${5*t} 0)`;
    case 'param': return `rotate(${22*t})`;
    case 'lookdev': return `translate(0 ${-4*t})`;
    case 'code': return `scale(${1+.13*t} 1)`;
  }
}
export function inUse(role,beat=0) {
  const [x,y] = {model:[96,85],rig:[92,85],skin:[90,92],anim:[87,85],
    param:[91,88],lookdev:[94,88],code:[94,86]}[role];
  const drawing=prop(role);
  return at(x,y,beat ? group(toolMotion(role,beat),drawing) : drawing,.8);
}
