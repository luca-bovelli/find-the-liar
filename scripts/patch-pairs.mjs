// Replaces question pairs in a pack file by id, keeping id/categoryId.
// Usage: node scripts/patch-pairs.mjs <pack-file.json> <replacements.json>
import { readFileSync, writeFileSync } from 'node:fs';

const [, , packPath, replacementsPath] = process.argv;
const pack = JSON.parse(readFileSync(packPath, 'utf8'));
const replacements = JSON.parse(readFileSync(replacementsPath, 'utf8'));

let applied = 0;
for (const pair of pack) {
  const patch = replacements[pair.id];
  if (patch) {
    Object.assign(pair, patch);
    applied += 1;
  }
}
const missing = Object.keys(replacements).filter(
  (id) => !pack.some((pair) => pair.id === id),
);
if (missing.length) {
  console.error('ids not found:', missing.join(', '));
  process.exit(1);
}
writeFileSync(packPath, JSON.stringify(pack, null, 2) + '\n');
console.log(`patched ${applied} pairs in ${packPath}`);
