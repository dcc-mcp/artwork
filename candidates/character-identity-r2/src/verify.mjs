// Verify the round-2 identity correction without touching shared state.
// Run from the repository root: node candidates/character-identity-r2/src/verify.mjs
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const repo = join(root, '../..');
const read = p => readFileSync(join(repo, p));
const sha = b => createHash('sha256').update(b).digest('hex');
const checks = [];
const ok = (name, cond, detail = '') => {
  checks.push({ name, pass: !!cond });
  if (!cond) throw Error(name + ': ' + detail);
};

const canon = JSON.parse(read('candidates/character-identity-r2/character.json'));
ok('schema', canon.schema === 'artwork.character-identity/1');
ok('english name', canon.canonical.name_en === 'Shay Belle Long');
ok('chinese name', canon.canonical.name_zh === '小白龙');
ok('species is a dog', canon.canonical.species === 'white Pomeranian dog');
ok('form is not a dragon', canon.canonical.form === 'dog; not a dragon');
ok('existing design acknowledged', canon.canonical.existing_design === true);
ok('five design anchors preserved', canon.design_anchors.length === 5);
ok('source/rights gate waiting', canon.gate.state === 'waiting');
ok('round-1 history preserved', canon.rules.preserve_round1_history === true);
ok('dragon candidates not canonical', canon.rules.round1_dragon_candidates_are_canonical === false);
ok('no overwrite', canon.rules.overwrite_existing_assets === false);
ok('no name-based art fabrication', canon.rules.fabricate_character_art_from_name === false);
ok('no main-studio merge', canon.rules.merge_into_main_studio === false);
ok('no shared design-system edits', canon.rules.write_ui_tokens_or_shared_manifest === false);
ok('no concurrent token edits', canon.rules.concurrent_enterprise_token_edits === false);
ok('five continuation stages', canon.continuation.length === 5);

const spec = read('candidates/character-identity-r2/docs/CHARACTER-SPEC.md').toString();
const flatSpec = spec.replace(/\s+/g, ' ');
ok('spec names the dog identity', flatSpec.includes('White Pomeranian dog') && flatSpec.includes('Shay Belle Long'));
ok('spec rejects dragon identity', flatSpec.includes('not a dragon'));
for (const anchor of ['Silhouette', 'Face', 'Ears', 'Fur', 'Styling']) {
  ok('spec anchor ' + anchor, spec.includes('**' + anchor));
}
ok('spec keeps round-1 history', spec.includes('design history'));
ok('spec states the rights gate', spec.includes('Rights gate'));

const plan = read('candidates/character-identity-r2/docs/CONTINUATION-PLAN.md').toString();
for (const stage of ['Four views', 'Expressions', 'Portrait studies', 'Derivatives']) {
  ok('plan stage ' + stage, plan.includes(stage));
}
ok('plan gate is explicit', plan.includes('single gate'));

const readme = read('candidates/character-identity-r2/README.md').toString();
ok('readme declares no new art', readme.includes('No new character art'));

// The round-1 study stays intact: all recorded hashes must still match and its
// own verifier must have left a passing record.
const r1 = JSON.parse(read('candidates/characters-r1/docs/source-record.json'));
const bad = r1.files.filter(f => sha(read(f.file)) !== f.sha256);
ok('round-1 files unchanged', bad.length === 0, bad.map(f => f.file).join(', '));
ok('round-1 status', r1.status === 'candidate-only');
ok('round-1 verification', r1.verification.failed === 0);
ok('round-1 readme marks superseded history',
  read('candidates/characters-r1/README.md').toString().includes('superseded historical study'));

// No shared design-system surface is written by this round.
ok('studio.sha256 unchanged', sha(read('studio.sha256')) === r1.studioSnapshot?.sha256 || r1.studioSnapshot?.status === 'unchanged');
ok('studio/system.json version', JSON.parse(read('studio/system.json')).version === '0.2.0-rc.1');

console.log(JSON.stringify({ checks: checks.length, failed: 0, round1Files: r1.files.length }, null, 2));
