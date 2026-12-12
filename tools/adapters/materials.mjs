import { arrow, at, b, blue, clip, spot, dash, deep, e, each, enamel, fade, g, ice, mid, navy, o, p, paper, pin, repeat, s, shadow, sky, water, white } from './drawing.mjs';
import {block,brush,link,node,swatch} from './objects.mjs';

function bake({guide,accent,rim}) {
  const contour='M56 274L137 188L224 155L344 154L479 264';
  return shadow(273,371,151)+
    p('M56 274C111 270 106 153 203 184C264 210 242 114 340 167Q387 192 479 264L415 342H105Z',enamel,rim,5)+
    p('M56 274C111 270 106 153 203 184C264 210 242 114 340 167Q387 192 479 264C362 222 300 317 239 262Q170 179 56 274Z',water,navy,4)+
    s(contour,accent,4)+dash('M56 274L105 342L294 310L415 342L479 264M137 188L105 342M224 155L294 310L344 154',ice)+
    each([[56,274],[137,188],[224,155],[344,154],[479,264]],(x,y)=>pin(x,y,8))+
    each([[98,222,-133],[176,167,-105],[250,142,-90],[306,136,-90],[379,175,-54],[431,217,-51]],(x,y,rot)=>
      g(`translate(${x} ${y}) rotate(${rot})`,s('M0 0H76',accent,5)+arrow(80,0,0,accent)))+
    dash('M29 186Q245 -97 510 181',guide);
}

function udim({rim,accent,guide}) {
  const seam=(offset,fill)=>at(offset,0,
    b(44,102,214,230,6,fill,rim,5)+
    s('M47 159H256M47 217H256M47 275H256M97 106V329M151 106V329M205 106V329',blue,2.8)+
    s('M65 368H235M65 356V380M235 356V380',guide,4));
  const stroke='M65 281C177 94 300 348 460 146';
  return seam(0,paper)+seam(235,sky)+
    s(stroke,blue,49)+s('M63 289C196 118 296 359 460 146',spot,19)+
    dash('M268 61V366',accent,4)+brush(325,223,32,.82);
}

function brick({rim,accent}) {
  const tile=(x,y,c)=>at(x,y,b(0,5,90,48,6,deep,navy,3.5)+b(0,0,90,45,6,c,navy,3.5)+s('M9 11H61',white,4));
  return b(181,88,304,286,11,paper,rim,5)+
    clip('masonry','M185 92H481V370H185Z',repeat(5,i=>repeat(4,j=>tile(187+j*98-(i%2)*49,94+i*56,[mid,spot,sky][(j+i*2)%3]))))+
    at(45,35,tile(0,0,spot),1.33)+s('M87 126V195Q87 230 122 230H155',accent,6)+arrow(160,230,0,accent)+
    s('M202 401H461M202 390V412M461 390V412',accent,4);
}

function maps({accent}) {
  const stripes=repeat(5,i=>s(`M${i*21+16} 48v54`,blue,11));
  const grain=repeat(5,i=>repeat(3,j=>o(20+i*22,49+j*23,4+(i*3+j*5)%6,[spot,blue,mid][(i+j)%3])));
  return node(40,47,127,124,stripes)+node(40,260,127,124,grain,spot)+
    node(289,112,208,221,
      at(9,-22,stripes,1.67)+at(10,-17,grain,1.65)+
      s('M25 194H182',navy,5)+pin(143,194,9,spot))+
    link(167,112,289,185,accent)+link(167,323,289,268,accent);
}

function weather({rim,guide}) {
  return shadow(229,390,135)+block(231,154,165,156,paper,mid,blue,rim,6)+
    p('M87 190L209 251V355L87 295Z',enamel,navy,5)+
    p('M254 251L374 190V294L254 355Z',deep,navy,5)+
    s('M90 193L205 348M95 293L203 254M258 253L372 294M265 350L364 202',sky,12)+
    s('M102 141L264 221M196 91L360 170',blue,5)+
    p('M73 159L115 180L109 188L149 197L164 213L187 213L228 236L224 268L209 253L210 234L194 232L182 224L144 214L138 205L89 182Z',white)+
    s('M255 229L271 219M284 214L308 202M318 197L324 194M230 297V323',white,7)+
    each([[286,190],[302,172],[344,203],[330,219],[455,196]],(x,y)=>o(x,y,5,guide))+
    brush(320,186,31,.74);
}

function lights({rim,accent,guide}) {
  const lamp = g('rotate(-20 85 185)',b(50,147,79,69,10,enamel,navy,5)+
    p('M129 164L164 145V217L129 199Z',sky,navy,5)+s('M65 168H103M65 183H86',white,5)+
    s('M64 217V346M34 370L64 318L96 370',rim,6));
  return fade(.4,p('M158 129L363 247L249 360L171 200Z',sky)+p('M382 129L169 247L291 360L369 200Z',spot))+
    shadow(271,364,119)+o(270,270,88,enamel,rim,5)+
    p('M185 266C210 319 325 277 314 195C380 232 368 342 277 356C225 361 183 318 185 266Z',deep)+
    e(238,230,29,19,sky)+o(230,226,10,white)+lamp+g('translate(540 0) scale(-1 1)',lamp)+
    s('M270 69V99H96V146M270 99H444V146',accent,5)+
    b(208,27,124,49,9,paper,navy,5)+s('M249 52H310',blue,6)+pin(229,52,7,spot)+
    pin(270,99,7,white)+dash('M270 114V162',guide);
}

function matte({rim,accent}) {
  return g('translate(65 49) rotate(-9 106 83)',swatch(0,0,6,1.58)+
    b(0,0,219,151,6,ice,rim,5)+p('M3 122L72 44L129 98L169 70L215 127V148H3Z',enamel)+o(142,43,23,spot))+
    g('rotate(8 382 114)',b(300,55,169,127,6,navy,rim,5)+o(384,119,46,white))+
    s('M155 205V221Q155 243 179 243H362Q384 243 384 218V198M271 244V275',accent,5)+
    pin(271,243,10,spot)+
    b(108,278,323,128,7,sky,navy,5)+
    clip('alpha','M112 282H427V402H112Z',swatch(112,282,17,1.19))+
    clip('matte','M327 343A57 57 0 1 0 213 343A57 57 0 1 0 327 343',b(210,283,121,119,0,ice)+
      p('M194 380L254 319L298 358L340 339V410H194Z',enamel)+o(287,316,13,spot))+
    o(270,343,57,'none',navy,4);
}

export const materials = {
  marmoset:bake, mari:udim, 'material-maker':brick, substance3d_designer:maps,
  substance3d_painter:weather, katana:lights, nuke:matte,
};
