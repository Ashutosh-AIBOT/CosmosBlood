import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import * as sr from '../secret-rotation.mjs';

const FIXED_NOW = 1735507200000;

function makeTempRoot() {
  return mkdtempSync(join(tmpdir(), 'cosmos-rot-'));
}

function writeRegistry(root, registry) {
  const p = sr.registryPath(root);
  mkdirSync(join(root, 'scripts', 'keys'), { recursive: true });
  writeFileSync(p, `${JSON.stringify(registry)}\n`, 'utf8');
}

test('secret-rotation: validates secret names like packages/security', () => {
  assert.ok(sr.isValidSecretName('COSMOS_API_KEY'));
  assert.ok(sr.isValidSecretName('A'));
  assert.ok(sr.isValidSecretName('COSMOS_AUTH_SECRET_1'));
  assert.ok(!sr.isValidSecretName(''));
  assert.ok(!sr.isValidSecretName('bad-secret'));
  assert.ok(!sr.isValidSecretName('lowercase'));
  assert.ok(!sr.isValidSecretName('COSMOS.A_KEY'));
  const long = 'A'.repeat(81);
  assert.ok(!sr.isValidSecretName(long));
  assert.ok(sr.isValidSecretName('A'.repeat(80)));
});

test('secret-rotation: enforces monotonic key versions', () => {
  assert.ok(sr.canRotateKeyVersion(1, 2));
  assert.ok(!sr.canRotateKeyVersion(2, 2));
  assert.ok(!sr.canRotateKeyVersion(3, 2));
});

test('secret-rotation: masks secret hint showing last 4 chars only', () => {
  assert.equal(sr.maskSecretHint('abcd'), '\u2022\u2022\u2022\u2022');
  assert.equal(sr.maskSecretHint('1234567890'), '\u2022\u2022\u2022\u20227890');
  assert.equal(sr.maskSecretHint('abc'), '\u2022\u2022\u2022\u2022');
});

test('secret-rotation: discovers COSMOS_* env keys', () => {
  const env = { COSMOS_API_KEY: 'v1', COSMOS_AUTH_SECRET: 'v2', FOO: 'bar', COSMOS_: '', 'COSMOS_BAD KEY': 'x' };
  const found = sr.discoverEnvKeys(env);
  assert.ok(found.COSMOS_API_KEY);
  assert.ok(found.COSMOS_AUTH_SECRET);
  assert.ok(!found.FOO);
  assert.ok(!found.COSMOS_);
});

test('secret-rotation: loads default registry when missing', () => {
  const root = makeTempRoot();
  try {
    const reg = sr.loadRegistry(root);
    assert.equal(reg.schema, 1);
    assert.deepEqual(reg.keys, {});
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('secret-rotation: save and load registry roundtrip', () => {
  const root = makeTempRoot();
  try {
    const reg = sr.defaultRegistry();
    sr.ensureKey(reg, 'COSMOS_API_KEY', 90, FIXED_NOW);
    writeRegistry(root, reg);
    const loaded = sr.loadRegistry(root);
    assert.ok(loaded.keys.COSMOS_API_KEY);
    assert.equal(loaded.schema, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('secret-rotation: key status ok, expired, expiring-soon, unregistered', () => {
  const root = makeTempRoot();
  try {
    const reg = sr.defaultRegistry();
    sr.rotateKey(reg, 'COSMOS_API_KEY', 'secret-value-1', FIXED_NOW, { ttlDays: 90, graceDays: 7 });
    writeRegistry(root, reg);

    let st = sr.keyStatus(reg, 'COSMOS_API_KEY', FIXED_NOW, 30);
    assert.equal(st.status, 'ok');
    assert.equal(st.active_version, 1);

    const expiredReg = sr.loadRegistry(root);
    expiredReg.keys.COSMOS_API_KEY.versions[0].expires_at_ms = FIXED_NOW - 1;
    writeRegistry(root, expiredReg);
    const loaded = sr.loadRegistry(root);
    st = sr.keyStatus(loaded, 'COSMOS_API_KEY', FIXED_NOW, 30);
    assert.equal(st.status, 'expired');
    assert.ok(st.issues.includes('expired'));

    const soonReg = sr.loadRegistry(root);
    soonReg.keys.COSMOS_API_KEY.versions[0].expires_at_ms = FIXED_NOW + 1000;
    writeRegistry(root, soonReg);
    const loaded2 = sr.loadRegistry(root);
    st = sr.keyStatus(loaded2, 'COSMOS_API_KEY', FIXED_NOW, 30);
    assert.equal(st.status, 'expiring-soon');

    st = sr.keyStatus(reg, 'COSMOS_MISSING_KEY', FIXED_NOW, 30);
    assert.equal(st.status, 'unregistered');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('secret-rotation: zero-downtime rotation bumps version and drains old', () => {
  const root = makeTempRoot();
  try {
    const reg = sr.defaultRegistry();
    sr.rotateKey(reg, 'COSMOS_API_KEY', 'alpha', FIXED_NOW, { ttlDays: 90, graceDays: 7 });
    assert.equal(reg.keys.COSMOS_API_KEY.active_version, 1);
    assert.equal(reg.keys.COSMOS_API_KEY.versions.length, 1);
    assert.ok(reg.keys.COSMOS_API_KEY.versions[0].active);
    assert.ok(sr.verifyKeyValue(reg, 'COSMOS_API_KEY', 'alpha'));
    assert.ok(!sr.verifyKeyValue(reg, 'COSMOS_API_KEY', 'wrong'));

    sr.rotateKey(reg, 'COSMOS_API_KEY', 'beta', FIXED_NOW + 1000, { ttlDays: 90, graceDays: 7 });
    assert.equal(reg.keys.COSMOS_API_KEY.active_version, 2);
    assert.equal(reg.keys.COSMOS_API_KEY.versions.length, 2);
    const v1 = reg.keys.COSMOS_API_KEY.versions[0];
    const v2 = reg.keys.COSMOS_API_KEY.versions[1];
    assert.ok(v2.active && !v2.retired);
    assert.ok(!v1.active && v1.draining && !v1.retired);
    assert.ok(sr.verifyKeyValue(reg, 'COSMOS_API_KEY', 'beta'));
    assert.ok(sr.verifyKeyValue(reg, 'COSMOS_API_KEY', 'alpha'));

    assert.throws(() => sr.rotateKey(reg, 'bad-name', 'x', FIXED_NOW), /invalid_secret_name/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('secret-rotation: retires drained versions past grace period', () => {
  const root = makeTempRoot();
  try {
    const reg = sr.defaultRegistry();
    sr.rotateKey(reg, 'COSMOS_API_KEY', 'alpha', FIXED_NOW, { ttlDays: 90, graceDays: 7 });
    sr.rotateKey(reg, 'COSMOS_API_KEY', 'beta', FIXED_NOW + 1000, { ttlDays: 90, graceDays: 7 });
    const pastGrace = FIXED_NOW + daysMsPlus(8);
    sr.rotateKey(reg, 'COSMOS_API_KEY', 'gamma', pastGrace, { ttlDays: 90, graceDays: 7 });
    const v1 = reg.keys.COSMOS_API_KEY.versions[0];
    assert.ok(v1.retired, 'v1 should be retired past grace');
    assert.equal(reg.keys.COSMOS_API_KEY.active_version, 3);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

function daysMsPlus(d) {
  return d * 24 * 60 * 60 * 1000;
}
