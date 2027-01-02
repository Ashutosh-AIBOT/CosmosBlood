#!/usr/bin/env node
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, resolve, relative, extname } from 'node:path';
import { execFileSync } from 'node:child_process';

const EXCLUDED_DIRS = new Set(['.git', 'node_modules', 'dist', 'target', '.worktrees']);
const SOURCE_EXTS = new Set(['.blood', '.ts', '.tsx', '.rs', '.css', '.mjs']);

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

function loadLimits(root) {
  const policyPath = join(root, 'cosmos-lint-policy.json');
  const defaults = { maxSource: 300, maxTest: 400 };
  if (!existsSync(policyPath)) return defaults;
  try {
    const policy = JSON.parse(readFileSync(policyPath, 'utf8'));
    return {
      maxSource: Number.isInteger(policy.max_source_lines) ? policy.max_source_lines : defaults.maxSource,
      maxTest: Number.isInteger(policy.max_test_lines) ? policy.max_test_lines : defaults.maxTest,
    };
  } catch {
    return defaults;
  }
}

function isTestFile(relPath) {
  const norm = relPath.replace(/\\/g, '/');
  return (
    /_tests\.blood$/.test(norm) ||
    /\.test\.(ts|tsx|mjs)$/.test(norm) ||
    /\.spec\.(ts|tsx|mjs)$/.test(norm)
  );
}

// Vendored third-party trees keep their upstream shape (splitting them would
// make upstream syncs impossible); the line ratchet governs in-house code.
// See packages/shell/NOTICE.md and staging/*/NOTICE.md for provenance.
const VENDORED_PREFIXES = ['packages/shell/', 'packages/cdp/', 'staging/'];

function isCheckedFile(relPath) {
  const norm = relPath.replace(/\\/g, '/');
  if (VENDORED_PREFIXES.some((p) => norm.startsWith(p))) return false;
  const ext = extname(relPath);
  return SOURCE_EXTS.has(ext) || isTestFile(relPath);
}

function countPhysicalLines(content) {
  if (content.length === 0) return 0;
  const normalized = content.replace(/\r\n/g, '\n');
  const parts = normalized.split('\n');
  return normalized.endsWith('\n') ? parts.length - 1 : parts.length;
}

function walkFiles(dir, root, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDED_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, root, out);
    } else if (entry.isFile()) {
      const rel = relative(root, full).replace(/\\/g, '/');
      if (isCheckedFile(rel)) out.push(rel);
    }
  }
}

function collectFiles(root, staged) {
  if (staged) {
    const output = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACM'], {
      cwd: root,
      encoding: 'utf8',
    });
    return output
      .split('\n')
      .map((f) => f.trim().replace(/\\/g, '/'))
      .filter((f) => f && isCheckedFile(f) && existsSync(join(root, f)) && statSync(join(root, f)).isFile());
  }
  const files = [];
  walkFiles(root, root, files);
  return files.sort();
}

function main() {
  const { root, staged } = parseArgs(process.argv.slice(2));
  const { maxSource, maxTest } = loadLimits(root);
  const files = collectFiles(root, staged);
  const violations = [];

  for (const rel of files) {
    const content = readFileSync(join(root, rel), 'utf8');
    const lines = countPhysicalLines(content);
    const isTest = isTestFile(rel);
    const limit = isTest ? maxTest : maxSource;
    if (lines > limit) {
      violations.push({
        file: rel,
        line: limit + 1,
        rule: isTest ? 'max-test-lines' : 'max-source-lines',
        message: `${isTest ? 'Test' : 'Source'} file has ${lines} lines (max ${limit}).`,
      });
    }
  }

  if (violations.length > 0) {
    for (const v of violations) console.error(JSON.stringify(v));
    process.exit(1);
  }
}

main();
