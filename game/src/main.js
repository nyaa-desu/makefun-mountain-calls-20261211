// Boot and the one loop: input is read every frame, the driver advances the
// game one turn per press, and the renderer paints what is there. The game
// moves between three screens: title, play (with encounters) and over.
//
// ?seed=N fixes the mountain. ?shot=play|encounter|return|end (with &seed=N)
// stages that scene instead of running the loop from the title — the staged
// frame is still the live game, so it stays playable afterwards — paints it
// twice and sets window.__shotReady for a screenshot.

import { createGame, move, waitTurn, rest, choose, startPlay } from './driver.js';
import { createInput, ACTION_CONFIRM, ACTION_NEW } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const input = createInput();

let state = createGame(seed);

// A read-only handle for tests and debugging; the game never uses it itself.
window.__mountain = { getState: () => state };

function announce(message) {
  status.textContent = message;
}

function newMountain(newSeed) {
  state = createGame(newSeed);
  announce(`A new mountain. Seed ${newSeed}. Press Enter to begin.`);
}

function handlePresses() {
  for (const press of input.takePresses()) {
    if (state.screen === 'play') {
      if (press.type === 'move') move(state, press.dx, press.dy);
      else if (press.type === 'wait') waitTurn(state);
      else if (press.type === 'rest') rest(state);
    } else if (state.screen === 'encounter' && press.type === 'choice') {
      choose(state, press.key);
    }
  }
  const actions = input.takeActions();
  if (actions & ACTION_CONFIRM) {
    if (state.screen === SCREEN_TITLE) {
      startPlay(state);
      announce('Playing. Cross the pass, read the clue, mind your gear.');
    } else if (state.screen === SCREEN_OVER) {
      newMountain(Math.floor(Math.random() * 4294967296));
    }
  }
  if (actions & ACTION_NEW && state.screen === SCREEN_OVER) {
    newMountain(Math.floor(Math.random() * 4294967296));
  }
}

let painted = 0;
function frame() {
  requestAnimationFrame(frame);
  handlePresses();
  renderer.draw(state);
  if (shot) {
    painted += 1;
    if (painted === 2) window.__shotReady = true;
  }
}

if (shot) {
  stageShot(shot, state);
  announce('When the Mountain Calls. A staged scene of the live game.');
} else {
  announce('When the Mountain Calls. Press Enter to begin.');
}
requestAnimationFrame(frame);
