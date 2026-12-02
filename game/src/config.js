// Chainspell tunables: one place for every number the game plays by.
export const GRID_SIZE = 5;
export const ROUND_SECONDS = 90;
export const MIN_WORD = 3;
export const MAX_CHAIN_MULT = 5;
export const SHUFFLES_PER_GAME = 1;
export const SKIPS_PER_GAME = 2;
export const GOLD_TILES = 3;

// Letter points, Scrabble-style: common letters are cheap, rare ones pay.
export const LETTER_POINTS = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 6,
  K: 5, L: 1, M: 3, N: 1, O: 1, P: 3, Q: 8, R: 1, S: 1, T: 1,
  U: 1, V: 4, W: 4, X: 6, Y: 4, Z: 8,
};

// Length bonus: longer words earn a bigger multiplier on their letters.
export function lengthMultiplier(len) {
  if (len <= 3) return 1;
  if (len === 4) return 1.25;
  if (len === 5) return 1.5;
  if (len === 6) return 1.75;
  return 2;
}

// Chain multiplier: the nth chained word scores x n (capped).
export function chainMultiplier(chain) {
  return Math.min(Math.max(chain, 1), MAX_CHAIN_MULT);
}

// Weighted bag for filler letters: frequent letters show up more often.
export const FILLER_BAG =
  'EEEEEEEEAAAAAAIIIIOOOONNNNRRRRTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';
