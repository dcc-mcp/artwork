import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  ALL_STATES,
  NATIVE_CURSOR_SIZES,
  PRESENTATION_OVERRIDES,
  RUNTIME_ACTIONS,
  readPngMeta,
  root,
  sha256,
  verifyContract,
} from './build.mjs';

test('cursor contract matches studio/system.json and verified source hashes', () => {
  const system = JSON.parse(readFileSync(join(root, 'studio/system.json'), 'utf8'));
  const contract = verifyContract();

  assert.equal(contract.schema_version, 1);
  assert.equal(contract.studio_version, system.version);
  assert.equal(contract.logical_size, 32);
  assert.deepEqual(contract.logical_anchor, [4, 4]);
  assert.deepEqual(contract.native_cursor_sizes, NATIVE_CURSOR_SIZES);
  assert.deepEqual(contract.state_contract.runtime_actions, RUNTIME_ACTIONS);
  assert.deepEqual(contract.state_contract.presentation_overrides, PRESENTATION_OVERRIDES);

  const profileKeys = Object.keys(system.profiles);
  const contractProfiles = Object.entries(contract.roles).filter(([, r]) => r.kind === 'studio_profile');
  const contractVariants = Object.entries(contract.roles).filter(([, r]) => r.kind === 'portrait_variant');

  assert.equal(contractProfiles.length, profileKeys.length);
  assert.equal(contractVariants.length, 3);
  for (const key of profileKeys) {
    const role = contract.roles[key];
    assert.ok(role, `missing Studio profile in cursor contract: ${key}`);
    assert.equal(role.id, system.profiles[key].id);
    assert.deepEqual(Object.keys(role.states), ALL_STATES);
    assert.equal(role.states.takeover, 'takeover', key);
  }
  for (const [key, role] of contractVariants) {
    assert.equal(role.variant, 'portrait', key);
    assert.deepEqual(Object.keys(role.states), ALL_STATES);
    assert.equal(role.states.takeover, 'takeover', key);
    for (const [pose, meta] of Object.entries(role.sources)) {
      const buf = readFileSync(join(root, meta.path));
      const info = readPngMeta(buf, meta.path);
      assert.deepEqual([info.width, info.height, info.colorType], [128, 128, 6], `${key}/${pose}`);
      assert.equal(sha256(buf), meta.sha256, `${key}/${pose}`);
    }
  }
  // Ensure unapproved draft identities are not registered prematurely.
  assert.equal(contract.roles['shay-belle-long'], undefined);
});

test('cursor sources keep unverified platforms explicit and contain no local paths', () => {
  const contract = verifyContract();
  assert.ok(contract.verification_baseline.unverified_platforms.includes('macos_native'));
  assert.ok(contract.verification_baseline.unverified_platforms.includes('dcc_skydive_live'));
  assert.equal(contract.presentation_policy.preferred_path, 'transparent_source_raster');

  const scanDirs = ['studio/cursors', 'tools/cursors'];
  const forbidden = /[A-Za-z]:\\Users\\|\/Users\/|PIP-\d{3,}|woa\.com|01a2[0-9a-f-]{10,}/i;
  for (const dir of scanDirs) {
    for (const rel of readdirSync(join(root, dir), { recursive: true })) {
      if (!/\.(json|md|mjs|ps1|swift|txt)$/i.test(rel)) continue;
      const content = readFileSync(join(root, dir, rel), 'utf8');
      assert.doesNotMatch(content, forbidden, `Forbidden local or internal reference in ${dir}/${rel}`);
    }
  }
});
