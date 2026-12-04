// Keyboard and pointer input, as a queue of small action objects the game
// loop drains once a frame, so a press between frames is never lost and
// never counted twice. Pointer presses arrive in logical playfield
// coordinates: `toLogical` (supplied by the boot) undoes the canvas scaling.

export const ACTION_TILE = 'tile';
export const ACTION_PASS = 'pass';
export const ACTION_CONFIRM = 'confirm';
export const ACTION_RESTART = 'restart';
export const ACTION_PRESS = 'press';

const TILE_KEYS = new Map([
  ['Digit1', 0], ['Digit2', 1], ['Digit3', 2], ['Digit4', 3], ['Digit5', 4],
  ['Numpad1', 0], ['Numpad2', 1], ['Numpad3', 2], ['Numpad4', 3], ['Numpad5', 4],
]);

export function createInput(canvas, toLogical) {
  const queue = [];

  window.addEventListener('keydown', (event) => {
    if (TILE_KEYS.has(event.code)) {
      if (!event.repeat) queue.push({ type: ACTION_TILE, index: TILE_KEYS.get(event.code) });
    } else if (event.code === 'KeyP') {
      if (!event.repeat) queue.push({ type: ACTION_PASS });
    } else if (event.code === 'Enter' || event.code === 'Space') {
      if (!event.repeat) queue.push({ type: ACTION_CONFIRM });
    } else if (event.code === 'KeyR') {
      if (!event.repeat) queue.push({ type: ACTION_RESTART });
    } else return;
    event.preventDefault();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event.clientX, event.clientY);
    queue.push({ type: ACTION_PRESS, x: point.x, y: point.y });
  });

  return {
    /** Every action queued since the last call, oldest first. */
    takeActions() {
      return queue.splice(0, queue.length);
    },
  };
}
