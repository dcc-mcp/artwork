import { svg, png, save, system, rect, path, group } from './art.mjs';
import { wordmark, symbol } from './identity.mjs';
import { pet } from './pets.mjs';

const {ink,signal,ivory}=system.color;
const pointer = path('M58 51L91 65L76 70L68 88Z',signal,ink,4);
const em = group(0,-4,symbol('buddy','dark').split('/>')[0]+'/>') + pointer;
const mark = svg('DCC-CUA',1024,1024,rect(0,0,1024,1024,232,ink)+group(56,68,em,9.5));
const title = wordmark('buddy','dark','DCC-CUA',em).split('</title>')[1].split('</svg>')[0];
const hero = (id,pose) => pet(id,pose).split('</title>')[1].split('</svg>')[0];
const poster = svg('DCC-CUA',1600,520,
  rect(0,0,1600,520,52,ink)+
  path('M56 388Q510 118 1200 340T1584 386','none','#214168',4)+
  group(60,118,hero('classic','work'),2.2)+group(1260,109,hero('fold','look'),2.3)+
  group(405,152,title,2.28));
const promo = svg('DCC-CUA',880,560,rect(0,0,880,560,0,ink)+
  path('M-20 375Q322 151 910 400','none','#38516A',5)+
  group(156,35,title,1.62)+group(82,194,hero('classic','work'),2.6)+
  group(477,190,hero('fold','look'),2.65)+group(291,177,pointer,2.2));
for(const [file,src,w] of [['dcc-cua-logo',poster,1600],['dcc-mcp-voxy-mark',mark,1024],['promo-source',promo,880]]){
  save('brand/cua/'+file+'.svg',src);
  save('brand/cua/'+file+'.png',png(src,w));
}
