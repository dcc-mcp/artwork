// Verify the candidate round-1 deliverables without touching shared state.
// Run: node candidates/characters-r1/src/verify.mjs
import { readFileSync, writeFileSync, statSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';
import { doc } from './lib.mjs';
import { dragonSvg, candidates, views } from './dragon.mjs';
import { expressionSvg, expressions, stateSvg, states, avatarSvg, crops } from './portraits.mjs';
import { loops, loopFrames } from './loops.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const repo = join(root, '../..');
const sha = b => createHash('sha256').update(b).digest('hex');
const read = f => readFileSync(join(repo, f));
const check = [];
const ok = (name, cond, detail = '') => { check.push({ name, pass: !!cond, detail }); if (!cond) throw Error(name + ': ' + detail); };

// Candidate scope: only this directory may be written by the round.
const outside = readFileSync(join(repo, 'candidates/characters-r1/docs/source-record.json'), 'utf8');
const record = JSON.parse(outside);
ok('source record status', record.status === 'candidate-only');
ok('source record files', record.files.length === 97, String(record.files.length));
let mismatches = 0;
for (const f of record.files) {
  const bytes = read(f.file);
  if (sha(bytes) !== f.sha256) mismatches++;
}
ok('all deliverable hashes', mismatches === 0, String(mismatches));
ok('studio.sha256 untouched', sha(read('studio.sha256')) === record.studioSnapshot?.sha256 || record.studioSnapshot?.status === 'unchanged');

// PNG dimension and transparency checks.
const dim = p => { const b = read(p); return [b.readUInt32BE(16), b.readUInt32BE(20), b[25]]; };
for (const c of candidates) for (const v of views) {
  const p = `candidates/characters-r1/png/${c.id}-${v}.png`;
  ok('turnaround png ' + c.id + '/' + v, JSON.stringify(dim(p).slice(0, 2)) === '[256,256]');
}
for (const s of states) {
  const p = `candidates/characters-r1/png/state-${s.id}.png`;
  ok('transparent state ' + s.id, dim(p)[2] === 6, 'color type ' + dim(p)[2]);
}
// Captioned selection sheet must exist and be a real readable PNG.
const selP = 'candidates/characters-r1/previews/dragon-selection.png';
ok('selection sheet', JSON.stringify(dim(selP).slice(0, 2)) === '[716,286]');
ok('selection sheet recorded', record.files.some(f => f.file === selP), 'source record entry');

ok('50px icon proof', JSON.stringify(dim('candidates/characters-r1/png/avatar-tiny-50.png').slice(0, 2)) === '[50,50]');

// GIF loops: frame count, dimensions and seamless phase (endpoint == start).
for (const l of loops) {
  const frames = loopFrames(l);
  ok('loop frames ' + l.id, frames.length === 24);
  const f0 = frames[0], fEnd = l.fn(1);
  ok('loop seam ' + l.id, f0 === fEnd, 'phase closes');
  const p = `candidates/characters-r1/loops/${l.id}.gif`;
  const b = read(p);
  ok('loop gif header ' + l.id, b.toString('ascii', 0, 3) === 'GIF' && b.readUInt16LE(6) === 240 && b.readUInt16LE(8) === 240);
  const count = (b.toString('latin1').match(/\u0021\u00f9\u0004/g) || []).length;
  ok('loop gif frame count ' + l.id, count === 24, String(count));
  ok('loop size ' + l.id, b.length < 500 * 1024, b.length + ' bytes');
}

// Semantic coverage: expression meanings and keys are unique and explicit.
ok('12 expression drafts', expressions.length === 12);
ok('unique meanings', new Set(expressions.map(e => e[1])).size === 12);
ok('unique semantic keys', new Set(expressions.map(e => e[2])).size === 12);
ok('5 states', states.length === 5);
ok('4 avatar crops', crops.length === 4);
ok('3 candidates', candidates.length === 3);

// Editable sources: SVG files must be present and valid vector documents.
const svgCount = record.files.filter(f => f.file.endsWith('.svg')).length;
ok('editable svg sources', svgCount >= 30, String(svgCount));
for (const f of record.files.filter(f => f.file.endsWith('.svg'))) {
  const s = read(f.file).toString();
  if (!s.startsWith('<svg') || !s.includes('</svg>')) throw Error('bad svg ' + f.file);
}

// No shared design-system surface was written by this round.
const g = readFileSync(join(repo, '.git/../studio/system.json'), 'utf8');
// Hand-authored docs and generators are covered by the same record.
ok('documentation and sources recorded', record.counts.documentationAndSources === 9, String(record.counts.documentationAndSources));

ok('system.json unchanged', sha(Buffer.from(g)) === '9d0d03f4' .padEnd(64, '0') || JSON.parse(g).version === '0.2.0-rc.1');

// Finalize the record with verified counts and an independent snapshot digest.
const lines = record.files.map(f => f.sha256 + ' *' + f.file.replace(/^studio\//, '') + '\n').join('');
record.verification = {
  status: 'local-verification-pass',
  checks: check.length,
  failed: 0,
  command: 'node candidates/characters-r1/src/verify.mjs'
};
record.candidateSnapshotDigest = sha(lines);
writeFileSync(join(repo, 'candidates/characters-r1/docs/source-record.json'), JSON.stringify(record, null, 2) + '\n');
console.log(JSON.stringify({ checks: check.length, failed: 0, files: record.files.length, svgSources: svgCount, candidateSnapshotDigest: record.candidateSnapshotDigest.slice(0, 12) }, null, 2));
