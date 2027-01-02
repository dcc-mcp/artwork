// Three themed seamless candidate-preview loops (not WeChat submission masters).
import { C, P, F, L, E, O, R, G, map, pair, doc } from './lib.mjs';
import { candidates } from './dragon.mjs';
import { chibiInner } from './portraits.mjs';

const ink = C.ink;
const base = (bg) => F('M0 0H240V240H0Z', bg);
// Canonicalize trigonometric endpoints so t=1 produces byte-identical SVG
// to t=0; a seamless loop needs a closed phase, not just a visually near one.
const closed = (t, n = 1) => Math.abs(Math.sin(2 * Math.PI * n * t)) < 1e-12 ? 0 : Math.sin(2 * Math.PI * n * t);
const angle = t => t >= 1 ? 0 : 360 * t;

function loop1(t) { // 云砚 · breathing + keyframe pulse
  const b = 1 + .035 * closed(t), y = 6 * closed(t);
  const g = .7 + .3 * closed(t);
  return doc(base('url(#sky)') +
    E(120, 206, 76, 12, C.shade, 'none', 0) +
    G(120, 128 + y, 3 * closed(t), G(-126, -126, 0, candidates[0].draw('front'), .82 * b), .82 * b) +
    G(196, 54, 0, O(0, 0, 13 * g, C.cyanLight, ink, 2) +
      P(`M0 ${-6 * g}L${6 * g} 0L0 ${6 * g}L${-6 * g} 0Z`, C.gold), 1), 240, 240, '0 0 240 240');
}
function loop2(t) { // 折光 · folded keyframe rotate
  const a = angle(t), s = 1 + .06 * closed(t, 2);
  return doc(base('#f0f8fa') +
    map(6, i => L(`M${20 + i * 40} 0V240`, C.shade, 1)) +
    E(120, 206, 70, 12, C.shade, 'none', 0) +
    G(120, 132, 0, G(-126, -126, 0, chibiInner('idle'), .84), .84) +
    G(120, 200, a, P('M0 -16L16 0L0 16L-16 0Z', C.gold, ink, 2.4), s) +
    G(198, 46, 0, O(0, 0, 10, C.amber, ink, 2), 1), 240, 240, '0 0 240 240');
}
function loop3(t) { // 星梭 · blink + orbiting star
  const blink = Math.max(0, Math.sin(2 * Math.PI * t * 2)) > .965;
  const a = t >= 1 ? 0 : 2 * Math.PI * t;
  return doc(base('url(#night)') +
    map(9, i => O(24 + (i * 71) % 200, 30 + (i * 53) % 180, i % 3 ? 1.5 : 2.4, C.cyanLight)) +
    E(120, 212, 78, 10, '#2b4a6d', 'none', 0) +
    G(120, 126, 0, G(-126, -126, 0, chibiInner(blink ? 'happy' : 'idle'), .86), .86) +
    G(120 + 86 * Math.cos(a), 120 + 42 * Math.sin(a), angle(t),
      P('M0 -10Q3 -3 10 0Q3 3 0 10Q-3 3 -10 0Q-3 -3 0 -10Z', C.gold), 1) +
    L('M44 208Q120 194 196 208', C.violet, 2.4), 240, 240, '0 0 240 240');
}

export const loops = [
  { id: '01-cloud-ink-breathe', title: 'Cloud Ink / breathe', meaning: '呼吸', theme: 'paper', fn: loop1, frames: 24 },
  { id: '02-prism-keyframe', title: 'Prism Fold / keyframe', meaning: '关键帧', theme: 'pale blue', fn: loop2, frames: 24 },
  { id: '03-star-orbit', title: 'Star Shuttle / orbit', meaning: '巡星', theme: 'night', fn: loop3, frames: 24 }
];
export function loopFrames(loop) {
  return Array.from({ length: loop.frames }, (_, i) => loop.fn(i / loop.frames));
}
