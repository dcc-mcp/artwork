/** Compositing pass, no screen automation. The conversation is labelled as a design. */
import {W,H,g,T,mix,clamp,at,ease,smooth,pop,ink,paper,gold,cobalt,white,mist,navy,panel,inset,
  line,aqua,mint,sans,bold,mono,inkface,paint,layer,rect,picture,label,rise,disc,diamond,path,grad,
  orbit,fill,plate,backdrop,track,arrow,fitText} from './draw.mjs';
import {actors,profiles,studios,specialists} from './story.mjs';

function brush(t,color,x=0,y=0,w=610){
  layer(()=>{
    g.setLineDash([w*1.3,w*1.3]);g.lineDashOffset=w*1.3*(1-ease(t));
    path([[0,0],[w*.29,-42,w*.77,-42,w,0]],color,13);
  },1,x,y)
}
function sparkle(x,y,r,col=gold){
  if(r<1)return;
  layer(()=>{
    g.beginPath();g.moveTo(0,-r);
    for(let i=0;i<4;i++){g.quadraticCurveTo(0,0,r,0);g.rotate(T/4)}
    paint(col)
  },1,x,y);
}
function corner(x,y,u,v,c){
  path([[x+u*55,y],[x,y],[x,y+v*55]],c,4);
}
function orbitPath(t,x=1230,y=500,r=590,col='#56CFF4'){
  layer(()=>{
    g.scale(1,.30);
    orbit(0,0,r,T*ease(t),col,2.8,-2.24);
    for(const a of [-2.24,-.74,.63,2.4]){
      const p=a+t*.42;
      layer(()=>diamond(0,0,12,gold),1,Math.cos(p)*r,Math.sin(p)*r,1)
    }
  },.8,x,y,1,-.39)
}

export function hook(t,photo,en){
  const open=smooth(at(t,.45,.84));
  backdrop(t);
  layer(()=>{
    // This keyframe-shaped aperture changes size. The drawings stay registered.
    const border=1170+40*(1-open);
    const r=495+ease(t/.7)*105;
    g.beginPath();
    g.moveTo(border+310,460-r*1.26);g.lineTo(border+310+r*1.24,460);
    g.lineTo(border+310,460+r*1.35);g.lineTo(border+310-r*1.25,460);
    g.closePath();g.clip();
    fill(paper);
    // A fold passes across the drawing, keeping only one face visible at
    // each pixel. The eyelids and mouth are animated by the rig.
    picture('foldHero',974,75,905);
    if(photo&&open>0){
      const pos=2100-1540*open;
      layer(()=>{
        g.beginPath();g.moveTo(pos,0);g.lineTo(2200,0);
        g.lineTo(2200,H);g.lineTo(pos+265,H);g.closePath();g.clip();
        picture(photo,480,0,1920,1080);
        path([[pos,0],[pos+265,H]],gold,35);
      })
    }
  });
  const split=mix(908,822,smooth(at(t,1.6,2)));
  fill(grad(split-220,0,split+220,0,[[0,'#102544DD'],[1,'#10254400']]));
  picture('familyD',110,72,268);
  const lines=en?['Can a drawing','smile?']:['让画里的她','笑起来？'];
  rise(lines[0],111,476,en?89:108,(t+.30)/.52,white);
  rise(lines[1],104,661,en?150:153,(t-.24)/.52,gold);
  brush((t-.46)/.56,aqua,125,736,en?416:480);
  sparkle(915,240,41*pop((t-.75)/.52));sparkle(966,167,22*pop((t-.85)/.45),white);
  layer(()=>{diamond(120,963,10,aqua);label('DCC Buddy',151,976,40,white,inkface)},ease((t+.02)/.3));
}
export function ident(t,en){
  backdrop(t+.2);
  const f=ease(t/.62);
  layer(()=>orbitPath(t*.54+.51,956,515,928,'#67DDFF'),.35);
  layer(()=>picture('buddyD',-499,-110,998),f,960,480+90*(1-f),.95+.05*f);
  rise(en?'AI for your 3D workflow':'你的 3D 创作 AI 助理',960,708,en?60:70,(t-.14)/.45,white,bold,'center',en?0:4);
  const d=smooth(at(t,.15,1.78));
  track(668,809,584,d,aqua,5);
}
export function cast(t,actor,photo,en){
  const a=actors[actor];
  plate(photo);
  const e=ease(t/.44);
  fill(grad(0,0,1060,0,[[0,'#F3F7FC90'],[.66,'#EEF4F94A'],[1,'#EEF4F900']]));
  picture('buddyL',104,68,288);
  const color=['#1859AA','#0B6B70','#904212'][actor];
  const exit=1-smooth(at(t,1.86,2));
  layer(()=>{
    const y=295;
    diamond(127,y-9,14,color);
    label(a.skill,156,y,34,color,mono,'left',3);
    label('0'+(actor+1),728,y,34,color,mono,'right',1);
    path([[110,331],[734,331]],'#10254444',2);
    rise(en?a.nameEn:a.name,100,556,en?133:189,(t+.09)/.53,ink);
    rise(en?a.alt:a.verb,108,692,en?53:65,(t-.07)/.5,ink);
    signature(actor,t,color);
    for(let j=0;j<3;j++)disc(122+j*32,982,7.2,j===actor?color:'#1734514f');
  },exit,-60*(1-e),0);
}
function signature(index,t,color){
  if(index===0){
    const x=114,y=796;
    const seq='buildRig(cast)';
    label(seq.slice(0,Math.floor(ease((t-.13)/1.2)*seq.length)),x,y+34,39,color,mono);
    if(Math.cos(t*14)>.2)rect(x+22*Math.floor(ease((t-.13)/1.2)*seq.length),y,4,44,2,color)
  }else if(index===1){
    layer(()=>{
      path([[0,48],[130,48],[277,-25],[400,15]],'#0B6B7066',2);
      for(const [x,y] of [[0,48],[130,48],[277,-25],[400,15]])disc(x,y,7,paper,color,3);
      layer(()=>{
        g.setLineDash([540,540]);g.lineDashOffset=540*(1-ease((t-.12)/1.15));
        path([[0,48],[130,48,277,-25,400,15]],color,6);
      });
    },ease((t-.10)/.65),121,793);
  }else{
    for(let i=0;i<34;i++){
      const h=5+ease((t-.14-i*.009)/.65)*(6+26*Math.abs(Math.sin(.54*i+t*5))*Math.sin(i*.096)**2+7*Math.cos(i*2+t*7));
      rect(115+i*13,816-h,7,h*2,3,color)
    }
  }
}

function attachment(id,start,x,y,t){
  layer(()=>{rect(x,y,126,130,19,'#E9EEF3');picture(id,x+8,y+6,110)},ease((t-start)/.32),0,22*(1-ease((t-start)/.38)));
}
export function chat(t,en,avatar){
  backdrop(t*.37);
  const tool=t>=4,looking=t>2.3;
  const cpy=tool?(en?'Work inside Maya':'直接在 Maya 里'):(en?'Start with an idea':'像聊天一样');
  const sub=tool?(en?'Keep it editable.':'生成可编辑模型'):(en?'Show your drawings.':'说出想法');
  picture('buddyD',90,66,300);
  label(en?'Interaction concept':'交互示意',1810,111,29,mist,sans,'right');
  const local=tool?t-4:t;
  layer(()=>{
    rise(cpy,104,390,en?60:tool?66:79,(local+.09)/.48,white);
    rise(sub,100,522,en?57:tool?76:97,(local+.01)/.45,tool?gold:aqua);
    const txt=tool?(en?'MCP  /  Maya':'MCP  /  Maya'):(en?'DCC Buddy':'DCC Buddy');
    label(txt,110,613,38,mist,mono);
    track(111,691,485,local/4,tool?gold:aqua,5);
  },1-smooth(at(local,3.80,4)));
  const y=36*(1-ease(t/.54)),left=722;
  layer(()=>{
    g.shadowColor='#060C1C66';g.shadowBlur=45;g.shadowOffsetY=18;
    rect(left,175,1088,760,36,navy,'#50748E',2);g.shadowColor='#00000000';
    for(let j=0;j<3;j++)disc(left+50+j*22,226,5.8,['#FF9982','#FFCB65','#72DDBC'][j]);
    label(en?'Opening shot':'开场动画',left+539,238,33,white,bold,'center');
    path([[left+1,274],[1809,274]],line,2);
    for(let i=0;i<3;i++)attachment(actors[i].id+'idle',i*.09,1342+i*140,307,t);
    const msg=en?'Animate these three. Make them smile together.':'让这三位一起笑起来，做成开场动画。';
    const q=ease((t-.18)/.43);
    layer(()=>{
      rect(863,463,884,93,26,inset);
      fitText(msg,1704,523,800,40,white,sans,'right');
    },q,0,26*(1-q));
    const r=ease((t-1.08)/.41);
    layer(()=>{
      const h=tool?131:124;
      const {image,index}=avatar;
      g.drawImage(image,index%12*128,Math.floor(index/12)*128,128,128,777,596,h,h);
      const d=tool?(en?'Fold  ·  Working in Maya':'折角团  ·  正在调用 Maya'):looking?(en?'Xiao X  ·  Searching':'小X  ·  检索中'):(en?'Xiao X  ·  Thinking':'小X  ·  思考中');
      fitText(d,938,641,786,35,tool?gold:aqua);
      const reply=tool?(en?'Building the three characters…':'正在搭建三位角色的模型…'):looking?(en?'Checking the drawings and the scene.':'我先核对设计稿和场景。'):(en?'I’ll start with the drawings.':'先从三张设计稿开始。');
      fitText(reply,938,710,805,40,white,sans);
      const progress=tool?clamp((t-4)/3):clamp((t-1.16)/2);
      layer(()=>{
        rect(790,775,955,98,22,panel,line,1.5);
        const status=tool?'MCP   /   Maya':(en?'References':'参考图');
        label(status,829,836,31,white,tool?mono:bold);
        if(tool){
          orbit(1681,824,22,T*.79,gold,6,t*4);
          for(let j=0;j<12;j++){
            const h=9+21*(.5+.5*Math.sin(t*7+j*.52));
            rect(1390+j*14,824-h/2,7,h,3,aqua)
          }
        }else{label('03  /  03',1696,836,31,mint,mono,'right')}
      },ease(progress*4));
    },r,0,32*(1-r))
  },1,0,y);
  if(tool){
    for(const [j,key] of specialists.entries()){
      const f=pop((t-4.04-j*.09)/.61);
      layer(()=>picture(key+'agent',-40,-40,80),f,140+j*81,810,f);
    }
    rise(en?'Seven specialists, one workflow':'桌宠出动，七位专员分工',107,921,36,(t-4.63)/.54,white,sans);
  }
}

export function craft(s,scene,img,en){
  const [a,b,,,zh,eng,detail,metric,kind]=scene;
  plate(img);
  const t=s-a,end=(s-a)/(b-a);
  const slim=kind==='figures'||kind==='props';
  const light=kind==='smile';
  const fg=light?ink:white,accent=light?'#076E94':a>=30?gold:aqua;
  const next=light?'MAYA   ×   BLENDER':a<30?'MAYA    /    MODEL':'MAYA    /    RIG';
  fill(grad(0,0,0,220,[[0,light?'#E3F5FF54':'#09162894'],[1,'#0D213000']]));
  const edge=slim?92:101;
  diamond(edge,82,12,accent);
  label(next,edge+29,93,32,fg,mono,'left',1);
  if(!light)label(en?'Production footage':'制作画面',W-edge,93,27,'#E5F2FB',sans,'right');
  if(!slim&&!light){
    fill(grad(0,630,0,1080,[[0,'#0B192800'],[.78,'#0B1928A9'],[1,'#081325E5']]));
    rise(en?eng:zh,97,960,en?76:88,(t+.05)/.34,fg);
    fitText(en?metric:detail,1815,951,632,40,accent,bold,'right');
  }else if(light){
    layer(()=>{label(en?'Smile.':'笑',110,578,en?120:182,ink);
      brush((t-.09)/.7,'#087292',107,660,en?355:214);
      sparkle(1565,323,48*pop((t-.14)/.5),'#FFBC32');sparkle(1636,222,24*pop((t-.25)/.5),white)
    },ease(t/.24));
  }else{
    const head=en?eng:zh;
    const max=kind==='figures'?730:820;
    fill(grad(0,918,0,H,[[0,'#0D172800'],[1,'#0D1728F0']]));
    fitText(head,90,1006,max,59,white);
    fitText(en?metric:detail,1820,1001,545,38,accent,bold,'right');
  }
  if(!light)path([[0,H-3],[end*W,H-3]],accent,6);
}

export function host(t,i,en){
  const [key,name,cn,eng,element,slot]=studios[i];
  const theme=profiles.find(row=>row.id===key).dark;
  const accent=['#8CC9E6','#9ABAF6','#FFBB64','#A2C8FB'][i];
  fill(theme.canvas);
  const panelX=1092;
  const halo=g.createRadialGradient(562,520,8,560,518,663);
  halo.addColorStop(0,theme.accent+'47');halo.addColorStop(1,theme.canvas+'00');
  fill(halo);
  for(let x=62;x<panelX;x+=55)for(let y=185;y<922;y+=55)disc(x,y,1.35,'#F0FAFF25');
  picture('buddyD',93,64,272);
  const subtitle=en?'Host design study':'宿主设计示意';
  label(subtitle,W-104,106,27,'#D6D9DD',sans,'right');
  const f=ease(t/.43);
  const trans=62*(1-f);
  layer(()=>{
    picture('flow-'+key,125,174,830);
    for(const [x,y,dx,dy] of [[112,190,1,1],[977,190,-1,1],[112,865,1,-1],[977,865,-1,-1]])corner(x,y,dx,dy,accent);
    hostAction(i,t,accent);
  },.95+.05*f,trans,0);
  rect(panelX,191,3,682,1,theme.accent);
  layer(()=>{
    label('0'+(i+1)+'   /   04',1173,289,34,accent,mono);
    rise(name,1168,455,119,(t+.1)/.48,white);
    const copy=en?eng:cn;
    fitText(copy,1173,579,662,62,white);
    const h=themes[i]; const y=713;
    rect(1170,y,617,101,profiles.find(p=>p.id===key).radius*2,theme.panel);
    rect(1187,y+19,60,62,6,theme.inset);
    h(1217,y+50,accent,t);
    label(en?slot:element,1279,y+65,40,white,sans);
    arrow(1701,y+51,41,accent,4);
    track(119,960,1668,(i+t/2)/4,accent,5);
  },1,0,10*(1-f))
}

function hostAction(i,t,accent){
  const k=smooth(at(t,.08,1.84));
  const col=i===0?'#CAB2FF':i===1?gold:accent;
  if(i===0){
    const chain=[[547,536],[650,418],[772,323]];
    for(let j=0;j<chain.length;j++){
      const phase=(t*.96-j*.215+3)%1;
      const [x,y]=chain[j];
      layer(()=>{disc(x,y,13+61*phase,null,col,4);disc(x,y,7,col)},(1-phase)**1.45)
    }
  }else if(i===1){
    const x=195+688*k;
    layer(()=>{
      const highlight=grad(x-38,0,x+38,0,[[0,'#FFC35B00'],[.5,'#FFF6CC52'],[1,'#FFC35B00']]);
      rect(x-38,241,76,571,0,highlight);
      path([[x,245],[x,810]],'#FFE2AA9E',2);
      diamond(x,233,11,col);diamond(x,820,11,col)
    },Math.sin(Math.PI*k))
  }else if(i===2){
    for(let j=0;j<23;j++){
      const p=(j*.283+t*(.58+.036*(j%4)))%1;
      const x=278+(349+12*j)*p;
      const y=668-4*(318+67*Math.sin(j*1.8))*p*(1-p)+42*Math.cos(j)*p;
      layer(()=>disc(x,y,4+(j%4),j%3===0?white:gold),Math.sin(p*Math.PI))
    }
  }else{
    const branches=[[542,382],[317,616],[757,616]];
    for(const [j,[x,y]] of branches.entries()){
      const p=at(t,.10+j*.43,.76+j*.43);
      layer(()=>rect(x-131,y-125,262,250,41,null,col,5),Math.sin(p*Math.PI)*.85);
    }
  }
}

const themes=[
  (x,y,c,t)=>{for(let j=0;j<3;j++){const v=y+(j-1)*13;path([[x-18,v],[x+18,v]],c,3);disc(x+10*Math.sin(j*2+t),v,4,c)}},
  (x,y,c,t)=>{layer(()=>{rect(-13,-18,22,26,2,null,c,3);rect(-7,-8,22,26,2,null,c,3)},1,x,y,1,t*.1)},
  (x,y,c,t)=>{for(let k=0;k<3;k++)disc(x-14+14*k,y+12*Math.sin(k*2+t),6,c)},
  (x,y,c)=>{path([[x-12,y-16],[x-12,y+14],[x+13,y+14]],c,3);rect(x-18,y-20,12,12,1,c);rect(x+6,y+8,12,12,1,c)}
];

export function result(t,img,en){
  plate(img);
  if(t<2){
    const p=t/2;
    fill(grad(0,0,525,0,[[0,'#F4FBFF52'],[1,'#F4FBFF00']]));
    const x=185,y=174;
    disc(x,y,102,'#0D203BEB');
    orbit(x,y,80,T,'#C2E4FA45',2);
    for(let j=0;j<12;j++){
      const a=Math.PI*2*(j/12-.25);
      diamond(x+80*Math.cos(a),y+80*Math.sin(a),j/12<=p?8:5,j/12<=p?gold:'#8AAAC2')
    }
    orbit(x,y,80,T*p,gold,4);
    label(Math.floor(360*p)+'°',x,y+17,44,white,mono,'center');
    label(en?'SCENE':'绕场复核',x,y+54,en?20:23,white,bold,'center');
  }else if(t<4){
    picture('buddyL',66,43,228);
  }else{
    const p=ease((t-4)/.4);
    fill(grad(0,780,0,H,[[0,'#0D172800'],[1,'#09142ACC']]));
    layer(()=>label(en?'Next stop. The paper theatre.':'下一幕，纸鹤剧场。',960,986,71,white,bold,'center'),p,0,20*(1-p))
  }
}
export function endCard(t,en){
  backdrop(t*.25);
  const a=ease(t/.66);
  const spread=1030;
  layer(()=>picture('buddyD',-spread/2,-spread/2*96/421,spread),a,960,436+48*(1-a),.96+.04*a);
  layer(()=>picture('familyD',-146,-38,292),ease((t-.14)/.58),960,170);
  rise(en?'Direct your first scene.':'开始你的第一幕。',960,691,en?74:86,(t-.4)/.6,white,bold,'center',en?0:2);
  const u=ease((t-1.14)/.56);
  layer(()=>{label('dcc-mcp.github.io',937,855,53,aqua,mono,'center');
    arrow(1243+9*Math.sin(t*3),836,54,aqua,6)},u,0,35*(1-u));
  // A separate five-note signature, leaving the lockup untouched.
  for(let i=0;i<5;i++){
    const d=at(t,2.5+.375*i,2.95+.375*i);
    diamond(850+i*55,960,7+10*Math.sin(d*Math.PI),d>0?gold:'#46617D',d*Math.PI);
  }
}
export function wipe(t){
  for(const boundary of [2,4,10,18,30,40,48,54]){
    const d=t-boundary;
    if(d<-.185||d>.265)continue;
    const p=smooth(at(d,-.185,.265));
    // Offset ribbons briefly cover the hard cut at the downbeat.
    const x=mix(-1450,3470,p);
    for(const [dx,w,c] of [[100,2380,aqua],[0,2310,navy],[-28,2250,boundary===54?navy:gold]]){
      layer(()=>rect(-w/2,-1200,w,2400,0,c),1,x+dx,535,1,.18)
    }
  }
}
