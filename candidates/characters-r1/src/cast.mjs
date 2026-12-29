// Original cast line-up study: the three existing dialogue partners rendered
// in the same flat-ink vector language as the white-dragon candidates.
// The dragon scales as a spiral, a folded tab and a paper crane so the four
// designs read as one family without copying any approved production bytes.
import { C, P, F, L, E, O, R, G, map, pair, doc } from './lib.mjs';

const ink = C.ink;
const eye = (x, y, r = 9, look = 0) =>
  O(x, y, r, '#fffef8', ink, 2.4) + O(x + look, y, r - 3.5, '#2b3b69', ink, 1) +
  O(x + look - 2, y - 2.5, 2.4, C.white);
const blush = (x, y) => E(x, y, 10, 6, 'url(#cheek)', 'none', 0);
const hairBack = (fill, w = 62, h = 52) =>
  P(`M${-w / 2} 4Q${-w / 2 - 6} ${-h} 0 ${-h - 6}Q${w / 2 + 6} ${-h} ${w / 2} 4Q0 ${h * .4} ${-w / 2} 4Z`, fill, ink, 3);

function head(id) {
  if (id === 'l') return hairBack('url(#hair)') +
    P('M-30 -46Q-10 -64 4 -52L24 -34Q4 -40 -4 -24Z', C.cyanLight, ink, 2.6) +
    E(0, 4, 32, 30, 'url(#skinCG)', ink, 3) +
    eye(-12, 2, 9, 1) + eye(12, 2, 9, 1) + blush(-22, 15) + blush(22, 15) +
    L('M-6 17q6 6 12 0', ink, 2.4) +
    P('M-10 -52L-4 -64L2 -54L9 -64L15 -52Z', C.gold, ink, 2.4);
  if (id === 'x') return hairBack('url(#hair)', 68, 54) +
    P('M-22 -48Q0 -62 22 -46L16 -26Q0 -40 -18 -28Z', '#fff1d9', 'none', 0) +
    E(0, 6, 31, 29, 'url(#skinCG)', ink, 3) +
    eye(-12, 4, 9, 1) + eye(12, 4, 9, 1) + blush(-22, 17) + blush(22, 17) +
    L('M-7 19q7 7 14 0', ink, 2.4) +
    P('M16 -46L34 -56L38 -38L20 -30Z', C.cyanLight, ink, 2.6) +
    R(26, -47, 8, 8, 1.5, C.amber, ink, 2);
  return P('M-34 2Q-38 -38 0 -42Q38 -38 34 2Q30 30 0 32Q-30 30 -34 2Z', 'url(#hairGold)', ink, 3) +
    map(5, i => O(-26 + i * 13, -32 + (i % 2) * 6, 11, 'url(#hairGold)', ink, 2.4)) +
    E(0, 8, 30, 28, 'url(#skinCG)', ink, 3) +
    eye(-11, 6, 8.5, 1) + eye(11, 6, 8.5, 1) + blush(-21, 19) + blush(21, 19) +
    L('M-6 20q6 6 12 0', ink, 2.4) +
    pair(s => G(0, 0, 0,
      P(`M${s * 32} -8Q${s * 44} -22 ${s * 40} 6Q${s * 36} 16 ${s * 30} 8Z`, C.cyan, ink, 2.6) +
      L(`M${s * 31} -2Q${s * 36} 4 ${s * 33} 10`, C.cyanLight, 2)));
}

function body(id) {
  const coat = 'M-34 44Q-22 30 0 30Q22 30 34 44L30 96Q0 106 -30 96Z';
  if (id === 'l') return P(coat, 'url(#cloth)', ink, 3) +
    P('M-12 30L0 48L12 30Z', C.ivory, ink, 2.4) +
    R(-4, 58, 8, 8, 1.5, C.coral, ink, 2) +
    L('M-22 48L-16 96M22 48L16 96', C.cyanLight, 2) +
    pair(s => G(0, 0, 0, P(`M${s * 34} 48Q${s * 48} 60 ${s * 40} 84`, 'none', ink, 3) +
      O(s * 40, 86, 7, C.skin, ink, 2.4)));
  if (id === 'x') return P(coat, '#a9d8d0', ink, 3) +
    map(3, i => P(`M${-8} ${44 + i * 18}L0 ${50 + i * 18}L8 ${44 + i * 18}L0 ${38 + i * 18}Z`, C.coral, ink, 2)) +
    P('M8 76H26V94H8Z', C.plum, ink, 2.4) +
    pair(s => G(0, 0, 0, P(`M${s * 34} 48Q${s * 48} 62 ${s * 40} 84`, 'none', ink, 3) +
      O(s * 40, 86, 7, C.skin, ink, 2.4)));
  return P(coat, C.gold, ink, 3) +
    P('M-20 30L-12 96M20 30L12 96', C.cobalt, 4) +
    P('M-14 44Q0 58 14 44', 'none', C.ivory, 2.6) +
    pair(s => G(0, 0, 0, P(`M${s * 34} 48Q${s * 48} 62 ${s * 40} 84`, 'none', ink, 3) +
      O(s * 40, 86, 7, C.skin, ink, 2.4)));
}

function person(id) {
  return G(0, 0, 0,
    pair(s => G(0, 0, 0, R(-10 + s * 12, 92, 20, 16, 6, C.brown, ink, 2.4))) +
    body(id) + G(0, -6, 0, head(id)));
}

export function castSvg({ w = 960, h = 480, dragon = null, label = false } = {}) {
  const W = 960, H = 480;
  const people = [
    { id: 'l', x: 160 }, { id: 'x', x: 380 }, { id: 'c', x: 600 }
  ];
  let art = F(`M0 0H${W}V${H}H0Z`, 'url(#sky)') +
    F(`M0 ${H - 90}H${W}V${H}H0Z`, '#e7eef2') +
    L(`M0 ${H - 90}H${W}`, C.shadeDeep, 2) +
    map(8, i => O(60 + i * 130, 60 + (i % 3) * 34, 3, C.cyanLight));
  for (const p of people) art += G(p.x, 208, 0, person(p.id), 1.55);
  if (dragon) {
    art += G(810, 208, 0,
      F('M-50 -16L-16 -34L18 -16L-16 2Z', C.ivory, ink, 2.4) +
      L('M-16 -34L-16 2M-50 -16H18', C.cyanLight, 2) +
      G(-16, -54, 0, G(-126, -126, 0, dragon), .98), .9);
  }
  if (label) {
    art += F(`M0 ${H - 44}H${W}V${H}H0Z`, C.ivory) +
      L(`M0 ${H - 44}H${W}`, C.shadeDeep, 2);
    const names = ['小L / 代码', '小X / 美术', '小C / 声音', dragon ? '小白龙 · 候选' : ''];
    for (const [i, n] of names.entries()) {
      if (!n) continue;
      art += `<text x="${160 + i * 220}" y="${H - 14}" text-anchor="middle" ` +
        `font-family="Noto Sans SC, Microsoft YaHei, PingFang SC, Hiragino Sans GB, sans-serif" font-size="18" fill="${C.ink}">${n}</text>`;
    }
  }
  return doc(art, w, h, `0 0 ${W} ${H}`, '#eaf5fb');
}

export function personSvg(id, size = 256) {
  return doc(G(128, 178, 0, person(id), 1.18), size);
}
