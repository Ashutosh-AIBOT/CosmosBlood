import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  appendCustomEntry,
  filterHierarchySections,
  getLevelDropdownConfig,
  resolveLabelForScopeKey,
} from './hierarchyCatalog.ts';
import type { Level } from './accessScope.ts';

describe('hierarchyCatalog', () => {
  it('returns valid dropdown config for every level Absolute..L10', () => {
    const levels: Level[] = ['Absolute', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10'];
    for (const level of levels) {
      const cfg = getLevelDropdownConfig(level, { personName: 'Ashutosh' });
      assert.equal(cfg.level, level);
      assert.ok(cfg.title.length > 0);
      assert.ok(cfg.sections.length > 0);
    }
  });

  it('marks Void 02 and Void 03 as disabled coming soon under L1', () => {
    const cfg = getLevelDropdownConfig('L1');
    const items = cfg.sections[0].items;
    assert.equal(items[0].label, 'Void 01');
    assert.equal(items[0].disabled, undefined);
    assert.equal(items[1].label, 'Void 02');
    assert.equal(items[1].disabled, true);
    assert.equal(items[2].label, 'Void 03');
    assert.equal(items[2].disabled, true);
  });

  it('exposes searchable 10 celestial bodies under L5 and filters accurately', () => {
    const cfg = getLevelDropdownConfig('L5');
    assert.equal(cfg.searchable, true);
    assert.equal(cfg.sections[0].items.length, 10);

    const earth = filterHierarchySections(cfg.sections, 'earth');
    assert.equal(earth[0].items.length, 1);
    assert.equal(earth[0].items[0].label, 'Earth');

    const mangal = filterHierarchySections(cfg.sections, 'mangal');
    assert.equal(mangal[0].items.length, 1);
    assert.equal(mangal[0].items[0].label, 'Mars / Mangal');
  });

  it('appends custom entries without mutating defaults and resolves label', () => {
    const next = appendCustomEntry([], 'L2', 0, 'L3', 'Messier 87');
    assert.equal(next.length, 1);
    const cfg = getLevelDropdownConfig('L2', { customEntries: next });
    assert.equal(cfg.sections[0].items.length, 6);
    assert.equal(cfg.sections[0].items[5].label, 'Messier 87');
    assert.equal(resolveLabelForScopeKey(`scope:L3:${next[0].id}`, { customEntries: next }), 'Messier 87');
  });
});
