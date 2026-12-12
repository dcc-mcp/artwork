import { at, group, palette, sheet, states, system } from './vector.mjs';
import { shell } from './shells.mjs';
import { face } from './faces.mjs';
import { inUse, prop } from './props.mjs';

export { roles, states } from './vector.mjs';
export const product = system.products.buddy;

// Solid fills require no document-global IDs. Any number of identical fragments can share a sheet.
export function fragment(role,state='idle',{blink=false,beat=0}={}) {
  if (!states.includes(state)) throw new RangeError('Unknown pose '+state);
  const figure = shell(role)+face(role,state,blink);
  if (state==='work') return figure+inUse(role,beat);
  if (state==='look') return group('rotate(-10 64 66)',figure);
  if (state==='happy') return group('translate(0 -4) rotate(5 64 64)',figure);
  if (state==='warn') return group('translate(-3.2 25) scale(1.05 .78)',figure);
  return figure;
}

export function sprite(role,state='idle',options) {
  const art = fragment(role,state,options);
  return sheet(system.profiles[role].pet+' / '+state,128,128,art);
}

export function tool(role) {
  palette(role);
  return at(64,64,prop(role),2.8);
}

export function view(role,angle) {
  if(!['front','side','back'].includes(angle)) throw new RangeError('Unknown view '+angle);
  return shell(role,angle)+face(role,angle);
}
