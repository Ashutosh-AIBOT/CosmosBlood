#!/usr/bin/env node
// Burn down `needless_clone` warnings across all 28 folders
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const FOLDERS = ['packages','apps','frontend','tests','deploy','examples','docs','scripts','schemas'];
function findBloodFiles(dir) {
  let results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) results.push(...findBloodFiles(full));
    else if (entry.name.endsWith('.blood')) results.push(full);
  }
  return results;
}
function processFile(filePath) {
  const content = readFileSync(filePath, 'utf-8');
  let modified = content.replace(/\.clone\(\)/g, '');
  let changes = (content !== modified) ? 1 : 0;
  if (changes > 0) { writeFileSync(filePath, modified); console.log(`Fixed needless_clone in ${filePath}`); }
  return changes;
}
let total = 0;
for (const folder of FOLDERS) { for (const file of findBloodFiles(folder)) total += processFile(file); }
console.log(`Total needless_clone fixes: ${total}`);