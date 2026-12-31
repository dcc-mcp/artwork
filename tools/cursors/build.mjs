// Cross-platform validator and contract generator for DCC Buddy shared cursor sources.
// Pure Node 24 stdlib; does not depend on platform graphics libraries or local absolute paths.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../../', import.meta.url));
export const CONTRACT_PATH = 'studio/cursors/contract.json';
export const BASELINE_COMMIT = '29a830a3b32e3745afbcadd706adbb9e85d6ba18';
export const CONCEPT_BOARD_SHA256 = 'a331ce78eb778fe861f0cc1d30d1f6c580196a44c99bb574ab60564999c80e4b';

export const LOGICAL_SIZE = 32;
export const LOGICAL_ANCHOR = [4, 4];
export const NATIVE_CURSOR_SIZES = [24, 32, 48, 64, 96, 128];

export const RUNTIME_ACTIONS = [
  'idle',
  'observe',
  'click',
  'drag',
  'scroll',
  'text',
  'key',
  'navigate',
  'app',
  'transfer',
  'record',
  'system',
];

export const PRESENTATION_OVERRIDES = ['waiting', 'done', 'failed', 'takeover'];
export const ALL_STATES = [...RUNTIME_ACTIONS, ...PRESENTATION_OVERRIDES];

export const PROFILE_STATE_TO_SLOT = {
  idle: 'idle',
  observe: 'look',
  click: 'happy',
  drag: 'work',
  scroll: 'look',
  text: 'work',
  key: 'work',
  navigate: 'look',
  app: 'work',
  transfer: 'work',
  record: 'work',
  system: 'work',
  waiting: 'look',
  done: 'happy',
  failed: 'warn',
  takeover: 'takeover',
};

export const PROFILE_ACCENTS = {
  classic: '#16B9E6',
  fold: '#62C6D2',
  chick: '#FFD258',
  model: '#3B82F6',
  rig: '#8B5CF6',
  skin: '#10B981',
  anim: '#F43F5E',
  param: '#F59E0B',
  lookdev: '#F97316',
  code: '#EC4899',
};

const PORTRAIT_STATE_TO_SOURCE = {
  idle: 'idle',
  observe: 'observe',
  click: 'click',
  drag: 'app',
  scroll: 'observe',
  text: 'app',
  key: 'app',
  navigate: 'observe',
  app: 'app',
  transfer: 'app',
  record: 'app',
  system: 'app',
  waiting: 'observe',
  done: 'done',
  failed: 'failed',
  takeover: 'takeover',
};

const PORTRAIT_VARIANTS = {
  'portrait-x': {
    id: 'voxy.x',
    name: '小X·头像',
    accent: '#62C6D2',
    provenance: {
      idle: { crop: [226, 152, 371, 301], source_tip: [2, 2], scale: 0.56 },
      observe: { crop: [492, 149, 654, 301], source_tip: [21, 5], scale: 0.56 },
      click: { crop: [769, 136, 961, 301], source_tip: [25, 25], scale: 0.56 },
      app: { crop: [1075, 147, 1230, 310], source_tip: [6, 7], scale: 0.56 },
      done: { crop: [1361, 151, 1544, 301], source_tip: [2, 2], scale: 0.56 },
    },
  },
  'portrait-l': {
    id: 'voxy.l',
    name: '小L·头像',
    accent: '#16B9E6',
    provenance: {
      idle: { crop: [226, 354, 374, 502], source_tip: [2, 2], scale: 0.5384615384615384 },
      observe: { crop: [492, 351, 660, 504], source_tip: [22, 6], scale: 0.5384615384615384 },
      click: { crop: [769, 342, 955, 503], source_tip: [26, 24], scale: 0.5384615384615384 },
      app: { crop: [1078, 354, 1235, 515], source_tip: [3, 3], scale: 0.5384615384615384 },
      done: { crop: [1360, 354, 1547, 503], source_tip: [3, 2], scale: 0.5384615384615384 },
    },
  },
  'portrait-tuanzi': {
    id: 'voxy.x.pet',
    name: '团子·头像',
    accent: '#E9AD55',
    provenance: {
      idle: { crop: [227, 560, 372, 702], source_tip: [2, 2], scale: 0.56 },
      observe: { crop: [493, 560, 657, 702], source_tip: [23, 4], scale: 0.56 },
      click: { crop: [770, 544, 957, 702], source_tip: [25, 25], scale: 0.56 },
      app: { crop: [1080, 560, 1233, 714], source_tip: [2, 2], scale: 0.56 },
      done: { crop: [1361, 560, 1543, 701], source_tip: [3, 2], scale: 0.56 },
    },
  },
};

export function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

export function readPngMeta(buf, label) {
  if (buf.length < 26 || buf.toString('ascii', 1, 4) !== 'PNG') {
    throw new Error(`Invalid PNG signature: ${label}`);
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    bitDepth: buf[24],
    colorType: buf[25],
  };
}

export function profileSourceDir(key) {
  return ['classic', 'fold', 'chick'].includes(key)
    ? `studio/pets/${key}`
    : `studio/specialists/${key}`;
}

export function generateContract() {
  const system = JSON.parse(readFileSync(join(root, 'studio/system.json'), 'utf8'));
  const takeoverPath = 'studio/cursors/variants/shared/takeover.png';
  const takeoverBuf = readFileSync(join(root, takeoverPath));
  const takeoverMeta = readPngMeta(takeoverBuf, takeoverPath);
  if (takeoverMeta.width !== 128 || takeoverMeta.height !== 128 || takeoverMeta.colorType !== 6) {
    throw new Error(`Shared takeover asset must be 128x128 RGBA: ${takeoverPath}`);
  }
  const takeoverSha = sha256(takeoverBuf);

  const roles = {};
  for (const [key, profile] of Object.entries(system.profiles)) {
    const sourceDir = profileSourceDir(key);
    const skin = JSON.parse(readFileSync(join(root, sourceDir, `${key}.skin.json`), 'utf8'));
    const slots = {};
    for (const slot of ['idle', 'look', 'work', 'happy', 'warn']) {
      const rel = `${sourceDir}/${skin.sprites[slot]}`;
      const buf = readFileSync(join(root, rel));
      const meta = readPngMeta(buf, rel);
      if (meta.width !== 256 || meta.height !== 256 || meta.colorType !== 6) {
        throw new Error(`Profile sprite must be 256x256 RGBA: ${rel}`);
      }
      slots[slot] = { path: rel, sha256: sha256(buf) };
    }
    const accent = PROFILE_ACCENTS[key];
    if (!accent) throw new Error(`Missing accent color for Studio profile: ${key}`);
    roles[key] = {
      id: profile.id,
      name: skin.name,
      kind: 'studio_profile',
      source: sourceDir,
      accent,
      slots,
      states: { ...PROFILE_STATE_TO_SLOT },
    };
  }

  for (const [key, spec] of Object.entries(PORTRAIT_VARIANTS)) {
    const sources = {};
    for (const pose of ['idle', 'observe', 'click', 'app', 'done', 'failed']) {
      const rel = `studio/cursors/variants/${key}/${pose}.png`;
      const buf = readFileSync(join(root, rel));
      const meta = readPngMeta(buf, rel);
      if (meta.width !== 128 || meta.height !== 128 || meta.colorType !== 6) {
        throw new Error(`Portrait master must be 128x128 RGBA: ${rel}`);
      }
      sources[pose] = { path: rel, sha256: sha256(buf) };
    }
    roles[key] = {
      id: spec.id,
      name: spec.name,
      kind: 'portrait_variant',
      variant: 'portrait',
      source: `studio/cursors/variants/${key}`,
      source_board_sha256: CONCEPT_BOARD_SHA256,
      accent: spec.accent,
      sources,
      states: { ...PORTRAIT_STATE_TO_SOURCE },
      provenance: spec.provenance,
    };
  }

  const previewPath = 'studio/cursors/preview.png';
  const previewSha = sha256(readFileSync(join(root, previewPath)));

  return {
    schema_version: 1,
    version: '0.1.0',
    name: 'DCC Buddy shared state-driven cursor pack',
    studio_version: system.version,
    baseline_commit: BASELINE_COMMIT,
    logical_size: LOGICAL_SIZE,
    logical_anchor: LOGICAL_ANCHOR,
    native_cursor_sizes: NATIVE_CURSOR_SIZES,
    shared_assets: {
      takeover: { path: takeoverPath, sha256: takeoverSha, width: 128, height: 128 },
      preview: { path: previewPath, sha256: previewSha },
    },
    state_contract: {
      runtime_actions: RUNTIME_ACTIONS,
      presentation_overrides: PRESENTATION_OVERRIDES,
      takeover: 'hide Agent portrait; always preserve native user cursor ownership',
      feedback: {
        click: 'display click pose for 150ms then restore confirmed semantic state',
        done: 'show completion only after confirmed result receipt',
        failed: 'show warning only when reported by runtime',
        working: 'progress arc follows confirmed execution; no synthetic progress',
      },
    },
    presentation_policy: {
      preferred_path: 'transparent_source_raster',
      cua_v2_fallback: {
        profile: 'cua-driver-actions-v2',
        canvas: [128, 128],
        authored_hotspot: [55, 30],
        compiler_version: '0.86.0',
        fidelity_note: 'approximate vector representation of raster source; not pixel-identical',
      },
      missing_or_unsupported: 'fallback to native host safe pointer without altering permissions or routing',
    },
    roles,
    expected_matrix: {
      profile_count: Object.keys(roles).length,
      windows_cur_count: Object.keys(roles).length * ALL_STATES.length,
      windows_native_checks: Object.keys(roles).length * ALL_STATES.length * NATIVE_CURSOR_SIZES.length,
    },
    verification_baseline: {
      source_pack_sha256: '22829455f39dc9d5134c7c6a0038dab46594f340182fad2a868e4c1a695bc869',
      profile_count: 13,
      windows_cur_count: 208,
      windows_native_checks_passed: 1248,
      cua_v2_themes_compiled: 13,
      cua_v2_stills_passed: 156,
      cua_v2_compiler_note: 'Historical receipt from the external source pack; .cua-theme compilation is not implemented in this repository.',
      unverified_platforms: ['macos_native', 'dcc_skydive_live', 'desktop_mixed_dpi_live'],
    },
  };
}

export function verifyContract() {
  const actual = JSON.parse(readFileSync(join(root, CONTRACT_PATH), 'utf8'));
  const expected = generateContract();
  const actualJson = JSON.stringify(actual, null, 2) + '\n';
  const expectedJson = JSON.stringify(expected, null, 2) + '\n';
  if (actualJson !== expectedJson) {
    throw new Error(`${CONTRACT_PATH} is out of date with Studio sources or contract generator`);
  }
  // Confirm every referenced relative path exists inside the repository.
  for (const asset of Object.values(actual.shared_assets)) {
    if (!existsSync(join(root, asset.path))) throw new Error(`Missing shared asset: ${asset.path}`);
  }
  for (const [key, role] of Object.entries(actual.roles)) {
    const map = role.slots || role.sources;
    for (const entry of Object.values(map)) {
      if (!existsSync(join(root, entry.path))) throw new Error(`Missing asset for ${key}: ${entry.path}`);
    }
  }
  return actual;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--write-contract')) {
    const contract = generateContract();
    writeFileSync(join(root, CONTRACT_PATH), JSON.stringify(contract, null, 2) + '\n', 'utf8');
    console.log(`Wrote ${CONTRACT_PATH} (${Object.keys(contract.roles).length} entries)`);
  } else if (process.argv.includes('--check')) {
    const contract = verifyContract();
    console.log(`Verified ${CONTRACT_PATH}: ${Object.keys(contract.roles).length} entries, ${ALL_STATES.length} states, ${NATIVE_CURSOR_SIZES.length} sizes`);
  } else {
    console.error('Usage: node tools/cursors/build.mjs --check | --write-contract');
    process.exit(1);
  }
}
