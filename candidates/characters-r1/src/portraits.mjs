// Original portrait / avatar / expression studies.
// "realistic CG" here means a stylized, fully synthetic human-leaning render
// study (shading, hair volume, cloth material), never a likeness of a person.
import { C, P, F, L, E, O, R, G, map, pair, doc } from './lib.mjs';
import { candidates } from './dragon.mjs';

const ink = C.ink;

// ---------- cartoon chibi / Q bust ----------
export function chibiInner(expr = 'idle') {
  const face = E(126, 132, 62, 57, 'url(#body)', ink, 3.4);
  const ear = (s) => G(126 + s * 58, 128, s * 12,
    P('M0 0Q20 -34 30 -14Q18 -4 16 18Q6 12 0 0Z', 'url(#fin)', ink, 2.8), s);
  const horn = P('M104 76C98 52 124 44 132 60C138 48 156 56 150 76', 'url(#horn)', ink, 3);
  const brow = (s) => L(`M${126 + s * 16} 106q${s * 12} ${expr === 'angry' ? 8 : -6} ${s * 24} 0`, ink, 3);
  const mood = {
    idle: () => O(103, 128, 13, C.white, ink, 2.6) + O(149, 128, 13, C.white, ink, 2.6) +
      O(104, 129, 8, '#243a6b') + O(150, 129, 8, '#243a6b') +
      O(101, 125, 3, C.white) + O(147, 125, 3, C.white) +
      E(88, 152, 14, 8, 'url(#cheek)') + E(164, 152, 14, 8, 'url(#cheek)') +
      L('M116 156q10 10 20 0', ink, 3),
    happy: () => pair(s => L(`M${126 + s * 40 - 14} 130q14 -16 28 0`, ink, 4)) +
      E(88, 150, 14, 9, 'url(#cheek)') + E(164, 150, 14, 9, 'url(#cheek)') +
      P('M108 152Q126 176 144 152Z', C.coral, ink, 2.6),
    think: () => O(103, 128, 13, C.white, ink, 2.6) + O(149, 128, 13, C.white, ink, 2.6) +
      O(107, 125, 8, '#243a6b') + O(153, 125, 8, '#243a6b') +
      L('M96 106l26 -8M160 106l-26 6', ink, 3) + L('M116 160q10 -6 20 0', ink, 3),
    wow: () => O(103, 128, 15, C.white, ink, 2.6) + O(149, 128, 15, C.white, ink, 2.6) +
      O(104, 129, 9, '#243a6b') + O(150, 129, 9, '#243a6b') +
      O(126, 160, 9, C.plum, ink, 2.4) + E(88, 150, 13, 8, 'url(#cheek)') + E(164, 150, 13, 8, 'url(#cheek)'),
    sad: () => pair(s => L(`M${126 + s * 40 - 14} 134q14 14 28 0`, ink, 3.4)) +
      O(126, 166, 6, C.cyanLight) + L('M100 108l24 8M152 108l-24 8', ink, 3),
    angry: () => pair(s => L(`M${126 + s * 40 - 14} 132q14 -10 28 0`, ink, 3.4)) +
      O(104, 132, 8, '#243a6b') + O(150, 132, 8, '#243a6b') +
      brow(-1) + brow(1) + L('M112 166q14 -10 28 0', ink, 3)
  };
  const art = pair(ear) + face + horn +
    P('M116 78L126 68L136 78L126 88Z', C.cyanLight, ink, 2.2) +
    O(126, 146, 5, C.coral, ink, 1.8) +
    (mood[expr] || mood.idle)() +
    P('M76 196Q86 178 126 178Q166 178 176 196L182 244H70Z', 'url(#cloth)', ink, 3) +
    L('M100 190q26 20 52 0', C.ivory, 2.6);
  return art;
}

// ---------- stylized CG human-leaning portrait (synthetic character) ----------
function cgPortrait(id = 'dragon') {
  const tone = id === 'dragon' ? 'url(#body)' : id === 'l' ? 'url(#hair)' : id === 'x' ? '#4b3c6b' : 'url(#hairGold)';
  const accent = id === 'dragon' ? C.cyanDeep : id === 'l' ? C.cobalt : id === 'x' ? C.amber : C.goldDeep;
  const cloth = id === 'dragon' ? 'url(#cloth)' : id === 'l' ? 'url(#cloth)' : id === 'x' ? '#a9d8d0' : 'url(#clothGold)';
  const accessories = id === 'dragon'
    ? P('M74 106Q62 72 82 60Q96 66 92 100Z', 'url(#horn)', ink, 2) +
      P('M182 106Q194 72 174 60Q160 66 164 100Z', 'url(#horn)', ink, 2) +
      F('M118 84L128 72L138 84L128 96Z', accent)
    : id === 'l'
      ? P('M112 52L120 34L128 48L136 34L144 52Z', C.gold, ink, 2) +
        R(124, 198, 8, 8, 1.5, C.coral, ink, 1.8)
      : id === 'x'
        ? P('M152 64L176 52L180 76L156 84Z', C.cyanLight, ink, 2) +
          R(164, 62, 9, 9, 1.5, C.amber, ink, 1.8)
        : pair(s => G(0, 0, 0,
            P(`M${128 + s * 52} 108Q${128 + s * 68} 92 ${128 + s * 64} 130Q${128 + s * 60} 144 ${128 + s * 50} 134Z`, C.cyan, ink, 2.2) +
            L(`M${128 + s * 53} 114Q${128 + s * 58} 122 ${128 + s * 55} 132`, C.cyanLight, 1.8))) +
          P('M116 66L128 54L140 66L128 78Z', C.cyanLight, ink, 1.8);
  const art =
    F('M0 0H256V256H0Z', 'url(#night)') +
    E(128, 214, 104, 78, cloth, ink, 2) +
    P('M100 178Q128 206 156 178L166 250H90Z', 'url(#skinCG)', ink, 2) +
    L('M104 184q24 26 48 0', C.skinShade, 2) +
    E(128, 122, 52, 64, 'url(#faceCG)', ink, 2.2) +
    P('M76 112Q72 44 128 40Q186 42 180 112Q168 76 128 78Q92 78 76 112Z', tone, ink, 2.4) +
    P('M84 74Q104 36 154 46Q176 52 180 82Q152 64 120 70Q98 72 84 74Z', tone) +
    L('M92 66q30 -22 70 -10', '#ffffff', 1.8) +
    pair(s => G(128 + s * 24, 126, 0,
      E(0, 0, 13, 8, '#fffaf0', ink, 1.6) + O(s * 2, 0, 6.5, '#3c5272') +
      O(s * 2 - 2, -2, 2, C.white) + L(`M${-14} ${-12}q13 -7 26 -1`, ink, 2.6), s)) +
    E(96, 150, 13, 7, 'url(#cheek)', 'none', 0) + E(160, 150, 13, 7, 'url(#cheek)', 'none', 0) +
    L('M120 166q8 6 16 0', '#a35e58', 2.4) +
    accessories +
    pair(s => G(128 + s * 60, 208, 0, L(`M0 0q${s * 20} -14 ${s * 26} -2`, accent, 3), s)) +
    O(128, 232, 6, C.gold, ink, 1.8) +
    `<circle cx="128" cy="122" r="118" fill="url(#glow)" opacity="0.12"/>`;
  return doc(art);
}

// ---------- avatar crops ----------
export const crops = [
  { id: 'circle', label: 'circle / 240', mask: 'M128 12a116 116 0 1 0 0 232a116 116 0 1 0 0-232Z', bg: 'url(#sky)' },
  { id: 'square', label: 'square / 240', mask: 'M16 16H240V240H16Z', bg: 'url(#sky)' },
  { id: 'bust', label: 'bust / 240', mask: 'M24 40Q128 16 232 40V240H24Z', bg: 'url(#night)' },
  { id: 'tiny', label: 'icon / 50', mask: 'M16 16H240V240H16Z', bg: 'url(#sky)' }
];
function tinyHeadIcon() {
  // Simplified, high-contrast head-only artwork tailored for 50x50 readability.
  return pair(s => G(128 + s * 64, 118, s * 10,
      P('M0 0Q24 -42 36 -18Q22 -4 18 22Q6 14 0 0Z', 'url(#fin)', ink, 4.5), s)) +
    E(128, 136, 78, 72, 'url(#body)', ink, 5.2) +
    P('M102 68C94 38 128 28 136 48C144 34 166 44 158 68', 'url(#horn)', ink, 4.5) +
    P('M114 78L128 62L142 78L128 94Z', C.cyanLight, ink, 3.2) +
    O(98, 132, 18, C.white, ink, 4.2) + O(158, 132, 18, C.white, ink, 4.2) +
    O(100, 134, 10, '#243a6b') + O(160, 134, 10, '#243a6b') +
    O(95, 128, 4.2, C.white) + O(155, 128, 4.2, C.white) +
    E(78, 162, 16, 9, 'url(#cheek)', 'none', 0) + E(178, 162, 16, 9, 'url(#cheek)', 'none', 0) +
    E(128, 158, 8, 5.5, C.coral, ink, 3) +
    L('M112 172q16 14 32 0', ink, 4.2);
}

export function avatarSvg(crop, subject = 'dragon') {
  const isTiny = crop.id === 'tiny';
  const inner = subject === 'dragon'
    ? (isTiny ? tinyHeadIcon() : candidates[0].draw('front'))
    : '';
  const clip = `<clipPath id="crop">${P(crop.mask, C.white, 'none', 0)}</clipPath>`;
  const placement = isTiny ? G(0, 6, 0, inner, 1) : G(0, -8, 0, inner, .94);
  return doc(`<defs>${clip}</defs>` + F(crop.mask, crop.bg) +
    `<g clip-path="url(#crop)">` + placement + '</g>' +
    P(crop.mask, 'none', C.shadeDeep, 2), 256, 256, '0 0 256 256');
}

// ---------- five transparent states (proposal only) ----------
export const states = [
  { id: 'idle', label: 'idle / 待机', expr: 'idle' },
  { id: 'thinking', label: 'thinking / 思考', expr: 'think' },
  { id: 'working', label: 'working / 执行', expr: 'angry' },
  { id: 'happy', label: 'happy / 完成', expr: 'happy' },
  { id: 'warn', label: 'warn / 警示', expr: 'sad' }
];
export function stateSvg(state) {
  const extra = state.id === 'working'
    ? G(196, 60, 0, P('M0 -14L14 0L0 14L-14 0Z', C.cyan, ink, 2.4), 1.1)
    : state.id === 'happy' ? G(198, 56, 0, P('M0 -12Q4 -4 12 0Q4 4 0 12Q-4 4 -12 0Q-4 -4 0 -12Z', C.gold, ink, 2), 1)
    : state.id === 'warn' ? G(196, 58, 0, P('M0 -14L13 12H-13Z', C.coral, ink, 2.4), 1)
    : state.id === 'thinking' ? G(196, 58, 0, O(0, 0, 8, C.cyanLight, ink, 2) + O(10, -12, 4, C.cyanLight, ink, 1.6), 1)
    : '';
  return doc(G(0, -4, 0, chibiInner(state.expr)) + extra);
}
const chibiArt = chibiInner;

// ---------- twelve expression drafts with explicit meanings ----------
export const expressions = [
  ['01', '你好', 'greeting', 'idle', C.cyanLight],
  ['02', '收到', 'ack', 'happy', C.mint],
  ['03', '想想', 'thinking', 'think', C.cyanLight],
  ['04', '开工', 'start-work', 'angry', C.gold],
  ['05', '好耶', 'success', 'happy', C.gold],
  ['06', '咦？', 'surprised', 'wow', C.violet],
  ['07', '等等', 'hold-on', 'think', C.amber],
  ['08', '报错', 'error', 'sad', C.coral],
  ['09', '加油', 'cheer', 'happy', C.cyanLight],
  ['10', '晚点', 'later', 'idle', C.mint],
  ['11', '不服', 'determined', 'angry', C.gold],
  ['12', '谢谢', 'thanks', 'happy', C.blush]
];
export function expressionSvg(index, { caption = false } = {}) {
  const e = expressions[index];
  const art = F('M0 0H240V240H0Z', 'url(#sky)') +
    E(120, 210, 92, 16, C.shade, 'none', 0) +
    G(0, -6, 0, chibiArt(e[3]), .94) +
    G(202, 40, 0, O(0, 0, 13, e[4], ink, 2.2) +
      L('M-5 0H5M0 -5V5', C.white, 2), 1) +
    (caption ? `<text x="120" y="228" text-anchor="middle" font-family="Noto Sans SC, Microsoft YaHei, PingFang SC, Hiragino Sans GB, sans-serif" font-size="20" fill="${ink}">${e[1]}</text>` : '');
  return doc(art, 240, 240, '0 0 240 240');
}

export function portraitSvg(kind, id) {
  if (kind === 'chibi') return doc(chibiInner('idle'));
  return cgPortrait(id || 'dragon');
}
