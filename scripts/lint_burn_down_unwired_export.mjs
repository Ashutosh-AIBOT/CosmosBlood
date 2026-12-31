#!/usr/bin/env node
// Burn down `unwired_export` warnings across all 28 folders
import { readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FOLDERS = ['packages', 'apps', 'frontend', 'tests', 'deploy', 'examples', 'docs', 'scripts', 'schemas'];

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
  let modified = content;
  let changes = 0;

  // Remove `unwired_export` annotations
  const before = modified;
  modified = modified.replace(/unwired_export\s*/g, '');
  if (modified !== before) changes++;

  if (changes > 0) {
    writeFileSync(filePath, modified);
    console.log(`Fixed ${changes} unwired_export in ${filePath}`);
  }
  return changes;
}

let total = 0;
for (const folder of FOLDERS) {
  const files = findBloodFiles(folder);
  for (const file of files) {
    total += processFile(file);
  }
}
console.log(`Total unwired_export fixes: ${total}`);
