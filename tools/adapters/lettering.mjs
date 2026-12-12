// Geometric, mixed-case captions. One set of pen strokes for every software name.
// The DCC Buddy signature is a separate, unedited SVG.
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { base } from '../art.mjs';

const bowl = 'M21 20.5C21 5.3 0 5.3 0 20.5S21 35.7 21 20.5Z';
const stem = 'M0 20Q1 9 10 9Q19 9 19 19V34';
const alphabet = {
  A: [29, 'M0 34L13 1H16L29 34M6 23H23'],
  B: [23, 'M0 0H12C25 0 25 15 12 15H0H13C27 15 27 32 13 32H0Z'],
  C: [26, 'M26 5C17 -6 0 -1 0 16S17 38 26 27'],
  D: [25, 'M0 0H9C31 0 31 32 9 32H0Z'],
  E: [22, 'M22 0H0V32H22M0 15H19'],
  F: [21, 'M21 0H0V34M0 15H18'],
  G: [28, 'M27 5C17 -6 0 -1 0 16S18 36 28 28V17H15'],
  H: [24, 'M0 -2V34M24 -2V34M0 15H24'],
  I: [0, 'M0 -2V34'],
  K: [24, 'M0 -2V34M23 -1L1 20M10 12L24 34'],
  L: [21, 'M0 -2V32H21'],
  M: [32, 'M0 34V0H2L16 22L30 0H32V34'],
  N: [26, 'M0 34V0H2L24 32H26V-2'],
  O: [29, 'M14.5 -.5C-5 -.5 -5 32.5 14.5 32.5S34 -.5 14.5 -.5Z'],
  P: [22, 'M0 34V0H11C26 0 26 19 11 19H0'],
  R: [23, 'M0 34V0H11C26 0 26 18 11 18H0M11 18L23 34'],
  S: [23, 'M22 4C16 -3 1 -2 1 7C1 18 22 13 22 24C22 34 7 35 0 28'],
  T: [26, 'M0 0H26M13 0V34'],
  U: [25, 'M0 -2V19C0 37 25 37 25 19V-2'],
  V: [29, 'M0 -2L13 32H16L29 -2'],
  W: [41, 'M0 -2L9 32H11L20.5 5L30 32H32L41 -2'],
  X: [26, 'M0 -2L26 34M26 -2L0 34'],
  Z: [23, 'M0 0H23L0 32H23'],
  a: [21, bowl + 'M21 7V34'],
  b: [21, bowl + 'M0 -3V34'],
  c: [19, 'M19 13C13 5 0 9 0 20.5S13 36 19 28'],
  d: [21, bowl + 'M21 -3V34'],
  e: [20, 'M0 20H20C20 5 0 5 0 20C0 32 11 36 19 29'],
  f: [15, 'M5 34V7Q5 -2 16 0M0 10H15'],
  g: [21, bowl + 'M21 7V31C21 44 9 46 2 40'],
  h: [19, 'M0 -3V34' + stem],
  i: [1, 'M.5 7V34', .5],
  k: [19, 'M0 -3V34M19 7L0 24M8 17L20 34'],
  l: [0, 'M0 -3V34'],
  m: [33, 'M0 7V34M0 19Q1 9 9 9Q16 9 16 19V34M16 19Q17 9 25 9Q33 9 33 19V34'],
  n: [19, 'M0 7V34' + stem],
  o: [21, bowl],
  p: [21, bowl + 'M0 7V44'],
  q: [21, bowl + 'M21 7V44'],
  r: [13, 'M0 7V34M0 21Q1 9 13 9'],
  s: [17, 'M16 12C11 7 1 8 1 14C1 22 17 18 17 26C17 33 6 34 0 29'],
  t: [15, 'M5 1V25Q5 34 15 31M0 10H15'],
  u: [19, 'M0 7V22Q0 32 9 32Q18 32 19 21M19 7V34'],
  v: [22, 'M0 7L10 32H12L22 7'],
  w: [33, 'M0 7L8 32H9L16.5 12L24 32H25L33 7'],
  x: [20, 'M0 7L20 34M20 7L0 34'],
  y: [22, 'M0 7L11 32M22 7L10 36Q7 45 0 43'],
  z: [18, 'M0 10H18L0 31H18'],
  0: [22, 'M11 0C-4 0 -4 32 11 32S26 0 11 0Z'],
  1: [12, 'M0 7L10 0V34'],
  2: [21, 'M0 6C6 -7 27 1 18 14L1 32H22'],
  3: [21, 'M1 4C8 -3 20 -1 20 7Q20 15 10 15H7H10C27 15 23 37 6 32Q2 31 0 28'],
  4: [24, 'M17 34V0H15L0 22H25'],
  5: [21, 'M21 0H3L2 14C22 6 28 32 11 32Q5 32 0 28'],
  6: [22, 'M18 0Q0 6 0 22C0 36 22 36 22 22S0 9 0 22'],
  7: [22, 'M0 0H22L6 33'],
  8: [22, 'M11 15C-2 15 -2 0 11 0S24 15 11 15C-4 15 -4 32 11 32S26 15 11 15Z'],
  9: [22, 'M4 32Q22 26 22 10C22 -4 0 -4 0 10S22 23 22 10'],
  ' ': [5, ''],
};

export function lettering(label, color, weight = 6) {
  let pen = 3, body = '';
  for (const char of label) {
    if (!alphabet[char]) throw Error('Missing caption glyph ' + char);
    const [width, d, dot] = alphabet[char];
    if (d) {
      const circle = dot == null ? '' : `<circle cx="${dot}" cy="-1.5" r="3.6" fill="${color}" stroke="none"/>`;
      body += `<g transform="translate(${pen} 0)"><path d="${d}"/>${circle}</g>`;
    }
    pen += width + 10;
  }
  return {width: pen - 7, svg: `<g aria-label="${label}" fill="none" stroke="${color}" stroke-width="${weight}" stroke-linecap="butt">${body}</g>`};
}

// Outlining at 1000 units per em keeps the local TTF's original integer coordinates.
const font = {fontFiles: [join(base, 'font/BuddyInkDisplay.ttf')], loadSystemFonts: false};
const cache = new Map();
export function ink(text, color, x, y, maxWidth, size = 54) {
  if (!/^[A-Za-z0-9 .+-]+$/.test(text)) throw Error('Check Buddy Ink coverage for ' + text);
  if (!cache.has(text)) {
    const src = `<svg xmlns="http://www.w3.org/2000/svg" width="30000" height="1800"><text x="0" y="1000" font-family="Buddy Ink Display" font-size="1000">${text}</text></svg>`;
    const shape = new Resvg(src, {font});
    const paths = [...shape.toString().matchAll(/<path [^>]* d="([^"]+)"/g)];
    if (!paths.length) throw Error('No Buddy Ink outlines');
    const d = paths.map(m => m[1]).join(' ').replace(/-?[\d.]+/g, n => Math.round(Number(n))).replace(/ ?([MLQCZ]) ?/g, '$1');
    const {x, width} = shape.getBBox();
    cache.set(text, {d, inset: Math.round(x), width: Math.ceil(width)});
  }
  const {inset, width, d} = cache.get(text);
  const scale = Math.min(size / 1000, maxWidth / width);
  return `<path aria-label="${text}" transform="translate(${x} ${y}) scale(${+scale.toFixed(6)}) translate(${-inset} -1000)" fill="${color}" d="${d}"/>`;
}
