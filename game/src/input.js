// Keyboard input: one queue of presses, taken once by the game loop, so a key
// pressed between two frames is never lost and never counted twice. Movement is
// arrows, WASD or hjkl; '.' or Space waits a turn; R rests; 1-4 answer a choice.

export const ACTION_CONFIRM = 1;
export const ACTION_NEW = 2;

const MOVES = {
  ArrowUp: [0, -1], KeyW: [0, -1], KeyK: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1], KeyJ: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], KeyH: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0], KeyL: [1, 0],
};
const WAIT = new Set(['Period', 'Space', 'Numpad5']);
const REST = new Set(['KeyR']);
const CONFIRM = new Set(['Enter', 'NumpadEnter']);
const NEW = new Set(['KeyN']);
const CHOICES = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Numpad1', 'Numpad2', 'Numpad3', 'Numpad4']);

export function createInput() {
  const queue = [];
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (MOVES[event.code]) {
      queue.push({ type: 'move', dx: MOVES[event.code][0], dy: MOVES[event.code][1] });
    } else if (WAIT.has(event.code)) {
      queue.push({ type: 'wait' });
    } else if (REST.has(event.code)) {
      queue.push({ type: 'rest' });
    } else if (CHOICES.has(event.code)) {
      const digit = event.code.replace('Digit', '').replace('Numpad', '');
      queue.push({ type: 'choice', key: digit });
    } else if (CONFIRM.has(event.code)) {
      actions |= ACTION_CONFIRM;
    } else if (NEW.has(event.code)) {
      actions |= ACTION_NEW;
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('blur', () => {
    queue.length = 0;
  });

  return {
    /** The queued presses since the last call, in order. */
    takePresses() {
      return queue.splice(0, queue.length);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
