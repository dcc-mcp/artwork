import { at, b, blue, spot, dash, deep, e, each, enamel, g, ice, mid, navy, o, p, paper, pin, repeat, s, shadow, sky, water, white } from './drawing.mjs';
import { block } from './objects.mjs';

// Ballistic arcs, with successively older samples at increasing distances.
function plume({accent,guide,rim}) {
  const streams = [
    [289,-240,502,280,10],[200,-146,441,336,11],[62,-172,236,123,8],
    [132,-25,323,185,7],[22,47,49,206,5],[274,82,467,213,6],
  ];
  const flight = streams.map(([a,h,b,k,n],i) => {
    const d=`M142 324Q${a} ${h} ${b} ${k}`;
    return (i%2 ? dash(d,guide,3) : s(d,accent,3.5))+
      repeat(n,j=>{
        const t=(j+.5)/n, u=1-t;
        const x=Math.round(u*u*142+2*t*u*a+t*t*b), y=Math.round(u*u*324+2*t*u*h+t*t*k);
        return o(x,y,5+(j*3+i)%9,[white,spot,mid,blue][(j+i)%4],rim,3.2);
      });
  }).join('');
  return shadow(142,398,94)+block(142,340,89,17,paper,mid,blue,rim)+
    e(142,337,46,20,navy)+e(142,327,46,21,spot,navy,5)+flight+
    each([[50,124,8],[294,23,6],[422,81,9],[492,178,7],[355,359,10],[295,283,6],[468,309,9],[392,29,5],[67,299,6]],(x,y,r)=>pin(x,y,r,spot));
}

function contours({guide,accent,rim}) {
  const ridge='M-196 17Q-169 -39 -110 -52C-62 -61 -74 -98 -6 -90C53 -83 46 -59 103 -49Q201 -27 183 3C170 31 121 28 87 64Q32 103 -32 81C-64 68 -93 85 -129 55Q-144 35 -196 17Z';
  return dash('M35 191L262 75L507 191M270 22V405',guide) +
    block(270,267,235,26,paper,mid,blue,rim) +
    repeat(8,i=>at(274-i*4,264-i*26,p(ridge,[deep,blue,mid,spot,sky,ice,white,white][i],navy,4+i*.8),1-i*.112))+
    p('M158 140L229 62L251 92L292 32L367 139L302 112L250 145L209 124Z',paper,navy,4)+
    p('M229 62L251 92L220 121ZM292 32L367 139L302 112L250 145Z',sky)+
    p('M292 32L302 112L250 145Z',white)+s('M406 169L480 133V78',accent,4)+pin(480,74,9,spot);
}

function splash({accent,guide,rim}) {
  const crown='M92 173C140 244 177 239 157 134C146 72 170 44 188 104C218 194 302 209 335 114C357 48 390 78 371 135C338 243 394 218 444 155Q478 119 475 157C462 220 411 251 396 315C369 357 152 360 128 311C117 246 54 223 55 171Q56 127 92 173Z';
  return e(263,329,226,67,'none',accent,4)+e(263,329,182,46,'none',guide,4)+
    p(crown,water,rim,5)+p('M67 180Q123 312 208 250C256 215 301 202 343 234Q400 275 454 185Q400 271 395 315C364 354 161 354 130 311Q112 237 67 180Z',enamel)+
    s('M153 295Q170 329 260 327M187 153Q207 221 290 190M371 271Q386 250 410 233',ice,8)+
    each([[251,87,24],[413,80,13],[70,108,12],[301,27,10],[118,147,9],[475,263,11],[64,282,8]],(x,y,r)=>
      e(x,y,r,r*1.22,water,navy,4)+o(x-r*.26,y-r*.38,r*.26,white))+
    s('M204 396Q275 407 350 393',accent,4);
}

function tree({accent,guide,rim}) {
  const twig=(x,y,rot,k)=>g(`translate(${x} ${y}) rotate(${rot}) scale(${k})`,
    s('M0 0V-73M0 -27L-43 -55M0 -46L44 -85',rim,7)+
    p('M0 -64Q-38 -97 0 -146Q44 -114 0 -64Z',water,navy,4)+
    p('M-40 -52Q-90 -40 -89 -99Q-54 -103 -40 -52ZM37 -79Q40 -131 96 -114Q82 -68 37 -79Z',sky,navy,4)+
    s('M0 -65V-115M-42 -55L-70 -81M42 -83L72 -103',blue,4));
  return shadow(263,392,125)+e(264,381,127,34,'none',guide,3)+
    p('M211 382Q255 357 253 286L172 222L171 204L254 252L265 99L281 243L369 167L376 180L282 285Q277 369 331 382Z',enamel,rim,5)+
    twig(273,260,50,1.16)+twig(232,258,-59,1.16)+twig(263,180,-5,1.03)+
    twig(282,311,75,.83)+twig(254,328,-78,.67)+
    pin(267,278,9,spot)+pin(267,182,8,white)+
    dash('M68 259Q55 143 158 83M380 75Q471 135 479 243',accent,3.4);
}

export const natural = {houdini:plume, gaea:contours, liquigen:splash, speedtree:tree};
