export type WorkspaceMode = 'Normal' | 'Code' | 'System';

export interface CardState {
  id: string;
  title: string;
  mode: WorkspaceMode;
}

export interface WorkspaceState {
  cards: CardState[];
  activeCardId: string;
  split: boolean;
  paletteOpen: boolean;
}

export function createInitialWorkspaceState(): WorkspaceState {
  return {
    cards: [
      { id: 'card-1', title: 'Primary card', mode: 'Normal' },
      { id: 'card-2', title: 'Secondary card', mode: 'Code' },
    ],
    activeCardId: 'card-1',
    split: false,
    paletteOpen: false,
  };
}

export function setCardMode(state: WorkspaceState, cardId: string, mode: WorkspaceMode): WorkspaceState {
  return {
    ...state,
    cards: state.cards.map((c) => (c.id === cardId ? { ...c, mode } : c)),
  };
}

export function setActiveCard(state: WorkspaceState, cardId: string): WorkspaceState {
  if (!state.cards.some((c) => c.id === cardId)) return state;
  return { ...state, activeCardId: cardId };
}

export function toggleSplit(state: WorkspaceState): WorkspaceState {
  return { ...state, split: !state.split };
}

export function togglePalette(state: WorkspaceState, open?: boolean): WorkspaceState {
  const next = typeof open === 'boolean' ? open : !state.paletteOpen;
  return { ...state, paletteOpen: next };
}

export function activeCard(state: WorkspaceState): CardState {
  return state.cards.find((c) => c.id === state.activeCardId) ?? state.cards[0];
}

export function addCard(state: WorkspaceState, card: CardState): WorkspaceState {
  return {
    ...state,
    cards: [...state.cards, card],
    activeCardId: card.id,
  };
}

export function deleteCard(state: WorkspaceState, cardId: string): WorkspaceState {
  const next = state.cards.filter((c) => c.id !== cardId);
  if (next.length === 0) return { ...state, cards: [], activeCardId: '' };
  const active = state.activeCardId === cardId ? next[0].id : state.activeCardId;
  return { ...state, cards: next, activeCardId: active };
}
