#!/usr/bin/env node
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { execFileSync } from 'node:child_process';

const DEFAULT_SCAN_ROOTS = ['packages', 'apps', 'frontend', 'desktop', 'deploy', 'scripts', 'tests', 'docs'];
const EXCLUDED_DIRS = new Set(['.git', 'node_modules', 'dist', 'target', '.worktrees']);
const SELF_EXCLUDED = new Set([
  'scripts/check-brand-leaks.mjs',
  'scripts/tests/static_guards.test.mjs',
]);
// Machine-local orchestration glue that references sibling-project runtime paths
// (watchdog state dir, provider-connection pool) by design; not product code.
// Brand surface is enforced for packages/apps/frontend/desktop/deploy/tests/docs.
const OPS_EXCLUDED = new Set([
  'scripts/cosmos-ticket-runner.sh',
  'scripts/cosmos-watchdog.sh',
]);
const FORBIDDEN_BRAND_RE = /(agentworks|agentwork|cosmic-browser|cosmicbrowser|xomni|haarness)/i;
const BINARY_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.woff', '.woff2', '.pdf', '.zip']);

function parseArgs(argv) {
  let root = process.cwd();
  let staged = false;
  const dirs = [];
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--root' && argv[i + 1]) {
      root = resolve(argv[++i]);
    } else if (argv[i] === '--staged') {
      staged = true;
    } else if (!argv[i].startsWith('-')) {
      dirs.push(argv[i].replace(/\\/g, '/').replace(/\/+$/, ''));
    }
  }
  return { root, staged, scanRoots: dirs.length > 0 ? dirs : DEFAULT_SCAN_ROOTS };
}

function isScannable(rel, scanRoots) {
  const norm = rel.replace(/\\/g, '/');
  if (SELF_EXCLUDED.has(norm)) return false;
  if (OPS_EXCLUDED.has(norm)) return false;
  if (!scanRoots.some((d) => norm === d || norm.startsWith(`${d}/`))) return false;
  const dot = norm.lastIndexOf('.');
  if (dot !== -1 && BINARY_EXTS.has(norm.slice(dot).toLowerCase())) return false;
  return true;
}

function walk(dir, root, scanRoots, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDED_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, root, scanRoots, out);
    } else if (entry.isFile()) {
      const rel = relative(root, full).replace(/\\/g, '/');
      if (isScannable(rel, scanRoots)) out.push(rel);
    }
  }
}

function collectFiles(root, staged, scanRoots) {
  if (staged) {
    const out = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACM'], {
      cwd: root,
      encoding: 'utf8',
    });
    return out
      .split('\n')
      .map((f) => f.trim().replace(/\\/g, '/'))
      .filter((f) => f && isScannable(f, scanRoots) && existsSync(join(root, f)) && statSync(join(root, f)).isFile());
  }
  const files = [];
  for (const dirName of scanRoots) {
    const full = join(root, dirName);
    if (existsSync(full) && statSync(full).isDirectory()) walk(full, root, scanRoots, files);
  }
  return files.sort();
}

function main() {
  const { root, staged, scanRoots } = parseArgs(process.argv.slice(2));
  const files = collectFiles(root, staged, scanRoots);
  const violations = [];

  for (const rel of files) {
    const content = readFileSync(join(root, rel), 'utf8');
    if (content.includes('\0')) continue;
    const lines = content.replace(/\r\n/g, '\n').split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      const match = FORBIDDEN_BRAND_RE.exec(lines[i]);
      if (match) {
        violations.push({
          file: rel,
          line: i + 1,
          rule: 'legacy-brand-leak',
          message: `Forbidden legacy brand identifier '${match[1]}' detected.`,
        });
      }
    }
  }

  if (violations.length > 0) {
    for (const v of violations) console.error(JSON.stringify(v));
    process.exit(1);
  }
}

main();
