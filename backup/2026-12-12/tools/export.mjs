// From the artwork root: node tools/export.mjs [--check]. No package install.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { roles, readPalette, readMark, vectors } from './marks.mjs';
import { frames, appSizes, avatarSize, encodePng, checkPng, makeIco, checkIco } from './icons.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const roleNames = Object.keys(roles);
const generatedNames = ['mark-light.svg', 'mark-dark.svg', 'mark-mono.svg', 'app.svg', 'avatar.svg',
  ...appSizes.map(n => `app-${n}.png`), `avatar-${avatarSize}.png`, 'app.ico'];
const manifestPath = 'exports/manifest.json';
const generatedPaths = roleNames.flatMap(role => generatedNames.map(name => `exports/${role}/${name}`));
const allowed = new Set([manifestPath, ...generatedPaths]);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = obj => Buffer.from(JSON.stringify(obj, null, 2) + '\n');
const stat = rel => lstatSync(join(root, rel), { throwIfNoEntry: false });
const read = rel => {
  assert.ok(stat(rel)?.isFile(), `Missing ordinary file: ${rel}`);
  return readFileSync(join(root, rel));
};

function sources() {
  assert.ok(stat('marks')?.isDirectory(), 'Missing ordinary directory: marks');
  const inputs = { 'palette.json': read('palette.json'), 'catalog.json': read('catalog.json') };
  const palette = readPalette(inputs['palette.json']);
  const catalog = JSON.parse(inputs['catalog.json']);
  assert.equal(catalog.revision, palette.version, 'Art revision mismatch between catalog and palette');
  assert.ok(catalog.status === 'candidate' || catalog.status === 'approved', 'Unknown art review state');
  assert.equal(catalog.status === 'candidate', palette.version.includes('-rc.'), 'Revision and review state disagree');
  if (catalog.status === 'approved') {
    for (const key of ['by', 'date', 'evidence']) assert.ok(typeof catalog.approval?.[key] === 'string' && catalog.approval[key].trim(), `Missing approval ${key}`);
  }
  assert.deepEqual(Object.keys(catalog.roles).sort(), [...roleNames].sort());
  const svgs = {};
  for (const role of roleNames) {
    const source = roles[role].source;
    assert.equal(catalog.roles[role].source, source, `Wrong source for ${role}`);
    assert.equal(catalog.roles[role].exports, `exports/${role}/`, `Wrong export directory for ${role}`);
    assert.ok(catalog.roles[role].consumers.includes(roles[role].product), `Wrong consumer for ${role}`);
    inputs[source] = read(source);
    svgs[role] = vectors(role, readMark(role, inputs[source], palette), palette);
  }
  return { inputs, svgs, palette, catalog };
}

// Never delete unrecognized exports; a misplaced file or symlink is an error,
// including a stale empty directory. Generation may repair missing outputs.
function inspectTree(complete) {
  if (complete || stat('exports')) {
    assert.ok(stat('exports')?.isDirectory(), 'Expected ordinary exports directory');
    function visit(rel) {
      for (const e of readdirSync(join(root, rel), { withFileTypes: true })) {
        const name = `${rel}/${e.name}`;
        if (e.isDirectory() && roleNames.some(role => name === `exports/${role}`)) visit(name);
        else assert.ok(e.isFile() && allowed.has(name), `Unexpected export entry: ${name}`);
      }
    }
    visit('exports');
  }
  if (complete) for (const path of allowed) assert.ok(stat(path)?.isFile(), `Missing export: ${path}`);
}

function validateRole(role, files, source) {
  for (const [name, bytes] of Object.entries(source.svgs[role])) {
    assert.ok(files[name].equals(bytes), `${role}/${name}: SVG differs from its source geometry, theme or tile`);
  }
  for (const n of appSizes) checkPng(files[`app-${n}.png`], n, role, false, source.palette);
  checkPng(files[`avatar-${avatarSize}.png`], avatarSize, role, true, source.palette);
  checkIco(files['app.ico'], files);
}
function manifest(source, allFiles) {
  const entries = Object.entries(source.inputs);
  for (const role of roleNames) {
    for (const name of generatedNames) entries.push([`exports/${role}/${name}`, allFiles[role][name]]);
  }
  // Locale-independent ordering and POSIX keys even on Windows.
  entries.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  return {
    version: source.palette.version, status: source.catalog.status,
    approval: source.catalog.status === 'candidate' ? 'pending' : source.catalog.approval, roles,
    icoFrameSizes: frames, sha256: Object.fromEntries(entries.map(([path, bytes]) => [path, hash(bytes)])),
  };
}
function verify() {
  const source = sources(), allFiles = {};
  inspectTree(true);
  for (const role of roleNames) {
    allFiles[role] = Object.fromEntries(generatedNames.map(name => [name, read(`exports/${role}/${name}`)]));
    validateRole(role, allFiles[role], source);
  }
  const { sha256, ...expected } = manifest(source, allFiles);
  const { sha256: actual, ...record } = JSON.parse(read(manifestPath).toString('utf8'));
  assert.deepEqual(record, expected, 'Manifest: invalid revision, candidate status, role mapping or ICO frame sizes');
  assert.deepEqual(Object.keys(actual ?? {}).sort(), Object.keys(sha256).sort(), 'Manifest: unexpected or missing digest paths');
  for (const [path, digest] of Object.entries(sha256)) assert.equal(actual[path], digest, `Manifest: SHA-256 mismatch for ${path}`);
  console.log(`Verified ${expected.version} (${expected.status}): ${generatedPaths.length} exports, ${Object.keys(source.inputs).length} inputs, ${frames.length} ICO frames per role.`);
}

function magick(args, cwd) {
  const run = spawnSync('magick', args, { cwd, encoding: 'utf8', windowsHide: true, timeout: 120_000 });
  if (run.error) throw new Error(`ImageMagick 7 is required to render, not to check: ${run.error.message}`);
  assert.equal(run.status, 0, `ImageMagick failed: ${run.stderr.trim() || run.signal}`);
  return run.stdout;
}
function rasterize(svg, sizes, prefix, stage) {
  // Feed MSVG (ImageMagick's built-in SVG reader) a local static document,
  // avoiding machine-specific browser/Inkscape delegates. Explicit RGBA files
  // also avoid Windows pipe truncation and PNG coder metadata differences.
  writeFileSync(join(stage, 'input.svg'), svg.toString('utf8').replace('width="96" height="96"', 'width="2048" height="2048"'));
  const args = ['-limit', 'thread', '1', '-background', 'none', '-density', '96', 'MSVG:input.svg',
    '-colorspace', 'sRGB', '-filter', 'Box', '-depth', '8'];
  for (const n of sizes) args.push('(', '+clone', '-resize', `${n}x${n}!`, '-write', `RGBA:${n}.rgba`, '+delete', ')');
  magick([...args, 'null:'], stage);
  return Object.fromEntries(sizes.map(n => [`${prefix}-${n}.png`, encodePng(n, readFileSync(join(stage, `${n}.rgba`)))]));
}
function generate() {
  const source = sources(), allFiles = {};
  inspectTree(false);
  const version = magick(['-version'], root).split(/\r?\n/)[0];
  assert.match(version, /^Version: ImageMagick 7\./, 'Use ImageMagick 7 (magick)');
  const stage = mkdtempSync(join(root, 'tools', '.render-'));
  try {
    for (const role of roleNames) {
      const svg = source.svgs[role];
      const files = { ...svg,
        ...rasterize(svg['app.svg'], appSizes, 'app', stage),
        ...rasterize(svg['avatar.svg'], [avatarSize], 'avatar', stage),
      };
      files['app.ico'] = makeIco(files);
      validateRole(role, files, source);
      allFiles[role] = files;
    }
    // Check both roles before replacing any file. Commit the manifest last;
    // individual replacements are atomic and byte-identical files are untouched.
    const snapshot = manifest(source, allFiles);
    function put(rel, bytes) {
      if (stat(rel)?.isFile() && read(rel).equals(bytes)) return;
      const temp = join(stage, 'install');
      writeFileSync(temp, bytes);
      renameSync(temp, join(root, rel));
    }
    for (const role of roleNames) {
      mkdirSync(join(root, 'exports', role), { recursive: true });
      for (const name of generatedNames) put(`exports/${role}/${name}`, allFiles[role][name]);
    }
    put(manifestPath, json(snapshot));
    console.log(`Rendered with ${version}; Node ${process.versions.node}, zlib ${process.versions.zlib}.`);
    verify();
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

try {
  const args = process.argv.slice(2);
  if (args.length === 0) generate();
  else if (args.length === 1 && args[0] === '--check') verify();
  else throw new Error('Usage: node tools/export.mjs [--check]');
} catch (error) {
  console.error(`Artwork: ${error.message}`);
  process.exitCode = 1;
}
