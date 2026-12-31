#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import * as sr from './secret-rotation.mjs';

function parseArgs(argv) {
  const args = { root: process.cwd(), thresholdDays: sr.DEFAULT_THRESHOLD_DAYS, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--root' && argv[i + 1]) args.root = resolve(argv[++i]);
    else if (a === '--threshold-days' && argv[i + 1]) args.thresholdDays = Number(argv[++i]);
    else if (a === '--json') args.json = true;
    else if (a === '--help' || a === '-h') {
      args.help = true;
    }
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node scripts/check-key-expiration.mjs [--root <path>] [--threshold-days <n>] [--json]');
    process.exit(0);
  }
  const now = sr.nowMs();
  const registry = sr.loadRegistry(args.root);
  const envKeys = sr.discoverEnvKeys(process.env);
  const names = new Set([...Object.keys(registry.keys), ...Object.keys(envKeys)]);
  const results = [];
  let fail = 0;
  for (const name of [...names].sort()) {
    const result = sr.keyStatus(registry, name, now, args.thresholdDays);
    if (envKeys[name] && !registry.keys[name]) {
      result.status = 'unregistered';
      result.issues = ['unregistered_env_key'];
      fail += 1;
    }
    if (result.status !== 'ok') fail += 1;
    results.push(result);
  }
  const out = { schema: 1, now_ms: now, threshold_days: args.thresholdDays, keys: results, failed: fail };
  const text = args.json ? JSON.stringify(out, null, 2) : JSON.stringify(out);
  if (args.json) console.log(text);
  else console.error(text);
  process.exit(fail > 0 ? 1 : 0);
}

main();
