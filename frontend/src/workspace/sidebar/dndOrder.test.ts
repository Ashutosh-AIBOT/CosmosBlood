import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canConfirmProjectDelete,
  canNestUnderTarget,
  isClickGraceActive,
  resolveRowDropZone,
} from './dndOrder.ts';

test('resolveRowDropZone enforces 33/34/33 split and refuse when nesting disallowed', () => {
  const rect = { top: 100, height: 100 };
  assert.equal(resolveRowDropZone(rect, 110, true), 'before');
  assert.equal(resolveRowDropZone(rect, 150, true), 'nest');
  assert.equal(resolveRowDropZone(rect, 150, false), 'refuse');
  assert.equal(resolveRowDropZone(rect, 185, true), 'after');
});

test('canNestUnderTarget blocks self-nesting and descendant cycles', () => {
  const nodes = [
    { id: 'a', parentId: null },
    { id: 'b', parentId: 'a' },
    { id: 'c', parentId: 'b' },
    { id: 'x', parentId: null },
  ];
  assert.equal(canNestUnderTarget(nodes, 'a', 'a'), false);
  assert.equal(canNestUnderTarget(nodes, 'a', 'c'), false);
  assert.equal(canNestUnderTarget(nodes, 'c', 'x'), true);
});

test('click grace and delete preflight enforce exact title and idle turn', () => {
  assert.equal(isClickGraceActive(1000, 1400), true);
  assert.equal(isClickGraceActive(1000, 1700), false);
  assert.equal(canConfirmProjectDelete('Cosmos', 'Cosmos', true, 0), false);
  assert.equal(canConfirmProjectDelete('Cosmos', 'Cosmos', false, 1), false);
  assert.equal(canConfirmProjectDelete('Cosmos', 'cosmos', false, 0), false);
  assert.equal(canConfirmProjectDelete('Cosmos', 'Cosmos', false, 0), true);
});
