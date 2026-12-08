// From the artwork root: node --test tools/export.test.mjs. No renderer needed.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { frames, makeIco } from './icons.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifestPath = 'exports/manifest.json';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

test('offline snapshot and tamper checks', async t => {
  // A relocated kit in a path with spaces proves that no parent repository or
  // caller working directory is required. Never mutate the original snapshot.
  const dir = mkdtempSync(join(root, 'tools', '.test kit-'));
  try {
    mkdirSync(join(dir, 'tools'));
    for (const name of ['export.mjs', 'marks.mjs', 'icons.mjs']) {
      copyFileSync(join(root, 'tools', name), join(dir, 'tools', name));
    }
    cpSync(join(root, 'marks'), join(dir, 'marks'), { recursive: true });
    cpSync(join(root, 'exports'), join(dir, 'exports'), { recursive: true });
    for (const file of ['palette.json', 'catalog.json']) copyFileSync(join(root, file), join(dir, file));
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== 'PATH'));
    env.PATH = join(dir, 'no executables');
    const check = () => spawnSync(process.execPath, [join(dir, 'tools', 'export.mjs'), '--check'],
      { cwd: root, env, encoding: 'utf8' });
    const read = path => readFileSync(join(dir, path));
    const source = path => readFileSync(join(root, path));
    const put = (path, value) => writeFileSync(join(dir, path), value);
    const fails = pattern => {
      const r = check();
      assert.equal(r.status, 1, r.stdout + r.stderr);
      assert.match(r.stderr, pattern);
    };
    // An updated digest must never excuse a structural or role error.
    function rehash(path, bytes) {
      put(path, bytes);
      const m = JSON.parse(read(manifestPath));
      m.sha256[path] = digest(bytes);
      put(manifestPath, JSON.stringify(m));
    }
    await t.test('checks a relocated kit with ImageMagick unavailable', () => {
      const r = check();
      assert.equal(r.status, 0, r.stderr);
    });
    await t.test('rejects stale source bytes and missing or extra files', () => {
      put('palette.json', Buffer.concat([read('palette.json'), Buffer.from('\n')]));
      fails(/Manifest/);
      put('palette.json', source('palette.json'));
      put('exports/stale.ico', 'unused');
      fails(/Unexpected export entry/);
      rmSync(join(dir, 'exports/stale.ico'));
      rmSync(join(dir, 'exports/server/app-24.png'));
      fails(/Missing export/);
      put('exports/server/app-24.png', source('exports/server/app-24.png'));
    });
    await t.test('rejects relabelling a snapshot or reversing the role catalog', () => {
      const c = JSON.parse(source('catalog.json'));
      c.revision = '9.9.9';
      put('catalog.json', JSON.stringify(c));
      fails(/revision mismatch/);
      c.revision = JSON.parse(source('palette.json')).version;
      c.roles.server.consumers = ['dcc-mcp-cli'];
      put('catalog.json', JSON.stringify(c));
      fails(/Wrong consumer/);
      put('catalog.json', source('catalog.json'));
    });
    await t.test('rejects rehashed wrong-size and wrong-role PNGs', () => {
      const path = 'exports/server/app-32.png';
      rehash(path, read('exports/server/app-48.png'));
      fails(/32-square/);
      rehash(path, read('exports/client/app-32.png'));
      fails(/server 32px/);
      put(path, source(path));
      put(manifestPath, source(manifestPath));
    });
    await t.test('rejects foreign ICO pixels, missing frames and false dimensions', () => {
      const path = 'exports/server/app.ico';
      const mixed = Object.fromEntries(frames.map(n => [`app-${n}.png`, read(`exports/${n === 24 ? 'client' : 'server'}/app-${n}.png`)]));
      rehash(path, makeIco(mixed));
      fails(/24px ICO/);
      const ico = source(path);
      ico.writeUInt16LE(6, 4);
      rehash(path, ico);
      fails(/frame count/);
      ico.writeUInt16LE(7, 4);
      ico[6] = 24;
      rehash(path, ico);
      fails(/16px ICO entry/);
      put(path, source(path));
      put(manifestPath, source(manifestPath));
    });
    await t.test('rejects a swapped master, foreign SVG content and invalid manifest keys', () => {
      const path = 'marks/server.svg';
      put(path, source('marks/client.svg'));
      fails(/Mitre geometry/);
      put(path, source(path).toString().replace('</svg>', '<image href="unbundled.svg"/></svg>'));
      fails(/direct path elements/);
      put(path, source(path));
      const m = JSON.parse(source(manifestPath));
      m.sha256['exports/server/extra.svg'] = '0'.repeat(64);
      put(manifestPath, JSON.stringify(m));
      fails(/Manifest/);
      put(manifestPath, source(manifestPath));
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
