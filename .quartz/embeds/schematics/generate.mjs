import assert from 'node:assert/strict';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { practiceSchematics } from './practice.mjs';

const directory = new URL('../../../Attachments/Circuits Practice/', import.meta.url);
const check = process.argv.includes('--check');
const filenames = practiceSchematics.map(({ id }) => id + '.svg').sort();
assert.equal(new Set(filenames).size, practiceSchematics.length, 'Duplicate schematic IDs');

if (check) {
  assert.deepEqual((await readdir(directory)).filter(name => name.endsWith('.svg')).sort(), filenames);
} else {
  await mkdir(directory, { recursive: true });
}

for (const { id, svg } of practiceSchematics) {
  const target = new URL(id + '.svg', directory);
  if (check) {
    assert.equal(await readFile(target, 'utf8'), svg, 'Stale schematic ' + id);
  } else {
    await writeFile(target, svg, 'utf8');
  }
}
console.log((check ? 'Verified ' : 'Generated ') + filenames.length + ' static practice schematics');
