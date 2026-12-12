import { arrow, at, b, blue, spot, dash, enamel, g, mid, navy, o, p, paper, repeat, s, sky, water, white } from './drawing.mjs';
import {frame, landscape} from './objects.mjs';

function review({accent,rim}) {
  return b(44,52,290,332,14,paper,rim,5)+
    repeat(3,i=>at(67,89+95*i,
      b(0,0,73,54,7,[sky,mid,blue][i],navy,4)+
      s('M95 12H224M95 34H173',navy,6)+s('M95 56H143',blue,5)))+
    g('rotate(7 362 216)',b(211,116,280,198,12,navy,rim,4)+
      landscape(224,144,254,143)+repeat(11,i=>b(226+i*23,125,11,9,2,white)+b(226+i*23,296,11,9,2,white)))+
    o(418,331,65,spot,navy,5)+s('M388 333L409 353L451 306',navy,13)+
    s('M367 52H450V87',accent,5)+arrow(450,94,90,accent);
}

function range({accent,rim}) {
  return b(33,68,351,273,9,paper,rim,5)+
    b(39,74,340,42,3,enamel)+b(39,122,54,213,0,mid)+
    repeat(4,i=>s(`M${95+i*72} 73V335M37 ${117+i*55}H382`,navy,3))+
    b(96,119,143,163,0,sky)+s('M166 120V282M96 171H239M96 227H239',blue,3)+
    repeat(3,i=>at(109,145+i*55,s('M0 0H34M72 0H100',navy,6)))+
    frame(95,117,144,165,accent)+
    b(262,169,251,212,13,white,navy,5)+
    repeat(4,i=>b(289+i*53,340-[57,96,68,139][i],35,[57,96,68,139][i],3,i===3?spot:enamel,navy,3))+
    s('M280 341H493',navy,5);
}

function deck({rim,accent}) {
  return g('rotate(-10 236 192)',b(52,60,241,156,8,paper,rim,5)+
    s('M77 92H211M77 118H164',blue,8)+b(77,143,182,47,5,sky))+
    b(254,109,232,144,9,paper,rim,5)+o(424,181,39,water,navy,4)+
    s('M273 156H356M273 181H321M273 204H332',blue,7)+
    g('rotate(6 254 300)',b(125,209,271,165,9,white,rim,5)+landscape(143,230,114,124)+
      s('M276 242H366M276 264H331',navy,7)+s('M276 312H369M276 333H353',blue,5))+
    s('M415 314Q474 307 474 266M87 244Q44 270 73 330',accent,5)+
    arrow(412,314,172,accent)+arrow(77,335,54,accent);
}

function page({guide,rim,accent}) {
  return b(124,51,290,355,9,enamel,rim,5)+
    p('M103 26H326L399 102V385H103Z',paper,rim,5)+
    p('M326 26V102H399Z',sky,navy,5)+
    dash('M146 52V360M358 119V364M75 143H444',guide,3)+
    s('M148 84H282M148 113H245',blue,13)+
    repeat(4,i=>s(`M149 ${171+26*i}H${i===3?292:353}`,navy,7))+
    b(145,280,164,43,4,sky)+s('M155 301H295M149 350H344',blue,8)+
    s('M59 86H111M59 113H93M62 301H117',accent,5)+
    b(427,176,68,127,10,water,navy,4)+
    s('M442 202H483M442 221H473M442 241H483M442 261H466',navy,5);
}

export const documents = {shotgrid:review, excel:range, powerpoint:deck, word:page};
