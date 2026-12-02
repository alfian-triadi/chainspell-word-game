// The letter grid: words from the dictionary are laid down as winding paths,
// then the leftover cells fill with weighted random letters. Every grid therefore
// holds real words to find, and the chain rule stays playable.
import { FILLER_BAG, GRID_SIZE } from './config.js';
import { WORDS } from './words.js';
import { pick, shuffleInPlace } from './random.js';

const DIRECTIONS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1], [0, 1],
  [1, -1], [1, 0], [1, 1],
];

function neighboursOf(index) {
  const row = Math.floor(index / GRID_SIZE);
  const col = index % GRID_SIZE;
  const out = [];
  for (const [dr, dc] of DIRECTIONS) {
    const r = row + dr;
    const c = col + dc;
    if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) out.push(r * GRID_SIZE + c);
  }
  return out;
}

// A random walk of `len` cells that never reuses a cell; null when it gets stuck.
function walkPath(rng, len, used) {
  const start = Math.floor(rng() * GRID_SIZE * GRID_SIZE);
  if (used.has(start)) return null;
  const path = [start];
  const taken = new Set([start]);
  while (path.length < len) {
    const options = neighboursOf(path[path.length - 1])
      .filter((i) => !taken.has(i) && !used.has(i));
    if (options.length === 0) return null;
    const next = pick(rng, options);
    path.push(next);
    taken.add(next);
  }
  return path;
}

// Lay one word onto the grid; returns false when no path fits.
function placeWord(grid, word, rng, used) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const path = walkPath(rng, word.length, used);
    if (!path) continue;
    path.forEach((cell, i) => {
      grid[cell] = word[i];
      used.add(cell);
    });
    return true;
  }
  return false;
}

// Build a fresh grid. `seedWords` limits how many dictionary words are planted.
export function buildGrid(rng, seedWords = 10) {
  const cells = GRID_SIZE * GRID_SIZE;
  const grid = new Array(cells).fill(null);
  const used = new Set();
  const candidates = shuffleInPlace(rng, WORDS.filter((w) => w.length >= 3 && w.length <= 6).slice());
  let planted = 0;
  for (const word of candidates) {
    if (planted >= seedWords) break;
    if (placeWord(grid, word, rng, used)) planted += 1;
  }
  for (let i = 0; i < cells; i += 1) {
    if (grid[i] === null) grid[i] = pick(rng, FILLER_BAG);
  }
  return grid;
}

// Pick gold tiles: a few random cells whose letters score double.
export function pickGoldTiles(rng, count) {
  const cells = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => i);
  shuffleInPlace(rng, cells);
  return new Set(cells.slice(0, count));
}

export function isAdjacent(a, b) {
  return a !== b && neighboursOf(a).includes(b);
}

// Every dictionary word findable on this grid as one adjacent path.
// Used by the screenshot autopilot and by the hint system.
export function findWordsOnGrid(grid, maxLen = 8) {
  const found = new Set();
  const byFirst = new Map();
  for (const word of WORDS) {
    if (!byFirst.has(word[0])) byFirst.set(word[0], []);
    byFirst.get(word[0]).push(word);
  }
  const walk = (index, word, path, used) => {
    if (word.length >= 3 && byFirst.get(word[0])?.includes(word)) found.add(word);
    if (word.length >= maxLen) return;
    for (const next of neighboursOf(index)) {
      if (used.has(next)) continue;
      const letter = grid[next];
      const extended = word + letter;
      const group = byFirst.get(extended[0]) ?? [];
      if (!group.some((w) => w.startsWith(extended))) continue;
      used.add(next);
      path.push(next);
      walk(next, extended, path, used);
      path.pop();
      used.delete(next);
    }
  };
  for (let i = 0; i < grid.length; i += 1) {
    walk(i, grid[i], [i], new Set([i]));
  }
  return [...found];
}
