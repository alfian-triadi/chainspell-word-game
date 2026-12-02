// Screenshot scenes behind ?shot=start|play|end&seed=N. Each scene plays the real
// rules forward from a fresh grid with a fixed seed, steered by a simple autopilot
// that finds real words on the grid and submits them — so every frame is what a
// short game really looks like, and the same seed always gives the same frame.
import { GRID_SIZE } from './config.js';
import { findWordsOnGrid, isAdjacent } from './grid.js';
import { PHASE_OVER, PHASE_PLAY, requiredLetter, startGame, submitWord, tick } from './game.js';

const PLAY_SECONDS_LEFT = 47;

// One adjacent path spelling `word` on `grid`, or null when it is not there.
export function findPath(grid, word) {
  const walk = (index, pos, path, used) => {
    if (pos === word.length) return path;
    const row = Math.floor(index / GRID_SIZE);
    const col = index % GRID_SIZE;
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) continue;
        const next = r * GRID_SIZE + c;
        if (used.has(next) || grid[next] !== word[pos]) continue;
        used.add(next);
        path.push(next);
        const done = walk(next, pos + 1, path, used);
        if (done) return done;
        path.pop();
        used.delete(next);
      }
    }
    return null;
  };
  for (let i = 0; i < grid.length; i += 1) {
    if (grid[i] !== word[0]) continue;
    const path = walk(i, 1, [i], new Set([i]));
    if (path) return path;
  }
  return null;
}

// Submit one word by its path, through the real submit logic.
function playWord(state, word) {
  const path = findPath(state.grid, word);
  if (!path) return false;
  state.selected = [...path];
  const result = submitWord(state);
  state.selected = [];
  return result.ok;
}

// The autopilot: keep chaining words while it can (up to `limit` words).
function autopilot(state, limit) {
  let played = 0;
  while (played < limit) {
    const need = requiredLetter(state);
    const options = findWordsOnGrid(state.grid)
      .filter((w) => (need === null || w[0] === need) && !state.foundSet.has(w))
      .sort((a, b) => b.length - a.length);
    let moved = false;
    for (const word of options) {
      if (playWord(state, word)) {
        played += 1;
        moved = true;
        break;
      }
    }
    if (!moved) break;
  }
  return played;
}

// Set `state` to the named scene (start, play or end; anything else is start).
export function stageShot(name, state) {
  startGame(state);
  if (name !== 'play' && name !== 'end') {
    state.phase = 'title';
    state.timeLeft = 90;
    return;
  }
  state.phase = PHASE_PLAY;
  autopilot(state, name === 'end' ? 6 : 3);
  if (name === 'end') {
    tick(state, 90);
    state.phase = PHASE_OVER;
    state.timeLeft = 0;
  } else {
    state.timeLeft = PLAY_SECONDS_LEFT;
  }
}

// True when the page was opened as a screenshot scene.
export function shotFromUrl(url) {
  const params = new URL(url, 'http://localhost').searchParams;
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') ?? '1');
  return { shot, seed: Number.isFinite(seed) ? seed : 1 };
}

export { isAdjacent };
