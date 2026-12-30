import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  PALETTE_IDS,
  SEMANTIC_TOKEN_KEYS,
  applyAppearanceToDocument,
  resolvePaletteTokens,
  resolveSystemTheme,
} from './palettes.ts';

const DIR = dirname(fileURLToPath(import.meta.url));
const primitivesCss = readFileSync(join(DIR, 'primitives.css'), 'utf8');
const tokensCss = readFileSync(join(DIR, 'tokens.css'), 'utf8');
const baseCss = readFileSync(join(DIR, 'base.css'), 'utf8');
const palettesTs = readFileSync(join(DIR, 'palettes.ts'), 'utf8');

function parsePrimitives(css: string): Map<string, string> {
  const map = new Map<string, string>();
  const re = /(--p-[a-z0-9-]+)\s*:\s*([^;]+);/g;
  for (let m = re.exec(css); m !== null; m = re.exec(css)) {
    map.set(m[1], m[2].trim());
  }
  return map;
}

const PRIMITIVES = parsePrimitives(primitivesCss);

function resolveVarToHex(value: string): string {
  const match = /^var\((--p-[a-z0-9-]+)\)$/.exec(value.trim());
  if (!match) return value.trim();
  const hex = PRIMITIVES.get(match[1]);
  assert.ok(hex, `Missing primitive ${match[1]} in primitives.css`);
  return hex;
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastRatio(aHex: string, bHex: string): number {
  const l1 = relativeLuminance(aHex);
  const l2 = relativeLuminance(bHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test('all 6 palettes x light/dark x standard/high emit all 22 semantic tokens and pass WCAG', () => {
  for (const palette of PALETTE_IDS) {
    for (const theme of ['light', 'dark'] as const) {
      for (const contrast of ['standard', 'high'] as const) {
        const vars = resolvePaletteTokens({
          palette,
          theme,
          contrast,
          density: 'comfortable',
          radius: 'default',
        });

        for (const key of SEMANTIC_TOKEN_KEYS) {
          assert.ok(vars[key], `Missing ${key} for ${palette}/${theme}/${contrast}`);
          const resolved = resolveVarToHex(vars[key]);
          assert.match(resolved, /^#[0-9a-fA-F]{6}$/, `${key} did not resolve to hex: ${resolved}`);
        }

        const page = resolveVarToHex(vars['--page']);
        const surface = resolveVarToHex(vars['--surface']);
        const text = resolveVarToHex(vars['--text']);
        const muted = resolveVarToHex(vars['--muted']);
        const primary = resolveVarToHex(vars['--primary']);

        const textMin = contrast === 'high' ? 7.0 : 4.5;
        assert.ok(contrastRatio(text, page) >= textMin, `${palette}/${theme}/${contrast} text/page`);
        assert.ok(contrastRatio(text, surface) >= textMin, `${palette}/${theme}/${contrast} text/surface`);
        assert.ok(contrastRatio(muted, page) >= 4.5, `${palette}/${theme}/${contrast} muted/page`);
        assert.ok(contrastRatio(primary, page) >= 3.0, `${palette}/${theme}/${contrast} primary/page`);
      }
    }
  }
});

test('density, radius, customOverrides, and system theme helper work', () => {
  const compact = resolvePaletteTokens({
    palette: 'cosmos-clay',
    theme: 'dark',
    contrast: 'standard',
    density: 'compact',
    radius: 'sharp',
    customOverrides: { '--primary': 'var(--p-blue-d-primary)' },
  });
  assert.equal(compact['--titlebar'], '34px');
  assert.equal(compact['--w-sidebar'], '220px');
  assert.equal(compact['--r-md'], '4px');
  assert.equal(compact['--primary'], 'var(--p-blue-d-primary)');
  assert.equal(resolveSystemTheme(true), 'dark');
  assert.equal(resolveSystemTheme(false), 'light');
});

test('applyAppearanceToDocument sets data attributes, colorScheme, and CSS vars', () => {
  const attrs = new Map<string, string>();
  const props = new Map<string, string>();
  const mockRoot = {
    setAttribute(k: string, v: string) {
      attrs.set(k, v);
    },
    style: {
      colorScheme: '',
      setProperty(k: string, v: string) {
        props.set(k, v);
      },
    },
  } as unknown as HTMLElement;

  applyAppearanceToDocument(mockRoot, {
    palette: 'obsidian-blue',
    theme: 'dark',
    contrast: 'high',
    density: 'roomy',
    radius: 'rounded',
  });

  assert.equal(attrs.get('data-palette'), 'obsidian-blue');
  assert.equal(attrs.get('data-theme'), 'dark');
  assert.equal(attrs.get('data-contrast'), 'high');
  assert.equal(attrs.get('data-density'), 'roomy');
  assert.equal(attrs.get('data-radius'), 'rounded');
  assert.equal(mockRoot.style.colorScheme, 'dark');
  assert.equal(props.get('--page'), 'var(--p-black)');
  assert.equal(props.get('--r-xl'), '22px');
});

test('CSS layer order, :where() guards, no-ligature mono, RTL guard, and raw color containment', () => {
  assert.match(tokensCss, /@layer\s+reset,\s*tokens,\s*base,\s*components,\s*utilities;/);
  assert.match(tokensCss, /color-mix\(in srgb,/);
  for (const key of SEMANTIC_TOKEN_KEYS) {
    assert.ok(tokensCss.includes(`${key}:`), `tokens.css missing ${key}`);
  }
  assert.match(baseCss, /@layer reset/);
  assert.match(baseCss, /@layer base/);
  assert.match(baseCss, /:where\(/);
  assert.match(baseCss, /font-variant-ligatures:\s*none;/);
  assert.match(baseCss, /font-feature-settings:\s*"calt"\s*0;/);
  assert.match(baseCss, /:lang\(ar\).*letter-spacing:\s*0\s*!important;/s);
  assert.match(baseCss, /:focus-visible/);
  assert.match(baseCss, /prefers-reduced-motion:\s*reduce/);

  const rawColorRe = /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b|\b(?:rgba?|hsla?)\s*\(/;
  assert.equal(rawColorRe.test(tokensCss), false, 'raw color found in tokens.css');
  assert.equal(rawColorRe.test(baseCss), false, 'raw color found in base.css');
  assert.equal(rawColorRe.test(palettesTs), false, 'raw color found in palettes.ts');
});
