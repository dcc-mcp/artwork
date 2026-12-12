import { png } from '../art.mjs';
import { catalog, host, hosts, icon, lockup, themes, workflow } from './layout.mjs';
import { illustrations } from './illustrations.mjs';
import { icons } from './icons.mjs';

export const featured = ['maya','blender'];
export const subjects = Object.keys(hosts).filter(type => !hosts[type].aliasOf);

export function* assets() {
  for (const {dcc_type:type} of catalog.dcc_types) {
    if (!/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(type)) throw Error('Invalid type ' + type);
    const {id} = host(type);
    const draw = illustrations[id];
    if (!draw || !icons[id]) throw Error('Missing workflow or icon for ' + id);
    for (const mode of themes) {
      const full = lockup(type,mode,draw);
      const small = icon(type,mode,icons[id]);
      yield [`${type}/lockup-${mode}.svg`, full];
      yield [`${type}/icon-${mode}.svg`, small];
      if (featured.includes(type)) {
        yield [`${type}/lockup-${mode}.png`, png(full,1200)];
        yield [`${type}/compact-${mode}.svg`, lockup(type,mode,draw,true)];
        yield [`${type}/workflow-${mode}.svg`, workflow(type,mode,draw)];
        for (const size of [16,32,48]) yield [`${type}/icon-${mode}-${size}.png`, png(small,size)];
      }
    }
  }
}
