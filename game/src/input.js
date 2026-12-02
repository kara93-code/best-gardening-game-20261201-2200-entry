// Keyboard and pointer input for the terrace. Arrow keys / WASD move the
// gardener between beds; one-shot presses (use tool, end day, pause, cycle seed,
// buy) are queued as bit flags and taken once by the loop, so a press between
// two frames is never lost and never counted twice. A click on a bed selects
// it and uses the current tool there at once.

export const ACTION_USE = 1;
export const ACTION_END_DAY = 2;
export const ACTION_PAUSE = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_SEED_NEXT = 16;
export const ACTION_SEED_PREV = 32;
export const ACTION_TOOL_1 = 64;
export const ACTION_TOOL_2 = 128;
export const ACTION_TOOL_3 = 256;
export const ACTION_BUY_CAN = 512;
export const ACTION_BUY_COMPOST = 1024;
export const ACTION_BUY_SEED = 2048;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const USE = new Set(['Space', 'Enter']);
const END_DAY = new Set(['KeyN']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let actions = 0;
  let click = null;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (USE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_USE | ACTION_CONFIRM;
    } else if (END_DAY.has(event.code)) {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyQ') {
      if (!event.repeat) actions |= ACTION_SEED_PREV;
    } else if (event.code === 'KeyE') {
      if (!event.repeat) actions |= ACTION_SEED_NEXT;
    } else if (event.code === 'Digit1') {
      if (!event.repeat) actions |= ACTION_TOOL_1;
    } else if (event.code === 'Digit2') {
      if (!event.repeat) actions |= ACTION_TOOL_2;
    } else if (event.code === 'Digit3') {
      if (!event.repeat) actions |= ACTION_TOOL_3;
    } else if (event.code === 'KeyB') {
      if (!event.repeat) actions |= ACTION_BUY_CAN;
    } else if (event.code === 'KeyC') {
      if (!event.repeat) actions |= ACTION_BUY_COMPOST;
    } else if (event.code === 'KeyG') {
      if (!event.repeat) actions |= ACTION_BUY_SEED;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
  });
  target.addEventListener('pointerdown', (event) => {
    click = { x: event.clientX, y: event.clientY };
  });

  return {
    /** -1/0/1 across, and -1/0/1 down: the held steering keys. */
    steer() {
      return {
        x: (right ? 1 : 0) - (left ? 1 : 0),
        y: (down ? 1 : 0) - (up ? 1 : 0),
      };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last click's client position, once, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
