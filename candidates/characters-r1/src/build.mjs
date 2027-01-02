// Build the entire characters-r1 candidate study from its editable SVG sources.
// Run from the repository root: node candidates/characters-r1/src/build.mjs
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { writeFileSync, statSync } from 'node:fs';
import { saveSvg, savePng, saveLoop, contactSheet, labeledSheet, raster, sha, doc, G, F, P, L, O, E, C, map } from './lib.mjs';
import { candidates, views, viewLabels, dragonSvg } from './dragon.mjs';
import { castSvg, personSvg } from './cast.mjs';
import { portraitSvg, avatarSvg, crops, stateSvg, states, expressionSvg, expressions } from './portraits.mjs';
import { loops, loopFrames } from './loops.mjs';

const src = dirname(fileURLToPath(import.meta.url));
const root = join(src, '..');
const repo = join(root, '../..');
const p = (...x) => join(root, ...x);
const rel = f => relative(repo, f).replace(/\\/g, '/');
const files = [];
const add = async (group, path, hash, extra = {}) => files.push({ group, file: rel(path), sha256: hash, ...extra });

// 1. Three white-dragon candidates, four turnaround views each.
for (const c of candidates) {
  for (const v of views) {
    const svg = dragonSvg(c.id, v, 256);
    const f = p('svg', `${c.id}-${v}.svg`);
    await add('dragon-turnaround', f, await saveSvg(f, svg), { candidate: c.id, view: viewLabels[v] });
    const png = p('png', `${c.id}-${v}.png`);
    await add('dragon-turnaround-png', png, await savePng(png, svg), { candidate: c.id, view: viewLabels[v] });
  }
  const hero = doc(G(128, 128, 0, G(-126, -126, 0, c.draw('front')), 1.04), 256);
  const hf = p('png', `${c.id}-hero.png`);
  await add('dragon-hero', hf, await savePng(hf, hero, { w: 512, h: 512 }), { candidate: c.id });
}
const viewsTiles = [];
for (const c of candidates) for (const v of views) viewsTiles.push({ svg: dragonSvg(c.id, v) });
const vSheet = p('previews', 'dragon-turnarounds.png');
let r = await contactSheet(vSheet, viewsTiles, 4, { w: 168, h: 168 });
await add('preview', vSheet, r.sha, { width: r.width, height: r.height, note: '3 candidates x 4 views' });

// 1b. Selection sheet: three clearly captioned candidate heroes for review.
const selectTiles = candidates.map(c => ({ svg: dragonSvg(c.id, 'front'), label: c.en + ' / ' + c.id }));
const sSheet = p('previews', 'dragon-selection.png');
r = await labeledSheet(sSheet, selectTiles, 3, { w: 220, h: 220 });
await add('preview', sSheet, r.sha, { width: r.width, height: r.height, note: 'captioned candidate selection sheet' });

// 2. Cast line-up for each candidate (existing three partners + dragon).
for (const c of candidates) {
  const svg = castSvg({ dragon: c.draw('front'), label: true });
  const f = p('svg', `cast-with-${c.id}.svg`);
  await add('cast-lineup', f, await saveSvg(f, svg), { candidate: c.id });
  const png = p('png', `cast-with-${c.id}.png`);
  await add('cast-lineup-png', png, await savePng(png, svg, { w: 960, h: 480 }), { candidate: c.id });
}
for (const id of ['l', 'x', 'c']) {
  const f = p('svg', `partner-${id}.svg`);
  await add('partner-study', f, await saveSvg(f, personSvg(id)), { partner: id });
}

// 3. Q / cartoon bust and stylized CG human-leaning portrait studies.
for (const [kind, id] of [['chibi', 'dragon'], ['cg', 'dragon'], ['cg', 'l'], ['cg', 'x'], ['cg', 'c']]) {
  const svg = portraitSvg(kind, id);
  const f = p('svg', `portrait-${kind}-${id}.svg`);
  await add('portrait-study', f, await saveSvg(f, svg), { kind, subject: id });
  const png = p('png', `portrait-${kind}-${id}.png`);
  await add('portrait-study-png', png, await savePng(png, svg, { w: 512, h: 512 }), { kind, subject: id });
}
const portraitTiles = [
  { svg: portraitSvg('chibi') }, { svg: portraitSvg('cg', 'dragon') },
  { svg: portraitSvg('cg', 'l') }, { svg: portraitSvg('cg', 'x') }
];
const pSheet = p('previews', 'portrait-studies.png');
r = await contactSheet(pSheet, portraitTiles, 4, { w: 180, h: 180 });
await add('preview', pSheet, r.sha, { width: r.width, height: r.height, note: 'chibi + synthetic CG portraits' });

// 4. Four avatar crops including a 50px proof.
for (const crop of crops) {
  const svg = avatarSvg(crop);
  const f = p('svg', `avatar-${crop.id}.svg`);
  await add('avatar-crop', f, await saveSvg(f, svg), { crop: crop.label });
  const size = crop.id === 'tiny' ? 50 : 240;
  const png = p('png', `avatar-${crop.id}-${size}.png`);
  await add('avatar-crop-png', png, await savePng(png, svg, { w: size, h: size }), { crop: crop.label, px: size });
}
const aSheet = p('previews', 'avatar-crops.png');
r = await contactSheet(aSheet, crops.map(c => ({ svg: avatarSvg(c) })), 4, { w: 168, h: 168 });
await add('preview', aSheet, r.sha, { width: r.width, height: r.height });

// 5. Five transparent states, twelve meaning-tagged static expressions.
for (const s of states) {
  const svg = stateSvg(s);
  const f = p('svg', `state-${s.id}.svg`);
  await add('transparent-state', f, await saveSvg(f, svg), { state: s.label });
  const png = p('png', `state-${s.id}.png`);
  await add('transparent-state-png', png, await savePng(png, svg, { w: 256, h: 256 }), { state: s.label });
}
for (const [i, e] of expressions.entries()) {
  const svg = expressionSvg(i, { caption: true });
  const f = p('png', `expr-${e[0]}-${e[2]}.png`);
  await add('expression-draft', f, await savePng(f, svg, { w: 240, h: 240 }),
    { meaning: e[1], key: e[2], mood: e[3] });
}
const eSheet = p('previews', 'expression-drafts.png');
r = await contactSheet(eSheet, expressions.map((_, i) => ({ svg: expressionSvg(i, { caption: true }) })), 4, { w: 168, h: 168 });
await add('preview', eSheet, r.sha, { width: r.width, height: r.height, note: '12 static drafts' });

// 6. Three seamless themed preview loops + one contact sheet of first frames.
for (const loop of loops) {
  const frames = loopFrames(loop);
  const f = p('loops', `${loop.id}.gif`);
  await add('preview-loop', f, await saveLoop(f, frames, { side: 240, delay: 40 }),
    { frames: frames.length, delayMs: 40, meaning: loop.meaning, theme: loop.theme });
}
const lSheet = p('previews', 'loop-first-frames.png');
r = await contactSheet(lSheet, loops.map(l => ({ svg: l.fn(0) })), 3, { w: 200, h: 200 });
await add('preview', lSheet, r.sha, { width: r.width, height: r.height });

// 7. Small themed readable previews (different subjects, not one repeated sheet).
const mini = [
  { id: 'theme-paper', svg: doc(F('M0 0H320V200H0Z', 'url(#sky)') + G(100, 100, 0, G(-126, -126, 0, candidates[0].draw('front')), .8) +
    F('M196 62H296V138H196Z', C.ivory) + L('M196 62H296V138H196Z', C.shadeDeep, 2) +
    map(3, i => L(`M208 ${80 + i * 20}H284`, C.shadeDeep, 2)), 320, 200, '0 0 320 200') },
  { id: 'theme-night', svg: doc(F('M0 0H320V200H0Z', 'url(#night)') + G(100, 100, 0, G(-126, -126, 0, candidates[2].draw('front')), .8) +
    map(12, i => O(210 + (i * 37) % 90, 40 + (i * 29) % 130, i % 3 ? 1.6 : 2.4, C.cyanLight)), 320, 200, '0 0 320 200') },
  { id: 'theme-lineup', svg: castSvg({ w: 320, h: 200, dragon: candidates[1].draw('front') }) }
];
for (const m of mini) {
  const f = p('thumbs', `${m.id}.png`);
  await add('themed-thumb', f, await savePng(f, m.svg, { w: 320, h: 200 }), { note: 'small themed readable preview' });
}

// 8. Cover the hand-authored documentation and generators in the same
// per-file record. The record file itself and verify.mjs are excluded so the
// rebuild stays byte-reproducible and avoids self-referential hashes.
const authored = [
  'README.md', 'docs/DESIGN-REFERENCES.md', 'docs/VALIDATION.md',
  'src/build.mjs', 'src/cast.mjs', 'src/dragon.mjs', 'src/lib.mjs',
  'src/loops.mjs', 'src/portraits.mjs'
];
for (const name of authored) {
  const f = p(...name.split('/'));
  await add(name.startsWith('src/') ? 'editable-source' : 'design-reference', f,
    sha(fs.readFileSync(f)), { note: 'hand-authored candidate source or documentation' });
}
files.sort((a, b) => a.file.localeCompare(b.file));

const report = {
  schema: 'artwork.character-candidate-source-record/1',
  // Re-verified and finalized by verify.mjs after this build writes the record.
  status: 'candidate-only',
  date: '2026-12-26',
  generator: 'candidates/characters-r1/src/build.mjs',
  toolchain: ['node', '@resvg/resvg-js', 'sharp', 'gifenc'],
  method: 'Original hand-authored SVG vectors rasterized locally; no external image assets, no third-party IP, no real-person likeness.',
  rights: 'Original candidate study; review required before manufacture, publication or third-party use.',
  scope: 'Independent candidate directory outside the pinned studio tree. No studio/system.json, UI tokens, fonts, main manifest or 3D source files are written or changed.',
  counts: {
    candidates: candidates.length, turnaroundViews: views.length,
    castLineups: candidates.length, portraits: 5, avatarCrops: crops.length,
    transparentStates: states.length, expressionDrafts: expressions.length,
    previewLoops: loops.length, previews: mini.length + 6, documentationAndSources: authored.length
  },
  files,
  studioSnapshot: {
    file: 'studio.sha256',
    sha256: sha(fs.readFileSync(join(repo, 'studio.sha256'))),
    status: 'unchanged',
    note: 'Main studio snapshot intentionally not rewritten; candidate entries live in this independent source record.'
  }
};
const reportFile = p('docs', 'source-record.json');
writeFileSync(reportFile, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ files: files.length, groups: [...new Set(files.map(f => f.group))], record: rel(reportFile) }, null, 2));
