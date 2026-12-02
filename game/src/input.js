// Mouse and keyboard play: click (or drag) tiles to spell, type letters to pick
// a matching neighbour, Enter submits, Esc clears.
import {
  clearSelection, newGame, shuffleGrid, skipChain, startGame, submitWord, toggleTile,
} from './game.js';
import { isAdjacent } from './grid.js';

export function bindInput(state, rerender) {
  const grid = document.getElementById('grid');
  let dragging = false;

  const pick = (index) => {
    toggleTile(state, index);
    rerender();
  };

  grid.addEventListener('pointerdown', (event) => {
    const tile = event.target.closest('.tile');
    if (!tile) return;
    dragging = true;
    pick(Number(tile.dataset.index));
  });
  grid.addEventListener('pointerover', (event) => {
    if (!dragging) return;
    const tile = event.target.closest('.tile');
    if (!tile) return;
    const index = Number(tile.dataset.index);
    const last = state.selected[state.selected.length - 1];
    if (state.selected.length === 0 || isAdjacent(last, index)) pick(index);
  });
  window.addEventListener('pointerup', () => { dragging = false; });

  document.getElementById('btn-submit').addEventListener('click', () => {
    submitWord(state);
    rerender();
  });
  document.getElementById('btn-clear').addEventListener('click', () => {
    clearSelection(state);
    rerender();
  });
  document.getElementById('btn-shuffle').addEventListener('click', () => {
    shuffleGrid(state);
    rerender();
  });
  document.getElementById('btn-skip').addEventListener('click', () => {
    skipChain(state);
    rerender();
  });

  document.getElementById('btn-start').addEventListener('click', () => {
    startGame(state);
    rerender();
  });
  document.getElementById('btn-again').addEventListener('click', () => {
    const fresh = newGame();
    // Keep the same object identity so every listener keeps working.
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, fresh);
    startGame(state);
    rerender();
  });

  window.addEventListener('keydown', (event) => {
    if (state.phase !== 'play') return;
    if (event.key === 'Enter') {
      submitWord(state);
      rerender();
      return;
    }
    if (event.key === 'Escape' || event.key === 'Backspace') {
      clearSelection(state);
      rerender();
      return;
    }
    const letter = event.key.toUpperCase();
    if (!/^[A-Z]$/.test(letter)) return;
    // Type-to-pick: take the first neighbouring tile carrying that letter.
    const last = state.selected.length === 0
      ? null
      : state.selected[state.selected.length - 1];
    const candidates = state.grid
      .map((value, index) => ({ value, index }))
      .filter(({ value, index }) =>
        value === letter
        && !state.selected.includes(index)
        && (last === null || isAdjacent(last, index)));
    if (candidates.length > 0) {
      pick(candidates[0].index);
    }
  });
}
