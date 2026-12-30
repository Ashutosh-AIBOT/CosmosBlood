import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  APPEARANCE_STORAGE_KEY,
  bootAppearance,
  readCachedAppearance,
  type StorageLike,
} from './bootAppearance.ts';
import {
  computeClampedPopoverRect,
  createDoubleToggleGuard,
  getNextOptionIndex,
  resolvePortalMount,
  type MountTargetLike,
} from './portalLogic.ts';
import {
  computeTokenSignature,
  subscribeIframeThemeBridge,
  subscribeXtermTheme,
  syncShimmerPhase,
  type BridgeEnv,
  type HostThemeMessage,
  type XtermThemePalette,
} from './themeBridges.ts';

const DIR = dirname(fileURLToPath(import.meta.url));
const primitivesCss = readFileSync(join(DIR, 'primitives.css'), 'utf8');
const portalTsx = readFileSync(join(DIR, 'Portal.tsx'), 'utf8');
const dialogTsx = readFileSync(join(DIR, 'Dialog.tsx'), 'utf8');
const selectTsx = readFileSync(join(DIR, 'Select.tsx'), 'utf8');

function createMockBridge(initialAttrs: Record<string, string>, initialVars: Record<string, string>) {
  const attrs = new Map(Object.entries(initialAttrs));
  const vars = new Map(Object.entries(initialVars));
  let mutationCb: (() => void) | null = null;
  let rafQueue: Array<() => void> = [];
  let nextRafId = 1;
  let disconnected = false;

  const env: BridgeEnv = {
    root: {
      getAttribute: (name: string) => attrs.get(name) ?? null,
    } as unknown as Element,
    getComputedStyle: () => ({
      getPropertyValue: (name: string) => vars.get(name) ?? '',
    }),
    createObserver: (cb) => {
      mutationCb = cb;
      return {
        observe: () => {},
        disconnect: () => {
          disconnected = true;
        },
      };
    },
    requestAnimationFrame: (cb) => {
      rafQueue.push(cb);
      return nextRafId++;
    },
    cancelAnimationFrame: () => {
      rafQueue = [];
    },
  };

  return {
    env,
    setVar(name: string, value: string) {
      vars.set(name, value);
    },
    setAttr(name: string, value: string) {
      attrs.set(name, value);
    },
    mutate() {
      mutationCb?.();
    },
    flushRaf() {
      const pending = rafQueue;
      rafQueue = [];
      for (const fn of pending) fn();
    },
    isDisconnected: () => disconnected,
  };
}

test('resolvePortalMount mounts inside enclosing dialog and falls back to body', () => {
  const body: MountTargetLike = { closest: () => null };
  const dialog: MountTargetLike = { closest: (sel) => (sel.includes('dialog') ? dialog : null) };
  const triggerInsideDialog: MountTargetLike = {
    closest: (sel) => (sel.includes('dialog') ? dialog : null),
  };
  assert.equal(resolvePortalMount(triggerInsideDialog, body), dialog);
  assert.equal(resolvePortalMount(body, body), body);
  assert.equal(resolvePortalMount(null, body), body);
});

test('computeClampedPopoverRect clamps right-edge 1280x720 overflow and flips vertically', () => {
  const rightEdge = computeClampedPopoverRect(
    { top: 100, left: 1240, right: 1272, bottom: 132, width: 32, height: 32 },
    { width: 200, height: 140 },
    { width: 1280, height: 720, nativeInlineEndPx: 24 },
  );
  assert.equal(rightEdge.placement, 'bottom');
  assert.ok(rightEdge.left + 200 <= 1280 - 24 - 8, `left overflow: ${rightEdge.left}`);

  const bottomEdge = computeClampedPopoverRect(
    { top: 650, left: 100, right: 240, bottom: 682, width: 140, height: 32 },
    { width: 180, height: 160 },
    { width: 1280, height: 720, nativeInlineEndPx: 0 },
  );
  assert.equal(bottomEdge.placement, 'top');
  assert.ok(bottomEdge.top >= 8 && bottomEdge.top < 650);
});

test('double-toggle guard prevents pointerdown + click bounce while allowing keyboard click', () => {
  const guard = createDoubleToggleGuard();
  guard.onPointerDown();
  assert.equal(guard.shouldToggleOnClick(), false);
  assert.equal(guard.shouldToggleOnClick(), true);

  assert.equal(getNextOptionIndex([{ disabled: false }, { disabled: true }, { disabled: false }], 0, 1), 2);
  assert.equal(getNextOptionIndex([{ disabled: true }, { disabled: true }], 0, 1), -1);
});

test('iframe bridge ignores layout var noise and posts on semantic token change', () => {
  const mock = createMockBridge(
    { 'data-theme': 'dark', 'data-palette': 'cosmos-clay', 'data-contrast': 'standard' },
    { '--page': 'var(--p-clay-d-page)', '--text': 'var(--p-clay-d-text)', '--native-inline-end': '0px' },
  );
  const posted: Array<{ msg: HostThemeMessage; origin: string }> = [];
  const iframeRef = {
    current: {
      contentWindow: {
        postMessage(msg: HostThemeMessage, origin: string) {
          posted.push({ msg, origin });
        },
      },
    },
  };

  const stop = subscribeIframeThemeBridge(iframeRef, 'https://sandbox.local', mock.env);
  assert.equal(posted.length, 1);
  assert.equal(posted[0].msg.type, 'cosmos:host-theme-changed');
  assert.equal(posted[0].origin, 'https://sandbox.local');

  const sigBefore = computeTokenSignature(mock.env.getComputedStyle(mock.env.root));
  mock.setVar('--native-inline-end', '240px');
  mock.mutate();
  mock.flushRaf();
  assert.equal(computeTokenSignature(mock.env.getComputedStyle(mock.env.root)), sigBefore);
  assert.equal(posted.length, 1, 'layout var must not trigger postMessage');

  mock.setAttr('data-theme', 'light');
  mock.setVar('--page', 'var(--p-clay-l-page)');
  mock.mutate();
  mock.mutate();
  mock.flushRaf();
  assert.equal(posted.length, 2, 'semantic change must coalesce via rAF and post once');
  assert.equal(posted[1].msg.theme, 'light');

  stop();
  assert.equal(mock.isDisconnected(), true);
});

test('subscribeXtermTheme and syncShimmerPhase behave cleanly', () => {
  const mock = createMockBridge(
    { 'data-theme': 'dark', 'data-palette': 'cosmos-clay' },
    { '--page': 'p1', '--text': 't1', '--primary': 'pr1', '--selected': 's1' },
  );
  const themes: XtermThemePalette[] = [];
  const stop = subscribeXtermTheme((t) => themes.push(t), mock.env);
  assert.equal(themes.length, 1);
  assert.equal(themes[0].background, 'p1');

  mock.setVar('--page', 'p2');
  mock.mutate();
  mock.flushRaf();
  assert.equal(themes.length, 2);
  assert.equal(themes[1].background, 'p2');
  stop();

  const anim = { startTime: 123 as number | null };
  syncShimmerPhase({ getAnimations: () => [anim] }, true);
  assert.equal(anim.startTime, 123);
  syncShimmerPhase({ getAnimations: () => [anim] }, false);
  assert.equal(anim.startTime, 0);
});

test('bootAppearance applies fetched theme or falls back to cached storage within timeout', async () => {
  const mem = new Map<string, string>();
  const storage: StorageLike = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => void mem.set(k, v),
  };
  mem.set(
    APPEARANCE_STORAGE_KEY,
    JSON.stringify({
      palette: 'forest-moss',
      theme: 'light',
      contrast: 'high',
      density: 'compact',
      radius: 'sharp',
    }),
  );

  const attrs = new Map<string, string>();
  const mockRoot = {
    setAttribute: (k: string, v: string) => void attrs.set(k, v),
    style: { colorScheme: '', setProperty: () => {} },
  } as unknown as HTMLElement;

  const slow = await bootAppearance({
    root: mockRoot,
    storage,
    timeoutMs: 20,
    fetchAppearance: () => new Promise(() => {}),
  });
  assert.equal(slow.palette, 'forest-moss');
  assert.equal(attrs.get('data-theme'), 'light');
  assert.equal(attrs.get('data-contrast'), 'high');

  assert.equal(readCachedAppearance(storage).palette, 'forest-moss');
});

test('primitives.css and tsx components enforce @layer, :where(), zero raw colors, and no foreign stamps', () => {
  assert.match(primitivesCss, /@layer components/);
  assert.match(primitivesCss, /:where\(/);
  assert.match(primitivesCss, /:root:not\(\[data-theme\]\)\s+body/);
  assert.match(primitivesCss, /::backdrop/);
  assert.match(primitivesCss, /prefers-reduced-motion:\s*reduce/);

  const rawColorRe = /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b|\b(?:rgba?|hsla?)\s*\(/;
  for (const [name, content] of [
    ['primitives.css', primitivesCss],
    ['Portal.tsx', portalTsx],
    ['Dialog.tsx', dialogTsx],
    ['Select.tsx', selectTsx],
  ] as const) {
    assert.equal(rawColorRe.test(content), false, `raw color found in ${name}`);
  }
  assert.equal(portalTsx.includes('setAttribute('), false, 'Portal must not stamp foreign attrs');
  assert.match(portalTsx, /createPortal/);
  assert.match(dialogTsx, /showModal/);
  assert.match(selectTsx, /createDoubleToggleGuard/);
});
