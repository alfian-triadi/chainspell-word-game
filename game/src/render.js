// Renders the game state into the DOM. render() redraws everything from state,
// so the screenshot scenes and the live game share one picture of the truth.
import { LETTER_POINTS } from './config.js';
import { previewPoints, requiredLetter, selectedWord } from './game.js';

const $ = (id) => document.getElementById(id);

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function render(state) {
  $('timer').textContent = formatTime(state.timeLeft);
  $('timer').classList.toggle('low', state.timeLeft <= 10 && state.phase === 'play');
  $('score').textContent = state.score;
  $('best').textContent = state.best;

  const grid = $('grid');
  if (grid.childElementCount !== state.grid.length) {
    grid.innerHTML = '';
    state.grid.forEach((letter, index) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.index = String(index);
      grid.appendChild(tile);
    });
  }
  const need = requiredLetter(state);
  [...grid.children].forEach((tile, index) => {
    const letter = state.grid[index];
    tile.classList.toggle('gold', state.gold.has(index));
    const order = state.selected.indexOf(index);
    tile.classList.toggle('selected', order !== -1);
    tile.classList.toggle('needed', need !== null && letter === need && state.selected.length === 0);
    tile.classList.toggle('dim', state.selected.length > 0 && order === -1 && !tile.classList.contains('needed'));
    tile.innerHTML = '';
    const face = document.createTextNode(letter);
    tile.appendChild(face);
    const pts = document.createElement('span');
    pts.className = 'pts';
    pts.textContent = LETTER_POINTS[letter] ?? 1;
    tile.appendChild(pts);
    if (order !== -1) {
      const num = document.createElement('span');
      num.className = 'order';
      num.textContent = order + 1;
      tile.appendChild(num);
    }
  });

  const word = selectedWord(state);
  const wordEl = $('current-word');
  if (word) {
    wordEl.textContent = word;
    wordEl.classList.remove('empty');
    $('word-points').textContent = state.selected.length >= 3 ? `worth ${previewPoints(state)} pts` : '';
  } else {
    wordEl.textContent = 'Pick tiles to spell a word';
    wordEl.classList.add('empty');
    $('word-points').textContent = '';
  }

  $('btn-submit').disabled = state.selected.length < 3 || state.phase !== 'play';
  $('btn-clear').disabled = state.selected.length === 0;
  $('btn-shuffle').disabled = state.shufflesLeft <= 0 || state.phase !== 'play';
  $('btn-skip').disabled = state.skipsLeft <= 0 || state.phase !== 'play' || state.found.length === 0;
  $('shuffle-left').textContent = state.shufflesLeft;
  $('skip-left').textContent = state.skipsLeft;

  const toast = $('toast');
  toast.textContent = state.toast;
  toast.className = state.toastKind === 'good' ? 'good' : state.toastKind === 'bad' ? 'bad' : '';

  const chainLabel = $('chain-label');
  const chainNeed = $('chain-need');
  const chainMult = $('chain-mult');
  if (state.found.length === 0) {
    chainLabel.textContent = 'FIRST WORD — ANY LETTER';
    chainNeed.textContent = '?';
    chainMult.textContent = 'Chain ×1';
  } else if (need === null) {
    chainLabel.textContent = 'CHAIN BROKEN — ANY LETTER';
    chainNeed.textContent = '?';
    chainMult.textContent = 'Chain ×1';
  } else {
    chainLabel.textContent = 'NEXT WORD MUST START WITH';
    chainNeed.textContent = need;
    chainMult.textContent = `Chain ×${Math.min(state.chain + 1, 5)} — next word`;
  }

  const list = $('found-list');
  list.innerHTML = '';
  for (const entry of state.found) {
    const li = document.createElement('li');
    if (entry.skipped) {
      li.textContent = entry.word;
    } else {
      const b = document.createElement('b');
      b.textContent = entry.word;
      const span = document.createElement('span');
      span.textContent = `+${entry.points}${entry.chain > 1 ? ` (×${Math.min(entry.chain, 5)})` : ''}`;
      li.append(b, span);
    }
    list.appendChild(li);
  }
  $('found-count').textContent = state.found.filter((e) => !e.skipped).length;

  $('overlay').classList.toggle('show', state.phase === 'title');
  const over = $('over');
  over.classList.toggle('hidden', state.phase !== 'over');
  if (state.phase === 'over') {
    $('final-score').textContent = state.score;
    const words = state.found.filter((e) => !e.skipped);
    const stats = $('over-stats');
    stats.innerHTML = '';
    const rows = [
      ['Words found', String(words.length)],
      ['Best word', state.bestWord ? `${state.bestWord.word} (+${state.bestWord.points})` : '—'],
      ['Longest chain', `${state.longestChain} word${state.longestChain === 1 ? '' : 's'}`],
      ['Shuffles left', String(state.shufflesLeft)],
      ['Skips left', String(state.skipsLeft)],
    ];
    for (const [label, value] of rows) {
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = value;
      stats.append(dt, dd);
    }
  }

  const status = $('status');
  if (status) status.textContent = `Score ${state.score}. ${state.found.length} words found. ${formatTime(state.timeLeft)} left.`;
}
