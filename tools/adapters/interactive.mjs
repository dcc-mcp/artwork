import { arrow, at, b, blue, spot, dash, deep, diamond, e, each, enamel, fade, g, ice, mid, navy, o, p, paper, pin, repeat, s, sky, water, white } from './drawing.mjs';
import { block, frame } from './objects.mjs';

function prefab({guide,accent,rim}) {
  const prop = at(0,-35,block(0,0,52,47,paper,mid,blue)+
    p('M-53 0L-3 -67L52 0L0 26Z',sky,navy,4)+p('M-3 -67L52 0L0 26Z',blue,navy,4)+
    s('M-33 18V49',white,6));
  return block(270,286,229,13,ice,mid,blue,rim)+
    repeat(3,i=>at(i*57-57,i*29,s('M102 206L324 317',guide,3)))+
    at(268,136,prop,1.12)+s('M268 188V202H114V247M268 202H424V247M268 202V299',accent,5)+pin(268,202,9,spot)+
    each([[114,284],[424,284],[268,343]],(x,y)=>at(x,y,prop,.84));
}

function sequencer({rim,guide,accent}) {
  const rail='M33 372C190 365 166 251 311 289Q436 327 495 179';
  return s(rail,accent,6)+at(0,15,s(rail,guide,3))+
    each([[77,366],[179,318],[276,282],[399,288],[485,202]],(u,v)=>diamond(u,v,14,spot))+
    fade(.36,p('M338 154L501 55V241L338 192Z',sky))+
    g('rotate(9 222 169)',
      o(157,97,56,enamel,rim,5)+o(260,97,44,water,rim,5)+
      o(157,97,22,white,navy,5)+o(260,97,16,white,navy,5)+
      b(93,141,223,104,14,paper,navy,6)+p('M316 165L376 133V241L316 214Z',enamel,navy,5)+
      s('M124 176H206M124 197H181',blue,7)+o(273,193,15,spot,navy,4)+
      b(190,246,53,27,5,blue,navy,5)+s('M156 277H276',rim,9))+
    s('M460 71H496V105M460 238H496V203',accent,5);
}

function library({guide,rim,accent}) {
  const folder=(x,y,c)=>at(x,y,p('M0 120V0H66L88 23H175V120Z',enamel,rim,4)+b(14,12,146,82,5,white,navy,4)+
    p('M0 120L12 42H188L175 120Z',c,navy,5)+s('M32 66H89',white,7));
  return folder(56,67,mid)+folder(286,67,sky)+folder(56,231,sky)+
    e(366,335,109,29,guide)+s('M406 293L482 377',navy,32)+s('M406 293L482 377',blue,19)+
    o(352,242,97,paper,rim,7)+o(352,242,82,sky,navy,4)+
    block(353,224,49,45,white,spot,blue,navy)+s('M297 202L310 189',white,6);
}

function scene({accent,rim}) {
  return s('M264 116V181H130V242M264 181H406V242',accent,7)+pin(264,181,11,spot)+
    b(178,38,178,90,13,enamel,rim,5)+
    p('M206 102V60H236L250 73H326V102Z',paper,navy,4)+
    b(42,232,180,145,13,paper,rim,5)+
    at(72,258,p('M0 79H20V41H40V20H60V0H78V20H98V41H118V79H97V99H20V79Z',spot,navy,4)+
      s('M45 48V61M74 48V61',navy,7))+
    b(314,232,180,145,13,paper,rim,5)+
    b(348,254,112,101,36,ice,blue,5)+
    each([[348,305],[460,305],[404,254],[404,355]],(u,v)=>pin(u,v,8,spot));
}

function snap({rim,guide,accent}) {
  return block(259,289,223,18,paper,mid,blue,rim)+
    repeat(3,i=>s(`M${92+i*55} ${261-i*28}l223 111M${92+i*55} ${317+i*28}l223 -111`,mid,3))+
    block(260,243,110,53,sky,mid,blue)+block(314,198,55,71,paper,spot,deep)+
    dash('M259 112V198M369 112V198M314 137V225',guide,4)+
    block(314,66,55,48,white,spot,blue,rim)+
    each([[314,39],[259,66],[369,66],[314,142]],(x,y)=>pin(x,y,7,spot))+
    s('M164 58V209',accent,7)+arrow(164,215,90,accent,1.4)+
    dash('M119 107H209',guide,4);
}

function tiles({accent,rim}) {
  const route=[1,1,2,2,3,3];
  const tile=(u,v,road)=>at(u,v,b(0,0,54,54,4,road?sky:paper,navy,3.5)+
    (road?s('M10 15L22 13M29 36H42',blue,4):s('M18 35L12 23M25 31L28 15M33 36L41 27',mid,3.5)));
  return at(39,47,repeat(6,j=>repeat(6,i=>
    i===2&&j===3?dash('M116 174h54v54h-54Z',accent,4):tile(i*58,j*58,i===route[j]||i===route[j-1]))))+
    at(408,75,tile(0,0,true),1.55)+frame(408,75,84,84,rim)+
    s('M454 193Q452 247 381 247H234',accent,5)+arrow(226,247,180,accent);
}

function inspect({accent,rim}) {
  return b(46,61,451,318,18,paper,rim,5)+b(200,83,279,273,6,navy)+
    repeat(8,i=>at(68,105+i*33,b(0,-9,17,17,2,i===3?spot:sky)+s(`M30 0H${[81,105,67,92][i%4]}`,i===3?blue:mid,7)))+
    b(58,188,124,32,4,'none',blue,4)+
    p('M232 261L272 146L367 114L451 197L415 301L303 327Z',enamel,sky,4)+
    s('M232 261L367 114L415 301L232 261L451 197L272 146M303 327L451 197',ice,3)+
    p('M232 261L272 146L367 114Z',spot,white,4)+
    each([[232,261],[272,146],[367,114]],(u,v)=>pin(u,v,7,white))+
    s('M183 205H230',accent,5)+arrow(236,205,0,spot);
}

function profiler({accent,rim,guide}) {
  const zones=[[64,118,173],[247,118,86],[343,118,124],[64,173,76],[150,173,87],[343,173,57],[410,173,57],
    [64,273,84],[158,273,181],[349,273,118],[181,328,62],[252,328,68]];
  return s('M46 88H493M46 246H493',rim,4)+
    repeat(19,i=>s(`M${53+24*i} 87v-${i%3?10:24}`,guide,4))+
    each(zones,(x,y,w)=>b(x,y,w,43,6,x>145&&x<340?spot:enamel,rim,3)+s(`M${x+12} ${y+15}h${w*.43}`,white,4))+
    fade(.15,b(149,55,190,337,0,mid))+
    s('M149 393V40H339V393',accent,5)+
    pin(149,40,9,white)+pin(339,40,9,white);
}

export const interactive = {unity:prefab, unreal:sequencer, epic:library, godot:scene,
  'roblox-studio':snap, tiled:tiles, renderdoc:inspect, tracy:profiler};
