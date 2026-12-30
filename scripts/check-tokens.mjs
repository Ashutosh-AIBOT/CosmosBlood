#!/usr/bin/env node
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, resolve, relative, extname } from 'node:path';
import { execFileSync } from 'node:child_process';

const EXCLUDED_DIRS = new Set(['.git', 'node_modules', 'dist', 'target', '.worktrees']);
const CHECKED_EXTS = new Set(['.css', '.ts', '.tsx', '.js', '.jsx']);
const COLOR_RE = /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b|\b(?:rgba?|hsla?)\s*\(/g;

function parseArgs(argv) {
  let root = process.cwd(), staged = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--root' && argv[i + 1]) root = resolve(argv[++i]);
    else if (argv[i] === '--staged') staged = true;
  }
  return { root, staged };
}

function isTargetFile(rel) {
  const norm = rel.replace(/\\/g, '/');
  return norm.startsWith('frontend/src/') && !norm.startsWith('frontend/src/ui/tokens/') && CHECKED_EXTS.has(extname(norm));
}

function walk(dir, root, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDED_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, root, out);
    else if (entry.isFile()) {
      const rel = relative(root, full).replace(/\\/g, '/');
      if (isTargetFile(rel)) out.push(rel);
    }
  }
}

function collectFiles(root, staged) {
  if (staged) {
    return execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACM'], { cwd: root, encoding: 'utf8' })
      .split('\n').map((f) => f.trim().replace(/\\/g, '/'))
      .filter((f) => f && isTargetFile(f) && existsSync(join(root, f)) && statSync(join(root, f)).isFile());
  }
  const base = join(root, 'frontend', 'src');
  if (!existsSync(base)) return [];
  const files = [];
  walk(base, root, files);
  return files.sort();
}

function checkColorLiterals(rel, content, violations) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    COLOR_RE.lastIndex = 0;
    const m = COLOR_RE.exec(lines[i]);
    if (m) violations.push({ file: rel, line: i + 1, rule: 'raw-color-literal', message: `Raw color literal '${m[0]}' outside frontend/src/ui/tokens/.` });
  }
}

function checkCssLayersAndWhere(rel, content, violations) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  let depth = 0, layerDepth = null, keyframesDepth = null, inComment = false, pending = '', pendingLine = 1;
  for (let i = 0; i < lines.length; i += 1) {
    let line = lines[i];
    if (inComment) {
      const end = line.indexOf('*/');
      if (end === -1) continue;
      line = line.slice(end + 2);
      inComment = false;
    }
    line = line.replace(/\/\*.*?\*\//g, '');
    const start = line.indexOf('/*');
    if (start !== -1) { line = line.slice(0, start); inComment = true; }
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (trimmed.includes('{')) {
      const before = trimmed.slice(0, trimmed.indexOf('{')).trim();
      const sel = pending ? `${pending} ${before}`.trim() : before;
      const lineNo = pending ? pendingLine : i + 1;
      pending = '';
      if (/^@layer\b/i.test(sel)) { if (layerDepth === null) layerDepth = depth; }
      else if (/^@keyframes\b/i.test(sel)) { if (keyframesDepth === null) keyframesDepth = depth; }
      else if (!sel.startsWith('@') && sel.length > 0) {
        if (layerDepth === null) violations.push({ file: rel, line: lineNo, rule: 'css-outside-layer', message: `CSS selector '${sel}' must be declared inside @layer.` });
        else if (keyframesDepth === null && !sel.includes(':where(')) violations.push({ file: rel, line: lineNo, rule: 'css-missing-where', message: `CSS rule '${sel}' must wrap selectors in :where().` });
      }
    } else if (!trimmed.endsWith(';') && !trimmed.startsWith('}') && !trimmed.startsWith('@') && (depth === 0 || layerDepth !== null)) {
      if (!pending) pendingLine = i + 1;
      pending = pending ? `${pending} ${trimmed}` : trimmed;
    }

    depth = Math.max(0, depth + (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length);
    if (layerDepth !== null && depth <= layerDepth) layerDepth = null;
    if (keyframesDepth !== null && depth <= keyframesDepth) keyframesDepth = null;
    if (line.includes('}')) pending = '';
  }
}

function main() {
  const { root, staged } = parseArgs(process.argv.slice(2));
  const files = collectFiles(root, staged);
  const violations = [];

  for (const rel of files) {
    const content = readFileSync(join(root, rel), 'utf8');
    checkColorLiterals(rel, content, violations);
    if (extname(rel) === '.css') {
      checkCssLayersAndWhere(rel, content, violations);
    }
  }

  if (violations.length > 0) {
    for (const v of violations) console.error(JSON.stringify(v));
    process.exit(1);
  }
}

main();
