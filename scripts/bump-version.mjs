#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const VERSION_PATH = resolve(process.cwd(), 'VERSION.json');

function formatUtcCalver(date) {
  const pad = (n) => String(n).padStart(2, '0');
  const y = date.getUTCFullYear();
  const m = pad(date.getUTCMonth() + 1);
  const d = pad(date.getUTCDate());
  const hh = pad(date.getUTCHours());
  const mm = pad(date.getUTCMinutes());
  return {
    calverDate: `${y}${m}${d}`,
    calverTime: `${hh}${mm}`,
    updatedAt: `${y}-${m}-${d}T${hh}:${mm}:00Z`,
  };
}

function parseArgs(argv) {
  const args = { bump: 'stamp', dryRun: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--major') args.bump = 'major';
    else if (a === '--minor') args.bump = 'minor';
    else if (a === '--patch') args.bump = 'patch';
    else if (a === '--stamp') args.bump = 'stamp';
    else if (a === '--dry-run') args.dryRun = true;
    else if (a === '--help' || a === '-h') args.help = true;
  }
  return args;
}

export function computeNextVersion(current, bump = 'stamp', now = new Date()) {
  let { major, minor, patch } = current;
  if (bump === 'major') {
    major += 1;
    minor = 0;
    patch = 0;
  } else if (bump === 'minor') {
    minor += 1;
    patch = 0;
  } else if (bump === 'patch') {
    patch += 1;
  }
  const semver = `${major}.${minor}.${patch}`;
  const { calverDate, calverTime, updatedAt } = formatUtcCalver(now);
  return {
    ...current,
    version: `${semver}+${calverDate}.${calverTime}`,
    semver,
    major,
    minor,
    patch,
    calverDate,
    calverTime,
    timezone: 'UTC',
    updatedAt,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node scripts/bump-version.mjs [--major|--minor|--patch|--stamp] [--dry-run]');
    process.exit(0);
  }
  const current = JSON.parse(readFileSync(VERSION_PATH, 'utf8'));
  const next = computeNextVersion(current, args.bump);
  if (args.dryRun) {
    console.log(JSON.stringify(next, null, 2));
  } else {
    writeFileSync(VERSION_PATH, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
    console.log(`Updated VERSION.json -> ${next.version}`);
  }
}
