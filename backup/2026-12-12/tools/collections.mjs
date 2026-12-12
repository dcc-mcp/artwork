// Verify exact file bytes after checkout, including data, notices and provenance.
// Maintainers may regenerate the ledger with --write after reviewing each intake.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const index = 'collections/SHA256SUMS';
async function* walk(dir) {
  const entries = await readdir(join(root, dir), {withFileTypes:true});
  for (const e of entries) {
    assert.ok(!/[\r\n\\]/.test(e.name), 'Unexpected archive name');
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) yield* walk(rel);
    else {assert.ok(e.isFile(), `Not an ordinary file: ${rel}`); if (rel !== index) yield rel;}
  }
}
const paths = [];
assert.ok((await lstat(join(root,'collections'))).isDirectory());
for await (const file of walk('collections')) paths.push(file);
paths.sort();
assert.ok(paths.length > 0, 'No collections');
const rows = [];
for (const path of paths) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(join(root,path))) hash.update(chunk);
  rows.push(`${hash.digest('hex')} *${path}\n`);
}
const ledger = rows.join('');
if (process.argv.length === 3 && process.argv[2] === '--write') await writeFile(join(root,index),ledger);
else {
  assert.equal(process.argv.length,2, 'Usage: node tools/collections.mjs [--write]');
  assert.ok(await readFile(join(root,index),'utf8') === ledger,'Collection file set or bytes have changed. Review source revisions and hashes before updating SHA256SUMS.');
}
console.log(`${paths.length} collection files ${process.argv[2] ? 'indexed' : 'verified'}.`);
