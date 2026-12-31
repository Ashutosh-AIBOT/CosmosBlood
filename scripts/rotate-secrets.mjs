#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import * as sr from './secret-rotation.mjs';

function parseArgs(argv) {
  const args = { root: process.cwd(), cmd: 'help', name: undefined, value: undefined, dryRun: false, ttlDays: undefined, graceDays: undefined, thresholdDays: sr.DEFAULT_THRESHOLD_DAYS, json: false };
  let i = 0;
  while (i < argv.length) {
    const a = argv[i];
    if (a === '--root' && argv[i + 1]) { args.root = resolve(argv[++i]); }
    else if (a === '--ttl-days' && argv[i + 1]) { args.ttlDays = Number(argv[++i]); }
    else if (a === '--grace-days' && argv[i + 1]) { args.graceDays = Number(argv[++i]); }
    else if (a === '--threshold-days' && argv[i + 1]) { args.thresholdDays = Number(argv[++i]); }
    else if (a === '--value' && argv[i + 1]) { args.value = argv[++i]; }
    else if (a === '--dry-run') { args.dryRun = true; }
    else if (a === '--json') { args.json = true; }
    else if (a === '--help' || a === '-h') { args.cmd = 'help'; }
    else if (a === 'status' || a === 'rotate' || a === 'check-expiration') { args.cmd = a; }
    else if (!a.startsWith('-') && args.name === undefined) { args.name = a; }
    i += 1;
  }
  return args;
}

function valueForName(args, name) {
  if (args.value !== undefined) return args.value;
  const envKey = `${name}_NEXT`;
  if (process.env[envKey] !== undefined && process.env[envKey] !== '') return process.env[envKey];
  return undefined;
}

function computeRows(root, thresholdDays) {
  const now = sr.nowMs();
  const registry = sr.loadRegistry(root);
  const envKeys = sr.discoverEnvKeys(process.env);
  const names = new Set([...Object.keys(registry.keys), ...Object.keys(envKeys)]);
  const rows = [];
  let fail = 0;
  for (const name of [...names].sort()) {
    const result = sr.keyStatus(registry, name, now, thresholdDays);
    if (envKeys[name] && !registry.keys[name]) {
      result.status = 'unregistered';
      result.issues = ['unregistered_env_key'];
      fail += 1;
    }
    if (result.status !== 'ok') fail += 1;
    rows.push(result);
  }
  return { now, rows, fail };
}

function printStatus(root, json, thresholdDays) {
  const { now, rows, fail } = computeRows(root, thresholdDays);
  if (json) {
    console.log(JSON.stringify({ schema: 1, now_ms: now, threshold_days: thresholdDays, keys: rows, failed: fail }, null, 2));
  } else {
    console.log('name                  status             active  versions retired issues');
    console.log('--------------------  -----------------  ------  -------- ------- -------');
    for (const r of rows) {
      console.log(`${r.name.padEnd(20)}  ${r.status.padEnd(18)}  ${String(r.active_version).padEnd(6)}  ${String(r.versions).padEnd(8)}  ${String(r.retired).padEnd(7)}  ${r.issues.join(',')}`);
    }
    console.log(`\nfailed: ${fail}`);
  }
  process.exit(fail > 0 ? 1 : 0);
}

function runCheckExpiration(root, json, thresholdDays) {
  const { now, rows, fail } = computeRows(root, thresholdDays);
  const out = { schema: 1, now_ms: now, threshold_days: thresholdDays, keys: rows, failed: fail };
  if (json) console.log(JSON.stringify(out, null, 2));
  else console.error(JSON.stringify(out));
  process.exit(fail > 0 ? 1 : 0);
}

function runRotate(root, name, newValue, dryRun, ttlDays, graceDays) {
  const now = sr.nowMs();
  const registry = sr.loadRegistry(root);
  if (!sr.isValidSecretName(name)) {
    console.error(JSON.stringify({ error: 'invalid_secret_name', name }));
    process.exit(2);
  }
  const entry = registry.keys[name];
  const current = entry ? entry.active_version : 0;
  const next = current + 1;
  if (dryRun) {
    console.log(JSON.stringify({ schema: 1, dry_run: true, name, previous_version: current, new_version: next, ttl_days: ttlDays ?? sr.DEFAULT_TTL_DAYS, grace_days: graceDays ?? sr.DEFAULT_GRACE_DAYS, masked_hint: sr.maskSecretHint(newValue) }, null, 2));
    return;
  }
  sr.rotateKey(registry, name, newValue, now, { ttlDays, graceDays });
  sr.saveRegistry(root, registry);
  console.log(JSON.stringify({ schema: 1, name, previous_version: current, new_version: next, active_version: next, masked_hint: sr.maskSecretHint(newValue), zero_downtime: true }, null, 2));
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = args.root;
  const thresholdDays = args.thresholdDays ?? sr.DEFAULT_THRESHOLD_DAYS;
  if (args.cmd === 'help') {
    console.log('Usage: node scripts/rotate-secrets.mjs {status|check-expiration|rotate <name>} [options]');
    console.log('Options: --root <path> --ttl-days <n> --grace-days <n> --threshold-days <n> --value <secret> --dry-run --json');
    process.exit(0);
  }
  if (args.cmd === 'status') {
    printStatus(root, args.json, thresholdDays);
  } else if (args.cmd === 'check-expiration') {
    runCheckExpiration(root, args.json, thresholdDays);
  } else if (args.cmd === 'rotate') {
    if (!args.name) {
      console.error('error: rotate requires a key name');
      process.exit(2);
    }
    const newValue = valueForName(args, args.name);
    if (newValue === undefined) {
      console.error(`error: no value provided for ${args.name} (set ${args.name}_NEXT or pass --value)`);
      process.exit(2);
    }
    runRotate(root, args.name, newValue, args.dryRun, args.ttlDays, args.graceDays);
  } else {
    console.error('error: unknown command');
    process.exit(2);
  }
}

main();
