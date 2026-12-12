import {G,P,L,F,E,C,R,pair,ink,skin,white,blue,map,clip,pivot} from './ink.mjs';
import {back,front} from './hair.mjs';
import {features} from './face.mjs';
import {gesture} from './hands.mjs';
import {pose} from './timing.mjs';
const fabric='url(#cloth)',sun='url(#gem)';
function jacket(o){
  const coat='M48 231Q62 189 100 187H146Q186 186 206 230Q144 266 48 231Z';
  if(o.girl)return P(coat,'#a3c5bf')+
    clip('quilt',F(coat,white),pair(s=>G(126,206,0,map(8,i=>L(`M${-136+i*32}-35l76 87`,'#64858b',1.3)+L(`M${-134+i*32}-35l76 87`,'#c4dad0',.65)),s,1)))+
    L('M69 201Q88 220 87 242M179 199Q164 212 161 243M126 191V247',ink,2)+
    P('M126 198Q89 194 96 172Q117 168 155 170Q163 193 126 198Z',fabric)+
    P('M104 161L143 163L140 179Q132 194 124 194Q108 182 104 180Z',skin)+
    P('M96 174Q97 181 115 181Q124 181 126 193Q128 181 138 181Q153 180 155 173L154 188Q144 194 126 198Q100 196 96 185Z',fabric,ink,2)+
    map(2,i=>G(126,205+25*i,0,pair(s=>G(0,0,0,L('M-8-6L8 6',ink,9)+L('M-8-6L8 6','#fc7046',6)+L('M-8-7L-4-4','#ffce85',1.8),s,1))));
  if(o.duck)return P('M34 228Q56 179 92 186L168 186Q199 189 216 228Q148 270 34 228Z',sun)+
    P('M76 199C47 197 66 154 98 163L163 162Q199 173 186 201Z',sun)+
    P('M102 165H151V198H102Z',skin)+
    P('M62 193Q62 162 82 170Q108 174 128 199Q151 176 170 174Q189 171 189 198Q161 188 146 214H100Q86 191 62 193Z',sun)+
    L('M75 177Q102 179 121 199M140 194L160 181','#fff196',3)+
    pair(s=>G(127,0,0,P('M22 220L29 197L47 192L43 214Q55 216 64 241L48 244Z',blue)+
      L('M64 213Q78 221 80 232','#fff398',4),s,1))+
    P('M82 217Q126 220 172 217L178 243Q126 254 75 244Z',blue)+
    L('M95 245L100 230H151L156 246','#a199b6',1.8)+
    pair(s=>G(127,0,0,C(34,224,6,sun,ink,2)+R(14,194,6,17,3,sun)+R(11,205,11,14,2,sun),s,1));
  return P('M59 234Q78 191 114 191L167 191Q189 198 204 233Q158 264 59 234Z',fabric)+
    P('M112 171L153 170L151 209H115Z',skin)+P('M113 191Q149 206 161 187L150 247H130Z',white)+
    L('M122 201Q140 212 157 201M130 210Q143 216 150 209','#966d5f',1.8)+
    P('M94 195L112 177Q128 181 141 215Q154 179 163 184L178 197L174 209Q149 189 147 221H135Q129 191 103 211Z','#35409a')+
    L('M101 195L113 183L123 192M158 190L172 201','#91bbff',2)+
    L('M79 207Q94 218 94 242M185 204Q176 219 180 243M136 220V246M147 220V246',ink,1.8)+
    pair(s=>G(141,225,s*9,P('M17-6H38V4L28 9L17 4Z','#82a5a3',ink,1.7)+C(28,2,2.4,white,ink,1),s,1))+
    R(137,210,9,13,3,white)+P('M136 222H148L150 235H134Z','#fa7749',ink,2)+R(139,225,6,6,1,white);
}
function head(o){
  const contour=o.girl?'M60 91Q62 40 123 42Q197 42 185 114C186 159 149 173 122 174Q66 173 60 125Z':
    o.duck?'M71 98Q80 61 128 62Q185 60 186 114L184 143C184 192 77 196 71 148Z':
    'M82 107C79 44 183 57 187 110L190 145Q195 182 144 183Q108 181 88 157Z';
  const ear=E(0,0,15,14,skin,ink,2.4)+F('M-7 5Q-8-11 6-3Q-2-2 2 7Z','#ed8e72');
  return back(o)+(o.girl?'':o.duck?pair(s=>G(128+s*52,155,0,ear,.83)):G(185,154,0,ear,.8))+
    P(contour,'url(#face)',ink,3)+
    (o.girl||o.duck?'':G(87,155,12,ear))+
    features(o)+front(o);
}
export function human(id,state,t){
  const o=pose(id,state,t);
  const x=o.girl?124:o.duck?128:137;
  return G(o.body,-1+o.breath*.9,0,jacket(o))+
    G(o.x,o.y-1,0,pivot(x,157,o.tilt,head(o)))+gesture(o,state,t);
}
