import { read, svg, system } from '../art.mjs';
import { at, b, colors, fade, g, navy, paints, p, s } from './drawing.mjs';
import { ink, lettering } from './lettering.mjs';

export const catalog = JSON.parse(read('adapters/catalog.json'));
export const hosts = JSON.parse(read('adapters/hosts.json'));
const ui = JSON.parse(read('ui/hosts/profiles.json'));
if (ui.catalogRevision !== catalog.catalog.source_revision) throw Error('Review the UI and adapter catalog revisions');
const profiles = new Map(ui.hosts.map(profile=>[profile.id,profile]));
export const themes = ['light', 'dark'];
export const product = system.products.buddy;
export const masterPath = mode => 'brand/buddy/lockup-' + mode + '.svg';

export function host(type) {
  const id = hosts[type]?.aliasOf ?? type;
  const data = hosts[id];
  if (!data?.name) throw Error('No host definition for ' + type);
  const profile = profiles.get(id);
  if (profile?.name !== data.name || ui.aliasIds[type] !== hosts[type].aliasOf) {
    throw Error('Review host identity and UI profile for ' + type);
  }
  return {id, ...data, profile};
}

export function paletteFor(type,mode) {
  const {profile,accent} = host(type);
  return colors(mode,accent,profile[mode].accent);
}

function reference(name, fg, accent) {
  const prefix = lettering('for', accent, 5);
  const lines = [name];
  // Keep long product names intact at natural word boundaries.
  const width = text => lettering(text, fg).width;
  if (width(name) > 395 && name.includes(' ')) {
    const words = name.split(' ');
    const pairs = words.slice(1).map((_, i) => [words.slice(0,i+1).join(' '),words.slice(i+1).join(' ')]);
    const cost = ([a,b]) => Math.max(width(a)+54,width(b));
    lines.splice(0,1,...pairs.sort((a,b) => cost(a)-cost(b))[0]);
  }
  const two = lines.length === 2;
  const k = Math.min(two ? 1.45 : 2.6, 518 / Math.max(...lines.map((l,i) => width(l)+(i ? 0 : 53))));
  const baseline = two ? 270 : 284 + 14*k;
  const forScale = .575 * k;
  return at(78, baseline - 32*forScale, prefix.svg, forScale) +
    lines.map((line,i) => at(78+(i ? 0 : 53*k),baseline+(i*51-32)*k,lettering(line,fg).svg,k)).join('');
}

function field({grid,guide}) {
  const cross = 'M-8 0H8M0 -8V8';
  return `<defs><pattern id="points" patternUnits="userSpaceOnUse" width="32" height="32"><circle cx="14" cy="8" r="1.9" fill="${grid}"/></pattern></defs>` +
    b(603,54,555,452,25,'url(#points)') +
    fade(.64, [[622,72],[1134,72],[622,488],[1134,488]].map(([x,y]) => at(x,y,s(cross,guide,2.4))).join(''));
}

function signature(mode) {
  const master = read(masterPath(mode)).toString();
  if (!master.includes(`<title>${product}</title>`) || !master.includes('viewBox="0 0 421 96"')) {
    throw Error('Review the DCC Buddy companion master before rebuilding');
  }
  return master;
}

function illustration(id,palette,draw) {
  const art = draw(palette);
  if (!art) throw Error('Missing illustration for ' + id);
  return `<g data-workflow="${id}" color="${palette.highlight}">${art}</g>`;
}

export function lockup(type, mode, draw, compact = false) {
  const {id,name,caption,scene,accent:highlight} = host(type);
  const palette = paletteFor(type,mode);
  const {bg,fg,accent} = palette;
  const master = signature(mode);
  const art = illustration(id,palette,draw);
  const title = `${product} for ${name}`;
  const source = `<desc>${caption}. ${scene}</desc>\n${paints}`;
  const label = `<g data-host-policy-reference="${id}" aria-label="for ${name}">${reference(name,fg,palette.reference)}</g>`;
  if (compact) return svg(title,640,464,[
    source, b(0,0,640,464,24,bg), at(44,18,master,1.26),
    at(-20,-83,label), at(404,284,art,.385),
    ink(caption,accent,53,381,341,42),
    p('M54 403Q124 393 210 399Q231 402 209 406L54 411Z',highlight),
  ].join('\n'));
  return svg(title,1200,560,[
    source, b(0,0,1200,560,32,bg), field(palette),
    at(64,87,master,1.21),
    label,
    g('rotate(-2 78 449)', ink(caption,accent,80,449,490,54) +
      p('M78 474Q166 461 304 471Q322 475 303 477Q188 474 81 484Q71 482 78 474Z',highlight)),
    at(608,60,art),
  ].join('\n'));
}

export function workflow(type,mode,draw) {
  const {id,name,caption} = host(type);
  return svg(`${product} for ${name} — ${caption}`,560,460,
    paints+at(10,10,illustration(id,paletteFor(type,mode),draw)));
}

// A small action drawing on an opaque tile also works over an unknown favicon surface.
export function icon(type, mode, draw) {
  const {name, caption} = host(type);
  const {fg,accent} = paletteFor(type,mode);
  const tile = mode === 'light' ? system.theme.light.panel : navy;
  return svg(`${product} for ${name} — ${caption}`,32,32,
    b(0,0,32,32,7,tile) + draw(fg,accent,tile));
}
