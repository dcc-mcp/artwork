import { b, blue, spot, dash, deep, e, each, enamel, fade, g, ice, mid, mirror, navy, o, p, paper, pin, s, shadow, sky, water, white } from './drawing.mjs';

function bone(x,y,u,v) {
  const angle = Math.atan2(v-y,u-x) * 180 / Math.PI;
  const length = Math.hypot(u-x,v-y);
  const outline = `M0 0L30 -13L${length} 0L30 13Z`;
  return g(`translate(${x} ${y}) rotate(${angle})`,
    s(outline,white,10) + p(outline,spot,navy,4) +
    p(`M10 0L${length-16} 0L30 10Z`,blue) + s('M30 -10V10',navy,2.8));
}
function joint(x,y,r) {
  return o(x,y,r+5,white) + o(x,y,r,spot,navy,5) + o(x,y,r*.4,navy) + o(x-r*.35,y-r*.42,r*.21,white);
}

// The paper folds and front/back halves of the controller are separate planes.
export function crane({accent,guide,rim}) {
  return shadow(269,390,129) +
    dash('M86 314C70 75 265 -16 427 38',guide,2.6,'6 10') +
    s('M67 299Q44 248 58 208M96 102Q112 79 135 65M465 135Q482 105 485 76',accent,4) +
    s('M49 303L42 284M486 130L495 111',spot,5) +
    // Far wing, pleats and tail.
    p('M176 267L166 28L318 224L295 307Z',enamel,rim,5) +
    p('M166 28L214 215L176 267Z',mid) +
    p('M166 28L265 205L247 238Z',ice) +
    p('M166 28L247 238L213 214Z',water) +
    s('M176 267L166 28L318 224M166 28L214 215',navy,4) +
    p('M265 257L525 135L380 279L276 327Z',paper,rim,5) +
    p('M284 276L525 135L334 292L276 327Z',mid) +
    p('M334 292L525 135L381 279L276 327Z',blue) +
    s('M276 327L380 279L525 135L265 257M525 135L334 292',navy,4) +
    e(261,327,123,40,'none',accent,5) +
    // Head and a long reverse fold down the neck.
    p('M14 201L85 124L119 136L253 294L217 328L184 309L90 163Z',paper,rim,5) +
    p('M14 201L85 124L90 163Z',blue) +
    p('M85 124L119 136L90 163Z',sky) +
    p('M90 163L112 143L218 321L184 309Z',mid) +
    p('M90 163L184 309L199 311Z',blue) +
    s('M14 201L85 124L119 136L253 294M14 201L90 163L184 309M85 124L90 163L119 136',navy,4) +
    // Faceted breast.
    p('M151 250L223 209L307 237L381 279L267 352L184 309Z',white,rim,4) +
    p('M151 250L267 352L184 309Z',blue) +
    p('M151 250L232 288L267 352Z',sky) +
    p('M232 288L381 279L267 352Z',enamel) +
    p('M223 209L232 288L151 250Z',paper) +
    s('M151 250L223 209L307 237L381 279L267 352L184 309ZM151 250L232 288L267 352',navy,4) +
    // Front wing has a folded leading edge and a trailing cobalt shadow.
    p('M217 285L289 139L461 17L369 243L267 337Z',paper,rim,5) +
    p('M217 285L289 139L461 17L268 244Z',sky) +
    p('M217 285L289 139L461 17L301 160Z',white) +
    p('M267 337L461 17L369 243Z',enamel) +
    p('M217 285L461 17L267 337Z',water) +
    p('M217 285L461 17L264 285Z',paper) +
    s('M217 285L289 139L461 17L369 243L267 337ZM267 337L461 17M217 285L461 17',navy,4) +
    s('M138 327a123 40 0 0 0 246 0',accent,5) +
    pin(138,327,7,spot) + pin(384,327,7,spot) +
    // Articulated overlay. The tip, elbow and shoulder all stay on the paper.
    bone(256,282,323,159) + bone(323,159,427,59) +
    g('translate(323 159) rotate(35)',e(0,0,47,18,'none',white,8)+e(0,0,47,18,'none',blue,4)) +
    joint(256,282,17) + joint(323,159,14) + joint(427,59,10);
}

// The control cage and limit surface are shown together in a front elevation.
// Three rings share a consistent index around the left grip, ending on the mirror plane.
const loops = [
  [[270,90],[213,90],[157,71],[94,81],[52,136],[30,241],[17,326],[37,370],[85,380],[138,343],[178,294],[226,294],[270,294]],
  [[270,107],[211,107],[153,89],[104,101],[72,149],[53,242],[42,314],[55,343],[84,350],[122,320],[165,271],[224,271],[270,271]],
  [[270,143],[205,143],[158,126],[124,133],[103,170],[91,235],[74,285],[79,310],[99,309],[122,276],[152,237],[213,237],[270,237]],
];
const polyline = points => 'M' + points.map(pt => pt.join(' ')).join('L');
const smooth = 'M270 90H232C203 90 183 73 147 73C95 73 66 102 51 158C35 219 13 318 27 348C39 375 74 383 99 367C130 347 150 316 165 303C174 295 180 294 200 294H270';
const rimLine = 'M270 264H186C148 264 112 341 78 337C45 334 49 306 56 260L77 159C88 116 122 89 164 100C198 109 204 116 231 116H270';

export function gamepad({accent,guide,rim}) {
  const back = p('M90 112L104 70Q108 58 122 58H167Q180 58 187 81L195 103Z',deep,rim,5);
  const control = polyline(loops[0]);
  const cage = loops.map(row => s(polyline(row),navy,3.5)).join('') +
    loops[0].map((_,i) => s(polyline(loops.map(row => row[i])),navy,3.5)).join('') +
    s('M270 190H209L154 179L103 170M205 143L209 190L213 237M158 126L154 179L152 237M91 235L152 237M74 285L122 276',navy,3.5) +
    each([[209,190],[154,179]],(x,y) => o(x,y,4.5,navy)) +
    each(loops[0].slice(1,-1), (x,y) => pin(x,y,6,white)) +
    each(loops[1].slice(1,-1),(x,y) => o(x,y,4.5,navy)) +
    each(loops[2].slice(1,-1),(x,y) => o(x,y,4.5,navy));
  const button = (x,y,color) => e(x,y+3,15,16,deep) + o(x,y,14,color,navy,3.5) + s(`M${x-6} ${y-5}q4 -5 10 -3`,white,2.4);
  const analog = e(334,227,36,34,blue) + o(334,222,35,navy) + o(334,219,27,enamel,sky,3) +
    o(334,216,20,deep,navy,2) + s('M320 207Q333 192 348 207',mid,3);
  const axis = s('M270 22V412',white,9) + s('M270 22V412',spot,4.5) +
    b(261,13,18,18,3,spot,navy,3.5) + b(261,403,18,18,3,spot,navy,3.5);
  const flip = s('M249 46H202M220 32L202 46L220 60',accent,5);
  return shadow(275,402,164) + dash('M12 188H526',guide,2.5) + back + mirror(back) +
    mirror(p(smooth+'Z',enamel,rim,5) +
      p(rimLine+'Z',paper) +
      p('M270 247H182C144 247 109 319 76 314Q48 311 62 252L83 164Q97 105 149 112C191 120 207 134 229 134H270Z',sky) +
      p('M270 217H202C137 222 118 282 90 281C67 279 81 213 101 164Q118 120 169 137Q206 151 231 151H270Z',paper) +
      s(rimLine,navy,4) + s(smooth,navy,5) +
      s('M74 348C93 358 120 321 140 299M97 98Q123 73 167 88',sky,5)) +
    button(410,141,blue) + button(444,174,spot) + button(410,207,blue) + button(376,174,white) +
    analog + b(298,153,30,12,6,blue,navy,3) +
    p(control+'Z',enamel,rim,5) +
    p(polyline(loops[1])+'Z',paper) + p(polyline(loops[2])+'Z',sky) +
    p('M91 235L152 237L122 276L74 285ZM205 143L209 190L270 190V143Z',mid) +
    p('M94 81L52 136L72 149L104 101Z M72 149L53 242L91 235L103 170Z M122 320L165 271L152 237L122 276Z',spot) +
    cage + s('M52 136L72 149L104 101L94 81',blue,5) +
    each([[52,136],[72,149],[104,101],[94,81]], (x,y) => pin(x,y,7,spot)) +
    // Thin, curved subdivision lines follow the opposite handle.
    mirror(fade(.55,s('M97 93Q102 107 116 126M42 230Q60 245 92 247M35 330Q58 315 81 300M116 355L97 325M157 313L137 285',white,3))) +
    flip + mirror(flip) + axis;
}
