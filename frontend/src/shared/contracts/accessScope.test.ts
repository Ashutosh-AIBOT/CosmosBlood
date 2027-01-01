import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVEL_RANK,
  LEVEL_NAMES,
  LEVEL_GROUPS,
  scopeAccountKey,
  parseScopeKey,
  isLevelVisible,
  isEntityVisible,
  isCreationAllowed,
  visibleScopeIdentity,
  type ScopeTarget,
} from './accessScope.ts';

const baseScope: ScopeTarget = {
  level: 'L8',
  scopeId: 'owner',
  entityId: null,
  label: 'User (Earthly Identity)',
  personName: 'Ashutosh',
  creatorUnlocked: false,
};

test('LEVEL_RANK maps all 11 levels deterministically', () => {
  assert.equal(LEVEL_RANK.Absolute, 0);
  assert.equal(LEVEL_RANK.L1, 1);
  assert.equal(LEVEL_RANK.L8, 8);
  assert.equal(LEVEL_RANK.L10, 10);
});

test('LEVEL_NAMES covers all levels', () => {
  assert.equal(LEVEL_NAMES.L1, 'The Void');
  assert.equal(LEVEL_NAMES.L8, 'User (Earthly Identity)');
  assert.equal(LEVEL_NAMES.Absolute, 'Absolute');
});

test('LEVEL_GROUPS groups levels correctly', () => {
  assert.ok(LEVEL_GROUPS.System.includes('Absolute'));
  assert.ok(LEVEL_GROUPS.Void.includes('L1'));
  assert.ok(LEVEL_GROUPS.Cosmos.includes('L3'));
  assert.ok(LEVEL_GROUPS.Personal.includes('L8'));
  assert.ok(LEVEL_GROUPS.Organizations.includes('L9'));
});

test('scopeAccountKey formats deterministically', () => {
  assert.equal(scopeAccountKey({ ...baseScope, level: 'Absolute' }), 'absolute');
  assert.equal(
    scopeAccountKey({ ...baseScope, level: 'L8', scopeId: 'abc123' }),
    'person:abc123',
  );
  assert.equal(
    scopeAccountKey({ ...baseScope, level: 'L9', entityId: 'company_01' }),
    'scope:L9:company_01',
  );
  assert.equal(
    scopeAccountKey({ ...baseScope, level: 'L3' }),
    'scope:L3',
  );
});

test('parseScopeKey reverses scopeAccountKey', () => {
  assert.deepEqual(parseScopeKey('absolute'), { level: 'Absolute' });
  assert.deepEqual(parseScopeKey('person:abc123'), { level: 'L8', entityId: 'abc123' });
  assert.deepEqual(parseScopeKey('scope:L9:company_01'), { level: 'L9', entityId: 'company_01' });
  assert.deepEqual(parseScopeKey('scope:L3'), { level: 'L3' });
  assert.equal(parseScopeKey('bogus'), null);
});

test('isLevelVisible: L8 sees L8–L10 but not L1–L7', () => {
  assert.equal(isLevelVisible(baseScope, 'L8'), true);
  assert.equal(isLevelVisible(baseScope, 'L9'), true);
  assert.equal(isLevelVisible(baseScope, 'L1'), false);
  assert.equal(isLevelVisible(baseScope, 'L7'), false);
});

test('isLevelVisible: Absolute sees all', () => {
  const abs: ScopeTarget = { ...baseScope, level: 'Absolute', scopeId: null };
  assert.equal(isLevelVisible(abs, 'L1'), true);
  assert.equal(isLevelVisible(abs, 'Absolute'), true);
});

test('isLevelVisible: non-Absolute sees target rank >= scope rank', () => {
  const l1: ScopeTarget = { ...baseScope, level: 'L1', scopeId: null, label: 'The Void (L1)' };
  assert.equal(isLevelVisible(l1, 'L1'), true);
  assert.equal(isLevelVisible(l1, 'L8'), true);
  assert.equal(isLevelVisible(l1, 'L10'), true);
});

test('isEntityVisible blocks cross-entity when pinned', () => {
  const pinned: ScopeTarget = { ...baseScope, level: 'L9', scopeId: 'company_01' };
  assert.equal(isEntityVisible(pinned, 'L9', 'company_01'), true);
  assert.equal(isEntityVisible(pinned, 'L9', 'company_02'), false);
});

test('isCreationAllowed blocks upward escalation', () => {
  const unpinned: ScopeTarget = { ...baseScope, scopeId: null };
  assert.equal(isCreationAllowed(unpinned, 'L9'), true);
  assert.equal(isCreationAllowed(unpinned, 'L1'), false);
  assert.equal(isCreationAllowed(unpinned, 'L8'), true);
});

test('isCreationAllowed blocks sibling creation when pinned', () => {
  const pinned: ScopeTarget = { ...baseScope, level: 'L9', scopeId: 'company_01' };
  assert.equal(isCreationAllowed(pinned, 'L9'), false);
});

test('visibleScopeIdentity suppresses L8 name on high levels', () => {
  assert.equal(
    visibleScopeIdentity({ ...baseScope, level: 'L8', label: 'User (Earthly Identity)' }),
    'User (Earthly Identity) · Ashutosh',
  );
  assert.equal(
    visibleScopeIdentity({ ...baseScope, level: 'L7', label: 'Place / Observatory' }),
    'Place / Observatory',
  );
  assert.equal(
    visibleScopeIdentity({ ...baseScope, level: 'Absolute', label: 'Absolute' }),
    'Absolute',
  );
});