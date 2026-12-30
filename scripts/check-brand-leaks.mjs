#!/usr/bin/env node
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { execFileSync } from 'node:child_process';

const SCAN_ROOTS = ['packages', 'apps', 'frontend', 'desktop', 'deploy', 'scripts'];
const EXCLUDED_DIRS = new Set(['.git', 'node_modules', 'dist', 'target', '.worktrees']);
const SELF_EXCLUDED = new Set([
  'scripts/check-brand-leaks.mjs',
  'scripts/tests/static_guards.test.mjs',
]);
const FORBIDDEN_BRAND_RE = /(agentworks|agentwork|cosmic-browser|cosmicbrowser|xomni|haarness)/i;
const BINARY_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.woff', '.woff2', '.pdf', '.zip']);

function parseArgs(argv) {
  let root = process.cwd();
  let staged = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--root' && argv[i + 1]) {
      root = resolve(argv[++i]);
    } else if (argv[i] === '--staged') {
      staged = true;
    }
  }
  return { root, staged };
}

function isScannable(rel) {
  const norm = rel.replace(/\\/g, '/');
  if (SELF_EXCLUDED.has(norm)) return false;
  const top = norm.split('/')[0];
  if (!SCAN_ROOTS.includes(top)) return false;
  const dot = norm.lastIndexOf('.');
  if (dot !== -1 && BINARY_EXTS.has(norm.slice(dot).toLowerCase())) return false;
  return true;
}

function walk(dir, root, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDED_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, root, out);
    } else if (entry.isFile()) {
      const rel = relative(root, full).replace(/\\/g, '/');
      if (isScannable(rel)) out.push(rel);
    }
  }
}

function collectFiles(root, staged) {
  if (staged) {
    const out = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACM'], {
      cwd: root,
      encoding: 'utf8',
    });
    return out
      .split('\n')
      .map((f) => f.trim().replace(/\\/g, '/'))
      .filter((f) => f && isScannable(f) && existsSync(join(root, f)) && statSync(join(root, f)).isFile());
  }
  const files = [];
  for (const dirName of SCAN_ROOTS) {
    const full = join(root, dirName);
    if (existsSync(full) && statSync(full).isDirectory()) walk(full, root, files);
  }
  return files.sort();
}

function main() {
  const { root, staged } = parseArgs(process.argv.slice(2));
  const files = collectFiles(root, staged);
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
