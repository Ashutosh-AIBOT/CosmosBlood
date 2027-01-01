import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activeCard,
  addCard,
  createInitialWorkspaceState,
  deleteCard,
  setActiveCard,
  setCardMode,
  togglePalette,
  toggleSplit,
} from './workspaceStore.ts';

test('workspace store updates mode, split and palette', () => {
  const s0 = createInitialWorkspaceState();
  const s1 = setCardMode(s0, 'card-1', 'System');
  assert.equal(s1.cards[0].mode, 'System');

  const s2 = toggleSplit(s1);
  assert.equal(s2.split, true);

  const s3 = togglePalette(s2, true);
  assert.equal(s3.paletteOpen, true);

  const s4 = setActiveCard(s3, 'card-2');
  assert.equal(activeCard(s4).id, 'card-2');
});

test('addCard appends and sets active', () => {
  const s0 = createInitialWorkspaceState();
  const s1 = addCard(s0, { id: 'card-3', title: 'Third card', mode: 'System' });
  assert.equal(s1.cards.length, 3);
  assert.equal(s1.activeCardId, 'card-3');
});

test('deleteCard removes and repoints active', () => {
  const s0 = createInitialWorkspaceState();
  const s1 = deleteCard(s0, 'card-2');
  assert.equal(s1.cards.length, 1);
  assert.equal(s1.activeCardId, 'card-1');

  const s2 = deleteCard(s1, 'card-1');
  assert.equal(s2.cards.length, 0);
  assert.equal(s2.activeCardId, '');
});
