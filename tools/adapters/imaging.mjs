import { b, blue, clip, spot, dash, e, each, enamel, fade, g, ice, mid, navy, o, p, paper, pin, repeat, s, water, white } from './drawing.mjs';
import {brush,landscape,link,node,swatch} from './objects.mjs';

function ribbon({guide,accent,rim}) {
  return dash('M62 355L87 56M262 389L292 39M472 372L497 82',guide) +
    p('M69 319C80 143 270 166 279 210C305 347 473 363 486 115L450 99C439 281 357 246 314 149C241 -16 55 81 69 319Z',water,rim,5)+
    s('M69 319C80 143 270 166 279 210C305 347 473 363 486 115',blue,6)+
    s('M69 319L80 143M261 122L305 347M486 115L473 363',accent,3.5)+
    each([[80,143],[261,122],[305,347],[473,363]],(u,v)=>pin(u,v,10,spot))+
    each([[69,319],[279,210],[486,115]],(u,v)=>b(u-13,v-13,26,26,3,white,navy,5));
}

function mask({rim,accent}) {
  return g('rotate(-7 224 153)',landscape(62,51,296,208,rim))+
    b(146,142,326,216,10,white,navy,5)+
    clip('grid','M151 147H467V353H151Z',swatch(151,147,14,1.5))+
    clip('subject','M151 147H392Q388 244 209 353H151Z',landscape(146,142,326,216))+
    b(323,269,148,114,7,navy,rim,5)+
    p('M329 275H441Q428 316 349 377H329Z',white)+
    g('translate(274 337) rotate(-38)',b(-51,-14,51,28,14,'none',accent,8)+b(12,-14,51,28,14,'none',accent,8)+s('M-14 0H26',navy,7));
}

function feather({accent,rim}) {
  const band=repeat(9,i=>fade((i+1)*.095,e(271,219,192-i*14,131-i*10,i<5?spot:blue)));
  return b(45,61,452,313,13,paper,rim,5)+
    clip('tile','M52 68H490V367H52Z',swatch(52,68,17,1.65))+
    band+
    dash('M410 219A139 92 0 1 0 132 219A139 92 0 1 0 410 219',navy,5,'11 10')+
    s('M363 220H461M383 201L363 220L383 239M441 201L461 220L441 239',navy,5)+
    b(152,358,239,43,19,white,rim,5)+s('M171 379H370',blue,7)+pin(285,379,13,spot);
}

function pressure({guide,accent,rim}) {
  return dash('M53 327H475M53 393H475',guide)+
    p('M43 261C117 242 86 89 204 112C306 132 229 252 355 216C267 300 192 279 167 204C138 117 160 261 43 261Z',enamel,rim,4)+
    p('M89 268C195 213 92 119 219 131C214 142 178 152 191 194C205 244 330 256 374 187C310 314 192 285 165 222Q155 314 89 268Z',water)+
    s('M72 273Q113 263 121 230M215 265Q242 281 291 270',ice,5)+
    brush(324,232,29,.9)+o(368,279,9,blue)+o(387,264,5,spot)+
    s('M59 388C156 389 125 316 211 315S333 388 467 388',accent,5)+
    each([[59,388],[211,315],[467,388]],(x,y)=>pin(x,y,8,white));
}

function sample({accent}) {
  const noise=repeat(7,i=>repeat(7,j=>b(12+13*i,38+j*13,13,13,1,[navy,blue,ice,spot,mid][(i*3+j+i*j)%5])));
  return node(32,69,115,143,noise)+
    node(40,279,112,92,s('M15 46H87M15 61H66M15 74H95',blue,5),spot)+
    node(216,144,102,139,
      repeat(3,i=>s(`M15 ${52+30*i}H87`,blue,5)+pin([42,74,28][i],52+30*i,7,white)),blue)+
    node(386,102,132,188,landscape(11,39,110,135),spot)+
    link(147,138,216,190,accent)+link(152,317,216,239,accent)+link(318,207,386,198,accent);
}

function photo({rim,accent}) {
  return g('rotate(-9 269 208)',b(73,64,375,304,6,paper,rim,5)+landscape(91,84,339,235))+
    b(135,88,280,208,0,'none',navy,3)+
    s('M228 90V295M322 90V295M137 157H413M137 227H413',white,3)+
    s('M135 49V297H455M415 336V88H94',navy,12)+
    s('M135 49V297H455M415 336V88H94',accent,5)+
    pin(322,157,12,spot)+o(322,157,24,'none',white,3);
}

export const imaging={illustrator:ribbon, photoshop:mask, gimp:feather, krita:pressure, comfyui:sample, photocraft:photo};
