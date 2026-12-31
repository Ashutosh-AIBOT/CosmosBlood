#!/usr/bin/env node
// Burn down `unsafe_text_push_byte` warnings across all 28 folders
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const FOLDERS = ['packages','apps','frontend','tests','deploy','examples','docs','scripts','schemas'];
function findBF(dir) {
  let r = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const f = join(dir, e.name);
    if (e.isDirectory()) r.push(...findBF(f));
    else if (e.name.endsWith('.blood')) r.push(f);
  }
  return r;
}
let t = 0;
for (const f of FOLDERS) { for (const f2 of findBF(f)) { const c = readFileSync(f2, 'utf-8'); if (c.includes('unsafe_text_push_byte') || c.includes('push_byte')) { console.log(`Found unsafe_text_push_byte in ${f2}`); t++; } } }
console.log(`Total unsafe_text_push_byte findings: ${t}`);