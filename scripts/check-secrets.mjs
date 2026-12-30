#!/usr/bin/env node
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, resolve, relative, basename } from 'node:path';
import { execFileSync } from 'node:child_process';

const EXCLUDED_DIRS = new Set(['.git', 'node_modules', 'dist', 'target', '.worktrees']);
const BINARY_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.woff', '.woff2', '.pdf', '.zip']);

const SECRET_RULES = [
  { rule: 'github-token', re: /ghp_[A-Za-z0-9]{20,}/ },
  { rule: 'github-pat', re: /github_pat_[A-Za-z0-9_]{20,}/ },
  { rule: 'anthropic-key', re: /sk-ant-[A-Za-z0-9_-]{20,}/ },
  { rule: 'api-secret-key', re: /sk-[A-Za-z0-9]{20,}/ },
  { rule: 'slack-token', re: /xoxb-[A-Za-z0-9-]{20,}/ },
  { rule: 'google-api-key', re: /AIza[0-9A-Za-z_-]{20,}/ },
  { rule: 'aws-access-key', re: /AKIA[0-9A-Z]{16}/ },
  { rule: 'private-key', re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
  {
    rule: 'cosmos-auth-secret',
    re: /COSMOS_AUTH_SECRET\s*=\s*(?![<"'\s$]|""|'')[A-Za-z0-9_./+=:-]{4,}|COSMOS_AUTH_SECRET\s*=\s*["'](?![<$])[A-Za-z0-9_./+=:-]{4,}["']/,
  },
];

const HIGH_ENTROPY_ASSIGN_RE = /(?:api_?key|secret|token|password)\s*[:=]\s*["']([A-Za-z0-9+/=_-]{32,})["']/i;

function parseArgs(argv) {
  let root = process.cwd(), staged = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--root' && argv[i + 1]) root = resolve(argv[++i]);
    else if (argv[i] === '--staged') staged = true;
  }
  return { root, staged };
}

function isForbiddenSecretFile(rel) {
  const name = basename(rel);
  return name === '.env' || (name.startsWith('.env.') && name !== '.env.example' && name !== '.env.template') || name.endsWith('.token');
}

function shannonEntropy(str) {
  const freq = new Map();
  for (const ch of str) freq.set(ch, (freq.get(ch) || 0) + 1);
  let h = 0;
  for (const count of freq.values()) {
    const p = count / str.length;
    h -= p * Math.log2(p);
  }
  return h;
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
  walk(root, root, files);
  return files.sort();
}

function main() {
  const { root, staged } = parseArgs(process.argv.slice(2));
  const violations = [];
  for (const rel of collectFiles(root, staged)) {
    if (isForbiddenSecretFile(rel)) {
      violations.push({ file: rel, line: 1, rule: 'forbidden-secret-file', message: 'Secret or environment file must not be tracked.' });
      continue;
    }
    const dot = rel.lastIndexOf('.');
    if (dot !== -1 && BINARY_EXTS.has(rel.slice(dot).toLowerCase())) continue;
    const content = readFileSync(join(root, rel), 'utf8');
    if (content.includes('\0')) continue;
    const lines = content.replace(/\r\n/g, '\n').split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      const hit = SECRET_RULES.find(({ re }) => re.test(lines[i]));
      if (hit) {
        violations.push({ file: rel, line: i + 1, rule: hit.rule, message: `Potential secret detected (${hit.rule}). Value redacted.` });
        continue;
      }
      const hi = HIGH_ENTROPY_ASSIGN_RE.exec(lines[i]);
      if (hi && shannonEntropy(hi[1]) >= 3.5) {
        violations.push({ file: rel, line: i + 1, rule: 'high-entropy-secret', message: 'Potential high-entropy secret detected. Value redacted.' });
      }
    }
  }
  if (violations.length > 0) {
    for (const v of violations) console.error(JSON.stringify(v));
    process.exit(1);
  }
}

main();
