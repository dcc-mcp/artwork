// Shared vector primitives for the characters-r1 candidate study.
// Everything here is original 2D vector art; no external assets are read.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import { Resvg } from '@resvg/resvg-js';
import gifenc from 'gifenc';

export const sha = bytes => createHash('sha256').update(bytes).digest('hex');

export const C = {
  ink: '#2b2340', inkSoft: '#5a4d6b',
  paper: '#fffaf0', milk: '#fff6e5', ivory: '#fffef8',
  white: '#ffffff', shade: '#dfe9ee', shadeDeep: '#bfd4df',
  cyan: '#16b9e6', cyanLight: '#9ce8f5', cyanDeep: '#0c7fa8',
  cobalt: '#215ac4', gold: '#ffcb46', goldDeep: '#e9a52e',
  blush: '#f19d90', coral: '#e56550', amber: '#e9ad55',
  navy: '#26305f', navyLight: '#4a5b96', plum: '#392735',
  brown: '#7a4a32', skin: '#ffddbc', skinShade: '#e8ad88',
  mint: '#a3d8cf', violet: '#8b5cf6', bgLight: '#f3f7fb', bgDark: '#142338'
};

const paint = (f, s, w) => ` fill="${f}" stroke="${w ? s : 'none'}" stroke-width="${w}"/>`;
export const P = (d, f, s = C.ink, w = 3) => `<path d="${d}"` + paint(f, s, w);
export const F = (d, f) => `<path d="${d}"` + paint(f, f, 0);
export const L = (d, s = C.ink, w = 3) => `<path d="${d}"` + paint('none', s, w);
export const E = (x, y, rx, ry, f, s = C.ink, w = 3) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"` + paint(f, s, w);
export const O = (x, y, r, f, s = C.ink, w = 3) => E(x, y, r, r, f, s, w);
export const circle = O;
export const R = (x, y, a, b, r, f, s = C.ink, w = 3) =>
  `<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${r}"` + paint(f, s, w);
export const G = (x, y, deg, art, k = 1, h = Math.abs(k)) =>
  `<g transform="translate(${x} ${y}) rotate(${deg}) scale(${k} ${h})">${art}</g>`;
export const map = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
export const pair = f => f(-1) + f(1);

const grad = (id, stops, vertical = true) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">` +
  stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('') +
  '</linearGradient>';
const radial = (id, stops, cx = '50%', cy = '45%', r = '62%') =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">` +
  stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('') +
  '</radialGradient>';

export const defs = [
  grad('body', [[0, '#ffffff'], [0.55, '#fff8ea'], [1, '#e7eef0']]),
  grad('bodyB', [[0, '#ffffff'], [0.5, '#f0fbff'], [1, '#c4e8f2']]),
  grad('bodyC', [[0, '#fffef8'], [0.6, '#fff3df'], [1, '#e6ddd2']]),
  grad('horn', [[0, '#fff3c9'], [0.5, '#ffd15c'], [1, '#e79c31']]),
  grad('fin', [[0, '#a7eff4'], [0.55, '#3cc7e4'], [1, '#1078ad']]),
  grad('finBack', [[0, '#4f9fd8'], [1, '#26438f']]),
  grad('hair', [[0, '#4a5591'], [0.55, '#2f3a72'], [1, '#1d2350']]),
  grad('hairGold', [[0, '#fff3c2'], [0.55, '#ffd476'], [1, '#d89334']]),
  grad('cloth', [[0, '#93d8dd'], [0.6, '#5ea8bd'], [1, '#356c96']]),
  grad('clothGold', [[0, '#ffe28a'], [0.6, '#f6b93f'], [1, '#c67a25']]),
  grad('skinCG', [[0, '#ffe9d0'], [0.55, '#f8cba8'], [1, '#dda07e']]),
  grad('sky', [[0, '#eaf5fb'], [1, '#fff7e8']]),
  grad('night', [[0, '#20375a'], [1, '#101c33']]),
  radial('cheek', [[0, '#f19d90', 0.85], [1, '#f19d90', 0]]),
  radial('glow', [[0, '#ffe9a8', 0.9], [1, '#ffe9a8', 0]]),
  radial('faceCG', [[0, '#fff0dc'], [0.6, '#f7cda9'], [1, '#dda383']])
].join('');

export function doc(art, w = 256, h = w, view = `0 0 ${w} ${h}`, bg = null) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${view}" ` +
    `stroke-linecap="round" stroke-linejoin="round"><defs>${defs}</defs>` +
    (bg ? F(`M0 0H${w}V${h}H0Z`, bg) : '') + art + '</svg>';
}

export function raster(svgText) {
  const hasText = svgText.includes('<text');
  const { width, height, pixels } = new Resvg(svgText, {
    font: hasText
      ? {
          loadSystemFonts: true,
          defaultFontFamily: 'Noto Sans SC',
          sansSerifFamily: 'Noto Sans SC'
        }
      : { loadSystemFonts: false }
  }).render();
  return sharp(Buffer.from(pixels), { raw: { width, height, channels: 4 } });
}

export async function saveSvg(path, svgText) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, svgText, 'utf8');
  return sha(Buffer.from(svgText, 'utf8'));
}
export async function savePng(path, svgText, size) {
  mkdirSync(dirname(path), { recursive: true });
  let img = raster(svgText);
  if (size) img = img.resize(size.w, size.h, { fit: 'fill' });
  const bytes = await img.png().toBuffer();
  writeFileSync(path, bytes);
  return sha(bytes);
}

// Candidate-preview loops only: opaque themed background, hard GIF palette,
// seamless first/last phase. Not a WeChat submission master.
export async function saveLoop(path, frames, { side = 240, delay = 40, colors = 96 } = {}) {
  mkdirSync(dirname(path), { recursive: true });
  const samples = [];
  for (const svgText of frames) {
    samples.push(new Uint8Array(await raster(svgText).raw().toBuffer()));
  }
  const rgba = new Uint8Array(samples.length * side * side * 4);
  for (const [n, px] of samples.entries()) rgba.set(px, n * side * side * 4);
  const palette = gifenc.quantize(rgba, colors, { format: 'rgb565' });
  const table = new Uint8Array(65536);
  const gif = gifenc.GIFEncoder();
  for (const [n, px] of samples.entries()) {
    const out = new Uint8Array(side * side);
    for (let j = 0, i = 0; j < side * side; j++, i += 4) {
      const key = ((px[i] >> 3) << 11) | ((px[i + 1] >> 2) << 5) | (px[i + 2] >> 3);
      if (!table[key]) {
        let best = Infinity;
        for (let k = 0; k < palette.length; k++) {
          const c = palette[k];
          const err = (c[0] - px[i]) ** 2 + (c[1] - px[i + 1]) ** 2 + (c[2] - px[i + 2]) ** 2;
          if (err < best) { table[key] = k + 1; best = err; }
        }
      }
      out[j] = table[key] || 1;
    }
    gif.writeFrame(out, side, side, { palette: n === 0 ? [[0, 0, 0], ...palette] : null, delay, repeat: 0, dispose: 2 });
  }
  gif.finish();
  const bytes = Buffer.from(gif.bytes());
  writeFileSync(path, bytes);
  return sha(bytes);
}

export async function labeledSheet(path, tiles, cols, { w, h, bg = '#ffffff', labelH = 34, gap = 12, pad = 16, labelFill = '#fffef8' } = {}) {
  mkdirSync(dirname(path), { recursive: true });
  const rows = Math.ceil(tiles.length / cols);
  const W = pad * 2 + cols * w + (cols - 1) * gap;
  const H = pad * 2 + rows * (h + labelH) + (rows - 1) * gap;
  const composites = [];
  for (const [i, tile] of tiles.entries()) {
    const x = pad + (i % cols) * (w + gap);
    const y = pad + Math.floor(i / cols) * (h + labelH + gap);
    composites.push({ input: await raster(tile.svg).resize(w, h, { fit: 'fill' }).png().toBuffer(), left: x, top: y });
    if (tile.label) {
      const text = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${labelH}"><rect width="${w}" height="${labelH}" fill="${labelFill}"/><text x="${w / 2}" y="${labelH - 10}" text-anchor="middle" font-family="Noto Sans SC, Microsoft YaHei, PingFang SC, Hiragino Sans GB, sans-serif" font-size="17" fill="#2b2340">${tile.label}</text></svg>`;
      composites.push({ input: await raster(text).png().toBuffer(), left: x, top: y + h });
    }
  }
  const bytes = await sharp({ create: { width: W, height: H, channels: 4, background: bg } })
    .composite(composites).png().toBuffer();
  writeFileSync(path, bytes);
  return { sha: sha(bytes), width: W, height: H };
}

export async function contactSheet(path, tiles, cols, { w, h, bg = '#f3f7fb', gap = 12, pad = 16 } = {}) {
  mkdirSync(dirname(path), { recursive: true });
  const rows = Math.ceil(tiles.length / cols);
  const W = pad * 2 + cols * w + (cols - 1) * gap;
  const H = pad * 2 + rows * h + (rows - 1) * gap;
  const composites = [];
  for (const [i, tile] of tiles.entries()) {
    const x = pad + (i % cols) * (w + gap);
    const y = pad + Math.floor(i / cols) * (h + gap);
    composites.push({ input: await raster(tile.svg).resize(w, h, { fit: 'fill' }).png().toBuffer(), left: x, top: y });
  }
  const bytes = await sharp({ create: { width: W, height: H, channels: 4, background: bg } })
    .composite(composites).png().toBuffer();
  writeFileSync(path, bytes);
  return { sha: sha(bytes), width: W, height: H };
}
