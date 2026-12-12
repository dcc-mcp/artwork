import { arrow, at, b, blue, spot, dash, deep, diamond, each, enamel, fade, mid, navy, o, p, paper, pin, repeat, s, sky, water, white } from './drawing.mjs';
import {frame, landscape, link, node, waveform} from './objects.mjs';

function curve({guide,accent,rim}) {
  return fade(.5,repeat(5,i=>s(`M61 ${85+64*i}H492M${102+i*84} 62V366`,guide,2)))+
    s('M60 46V368H502',rim,5)+s('M73 317H254M294 102H475',accent,4)+
    s('M73 317C254 317 294 102 475 102',accent,10)+
    diamond(73,317,20,spot)+diamond(475,102,20,spot)+pin(254,317,10,white)+pin(294,102,10,white)+
    dash('M279 53V353',guide,4)+o(279,206,20,white,navy,5)+o(279,206,10,spot)+
    p('M265 31H293V54L279 68L265 54Z',blue,navy,4);
}

const strip=(x,y,w,fill,edge)=>at(x,y,
  b(0,0,w,106,9,fill,edge,5)+repeat(Math.floor(w/24),i=>
    b(7+i*24,9,10,10,2,white)+b(7+i*24,87,10,10,2,white)));

function trim({rim,accent}) {
  return b(40,91,460,256,15,paper,rim,5)+strip(56,133,185,enamel,navy)+strip(288,133,196,water,navy)+
    repeat(12,i=>s(`M${66+37*i} 94v${i%3 ? 11 : 21}`,navy,3))+
    b(56,253,428,77,7,navy)+waveform(73,293,400,30,spot)+
    s('M219 119H250V251H219M310 119H280V251H310',accent,8)+
    s('M153 187H223M377 187H307',white,6)+arrow(229,187,0,white)+arrow(301,187,180,white)+
    s('M265 63V389',blue,6)+p('M247 38H283V64L265 81L247 64Z',spot,navy,4);
}

function dissolve({guide,accent,rim}) {
  return strip(42,79,306,enamel,rim)+strip(193,257,305,water,rim)+
    b(193,100,155,244,9,white,navy,4)+
    p('M197 104L345 339H197Z',sky)+
    s('M194 101L348 344M193 344L348 101',blue,8)+
    o(271,222,14,spot,navy,4)+
    s('M193 53H348M193 41V66M348 41V66',accent,4)+dash('M193 363V401M348 363V401',guide);
}

function captions({accent,guide,rim}) {
  return b(164,23,204,280,17,navy,rim,5)+landscape(176,34,180,256)+
    b(192,215,148,46,8,navy)+s('M208 231H261M274 231H314M222 246H298',white,7)+
    each([[38,106,97],[389,172,117]],(u,v,w)=>at(u,v,b(0,0,w,48,10,paper,navy,4)+s('M17 17H75M17 31H53',blue,6)))+
    dash('M89 154V306M443 221V306',guide)+
    each([[42,123],[183,166],[365,132]],(u,w)=>b(u,321,w,29,6,u===183?spot:paper,navy,4))+
    waveform(48,384,453,23,accent,2)+s('M274 310V415',accent,4);
}

function cameraSource({rim,accent}) {
  return landscape(54,64,394,279,rim)+
    b(275,215,204,153,6,navy)+
    b(310,257,90,65,11,sky,white,4)+p('M400 277L439 255V324L400 304Z',spot,white,4)+
    frame(275,215,204,153,accent)+o(92,99,13,blue,white,4)+
    s('M122 99H176',white,9);
}

function pointer({rim,guide,accent}) {
  const cursor=p('M0 0L10 100L33 78L56 119L79 106L55 67L87 62Z',paper,navy,6);
  return b(39,80,382,274,13,paper,rim,5)+
    s('M41 125H418M77 103H84M103 103H110M129 103H136',navy,6)+
    s('M71 168H178M71 196H214M71 224H156',mid,9)+
    dash('M63 303C127 253 197 346 285 233',guide,5,'2 13')+
    at(189,280,cursor,.43)+o(363,195,129,water,navy,6)+
    o(349,174,63,'none',white,5)+o(349,174,40,blue,white,5)+
    at(349,174,cursor,1.27)+s('M403 98L418 76M426 122L453 114',accent,6);
}

function signal({accent}) {
  const waves=repeat(9,i=>at(0,i*17,s('M19 127Q60 134 82 77T147 81Q173 117 198 50',i%2?spot:blue,5)));
  return node(28,143,156,155,waveform(20,91,126,43,blue),spot)+
    node(290,63,219,301,waves)+link(184,224,290,164,accent)+
    s('M73 329H139M106 315V343',accent,5);
}

function mix({accent,guide,rim}) {
  return b(42,56,266,321,19,paper,rim,5)+
    repeat(2,i=>at(61+i*120,77,
      b(0,0,108,76,7,navy)+waveform(11,39,91,28,spot,i)+
      s('M53 102V272',navy,9)+s('M53 177V272',blue,7)+
      repeat(7,j=>s(`M15 ${103+j*28}h13`,guide,4))+
      b(30,124+62*i,49,43,8,enamel,navy,4)+s(`M39 ${145+62*i}h31`,white,5)))+
    s('M309 146H337Q369 146 369 178V264Q369 297 337 297H309M369 223H407',accent,5)+
    pin(369,223,10,spot)+b(410,83,82,277,10,navy,rim,4)+
    repeat(2,i=>repeat(10,j=>b(423+i*32,101+24*j,24,15,2,j<1+2*i?deep:j<5?spot:sky)));
}

export const motion = {aftereffects:curve, premiere:trim, kdenlive:dissolve, capcut:captions,
  obs:cameraSource, openscreen:pointer, touchdesigner:signal, wwise:mix};
