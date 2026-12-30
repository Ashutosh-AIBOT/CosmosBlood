import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { computeNextVersion } from '../bump-version.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..');
const BOUNDED = join(ROOT, 'scripts', 'bounded-build.sh');
const WORKTREE = join(ROOT, 'scripts', 'worktree-agent.sh');
const COMMIT_MSG = join(ROOT, '.githooks', 'commit-msg');

test('bounded-build.sh exports expected resource caps', () => {
  const out = execFileSync('bash', [BOUNDED, 'env'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  assert.match(out, /^BLOOD_JOBS=2$/m);
  assert.match(out, /^BLOOD_JOBSERVER_SLOTS=2$/m);
  assert.match(out, /^CARGO_BUILD_JOBS=2$/m);
  assert.match(out, /^RUSTFLAGS=-C link-arg=-fuse-ld=lld$/m);
  assert.match(out, /^NODE_OPTIONS=--max-old-space-size=2560$/m);
  assert.match(out, /^PLAYWRIGHT_WORKERS=1$/m);
});

test('bounded-build.sh exits 10 when MemAvailable is below threshold', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cosmos-mem-'));
  const meminfo = join(dir, 'meminfo');
  writeFileSync(meminfo, 'MemTotal: 7953408 kB\nMemAvailable: 256000 kB\n', 'utf8');
  try {
    const res = spawnSync('bash', [BOUNDED, 'check'], {
      cwd: ROOT,
      encoding: 'utf8',
      env: {
        ...process.env,
        BOUNDED_MEMINFO_PATH: meminfo,
        BOUNDED_DRY_RUN: '1',
      },
    });
    assert.equal(res.status, 10);
    assert.match(res.stderr, /MemAvailable=256000kB/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('bounded-build.sh runs phases strictly sequentially in dry-run', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cosmos-mem-ok-'));
  const meminfo = join(dir, 'meminfo');
  writeFileSync(meminfo, 'MemTotal: 7953408 kB\nMemAvailable: 2048000 kB\n', 'utf8');
  try {
    const res = spawnSync('bash', [BOUNDED, 'all'], {
      cwd: ROOT,
      encoding: 'utf8',
      env: {
        ...process.env,
        BOUNDED_MEMINFO_PATH: meminfo,
        BOUNDED_DRY_RUN: '1',
      },
    });
    assert.equal(res.status, 0);
    const checkIdx = res.stdout.indexOf('blood check');
    const lintIdx = res.stdout.indexOf('blood lint');
    const testIdx = res.stdout.indexOf('blood test');
    if (checkIdx !== -1 && lintIdx !== -1) {
      assert.ok(checkIdx < lintIdx, 'blood check must precede blood lint');
    }
    if (lintIdx !== -1 && testIdx !== -1) {
      assert.ok(lintIdx < testIdx, 'blood lint must precede blood test');
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('worktree-agent.sh validates args and computes branch/path', () => {
  const ok = spawnSync('bash', [WORKTREE, 'feat', '001', 'infra'], {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, WORKTREE_DRY_RUN: '1', DAY_BRANCH: 'day/2026-12-30' },
  });
  assert.equal(ok.status, 0);
  assert.match(ok.stdout, /branch=feat\/001-infra/);
  assert.match(ok.stdout, /base=day\/2026-12-30/);
  assert.match(ok.stdout, /path=\.worktrees\/001-infra/);

  const badType = spawnSync('bash', [WORKTREE, 'wip', '001', 'infra'], { cwd: ROOT });
  assert.notEqual(badType.status, 0);

  const badId = spawnSync('bash', [WORKTREE, 'feat', '12', 'infra'], { cwd: ROOT });
  assert.notEqual(badId.status, 0);

  const badAgent = spawnSync('bash', [WORKTREE, 'feat', '001', 'Bad_Agent'], { cwd: ROOT });
  assert.notEqual(badAgent.status, 0);
});

test('commit-msg hook enforces Conventional Commits and blocks timestamps', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cosmos-msg-'));
  const msgFile = join(dir, 'COMMIT_EDITMSG');
  try {
    writeFileSync(msgFile, 'chore(infra): bootstrap workspace and hooks\n', 'utf8');
    assert.equal(spawnSync('bash', [COMMIT_MSG, msgFile]).status, 0);

    writeFileSync(msgFile, 'bad message without type\n', 'utf8');
    assert.notEqual(spawnSync('bash', [COMMIT_MSG, msgFile]).status, 0);

    writeFileSync(msgFile, 'feat(infra): update config on 2026-12-30\n', 'utf8');
    assert.notEqual(spawnSync('bash', [COMMIT_MSG, msgFile]).status, 0);

    writeFileSync(msgFile, 'feat(infra): deploy at 14:30 UTC\n', 'utf8');
    assert.notEqual(spawnSync('bash', [COMMIT_MSG, msgFile]).status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('bump-version.mjs computes hybrid SemVer+CalVer UTC versions', () => {
  const cur = JSON.parse(readFileSync(join(ROOT, 'VERSION.json'), 'utf8'));
  const now = new Date('2026-12-30T10:25:00Z');
  const nextPatch = computeNextVersion(cur, 'patch', now);
  assert.equal(nextPatch.version, `${cur.major}.${cur.minor}.${cur.patch + 1}+20261230.1025`);
  const nextMinor = computeNextVersion(cur, 'minor', now);
  assert.equal(nextMinor.version, `${cur.major}.${cur.minor + 1}.0+20261230.1025`);
  assert.equal(nextMinor.timezone, 'UTC');
});

test('cosmos-lint-policy.json bans unsafe crypto/tls/jwt modules and sets line caps', () => {
  const policy = JSON.parse(readFileSync(join(ROOT, 'cosmos-lint-policy.json'), 'utf8'));
  for (const mod of ['crypto.Unaudited', 'std.crypto', 'pkg/tls', 'pkg/jwt']) {
    assert.ok(policy.banned_modules.includes(mod), `missing banned module ${mod}`);
  }
  assert.equal(policy.max_source_lines, 300);
  assert.equal(policy.max_test_lines, 400);
  const bloodLint = JSON.parse(readFileSync(join(ROOT, 'blood-lint.json'), 'utf8'));
  assert.ok(Array.isArray(bloodLint.allow));
  for (const key of Object.keys(bloodLint)) {
    assert.ok(
      ['allow', 'affine', 'lexicon', 'cache_keys', 'blood_repo'].includes(key),
      `unsupported blood v0.0.27 blood-lint.json field: ${key}`,
    );
  }
});
