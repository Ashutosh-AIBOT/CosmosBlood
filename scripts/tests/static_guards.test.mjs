import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPTS_DIR = dirname(dirname(fileURLToPath(import.meta.url)));

function makeTempRoot() {
  return mkdtempSync(join(tmpdir(), 'cosmos-guard-'));
}

function writeRel(root, rel, content) {
  const full = join(root, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf8');
}

function runGuard(scriptName, root, extraArgs = []) {
  return spawnSync(process.execPath, [join(SCRIPTS_DIR, scriptName), '--root', root, ...extraArgs], {
    encoding: 'utf8',
  });
}

function parseDiagnostics(stderr) {
  return stderr
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

test('check-lines: boundary 300/301 src and 400/401 test', () => {
  const root = makeTempRoot();
  try {
    writeRel(root, 'packages/core/ok.blood', 'let x = 1\n'.repeat(300));
    writeRel(root, 'packages/core/foo_tests.blood', 'let x = 1\n'.repeat(400));
    writeRel(root, 'frontend/src/bar.spec.ts', 'export const a = 1;\n'.repeat(400));
    let res = runGuard('check-lines.mjs', root);
    assert.equal(res.status, 0, res.stderr);

    writeRel(root, 'packages/core/too_long.blood', 'let x = 1\n'.repeat(301));
    writeRel(root, 'packages/core/bad_tests.blood', 'let x = 1\n'.repeat(401));
    res = runGuard('check-lines.mjs', root);
    assert.equal(res.status, 1);
    const rules = parseDiagnostics(res.stderr).map((d) => d.rule);
    assert.ok(rules.includes('max-source-lines'));
    assert.ok(rules.includes('max-test-lines'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('check-lines: --staged checks only staged files', () => {
  const root = makeTempRoot();
  try {
    execFileSync('git', ['init', '-q'], { cwd: root });
    writeRel(root, 'packages/core/ok.ts', 'export const x = 1;\n'.repeat(10));
    writeRel(root, 'packages/core/unstaged_long.ts', 'export const x = 1;\n'.repeat(350));
    execFileSync('git', ['add', 'packages/core/ok.ts'], { cwd: root });
    let res = runGuard('check-lines.mjs', root, ['--staged']);
    assert.equal(res.status, 0, res.stderr);

    execFileSync('git', ['add', 'packages/core/unstaged_long.ts'], { cwd: root });
    res = runGuard('check-lines.mjs', root, ['--staged']);
    assert.equal(res.status, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('check-tokens: allows ui/tokens and @layer+:where()', () => {
  const root = makeTempRoot();
  try {
    writeRel(root, 'frontend/src/ui/tokens/theme.css', ':root { --fg: #112233; --bg: rgb(0, 0, 0); }\n');
    writeRel(
      root,
      'frontend/src/components/button.css',
      '@layer components {\n  :where(.btn) {\n    color: var(--fg);\n  }\n}\n',
    );
    writeRel(root, 'frontend/src/components/Button.tsx', 'export const B = () => <button className="btn" />;\n');
    const res = runGuard('check-tokens.mjs', root);
    assert.equal(res.status, 0, res.stderr);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('check-tokens: flags hex, rgb, outside @layer, and missing :where()', () => {
  const root = makeTempRoot();
  try {
    writeRel(root, 'frontend/src/components/bad.css', '.card {\n  color: #abc;\n}\n@layer components {\n  .raw {\n    background: rgb(1, 2, 3);\n  }\n}\n');
    writeRel(root, 'frontend/src/components/Inline.tsx', "export const X = () => <div style={{ color: '#fff' }} />;\n");
    const res = runGuard('check-tokens.mjs', root);
    assert.equal(res.status, 1);
    const rules = parseDiagnostics(res.stderr).map((d) => d.rule);
    assert.ok(rules.includes('raw-color-literal'));
    assert.ok(rules.includes('css-outside-layer'));
    assert.ok(rules.includes('css-missing-where'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('check-brand-leaks: passes clean and catches legacy brands', () => {
  const root = makeTempRoot();
  try {
    writeRel(root, 'packages/core/main.blood', 'pub fn greet() -> String { "Cosmos" }\n');
    writeRel(root, 'scripts/check-brand-leaks.mjs', '// self-excluded\n');
    let res = runGuard('check-brand-leaks.mjs', root);
    assert.equal(res.status, 0, res.stderr);

    const legacyA = ['agent', 'works'].join('');
    const legacyB = ['cosmic', 'browser'].join('-');
    const legacyC = ['ha', 'arness'].join('');
    writeRel(root, 'frontend/src/label.ts', `export const a = "${legacyA}";\nexport const b = "${legacyB}";\nexport const c = "${legacyC}";\n`);
    res = runGuard('check-brand-leaks.mjs', root);
    assert.equal(res.status, 1);
    const diags = parseDiagnostics(res.stderr);
    assert.equal(diags.length, 3);
    assert.ok(diags.every((d) => d.rule === 'legacy-brand-leak'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('check-blood-safety: passes clean manifests, annotated map, tls.awslc, and comments', () => {
  const root = makeTempRoot();
  try {
    writeRel(
      root,
      'cosmos-lint-policy.json',
      JSON.stringify({
        banned_modules: ['crypto.Unaudited', 'std.crypto', 'pkg/tls', 'pkg/jwt'],
        trap_guards: { unseeded_map_on_untrusted_input: 'deny' },
      }),
    );
    writeRel(root, 'packages/core/package.blood', 'Package { name: "core", caps: [.Fs] }\n');
    writeRel(
      root,
      'packages/core/store.blood',
      [
        '// crypto.Unaudited is banned in code',
        'import pkg/tls/awslc',
        '// blood-safety: internal-trusted-key',
        'let table = std.Map.new()',
      ].join('\n'),
    );
    writeRel(root, 'frontend/src/ok.ts', 'export async function f(p: Promise<void>) { return p.catch((e) => { console.error(e); }); }\n');
    const res = runGuard('check-blood-safety.mjs', root);
    assert.equal(res.status, 0, res.stderr);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('check-blood-safety: catches missing nested caps, banned imports, unseeded maps, and empty catches', () => {
  const root = makeTempRoot();
  try {
    writeRel(
      root,
      'cosmos-lint-policy.json',
      JSON.stringify({
        banned_modules: ['crypto.Unaudited', 'std.crypto', 'pkg/tls', 'pkg/jwt', 'legacy.Unsafe'],
        trap_guards: { unseeded_map_on_untrusted_input: 'deny' },
      }),
    );
    writeRel(root, 'packages/repo/package.blood', 'Package { name: "repo", caps: [.Db] }\n');
    writeRel(root, 'packages/repo/sqlite/package.blood', 'Package { name: "sqlite" }\n');
    writeRel(
      root,
      'packages/repo/crypto.blood',
      'import crypto.Unaudited\nimport legacy.Unsafe\nlet m = std.Map.new()\n',
    );
    writeRel(
      root,
      'packages/cosmos.api/handler.blood',
      '// blood-safety: internal-trusted-key\nlet req_map = std.Map.new()\n',
    );
    writeRel(
      root,
      'frontend/src/bad.ts',
      'export const a = (p: Promise<void>) => p.catch(() => {});\nexport const b = () => { try { return 1; } catch {} };\nexport const c = (p: Promise<void>) => p.catch(() => undefined);\n',
    );
    const res = runGuard('check-blood-safety.mjs', root);
    assert.equal(res.status, 1);
    const diags = parseDiagnostics(res.stderr);
    const rules = diags.map((d) => d.rule);
    assert.ok(rules.includes('missing-package-caps'));
    assert.ok(rules.includes('banned-blood-module'));
    assert.ok(rules.includes('unseeded-map-unannotated'));
    assert.ok(rules.includes('unseeded-map-untrusted-path'));
    assert.equal(diags.filter((d) => d.rule === 'empty-catch').length, 3);
    assert.equal(diags.filter((d) => d.rule === 'banned-blood-module').length, 2);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('check-secrets: allows .env.example and blocks synthetic secrets without leaking values', () => {
  const root = makeTempRoot();
  try {
    writeRel(root, '.env.example', 'COSMOS_AUTH_SECRET=\n');
    writeRel(root, 'packages/core/config.blood', '// clean\n');
    let res = runGuard('check-secrets.mjs', root);
    assert.equal(res.status, 0, res.stderr);

    const fakeGh = ['ghp', 'A1b2C3d4E5f6G7h8I9j0K1'].join('_');
    const fakeAnt = ['sk', 'ant', 'x1y2z3w4v5u6t7s8r9q0p1'].join('-');
    const fakeAuth = ['COSMOS_AUTH_SECRET', 'superSecretValue12345'].join('=');
    const fakePem = ['-----BEGIN', 'PRIVATE', 'KEY-----'].join(' ');
    writeRel(root, '.env', 'FOO=bar\n');
    writeRel(root, 'secrets.token', 'abc\n');
    writeRel(root, 'leak.txt', [fakeGh, fakeAnt, fakeAuth, fakePem].join('\n'));

    res = runGuard('check-secrets.mjs', root);
    assert.equal(res.status, 1);
    assert.ok(!res.stderr.includes(fakeGh), 'must not echo secret value');
    assert.ok(!res.stderr.includes(fakeAnt), 'must not echo secret value');
    assert.ok(!res.stderr.includes('superSecretValue12345'), 'must not echo secret value');
    const rules = parseDiagnostics(res.stderr).map((d) => d.rule);
    assert.ok(rules.includes('forbidden-secret-file'));
    assert.ok(rules.includes('github-token'));
    assert.ok(rules.includes('anthropic-key'));
    assert.ok(rules.includes('cosmos-auth-secret'));
    assert.ok(rules.includes('private-key'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
