import {wave,beat,ease} from './ink.mjs';

// All loop curves use normalized time [0,1). Only terminal actions hold the last pose.
export function pose(id,state,t){
  const duck=id==='chick',girl=id==='fold',d=girl?-1:1;
  const offset=girl?.10:duck?-.06:0;
  const v=t+offset,breath=wave(v),sway=wave(v,1,-.12);
  const blink=beat(t-offset,.61,.65,.663,.721);
  const o={duck,girl,breath,sway,float:wave(v,1,.1),body:d*.85*sway,x:d*1.6*sway,y:2*breath,
    tilt:d*1.4*wave(v,1,-.18),turn:sway*.3,nod:breath*.3,blink,gaze:d*.9*wave(v,1,.1),lift:0,
    joy:0,concern:0,focus:0,wide:0,talk:0,round:0,smile:1,hand:0,scan:0};
  const set=values=>Object.assign(o,values);
  const rise=beat(t,.04,.25,.55,.87);
  switch(state){
    case 'idle':
      o.gaze+=d*beat(t,.15,.23,.35,.47);
      break;
    case 'thinking': {
      const wonder=beat(t,.07,.35,.61,.95);
      set({tilt:d*(2+5*wonder)+sway,lift:-1.4-3*rise,gaze:d*(1+3.2*rise-2*beat(t,.64,.73,.81,.96)),
        nod:-rise,turn:d*rise*.6,smile:.12,wide:.38,hand:wonder,concern:.24+.2*rise});
      break;
    }
    case 'searching': {
      const scan=wave(t,1,-.15)+.17*wave(t,3);
      set({scan,x:o.x+4*scan,turn:scan,tilt:3*scan+sway,gaze:5*wave(t,1,-.05),
        lift:1+2*wave(t,2),focus:.4,wide:.46,smile:.15,round:.52,talk:.18+.14*rise});
      break;
    }
    case 'executing': {
      const tap=wave(v,3)+.4*wave(t,5);
      set({tilt:1.4*tap+sway,nod:.8+.35*tap,y:o.y+2+1.45*tap,focus:.84+.16*breath,
        gaze:2.6*wave(v,2),lift:3+.55*tap,smile:.14,sway:sway+.58*wave(v,3,-.12)});
      break;
    }
    case 'waiting':
      set({tilt:d*(-3.8-3.2*rise)+sway,wide:.72+.18*breath,turn:-d*.36,nod:-.56,
        gaze:-d*1.45+.48*sway,lift:-.5,smile:.55,concern:.38,hand:rise});
      break;
    case 'speaking': {
      const syllable=beat(t,.006,.067,.087,.164)*.85+beat(t,.15,.207,.248,.32)*.55+
        beat(t,.31,.391,.424,.541)+beat(t,.565,.63,.651,.74)*.72+beat(t,.73,.81,.843,.938)*.54;
      set({tilt:d*(2.6*sway+wave(t,2)),y:o.y+1.74*wave(t,2,-.06),talk:syllable,
        round:beat(t,.14,.2,.244,.32)+beat(t,.55,.62,.67,.75),hand:rise,
        wide:syllable*.65,smile:.82,nod:wave(t,2),blink:beat(t,.48,.511,.527,.58)});
      break;
    }
    case 'success': {
      const joy=beat(t,.093,.235,.51,.82),up=beat(t,.11,.23,.26,.412),settle=ease(t,.61,1);
      const nod=beat(t,.01,.095,.105,.196)+.55*beat(t,.3,.42,.43,.55);
      set({joy,blink:beat(t,.14,.23,.47,.59),tilt:d*(-5*joy+2*nod)+sway*.85,
        y:breath+5*nod-4*up,nod,wide:.7*up,talk:.95*joy+.16*settle,hand:beat(t,.076,.25,.52,.88),
        float:o.float-1.2*beat(t,.19,.29,.31,.46),sway:sway+wave(t,3)*joy});
      break;
    }
    case 'failed': {
      const dip=beat(t,.078,.29,.41,.76),worry=ease(t,.02,.18);
      set({tilt:d*(5*dip+2*worry)+wave(t,3)*dip,x:o.x+wave(t,3)*dip*4,
        blink:beat(t,.145,.23,.34,.459),y:o.y+5*dip,concern:worry,smile:1-worry,
        nod:dip,gaze:-d*2*dip,lift:3*dip,talk:.4*beat(t,.02,.1,.14,.26),hand:0});
      break;
    }
    default: throw Error('Unknown portrait state '+state);
  }
  return o;
}