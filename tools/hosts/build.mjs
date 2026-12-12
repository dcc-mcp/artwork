import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { palette } from './palette.mjs';
import { effectivePolicy } from './policies.mjs';

const source = new URL('../../studio/ui/hosts/', import.meta.url);
const text = async url => (await readFile(url, 'utf8')).replaceAll('\r\n', '\n');
const json = await text(new URL('profiles.json', source));
const {version, hosts, aliasIds, catalogRevision} = JSON.parse(json);
const identityJson = await text(new URL('assistants.json', source));
const identities = JSON.parse(identityJson);
const studio = JSON.parse(await text(new URL('../../system.json', source)));
assert.deepEqual(Object.keys(identities).sort(), hosts.map(p => p.id).sort());
for (const {type, role} of studio.hosts) assert.equal(identities[type]?.specialty, role, type);
const catalog = JSON.parse(await text(new URL('../../adapters/catalog.json', source)));
assert.equal(catalog.catalog.source_revision, catalogRevision, 'Review catalog changes before regenerating');
const sha = createHash('sha256').update(json).digest('hex');
const names = new Map();
const profiles = hosts.map(({example, design, ...host}) => {
  const {id, aliases, name} = host;
  for (const label of [id, name, ...aliases]) {
    const key = label.toLowerCase().replace(/[ _-]+/g, '');
    if (names.has(key)) assert.equal(names.get(key), id, 'Ambiguous host ID: ' + label);
    names.set(key, id);
  }
  const {profile, specialty} = identities[id];
  assert.ok(['classic', 'fold', 'chick'].includes(profile) && Object.hasOwn(studio.roles, specialty), id);
  return {...effectivePolicy(host), defaultProfile:profile, specialty,
    dark: Object.values(palette(host.dark, 'dark')), light: Object.values(palette(host.light, 'light'))};
});
for (const {dcc_type: id} of catalog.dcc_types) assert.equal(names.get(id.replace(/[ _-]+/g, '')), aliasIds[id] || id, id);
const colors = Object.keys(palette(hosts[0].dark, 'dark'));
const typescript = (await text(new URL('HostTheme.ts.in', import.meta.url)))
  .replace('HOST_VERSION', version).replace('PROFILE_SHA', sha)
  .replace('IDENTITY_SHA', createHash('sha256').update(identityJson).digest('hex')).replace('COLOR_KEYS', JSON.stringify(colors))
  .replace('HOST_PROFILES', '[\n' + profiles.map(p => '  ' + JSON.stringify(p)).join(',\n') + '\n]');
const tokens = colors.map(c => c.replace(/[A-Z]/g, s => '-' + s.toLowerCase()));
const scope = key => ':is(' + hosts.filter(h => h.surface === key).map(h => '[data-dcc-host="' + h.id + '"]').join(', ') + ')';
const select = token => 'var(--dcc-native-' + token + ', var(--dh-' + token + ', var(--dcc-host-' + token + ')))';
const schemes = ['light', 'dark'].map(s => {
  const rules = tokens.map(k => '  --dh-' + k + ': var(--dcc-host-' + s + '-' + k + ');').join('\n');
  return `[data-theme="${s}"] [data-dcc-host]:not([data-dcc-theme]),\n[data-dcc-theme="${s}"] [data-dcc-host]:not([data-dcc-theme]),\n[data-dcc-host][data-dcc-theme="${s}"] {\n  --dh-scheme: ${s};\n${rules}\n}`;
});
const semantic = tokens.map(k => '  --dc-' + k + ': ' + select(k) + ';').join('\n');
const css = (await text(new URL('panel.css.in', import.meta.url)))
  .replace('/* SCHEMES */', schemes.join('\n')).replace('  /* SEMANTIC */', semantic)
  .replace(/SURFACE\(([a-z]+)\)/g, (_, key) => {
    const result = scope(key);
    assert.notEqual(result, ':is()', key);
    return result;
  });
for (const [file, value] of [['HostTheme.ts', typescript], ['host.css', css]]) {
  const target = new URL(file, source);
  if (process.argv.includes('--check')) assert.equal(await text(target), value, 'Regenerate ' + file);
  else await writeFile(target, value);
}
console.log('Studio', version, '·', profiles.length, 'host profiles,', names.size, 'keys,', catalog.total, 'catalog IDs');
