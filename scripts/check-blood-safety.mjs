#!/usr/bin/env node
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, resolve, relative, extname } from 'node:path';
import { execFileSync } from 'node:child_process';

const EXCLUDED_DIRS = new Set(['.git', 'node_modules', 'dist', 'target', '.worktrees']);
const FRONTEND_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs']);
const DEFAULT_BANNED = ['crypto.Unaudited', 'std.crypto', 'pkg/tls', 'pkg/jwt'];
const UNSEEDED_MAP_RE = /\bstd\.(Map|Set|OrderedMap)\b/;
const ALLOW_ANNOTATION = 'blood-safety: internal-trusted-key';
const REQUEST_PATH_RE = /(?:^|\/)(?:cosmos\.)?(api|security|mcp|browser)(?:\/|\.|$)/i;
const EMPTY_CATCH_RE = /\.catch\s*\(\s*(?:\([^)]*\)|[A-Za-z_$][\w$]*)?\s*=>\s*(?:\{\s*\}|undefined)\s*\)|\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/;

function parseArgs(argv) {
  let root = process.cwd(), staged = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--root' && argv[i + 1]) root = resolve(argv[++i]);
    else if (argv[i] === '--staged') staged = true;
  }
  return { root, staged };
}

function loadPolicy(root) {
  const policyPath = join(root, 'cosmos-lint-policy.json');
  const fallback = { bannedModules: DEFAULT_BANNED, checkUnseededMaps: true };
  if (!existsSync(policyPath)) return fallback;
  try {
    const policy = JSON.parse(readFileSync(policyPath, 'utf8'));
    const bannedModules = Array.isArray(policy.banned_modules) ? policy.banned_modules : DEFAULT_BANNED;
    const trapMode = policy.trap_guards?.unseeded_map_on_untrusted_input;
    return { bannedModules, checkUnseededMaps: trapMode !== 'allow' };
  } catch {
    return fallback;
  }
}

function stripLineComment(line) {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '\\' && (inSingle || inDouble)) {
      i += 1;
      continue;
    }
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === '/' && line[i + 1] === '/' && !inSingle && !inDouble) {
      return line.slice(0, i);
    }
  }
  return line;
}

function walk(dir, root, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDED_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, root, out);
    } else if (entry.isFile()) {
      out.push(relative(root, full).replace(/\\/g, '/'));
    }
  }
}

function collectFiles(root, staged) {
  if (staged) {
    return execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACM'], { cwd: root, encoding: 'utf8' })
      .split('\n').map((f) => f.trim().replace(/\\/g, '/'))
      .filter((f) => f && existsSync(join(root, f)) && statSync(join(root, f)).isFile());
  }
  const files = [];
  for (const sub of ['packages', 'apps', 'frontend/src']) {
    const full = join(root, sub);
    if (existsSync(full) && statSync(full).isDirectory()) walk(full, root, files);
  }
  return files.sort();
}

function checkPackageManifest(rel, content, violations) {
  const code = content.replace(/\r\n/g, '\n').split('\n').map(stripLineComment).join('\n');
  if (!/\bcaps\s*:\s*\[/.test(code)) {
    violations.push({ file: rel, line: 1, rule: 'missing-package-caps', message: 'package.blood must declare explicit caps: [...].' });
  }
}

function checkBloodSource(rel, content, policy, violations) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const isRequestPath = REQUEST_PATH_RE.test(rel);
  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i], code = stripLineComment(raw);
    for (const mod of policy.bannedModules) {
      if (!code.includes(mod) || (mod === 'pkg/tls' && /tls[./]awslc\b/.test(code))) continue;
      violations.push({ file: rel, line: i + 1, rule: 'banned-blood-module', message: `Forbidden module '${mod}' per cosmos-lint-policy.json.` });
    }
    if (!policy.checkUnseededMaps) continue;
    const m = UNSEEDED_MAP_RE.exec(code);
    if (!m) continue;
    const annotated = raw.includes(ALLOW_ANNOTATION) || (i > 0 && lines[i - 1].includes(ALLOW_ANNOTATION));
    if (isRequestPath) {
      violations.push({ file: rel, line: i + 1, rule: 'unseeded-map-untrusted-path', message: `Unseeded std.${m[1]} is forbidden in untrusted request path '${rel}'.` });
    } else if (!annotated) {
      violations.push({ file: rel, line: i + 1, rule: 'unseeded-map-unannotated', message: `Unseeded std.${m[1]} requires '// ${ALLOW_ANNOTATION}'.` });
    }
  }
}

function checkFrontendCatches(rel, content, violations) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    if (EMPTY_CATCH_RE.test(stripLineComment(lines[i]))) {
      violations.push({ file: rel, line: i + 1, rule: 'empty-catch', message: 'Empty catch handler swallows errors silently.' });
    }
  }
}

function main() {
  const { root, staged } = parseArgs(process.argv.slice(2));
  const policy = loadPolicy(root);
  const files = collectFiles(root, staged);
  const violations = [];

  for (const rel of files) {
    const isBloodArea = rel.startsWith('packages/') || rel.startsWith('apps/');
    if (isBloodArea && rel.endsWith('/package.blood')) {
      checkPackageManifest(rel, readFileSync(join(root, rel), 'utf8'), violations);
    } else if (isBloodArea && extname(rel) === '.blood') {
      checkBloodSource(rel, readFileSync(join(root, rel), 'utf8'), policy, violations);
    } else if (rel.startsWith('frontend/src/') && FRONTEND_EXTS.has(extname(rel))) {
      checkFrontendCatches(rel, readFileSync(join(root, rel), 'utf8'), violations);
    }
  }

  if (violations.length > 0) {
    for (const v of violations) console.error(JSON.stringify(v));
    process.exit(1);
  }
}

main();
