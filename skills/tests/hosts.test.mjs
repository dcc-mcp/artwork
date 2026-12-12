import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {hostPolicy, hostTheme, nativeHostStyle} from '../../studio/ui/hosts/HostTheme.ts';

const profiles = JSON.parse(readFileSync(new URL(
  '../dcc-admin-ui-assets/references/host-profiles.json', import.meta.url
)));

test('portable defaults resolve to the same per-host behavior and palette as Studio', () => {
  const ids = new Set();
  for (const profile of profiles.hosts) {
    const {id, defaultTheme, density, surface, input} = profile;
    assert.ok(!ids.has(id), id);
    ids.add(id);
    const policy = hostPolicy(id);
    for (const key of ['width', 'compactBelow', 'dock', 'focus', 'submitMode', 'reserve']) {
      assert.deepEqual(policy[key], profile[key], id + ' ' + key);
    }
    const theme = hostTheme(id);
    assert.deepEqual([theme.density, theme.surface, theme.input], [density, surface, input]);
    assert.equal(theme.style['--dcc-host-scheme'], defaultTheme);
    for (const mode of ['light', 'dark']) {
      for (const role of ['canvas', 'panel', 'inset', 'accent']) {
        const field = '--dcc-host-' + mode + '-' + role;
        assert.equal(theme.style[field], profile[mode][role], id + ' ' + field);
      }
    }
  }
  for (const [alias, id] of Object.entries(profiles.aliasIds)) {
    assert.ok(ids.has(id));
    assert.equal(hostPolicy(alias).id, id);
  }
});

test('the integrated host determines keyboard scope and layout', () => {
  const maya = hostPolicy('Autodesk Maya');
  const blender = hostPolicy('dcc-mcp-blender');
  assert.equal(maya.id, 'maya');
  assert.equal(blender.id, 'blender');
  assert.ok(maya.reserve.includes('Alt+LMB'));
  assert.ok(blender.reserve.includes('N') && blender.reserve.includes('G'));
  assert.notEqual(maya.surface, blender.surface);
  assert.notEqual(maya.compactBelow, blender.compactBelow);
  assert.notEqual(hostTheme(maya.id).style['--dcc-host-panel'],
    hostTheme(blender.id).style['--dcc-host-panel']);
  assert.equal(hostPolicy('Please open Maya and Blender'), undefined);
  assert.equal(hostTheme(undefined), undefined);
});

test('a partial native appearance leaves unspecified host defaults intact', () => {
  const maya = hostTheme('maya');
  const overrides = nativeHostStyle({
    id: 'maya',
    colors: {panel: '#343536', focus: '#90ABCD', text: 'invalid'},
    fontSize: 15,
  });
  assert.equal(overrides['--dcc-native-panel'], '#343536');
  assert.equal(overrides['--dcc-native-focus'], '#90ABCD');
  assert.equal(overrides['--dcc-native-type'], '15px');
  assert.ok(!('--dcc-native-text' in overrides));
  assert.ok(!('--dcc-native-accent' in overrides));
  assert.deepEqual(hostTheme('maya'), maya);
});
