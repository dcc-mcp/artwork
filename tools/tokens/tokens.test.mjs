import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { contrastRatio, oklabLightness, parseColor, compositeOver, toDtcgColor, round3, round4 } from './color.mjs';
import { assertBaselinePreserved, buildAudit, buildDtcgTokens, buildTokensCss, validateDtcg } from './build.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const STUDIO = join(ROOT, 'studio');
const readText = rel => readFileSync(join(STUDIO, rel), 'utf8').replaceAll('\r\n', '\n');
const system = JSON.parse(readText('system.json'));

test('color math: sRGB parsing, alpha compositing, WCAG 2.2 luminance, and OKLab lightness', () => {
  assert.equal(round3(contrastRatio('#000000', '#FFFFFF')), 21);
  assert.equal(round3(contrastRatio('#FFFFFF', '#FFFFFF')), 1);
  assert.deepEqual(toDtcgColor('#102544'), {
    colorSpace: 'srgb',
    components: [0.0627, 0.1451, 0.2667],
    hex: '#102544',
  });
  const blended = compositeOver('rgba(255, 255, 255, 0.5)', '#000000');
  assert.ok(Math.abs(blended.r - 0.5) < 0.01);

  // OKLab lightness baseline from dcc-mcp/artwork#8
  assert.ok(Math.abs(round4(oklabLightness('#111113')) - 0.1785) <= 0.001);
  assert.ok(Math.abs(round4(oklabLightness('#161618')) - 0.2011) <= 0.001);
  assert.ok(Math.abs(round4(oklabLightness('#1D1D20')) - 0.2320) <= 0.001);
  assert.ok(Math.abs(round4(oklabLightness('#242428')) - 0.2620) <= 0.001);
  assert.ok(Math.abs(round4(oklabLightness('#0D1728')) - 0.2047) <= 0.001);
  assert.ok(Math.abs(round4(oklabLightness('#142338')) - 0.2541) <= 0.001);
  assert.ok(Math.abs(round4(oklabLightness('#20344D')) - 0.3206) <= 0.001);

  // Fail-closed error handling for malformed color inputs
  assert.throws(() => parseColor('not-a-color'), /Invalid sRGB color format/);
  assert.throws(() => parseColor(123), TypeError);
  assert.throws(() => parseColor('rgba(300, 0, 0, 1)'), RangeError);
});

test('generated tokens.css, tokens.dtcg.json, and tokens.audit.json stay in sync with studio/system.json', () => {
  assertBaselinePreserved(system);
  const css = buildTokensCss(system);
  assert.equal(readText('ui/tokens.css'), css);
  for (const mode of ['light', 'dark']) {
    for (const color of Object.values(system.theme[mode])) {
      assert.ok(css.includes(color), `Missing legacy ${mode} color ${color}`);
    }
  }
  assert.ok(css.includes('[data-dcc-profile="matte"][data-dcc-theme="dark"]'));
  assert.ok(css.includes('[data-dcc-profile="matte"][data-dcc-theme="light"]'));
  assert.ok(css.includes('[data-dcc-density="compact"]'));
  assert.ok(css.includes('[data-dcc-density="regular"]'));
  assert.ok(css.includes('[data-dcc-density="touch"]'));

  const dtcg = buildDtcgTokens(system);
  assert.deepEqual(validateDtcg(dtcg), []);
  assert.equal(readText('ui/tokens.dtcg.json'), JSON.stringify(dtcg, null, 2) + '\n');

  const audit = buildAudit(system);
  assert.equal(audit.summary.failedPairs, 0);
  assert.ok(audit.summary.totalPairs >= 160);
  assert.equal(readText('ui/tokens.audit.json'), JSON.stringify(audit, null, 2) + '\n');
});

test('negative/boundary checks: baseline drift, dangling DTCG aliases, cycles, and invalid units fail closed', () => {
  // Baseline drift rejected
  const drifted = structuredClone(system);
  drifted.tokenProfiles.navy.light.action = '#000000';
  assert.throws(() => assertBaselinePreserved(drifted), /drifted from legacy theme\.light\.action/);

  // Dangling alias rejected
  assert.ok(validateDtcg({
    a: { $type: 'color', $value: '{does.not.exist}' },
  }).some(e => e.includes('Unresolved alias')));

  // Circular alias rejected
  assert.ok(validateDtcg({
    a: { $type: 'color', $value: '{b}' },
    b: { $type: 'color', $value: '{a}' },
  }).some(e => e.includes('Cycle detected')));

  // Invalid unit rejected
  assert.ok(validateDtcg({
    bad: { $type: 'dimension', $value: { value: 12, unit: 'pt' } },
  }).some(e => e.includes('Invalid dimension')));

  // Invalid DTCG color shape rejected
  assert.ok(validateDtcg({
    badColor: { $type: 'color', $value: '#FF0000' },
  }).some(e => e.includes('Expected DTCG color object')));
});

test('swatch board SVG/PNG are self-contained and valid without scripts or external refs', () => {
  const svg = readText('ui/swatches.svg');
  assert.doesNotMatch(svg, /<(?:script|image|foreignObject)\b|href=|url\(/i);
  assert.ok(svg.includes('Studio Navy'));
  assert.ok(svg.includes('Agent UI Matte'));
  const png = readFileSync(join(STUDIO, 'ui/swatches.png'));
  assert.equal(png.toString('ascii', 1, 4), 'PNG');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.ok(png.readUInt32BE(20) >= 900);
});
