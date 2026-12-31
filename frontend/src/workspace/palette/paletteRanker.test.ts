import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePaletteQuery, rankPaletteEntries, type PaletteEntry } from './paletteRanker.ts';

const SAMPLE: PaletteEntry[] = [
  { id: 'c1', category: 'chats', title: 'Alpha idle', activityRank: 1, keywords: ['alpha'] },
  { id: 'c2', category: 'chats', title: 'Alpha working', activityRank: 2, keywords: ['alpha'] },
  { id: 'c3', category: 'chats', title: 'Needs approval', activityRank: 3, keywords: ['gate'] },
  { id: 'p1', category: 'projects', title: 'Cosmos Core', activityRank: 1, keywords: ['repo'] },
  { id: 's1', category: 'settings', title: 'Appearance', activityRank: 0, keywords: ['theme', 'colors'] },
];

test('parsePaletteQuery detects @active, >, and # prefix scopes', () => {
  assert.deepEqual(parsePaletteQuery('@active auth'), { scope: 'active', term: 'auth' });
  assert.deepEqual(parsePaletteQuery('> appear'), { scope: 'commands', term: 'appear' });
  assert.deepEqual(parsePaletteQuery('#cosmos'), { scope: 'projects', term: 'cosmos' });
  assert.deepEqual(parsePaletteQuery('Alpha'), { scope: 'all', term: 'alpha' });
});

test('rankPaletteEntries prioritizes activity rank on ties and filters prefixes', () => {
  const alphas = rankPaletteEntries(SAMPLE, 'alpha');
  assert.deepEqual(alphas.map((e) => e.id), ['c2', 'c1']);

  const active = rankPaletteEntries(SAMPLE, '@active');
  assert.deepEqual(active.map((e) => e.id), ['c3', 'c2']);

  const cmds = rankPaletteEntries(SAMPLE, '> theme');
  assert.deepEqual(cmds.map((e) => e.id), ['s1']);

  const projects = rankPaletteEntries(SAMPLE, '#cosmos');
  assert.deepEqual(projects.map((e) => e.id), ['p1']);
});
