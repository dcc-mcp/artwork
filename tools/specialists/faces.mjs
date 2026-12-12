import { at, group, ink, line, oval, part } from './vector.mjs';

// Optical centres follow the lit plane. The visible eye in profile keeps the same elevation.
const eyes = {
  model: [50,68,12,43], rig:[57,64,13,45], skin:[58,72,13,46],
  anim:[60,62,13,47], param:[60,62,13,49], lookdev:[57,73,12,45], code:[62,65,12,50],
};

export function face(role,pose,blink=false) {
  const [cx,cy,gap,profile] = eyes[role];
  const eye = (x,rx,ry) => oval(x,0,rx,blink?1.25:ry,ink);
  if (pose==='side') return part('face',at(profile,cy,eye(0,3.7,6.25)));
  if (pose==='back') return '';
  const joy = pose==='happy';
  const alert = pose==='warn';
  const x = cx+(pose==='look'?-9:pose==='work'?3:0);
  const y = cy+(pose==='look'?-8:pose==='work'?1:joy?-1:alert?-5:0);
  const rx = alert ? 3.7 : 4.25;
  const ry = joy ? 4.25 : alert ? 7.6 : 6.5;
  const pair = [-1,1].map(s=>{
    const place = s*(gap+(alert?2:0));
    const pupil = eye(place,rx,ry);
    return alert?group(`rotate(${-s*30} ${place} 0)`,pupil):pupil;
  }).join('');
  const smile = joy ? line('M-5 9Q0 14 5 9',ink,3.2) : '';
  return part('face',at(x,y,pair+smile));
}
