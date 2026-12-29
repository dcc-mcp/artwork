// Original white-dragon design candidates. Pure SVG vector, no imported imagery.
// IDs: A = ribbon-serpent, B = folded-prism, C = star-shuttle.
import { C, P, F, L, E, O, R, G, map, pair, doc } from './lib.mjs';

const eye = (x, y, r = 13, look = 0) =>
  O(x, y, r, '#fffef8', C.ink, 3) +
  O(x + look, y + 1, r - 4, '#243a6b', C.ink, 1.5) +
  O(x + look - 3, y - 3, 3.4, C.white) +
  O(x + look + 3.5, y + 5, 1.7, '#8fd7ee');
const cheek = (x, y, r = 14) => E(x, y, r, r * .62, 'url(#cheek)', 'none', 0);
const smile = (x, y, w = 16) => L(`M${x - w} ${y}Q${x} ${y + 12} ${x + w} ${y}`, C.ink, 3.2);
const spark = (x, y, s = 10, fill = C.gold) =>
  F(`M${x} ${y - s}Q${x + s * .22} ${y - s * .22} ${x + s} ${y}Q${x + s * .22} ${y + s * .22} ${x} ${y + s}Q${x - s * .22} ${y + s * .22} ${x - s} ${y}Q${x - s * .22} ${y - s * .22} ${x} ${y - s}Z`, fill);
const diamond = (x, y, s = 11, fill = C.gold) =>
  P(`M${x} ${y - s}L${x + s} ${y}L${x} ${y + s}L${x - s} ${y}Z`, fill, C.ink, 2);

// ---------- A: 云砚 / Cloud Ink ----------
function A(view) {
  const tail = P('M162 196C214 202 226 168 205 145C190 129 162 137 160 157C158 174 184 178 190 162',
    'none', C.ink, 3);
  const body = P('M96 172Q78 198 92 220Q110 240 162 236Q196 232 196 208Q194 184 166 176Z',
    'url(#body)', C.ink, 3.4) +
    P('M104 188Q96 206 106 220', 'none', C.shadeDeep, 2) +
    map(4, i => L(`M${116 + i * 19} 214q9 8 18 0`, C.shade, 2.4));
  const spine = P('M150 116C182 96 204 108 202 130C200 148 178 150 170 136', 'url(#fin)', C.ink, 2.6) +
    P('M128 78C154 62 176 70 174 92C172 106 154 110 146 100', 'url(#fin)', C.ink, 2.6);
  const head = E(126, 126, 63, 57, 'url(#body)', C.ink, 3.6) +
    P('M78 108Q64 84 74 72Q90 66 100 92', 'url(#fin)', C.ink, 3) +
    P('M176 106Q190 82 180 70Q164 66 154 92', 'url(#fin)', C.ink, 3) +
    P('M112 72C106 48 132 40 140 56C146 44 164 52 158 72', 'url(#horn)', C.ink, 3) +
    L('M126 70Q140 60 154 70', C.goldDeep, 2);
  const front = head + eye(104, 122, 13, 1) + eye(150, 122, 13, 1) +
    cheek(90, 145) + cheek(164, 145) +
    O(126, 145, 5, C.coral, C.ink, 2) + smile(126, 153, 13) +
    pair(s => G(126 + s * 52, 156, 0, L('M0 0q14 8 26 2', C.cyanDeep, 2.4), s)) +
    diamond(126, 96, 9, C.cyanLight) + spark(126, 96, 3.4, C.white);
  const back = head + L('M96 112Q126 100 156 112', C.shadeDeep, 2.6) +
    P('M112 84Q126 74 140 84', 'none', C.goldDeep, 2.4) +
    map(3, i => L(`M${112 + i * 14} 156q7 9 14 0`, C.shade, 2.2));
  const paws = pair(s => G(126 + s * 34, 226, 0,
    E(0, 0, 14, 10, C.ivory, C.ink, 2.8) + map(2, i => L(`M${-6 + i * 8} -3v6`, C.shadeDeep, 1.6)), s));
  const base = tail + body + spine + paws;
  if (view === 'back') return G(13, 0, 0, base, .9, 1) + back;
  if (view === 'side') return G(30, 0, 0,
    base + G(0, 0, 0, head, .78) + eye(104, 122, 13, 6) + cheek(92, 145) +
    L('M96 152q10 8 20 2', C.ink, 3.2) + diamond(120, 96, 9, C.cyanLight), .9);
  if (view === 'threequarter') {
    const tqBody = G(10, 2, 0, tail + body + spine + paws, .96, 1);
    const tqHead = E(122, 126, 58, 56, 'url(#body)', C.ink, 3.6) +
      P('M80 108Q66 86 76 74Q88 68 96 92', 'url(#fin)', C.ink, 3) +
      P('M166 106Q186 80 178 68Q160 66 148 92', 'url(#fin)', C.ink, 3) +
      P('M108 72C102 48 126 40 134 56C140 44 156 52 150 72', 'url(#horn)', C.ink, 3) +
      L('M120 70Q134 60 146 70', C.goldDeep, 2);
    const tqFace = tqHead + eye(94, 122, 11.5, -2) + eye(138, 122, 14, -1) +
      cheek(84, 145, 11) + cheek(152, 145, 14) +
      O(114, 145, 4.8, C.coral, C.ink, 2) + smile(114, 153, 12) +
      G(72, 156, 0, L('M0 0q-10 7 -20 1', C.cyanDeep, 2.4)) +
      G(168, 155, 0, L('M0 0q16 8 28 2', C.cyanDeep, 2.4)) +
      diamond(114, 96, 8.5, C.cyanLight) + spark(114, 96, 3.2, C.white);
    return tqBody + G(2, 0, -3, tqFace);
  }
  return base + front;
}

// ---------- B: 折光 / Prism Fold ----------
function B(view) {
  const tail = P('M160 196Q196 190 202 164L218 172L210 140L188 154Q184 176 158 178Z',
    'url(#bodyB)', C.ink, 3);
  const body = P('M94 176Q80 206 100 228Q126 242 162 228Q182 208 166 176Z', 'url(#bodyB)', C.ink, 3.4) +
    P('M126 180L162 196L126 230L94 196Z', 'none', C.cyanLight, 2.4) +
    L('M94 196H162', C.cyanLight, 2.2);
  const wings = pair(s => G(126 + s * 50, 156, s * 12,
    P('M0 0Q26 -22 44 -6Q28 4 30 26Q14 20 0 0Z', 'url(#fin)', C.ink, 2.8) +
    L('M6 2Q22 -8 36 -4M14 10Q24 8 28 20', C.cyanLight, 1.8), s));
  const head = P('M70 112Q68 62 126 60Q184 62 182 112Q182 168 126 172Q70 168 70 112Z',
    'url(#bodyB)', C.ink, 3.6) +
    pair(s => G(126 + s * 40, 66, 0,
      P(`M0 0L${s * 12} -30L${s * 32} -4Z`, 'url(#horn)', C.ink, 3), s)) +
    P('M104 60L126 40L148 60Z', 'url(#fin)', C.ink, 2.8) +
    R(136, 48, 12, 12, 2, C.amber, C.ink, 2);
  const front = head + eye(103, 120, 15, 1) + eye(149, 120, 15, 1) +
    cheek(88, 144) + cheek(164, 144) +
    E(126, 143, 7, 5, C.coral, C.ink, 2) + smile(126, 151, 12) +
    diamond(126, 92, 9, C.gold) +
    pair(s => G(126 + s * 54, 150, 0, L('M0 0q10 6 18 0', C.cyanDeep, 2.2), s));
  const back = head + P('M94 66L126 46L158 66', 'none', C.cyanDeep, 2.6) +
    L('M96 120Q126 106 156 120', C.shadeDeep, 2.6) +
    map(3, i => L(`M${108 + i * 18} 150q8 8 16 0`, C.shade, 2.2));
  const paws = pair(s => G(126 + s * 36, 226, 0, E(0, 0, 13, 9, C.ivory, C.ink, 2.8), s));
  const base = tail + body + wings + paws;
  if (view === 'back') return G(13, 0, 0, base, .9, 1) + back;
  if (view === 'side') return G(28, 0, 0,
    base + G(0, 0, 0, head, .8) + eye(105, 120, 15, 6) + cheek(90, 144) +
    L('M96 150q10 8 20 0', C.ink, 3.2) + diamond(122, 92, 8, C.gold), .9);
  if (view === 'threequarter') {
    const tqBase = G(10, 2, 0, tail + body + wings + paws, .95, 1);
    const tqHead = P('M72 112Q72 62 122 60Q178 62 178 112Q176 168 122 172Q72 168 72 112Z',
      'url(#bodyB)', C.ink, 3.6) +
      G(88, 68, 0, P('M0 0L-8 -28L-22 -4Z', 'url(#horn)', C.ink, 3)) +
      G(158, 66, 0, P('M0 0L14 -32L34 -4Z', 'url(#horn)', C.ink, 3)) +
      P('M98 60L120 40L142 60Z', 'url(#fin)', C.ink, 2.8) +
      R(130, 48, 12, 12, 2, C.amber, C.ink, 2);
    const tqFace = tqHead + eye(93, 120, 12.5, -2) + eye(137, 120, 15.5, -1) +
      cheek(82, 144, 10) + cheek(150, 144, 14) +
      E(113, 143, 6.5, 4.8, C.coral, C.ink, 2) + smile(113, 151, 11) +
      diamond(112, 92, 8.5, C.gold) +
      G(72, 150, 0, L('M0 0q-8 5 -14 0', C.cyanDeep, 2.2)) +
      G(170, 150, 0, L('M0 0q12 6 20 0', C.cyanDeep, 2.2));
    return tqBase + G(2, 0, -2, tqFace);
  }
  return base + front;
}

// ---------- C: 星梭 / Star Shuttle ----------
function Cfn(view) {
  const tail = P('M160 194C202 206 224 184 216 158C210 138 186 138 182 156C178 174 204 178 208 162',
    'url(#bodyC)', C.ink, 3) + spark(216, 152, 11, C.gold) +
    L('M170 200q22 14 38 4', C.violet, 3);
  const body = P('M98 172Q82 200 100 224Q126 242 160 226Q180 204 162 176Z', 'url(#bodyC)', C.ink, 3.4) +
    P('M110 196Q126 210 142 196Q126 226 110 196Z', 'url(#fin)', C.ink, 2.2) +
    map(3, i => spark(112 + i * 16, 216, 4, C.cyanLight));
  const fin = pair(s => G(126 + s * 48, 152, s * 16,
    P('M0 0Q28 -26 46 -12Q30 -2 30 18Q12 14 0 0Z', 'url(#finBack)', C.ink, 2.8) +
    L('M6 0Q22 -14 38 -10', C.cyanLight, 2), s));
  const head = E(126, 122, 60, 55, 'url(#bodyC)', C.ink, 3.6) +
    pair(s => G(126 + s * 36, 74, s * 18,
      P('M0 0C-4 -26 10 -42 20 -44C14 -28 18 -14 12 0Z', 'url(#horn)', C.ink, 3), s)) +
    P('M126 70C136 52 154 48 160 62C148 62 140 70 138 80Z', 'url(#fin)', C.ink, 2.6) +
    P('M88 98Q70 82 76 70Q92 68 100 88', 'url(#finBack)', C.ink, 2.6) +
    P('M164 98Q182 82 176 70Q160 68 152 88', 'url(#finBack)', C.ink, 2.6);
  const front = head + eye(105, 120, 13, 1) + eye(147, 120, 13, 1) +
    cheek(90, 142) + cheek(162, 142) +
    E(126, 141, 7, 5, C.coral, C.ink, 2) + smile(126, 149, 12) +
    pair(s => G(126 + s * 52, 150, 0,
      L(`M0 0q${s * 30} 10 ${s * 48} -6`, C.violet, 2.6) + O(s * 48, -6, 3, C.gold), s)) +
    spark(126, 90, 9, C.cyanLight) + O(126, 90, 3, C.white);
  const back = head + P('M98 88Q126 72 154 88', 'none', C.goldDeep, 3) +
    L('M96 118Q126 104 156 118', C.shadeDeep, 2.6) +
    map(3, i => L(`M${108 + i * 18} 152q8 8 16 0`, C.shade, 2.2));
  const paws = pair(s => G(126 + s * 34, 224, 0, E(0, 0, 13, 9, C.ivory, C.ink, 2.8), s));
  const base = tail + body + fin + paws;
  if (view === 'back') return G(13, 0, 0, base, .9, 1) + back;
  if (view === 'side') return G(28, 0, 0,
    base + G(0, 0, 0, head, .8) + eye(105, 120, 13, 6) + cheek(90, 142) +
    L('M96 148q10 8 20 0', C.ink, 3.2) + spark(122, 90, 8, C.cyanLight), .9);
  if (view === 'threequarter') {
    const tqBase = G(10, 2, 0, tail + body + fin + paws, .95, 1);
    const tqHead = E(122, 122, 56, 55, 'url(#bodyC)', C.ink, 3.6) +
      G(92, 74, -14, P('M0 0C-4 -24 8 -38 16 -40C10 -24 14 -12 10 0Z', 'url(#horn)', C.ink, 3)) +
      G(156, 74, 20, P('M0 0C-4 -28 12 -44 22 -46C16 -30 20 -14 14 0Z', 'url(#horn)', C.ink, 3)) +
      P('M120 70C130 52 148 48 154 62C142 62 134 70 132 80Z', 'url(#fin)', C.ink, 2.6) +
      P('M86 98Q72 84 78 72Q90 70 98 88', 'url(#finBack)', C.ink, 2.6) +
      P('M158 98Q180 82 174 68Q156 68 148 88', 'url(#finBack)', C.ink, 2.6);
    const tqFace = tqHead + eye(95, 120, 11, -2) + eye(136, 120, 14, -1) +
      cheek(84, 142, 10) + cheek(150, 142, 14) +
      E(114, 141, 6.5, 4.8, C.coral, C.ink, 2) + smile(114, 149, 11) +
      G(74, 150, 0, L('M0 0q-20 8 -32 -4', C.violet, 2.6) + O(-32, -4, 2.8, C.gold)) +
      G(168, 150, 0, L('M0 0q32 10 52 -6', C.violet, 2.6) + O(52, -6, 3.2, C.gold)) +
      spark(114, 90, 8.5, C.cyanLight) + O(114, 90, 2.8, C.white);
    return tqBase + G(2, 0, -2, tqFace);
  }
  return base + front;
}

export const candidates = [
  { id: 'a-cloud-ink', name: '云砚', en: 'Cloud Ink', draw: A,
    note: '长身卷尾、单枚卷云金角、青色背鳍与菱形关键帧额饰；延续小L金冠/青色的视觉语法。',
    palette: ['#fff8ea', '#e7eef0', '#ffd15c', '#3cc7e4', '#2b2340'] },
  { id: 'b-prism-fold', name: '折光', en: 'Prism Fold', draw: B,
    note: '紧凑折面蛋身、双三角琥珀角、折纸翼鳍与琥珀方扣；呼应小X的折签与方扣语言。',
    palette: ['#f0fbff', '#c4e8f2', '#ffd15c', '#e9ad55', '#2b2340'] },
  { id: 'c-star-shuttle', name: '星梭', en: 'Star Shuttle', draw: Cfn,
    note: '修长流线、双弯角与长须、靛蓝背鳍和星芒尾；偏演出与镜头方向，辨识度最高但制作成本也最高。',
    palette: ['#fffef8', '#fff3df', '#4f9fd8', '#8b5cf6', '#2b2340'] }
];

export const views = ['front', 'threequarter', 'side', 'back'];
export const viewLabels = { front: 'front', threequarter: 'front 3/4', side: 'side', back: 'back' };
export function dragonSvg(id, view = 'front', size = 256) {
  const c = candidates.find(x => x.id === id);
  if (!c) throw new Error('unknown candidate ' + id);
  return doc(c.draw(view), size);
}
