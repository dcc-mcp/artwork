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

// Immutable baseline SHA-256 digests from main before this candidate study.
const BASELINE_STUDIO_SHA256 = '2eab6d8bf72aa9f1e83b2cf6c29636aea33592af890882bcec65bae54bf216d7';
const BASELINE_SYSTEM_JSON_SHA256 = '61b17ee077983f508677704f4c7c2b9d21bb7b165eb5ef31b9f7512eafbc52d6';

const canon = JSON.parse(read('candidates/character-identity-r2/character.json'));
ok('schema', canon.schema === 'artwork.character-identity/1');
ok('english name', canon.canonical.name_en === 'Shay Belle Long');
ok('chinese name', canon.canonical.name_zh === '小白龙');
ok('species is a dog', canon.canonical.species === 'white Pomeranian dog');
ok('form is not a dragon', canon.canonical.form === 'dog; not a dragon');
ok('existing design acknowledged', canon.canonical.existing_design === true);
ok('character id', canon.canonical.id === 'shay-belle-long');
ok('skin id', canon.canonical.skin_id === 'dcc-mcp.shay-belle-long');
ok('fixed bilingual name policy', canon.canonical.name_policy.includes('fixed'));
ok('six design anchors preserved', canon.design_anchors.length === 6);
ok('source hashes verified', canon.source_verification.state === 'hashes-verified');
ok('47 verified source files', canon.source_verification.verified_files === 47);
ok('source package digest', canon.source_verification.package_sha256 ===
  'f88815a38d674e86c7961161dda0d775bbfcf43dd94b59e1b708093436c07a18');
ok('motion revision recorded', canon.source_verification.provenance.motion_revision ===
  '54d057847ac9ad4b723c3b7f52da70dddae73813');
ok('five runtime states', canon.reference_motion.states.length === 5);
ok('eight turn frames', canon.reference_motion.turn_frames === 8);
ok('commercial-rights gate waiting', canon.gate.state === 'waiting');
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
for (const anchor of ['Silhouette', 'Face', 'Ears', 'Fur and tail', 'Styling', 'Motion language']) {
  ok('spec anchor ' + anchor, spec.includes('**' + anchor));
}
ok('spec keeps round-1 history', spec.includes('design history'));
ok('spec states the rights gate', spec.includes('Rights gate'));
ok('spec rejects dragon traits', flatSpec.includes('no dragon horns'));

const receipt = JSON.parse(read('candidates/character-identity-r2/docs/source-receipt.json'));
ok('receipt schema', receipt.schema === 'artwork.character-source-receipt/1');
ok('receipt package digest', receipt.package.sha256 === canon.source_verification.package_sha256);
ok('receipt verified file count', receipt.package.verifiedFiles === 47);
ok('receipt file hashes', receipt.files.length === 47);
ok('receipt rights pending', receipt.rights.state === 'pending');
ok('receipt provenance artwork', receipt.provenance.artworkRevision === canon.source_verification.provenance.artwork_revision);
ok('receipt provenance motion', receipt.provenance.motionRevision === canon.source_verification.provenance.motion_revision);

// No local environment details may leak into public candidate records.
const publicText = [spec, read('candidates/character-identity-r2/README.md').toString(),
  JSON.stringify(canon), JSON.stringify(receipt),
  read('candidates/character-identity-r2/docs/CONTINUATION-PLAN.md').toString()].join('\n');
ok('no local paths in public records', !/\b[A-Za-z]:[\\/][^\s"']*|\bUsers[\\/]|\.woa\.com|mat_[a-z0-9]+|\.scratch|node_modules/.test(publicText));
ok('no internal issue ids in public records', !/PIP-\d+|01a2b0|feb80763/.test(publicText));

const plan = read('candidates/character-identity-r2/docs/CONTINUATION-PLAN.md').toString();
for (const stage of ['Four views', 'Expressions', 'Portrait studies', 'Derivatives']) {
  ok('plan stage ' + stage, plan.includes(stage));
}
ok('plan source stage done', plan.includes('47/47 SHA-256 checks pass'));
ok('plan gate is explicit', plan.includes('remaining gate'));

const readme = read('candidates/character-identity-r2/README.md').toString();
ok('readme declares no new art', readme.includes('No new character art'));

// The round-1 study stays intact: all recorded hashes must still match and its
// own verifier must have left a passing record.
const r1 = JSON.parse(read('candidates/characters-r1/docs/source-record.json'));
const bad = r1.files.filter(f => sha(read(f.file)) !== f.sha256);
ok('round-1 files unchanged', bad.length === 0, bad.map(f => f.file).join(', '));
ok('round-1 status', r1.status === 'candidate-only');
ok('round-1 verification', r1.verification?.failed === 0,
  r1.verification ? String(r1.verification.failed) : 'missing verification block; run candidates/characters-r1/src/verify.mjs');
ok('round-1 readme marks superseded history',
  read('candidates/characters-r1/README.md').toString().includes('superseded historical study'));

// No shared design-system surface is written by this round.
const studioSha = sha(read('studio.sha256'));
ok('studio.sha256 unchanged',
  studioSha === BASELINE_STUDIO_SHA256 && r1.studioSnapshot?.sha256 === BASELINE_STUDIO_SHA256,
  studioSha.slice(0, 12));
const systemBytes = read('studio/system.json');
ok('studio/system.json unchanged',
  sha(systemBytes) === BASELINE_SYSTEM_JSON_SHA256 && JSON.parse(systemBytes).version === '0.2.0-rc.1',
  sha(systemBytes).slice(0, 12));

console.log(JSON.stringify({ checks: checks.length, failed: 0, round1Files: r1.files.length }, null, 2));
