// Chainspell's rules as pure state: no DOM in here, so the screenshot autopilot
// and the tests play the exact same game a person plays.
import {
  GOLD_TILES, GRID_SIZE, LETTER_POINTS, MIN_WORD, ROUND_SECONDS,
  SHUFFLES_PER_GAME, SKIPS_PER_GAME, chainMultiplier, lengthMultiplier,
} from './config.js';
import { buildGrid, isAdjacent, pickGoldTiles } from './grid.js';
import { isWord } from './words.js';
import { makeRng } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_OVER = 'over';

export function newGame(seed) {
  const rng = makeRng(seed ?? (Date.now() % 2147483647));
  const state = {
    seed,
    rng,
    phase: PHASE_TITLE,
    grid: buildGrid(rng),
    gold: pickGoldTiles(rng, GOLD_TILES),
    selected: [],
    found: [],
    foundSet: new Set(),
    score: 0,
    chain: 0,
    best: 0,
    longestChain: 0,
    bestWord: null,
    shufflesLeft: SHUFFLES_PER_GAME,
    skipsLeft: SKIPS_PER_GAME,
    timeLeft: ROUND_SECONDS,
    toast: '',
    toastKind: '',
  };
  return state;
}

export function startGame(state) {
  state.phase = PHASE_PLAY;
  state.timeLeft = ROUND_SECONDS;
}

export function selectedWord(state) {
  return state.selected.map((i) => state.grid[i]).join('');
}

// The letter the next word must start with, or null while the chain is open
// (no words yet, or the chain was just skipped).
export function requiredLetter(state) {
  for (let i = state.found.length - 1; i >= 0; i -= 1) {
    const entry = state.found[i];
    if (entry.skipped) return null;
    return entry.word.slice(-1);
  }
  return null;
}

export function wordPoints(state, word) {
  let base = 0;
  state.selected.forEach((cell) => {
    const letter = state.grid[cell];
    const points = LETTER_POINTS[letter] ?? 1;
    base += state.gold.has(cell) ? points * 2 : points;
  });
  const chain = state.chain + 1;
  return Math.round(base * lengthMultiplier(word.length) * chainMultiplier(chain));
}

// Preview points for the tiles currently selected (0 when nothing selected).
export function previewPoints(state) {
  if (state.selected.length < MIN_WORD) return 0;
  return wordPoints(state, selectedWord(state));
}

export function canSelect(state, index) {
  if (state.phase !== PHASE_PLAY) return false;
  if (state.selected.includes(index)) return true; // tapping the last tile undoes it
  if (state.selected.length === 0) return true;
  return isAdjacent(state.selected[state.selected.length - 1], index);
}

export function toggleTile(state, index) {
  if (state.phase !== PHASE_PLAY) return;
  const at = state.selected.indexOf(index);
  if (at !== -1) {
    // Undo back to this tile (tapping an earlier tile rewinds the path).
    state.selected = state.selected.slice(0, at);
    return;
  }
  if (state.selected.length === 0 || isAdjacent(state.selected[state.selected.length - 1], index)) {
    state.selected.push(index);
  }
}

export function clearSelection(state) {
  state.selected = [];
}

function setToast(state, text, kind) {
  state.toast = text;
  state.toastKind = kind;
}

export function submitWord(state) {
  if (state.phase !== PHASE_PLAY) return { ok: false, reason: 'not-playing' };
  const word = selectedWord(state);
  if (word.length < MIN_WORD) {
    setToast(state, `Too short — words need ${MIN_WORD}+ letters.`, 'bad');
    return { ok: false, reason: 'short' };
  }
  const need = requiredLetter(state);
  if (need !== null && word[0] !== need) {
    setToast(state, `The chain needs a word starting with ${need}.`, 'bad');
    return { ok: false, reason: 'chain' };
  }
  if (!isWord(word)) {
    setToast(state, `${word} is not in the word list.`, 'bad');
    return { ok: false, reason: 'not-word' };
  }
  if (state.foundSet.has(word)) {
    setToast(state, `${word} was already found.`, 'bad');
    return { ok: false, reason: 'repeat' };
  }
  const points = wordPoints(state, word);
  state.chain += 1;
  state.longestChain = Math.max(state.longestChain, state.chain);
  state.score += points;
  state.best = Math.max(state.best, state.score);
  state.found.push({ word, points, chain: state.chain });
  state.foundSet.add(word);
  if (!state.bestWord || points > state.bestWord.points) state.bestWord = { word, points };
  state.selected = [];
  const mult = chainMultiplier(state.chain);
  setToast(
    state,
    mult > 1 ? `+${points} — ${word}! Chain ×${mult}` : `+${points} — ${word}!`,
    'good',
  );
  return { ok: true, word, points, chain: state.chain };
}

export function shuffleGrid(state) {
  if (state.phase !== PHASE_PLAY || state.shufflesLeft <= 0) return false;
  state.grid = buildGrid(state.rng);
  state.gold = pickGoldTiles(state.rng, GOLD_TILES);
  state.selected = [];
  state.shufflesLeft -= 1;
  setToast(state, 'Fresh letters — your chain stays alive.', 'good');
  return true;
}

export function skipChain(state) {
  if (state.phase !== PHASE_PLAY || state.skipsLeft <= 0) return false;
  state.chain = 0;
  state.found.push({ word: '— chain broken —', points: 0, chain: 0, skipped: true });
  state.selected = [];
  state.skipsLeft -= 1;
  setToast(state, 'Chain broken — next word can start with any letter.', 'good');
  return true;
}

export function tick(state, seconds) {
  if (state.phase !== PHASE_PLAY) return;
  state.timeLeft = Math.max(0, state.timeLeft - seconds);
  if (state.timeLeft === 0) state.phase = PHASE_OVER;
}

export function gridSize() {
  return GRID_SIZE;
}
