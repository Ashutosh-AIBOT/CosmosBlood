#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const COSMOS_KEY_RE = /^COSMOS_[A-Z0-9_]+$/;
const SECRET_NAME_RE = /^[A-Z0-9_]{1,80}$/;
const DEFAULT_TTL_DAYS = 90;
const DEFAULT_GRACE_DAYS = 7;
const DEFAULT_THRESHOLD_DAYS = 30;
const REGISTRY_REL = 'scripts/keys/registry.json';

function nowMs() {
  return Date.now();
}

function daysMs(d) {
  return d * 24 * 60 * 60 * 1000;
}

function sha256Hex(str) {
  return createHash('sha256').update(str).digest('hex');
}

function isValidSecretName(name) {
  return SECRET_NAME_RE.test(name);
}

function canRotateKeyVersion(current, next) {
  return next > current;
}

function maskSecretHint(raw) {
  const n = raw.length;
  if (n <= 4) return '\u2022\u2022\u2022\u2022';
  return `\u2022\u2022\u2022\u2022${raw.slice(n - 4)}`;
}

function defaultRegistry() {
  return { schema: 1, updated_at_ms: 0, keys: {} };
}

function registryPath(root) {
  return join(root, REGISTRY_REL);
}

function loadRegistry(root) {
  const p = registryPath(root);
  if (!existsSync(p)) return defaultRegistry();
  try {
    const parsed = JSON.parse(readFileSync(p, 'utf8'));
    if (!parsed || !parsed.keys || typeof parsed.keys !== 'object') return defaultRegistry();
    return parsed;
  } catch {
    return defaultRegistry();
  }
}

function saveRegistry(root, registry) {
  registry.updated_at_ms = nowMs();
  mkdirSync(join(root, 'scripts', 'keys'), { recursive: true });
  writeFileSync(registryPath(root), `${JSON.stringify(registry, null, 2)}\n`, 'utf8');
}

function ensureKey(registry, name, ttlDays, now) {
  let entry = registry.keys[name];
  if (!entry) {
    entry = { ttl_days: ttlDays, active_version: 0, versions: [] };
    registry.keys[name] = entry;
  }
  if (entry.ttl_days === undefined) entry.ttl_days = ttlDays;
  return entry;
}

function expireAtMs(createdAt, ttlDays, now) {
  return (createdAt || now) + daysMs(ttlDays);
}

function discoverEnvKeys(env, prefix = 'COSMOS_') {
  const keys = {};
  for (const [k, v] of Object.entries(env)) {
    if (k.startsWith(prefix) && COSMOS_KEY_RE.test(k) && v !== undefined && v !== '') {
      keys[k] = v;
    }
  }
  return keys;
}

function activeVersionOf(entry) {
  return entry.versions.find((v) => v.active && !v.retired);
}

function keyStatus(registry, name, now, thresholdDays) {
  const entry = registry.keys[name];
  if (!entry) {
    return { name, status: 'unregistered', active_version: 0, versions: 0, retired: 0, issues: ['unregistered'], active: null };
  }
  const versions = entry.versions.slice().sort((a, b) => a.version - b.version);
  const active = activeVersionOf(entry);
  const issues = [];
  let status = 'ok';
  if (!active) {
    status = 'no_active_version';
    issues.push('no_active_version');
  } else {
    const ttl = entry.ttl_days || DEFAULT_TTL_DAYS;
    const expiresAt = active.expires_at_ms ?? expireAtMs(active.created_at_ms, ttl, now);
    if (expiresAt <= now) {
      status = 'expired';
      issues.push('expired');
    } else if (expiresAt <= now + daysMs(thresholdDays)) {
      status = 'expiring-soon';
      issues.push('expiring_soon');
    }
    if (entry.versions.some((v) => v.draining && !v.retired)) {
      issues.push('draining_version_present');
    }
  }
  const retired = entry.versions.filter((v) => v.retired).length;
  return { name, status, active_version: active ? active.version : 0, versions: versions.length, retired, issues, active };
}

function rotateKey(registry, name, newValue, now, opts = {}) {
  if (!isValidSecretName(name)) throw new Error(`invalid_secret_name:${name}`);
  const ttlDays = opts.ttlDays ?? DEFAULT_TTL_DAYS;
  const graceDays = opts.graceDays ?? DEFAULT_GRACE_DAYS;
  const entry = ensureKey(registry, name, ttlDays, now);
  const current = entry.active_version;
  const next = current + 1;
  if (!canRotateKeyVersion(current, next)) throw new Error('version_not_monotonic');
  for (const v of entry.versions) {
    if (v.active && !v.retired) {
      v.active = false;
      v.draining = true;
    }
  }
  const expiresAt = now + daysMs(ttlDays);
  entry.versions.push({
    version: next,
    active: true,
    retired: false,
    draining: false,
    created_at_ms: now,
    expires_at_ms: expiresAt,
    value_sha256: sha256Hex(newValue),
    masked_hint: maskSecretHint(newValue),
  });
  entry.active_version = next;
  const graceCutoff = now - daysMs(graceDays);
  for (const v of entry.versions) {
    if (v.draining && !v.retired && v.created_at_ms < graceCutoff) v.retired = true;
  }
  return { name, previous_version: current, new_version: next, active_version: next };
}

function verifyKeyValue(registry, name, value) {
  const entry = registry.keys[name];
  if (!entry) return false;
  const hash = sha256Hex(value);
  return entry.versions.some((v) => !v.retired && v.value_sha256 === hash);
}

export {
  COSMOS_KEY_RE,
  SECRET_NAME_RE,
  DEFAULT_TTL_DAYS,
  DEFAULT_GRACE_DAYS,
  DEFAULT_THRESHOLD_DAYS,
  nowMs,
  daysMs,
  sha256Hex,
  isValidSecretName,
  canRotateKeyVersion,
  maskSecretHint,
  defaultRegistry,
  registryPath,
  loadRegistry,
  saveRegistry,
  ensureKey,
  expireAtMs,
  discoverEnvKeys,
  activeVersionOf,
  keyStatus,
  rotateKey,
  verifyKeyValue,
};
