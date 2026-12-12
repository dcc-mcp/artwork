import { arrow, at, b, blue, spot, dash, deep, diamond, e, each, enamel, fade, ice, mid, navy, o, p, paper, pin, repeat, s, shadow, sky, water, white } from './drawing.mjs';
import { block } from './objects.mjs';

function modifiers({accent,guide,rim}) {
  return shadow(270,400,146) + dash('M148 97V331M392 97V331M270 26V397',guide) +
    block(270,311,124,31,paper,mid,blue,rim) +
    at(270,191,p('M-125 -5L-28 -54Q0 -64 26 -54L125 -5V31L24 83Q0 92 -24 83L-125 31Z',enamel,rim,5)+
      p('M-116 -13L-20 -61Q0 -68 20 -61L116 -13Q137 0 116 13L20 61Q0 68 -20 61L-116 13Q-137 0 -116 -13Z',paper,navy,4)+
      p('M-94 0L0 -46L94 0L0 46Z',sky,blue,3)+s('M-16 63V85M16 63V85',navy,4)) +
    at(270,65,p('M-132 -10Q-82 77 27 95L130 31L133 12Q5 -64 -132 -10Z',enamel,rim,5)+
      p('M-132 -10Q-59 -46 33 -41Q67 -39 133 12Q86 13 16 61Q-42 60 -132 -10Z',water,navy,5)+
      s('M-94 -24Q-31 35 52 36M-53 -34Q11 12 89 22M-86 29Q-69 -10 -14 -41M-13 57Q20 6 77 -23M16 61L27 95',white,3))+
    s('M66 346V126Q66 74 109 74H124',accent,5)+arrow(125,74,0,accent)+
    each([[66,330],[66,209],[66,114]],(x,y)=>pin(x,y,10,spot))+
    each([[442,86],[442,210],[442,334]],(x,y)=>at(x,y,s('M-18 0H26',accent,5)+pin(3,0,9,white)));
}

function clones({accent,guide,rim}) {
  const heights=[[38,65,133,166],[38,61,124,152],[36,47,80,119],[30,30,53,70]];
  return shadow(265,396,164) + dash('M44 231L277 112L500 231',guide) +
    repeat(7,sum=>repeat(4,i=>{
      const j=sum-i;
      if(j<0||j>3) return '';
      const h=heights[j][i];
      return block(270+(i-j)*58,204+sum*29-h,50,h,h>125?spot:paper,h>125?blue:mid,h>125?deep:blue,rim,3.7);
    })) + s('M42 160C187 173 173 43 334 46Q394 48 461 104',accent,5) +
    arrow(467,109,40,accent)+each([[68,161],[193,114],[323,46]],(x,y)=>pin(x,y,8,white));
}

function clay({accent,guide,rim}) {
  return shadow(255,393,144) + dash('M58 274C21 97 218 -21 371 78',guide) +
    p('M61 244C61 146 155 83 241 86C332 89 405 147 429 246C457 365 360 386 254 384C116 381 59 329 61 244Z',water,rim,5)+
    p('M61 256C138 374 373 353 417 208C450 325 442 381 261 383C150 379 82 347 61 256Z',enamel)+
    p('M102 223C102 128 263 65 315 126C230 111 128 219 117 272Q101 252 102 223Z',ice)+
    repeat(3,i=>at(i*30,22*i,s('M126 273Q151 202 262 153',blue,17)+s('M128 280Q157 208 265 161',white,5)))+
    e(306,185,61,38,'none',accent,4)+e(306,185,43,26,'none',white,3)+
    p('M287 204L302 156L445 25Q465 10 486 31Q501 48 484 65L339 193Z',enamel,navy,6)+
    p('M287 204L302 156L339 193Z',paper,navy,5)+p('M287 204L294 182L309 198Z',navy)+
    s('M328 153L453 39',sky,7)+s('M422 48L459 86',white,6);
}

function skeleton(x,y,k,bent,edge) {
  const arm = bent ? 'M-44 69L-86 97L-46 134M44 69L81 96L118 40' : 'M-44 69H-105M44 69H105';
  const leg = bent ? 'M-24 160L-41 224L-96 256M24 160L68 212L63 277' : 'M-24 160L-29 225L-36 283M24 160L29 225L36 283';
  const d='M0 41V158M-44 69H44M-24 160H24'+arm+leg;
  const pts=bent?[[-86,97],[-46,134],[81,96],[118,40],[-41,224],[-96,256],[68,212],[63,277]]:
    [[-105,69],[-77,69],[77,69],[105,69],[-29,225],[-36,283],[29,225],[36,283]];
  return at(x,y,s(d,edge,14)+s(d,spot,6)+o(0,19,23,paper,edge,5)+
    p('M-41 69H41L12 126H-12Z',enamel,edge,4)+
    each([...pts,[-44,69],[44,69],[0,118],[-24,160],[24,160],[0,160]],(u,v)=>pin(u,v,9,white,edge)),k);
}

function pose({guide,accent,rim}) {
  return dash('M33 371H507',guide)+skeleton(116,169,.7,false,rim)+skeleton(352,62,1.07,true,rim)+
    s('M101 130Q159 33 271 86',accent,6)+arrow(276,89,24,accent)+
    e(352,239,65,20,'none',spot,4);
}

function markers({accent,guide,rim}) {
  const strokes='M35 302Q107 223 161 238M333 104Q389 58 497 172';
  return fade(.36,repeat(6,i=>s(`M48 ${95+i*49}H495`,guide,2)))+
    s(strokes,rim,9)+dash('M161 238C251 261 259 175 333 104',accent,7,'13 13')+
    each([[36,301],[74,266],[116,242],[161,238],[333,104],[374,90],[422,108],[460,135],[498,172]],(x,y)=>pin(x,y,10,white,navy))+
    each([[205,239],[250,212],[292,150]],(x,y)=>o(x,y,19,'none',accent,4)+pin(x,y,9,spot))+
    s('M160 335V357H333V335',accent,5)+diamond(248,357,17,spot)+dash('M160 252V320M333 118V320',guide);
}

function stage({accent,guide,rim}) {
  return dash('M64 103V319M278 18V231M473 108V322',guide) +
    block(271,318,171,13,paper,mid,blue,rim) +
    s('M144 297L315 382M226 255L398 340M144 340L315 255M226 382L398 297',blue,3)+
    block(271,216,171,13,sky,blue,deep,rim) + block(267,166,57,55,white,mid,blue) +
    fade(.9,block(271,105,171,10,paper,sky,blue,rim)) +
    o(265,94,29,spot,navy,5)+s('M265 49V33M227 57L214 44M303 57L316 44M215 92H197M313 92H330',accent,5)+
    s('M55 128V311M43 293L55 311L67 293',accent,5);
}

function extrude({accent,guide,rim}) {
  return dash('M15 274L264 402L524 272M72 91V310M464 57V287',guide) +
    p('M68 279L68 151L200 88L316 145V277L191 344Z',paper,rim,5) +
    p('M191 213L316 145V277L191 344Z',mid,navy,5)+
    p('M191 213L68 151L200 88L316 145Z',sky,navy,5) +
    p('M234 312V206L348 150L466 208V311L348 371Z',paper,rim,5)+
    p('M348 263L466 208V311L348 371Z',enamel,navy,5)+
    p('M234 206L348 150L466 208L348 263Z',spot,navy,5)+
    p('M109 301V218L149 239V322Z',blue,navy,4)+
    dash('M234 199V108L348 52L466 110V202M234 108L348 165L466 110M348 165V252',accent,3.5)+
    s('M347 202V94',accent,8)+arrow(347,83,-90,accent,1.3);
}

function plan({accent,guide,rim}) {
  return b(106,101,360,261,2,paper,rim,6)+
    s('M106 360V102H465V360H383M305 360H106M206 102V224H239M316 224H466',navy,12)+
    p('M209 110H459V218H209Z',sky)+
    s('M305 356V283M239 224V150',blue,6)+s('M305 283A74 74 0 0 1 379 357M239 150A74 74 0 0 1 313 224',blue,3)+
    s('M134 361H237M347 102H428M465 251V321',spot,13)+
    s('M105 81V34M466 81V34M105 54H466M84 102H36M84 361H36M55 102V361',accent,3)+
    arrow(106,54,180,accent)+arrow(466,54,0,accent)+arrow(55,102,-90,accent)+arrow(55,361,90,accent)+
    dash('M287 76V387M89 265H489',guide,2.5);
}

function flange({rim,accent,guide}) {
  return e(265,338,178,68,'none',accent,4)+e(265,338,69,27,'none',accent,3)+
    dash('M87 246V340M443 246V340M265 25V415',guide)+
    p('M87 208H443V251A178 68 0 0 1 87 251Z',enamel,rim,5)+
    e(265,208,178,68,paper,navy,5)+
    each([[130,210],[405,210],[263,255]],(x,y)=>e(x,y,19,9,blue,navy,3))+
    p('M178 106H352V196A87 33 0 0 1 178 196Z',water,navy,5)+e(265,106,87,33,white,navy,5)+
    e(265,106,50,19,enamel,navy,4)+s('M197 144V198',white,6)+
    s('M478 296V131',accent,6)+arrow(478,120,-90,accent,1.3);
}

function bore({guide,accent,rim}) {
  return shadow(268,394,150)+block(270,173,182,129,paper,mid,blue,rim)+
    e(270,173,74,33,deep,navy,5)+s('M211 189Q265 151 330 188',sky,4)+
    fade(.45,b(196,55,148,119,0,spot))+
    e(270,55,74,31,water,navy,5)+dash('M196 55V305A74 33 0 0 0 344 305V55',accent,4)+
    dash('M196 305A74 33 0 0 1 344 305',ice)+
    s('M400 54H474M437 91V129',accent,7)+arrow(437,141,90,accent)+
    dash('M196 209V302M344 209V302',white);
}

export const modeling = {
  '3dsmax':modifiers, c4d:clones, zbrush:clay, mobu:pose, shogun:markers,
  openusd:stage, sketchup:extrude, autocad:plan, freecad:flange, openscad:bore,
};
