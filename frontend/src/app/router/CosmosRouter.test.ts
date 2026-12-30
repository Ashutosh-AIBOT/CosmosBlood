import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { SETTINGS_SECTION_IDS } from '../../shared/contracts/api.ts';
import {
  createMemoryHistoryController,
  detectRuntimeHost,
  formatCosmosRoute,
  parseCosmosRoute,
  parseShortcutMessage,
  safeRelativeAppPath,
} from './routeCodec.ts';

const DIR = dirname(fileURLToPath(import.meta.url));
const routerTsx = readFileSync(join(DIR, 'CosmosRouter.tsx'), 'utf8');
const codecTs = readFileSync(join(DIR, 'routeCodec.ts'), 'utf8');

test('detectRuntimeHost selects desktop for tauri, file, desktop flag, and ipc origins', () => {
  assert.equal(detectRuntimeHost({ protocol: 'tauri:', hostname: 'localhost' }), 'desktop');
  assert.equal(detectRuntimeHost({ protocol: 'http:', hostname: 'tauri.localhost' }), 'desktop');
  assert.equal(detectRuntimeHost({ protocol: 'file:', hostname: '' }), 'desktop');
  assert.equal(
    detectRuntimeHost({ protocol: 'http:', hostname: '127.0.0.1', isDesktopFlag: true }),
    'desktop',
  );
  assert.equal(
    detectRuntimeHost({ protocol: 'http:', hostname: '127.0.0.1', hasTauriIpc: true }),
    'desktop',
  );
  assert.equal(
    detectRuntimeHost({ protocol: 'http:', hostname: '127.0.0.1', userAgent: 'Cosmos Tauri/2' }),
    'desktop',
  );
  assert.equal(
    detectRuntimeHost({ protocol: 'https:', hostname: 'cosmos.example', userAgent: 'Mozilla/5.0' }),
    'web',
  );
});

test('parseCosmosRoute and formatCosmosRoute round-trip all 4 modes and 17 settings sections', () => {
  const routes = [
    { mode: 'Advanced' as const },
    { mode: 'Advanced' as const, cardId: 'card-42' },
    { mode: 'Profile' as const },
    { mode: 'Ai' as const },
    { mode: 'Ai' as const, projectId: 'proj-1' },
    { mode: 'Ai' as const, projectId: 'proj-1', threadId: 'thr-9' },
    ...SETTINGS_SECTION_IDS.map((settingsSection) => ({
      mode: 'Settings' as const,
      settingsSection,
    })),
  ];

  for (const route of routes) {
    const formatted = formatCosmosRoute(route);
    assert.deepEqual(parseCosmosRoute(formatted), route, `Round-trip failed for ${formatted}`);
  }

  assert.deepEqual(parseCosmosRoute('/settings/nonexistent'), {
    mode: 'Settings',
    settingsSection: 'Profile',
  });
  assert.deepEqual(parseCosmosRoute('/unknown/path'), { mode: 'Advanced' });
});

test('safeRelativeAppPath rejects external and malformed URLs', () => {
  assert.equal(safeRelativeAppPath('https://evil.example/phish'), '/advanced');
  assert.equal(safeRelativeAppPath('//evil.example/phish'), '/advanced');
  assert.equal(safeRelativeAppPath('/\\evil.example'), '/advanced');
  assert.equal(safeRelativeAppPath('/settings/appearance'), '/settings/appearance');
});

test('desktop memory history performs 100 transitions with zero pushState/replaceState calls', () => {
  let pushCalls = 0;
  let replaceCalls = 0;
  const origPush = globalThis.history;
  const fakeHistory = {
    pushState: () => {
      pushCalls += 1;
    },
    replaceState: () => {
      replaceCalls += 1;
    },
  };
  Object.defineProperty(globalThis, 'history', { value: fakeHistory, configurable: true });
  try {
    const ctrl = createMemoryHistoryController('/advanced');
    for (let i = 0; i < 100; i += 1) {
      ctrl.navigate(i % 2 === 0 ? `/advanced/cards/c-${i}` : `/ai/projects/p-${i}`, {
        replace: i % 10 === 0,
      });
    }
    assert.equal(pushCalls, 0);
    assert.equal(replaceCalls, 0);
    assert.equal(ctrl.canGoBack(), true);

    // Scope switch reset clears stack so Back cannot revisit purged scope IDs.
    assert.equal(ctrl.reset('/advanced'), '/advanced');
    assert.equal(ctrl.canGoBack(), false);
    assert.equal(ctrl.goBack(), '/advanced');
  } finally {
    Object.defineProperty(globalThis, 'history', { value: origPush, configurable: true });
  }
});

test('parseShortcutMessage validates origin and action allowlist', () => {
  const allowed = ['https://app.cosmos.local'];
  assert.equal(
    parseShortcutMessage(
      { origin: 'https://app.cosmos.local', data: { type: 'cosmos:shortcut', action: 'quick-switcher' } },
      allowed,
    ),
    'quick-switcher',
  );
  assert.equal(
    parseShortcutMessage(
      { origin: 'https://evil.example', data: { type: 'cosmos:shortcut', action: 'open-settings' } },
      allowed,
    ),
    null,
  );
  assert.equal(
    parseShortcutMessage(
      { origin: 'https://app.cosmos.local', data: { type: 'cosmos:shortcut', action: 'navigate-url' } },
      allowed,
    ),
    null,
  );
});

test('CosmosRouter.tsx guards history API to web mode and has zero raw colors', () => {
  const rawColorRe = /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b|\b(?:rgba?|hsla?)\s*\(/;
  assert.equal(rawColorRe.test(routerTsx), false);
  assert.equal(rawColorRe.test(codecTs), false);
  assert.match(routerTsx, /export function CosmosRouter/);
  assert.match(routerTsx, /export function useCosmosNavigation/);
  assert.match(routerTsx, /if \(hostKind === 'desktop'\)/);
});
