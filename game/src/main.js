// Chainspell bootstrap: build the state, wire input and the clock, and either
// stage a screenshot scene (?shot=start|play|end&seed=N) or open the title screen.
import { newGame, tick } from './game.js';
import { bindInput } from './input.js';
import { render } from './render.js';
import { shotFromUrl, stageShot } from './shots.js';

const shot = shotFromUrl(window.location.href);
const state = newGame(shot ? shot.seed : undefined);

const rerender = () => render(state);
bindInput(state, rerender);

if (shot) {
  stageShot(shot.shot, state);
  render(state);
} else {
  render(state);
  // The live clock: one tick a second while a round is in progress.
  window.setInterval(() => {
    if (state.phase === 'play') {
      tick(state, 1);
      render(state);
    }
  }, 1000);
}
