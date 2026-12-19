// Keyboard and pointer input. Held keys become a control state read once per frame; one-shot
// presses become named actions queued as bits and taken once, so a press between frames is never
// lost and never counted twice. The keys are the strip the HUD shows: W/S throttle, A/D bank,
// R/F pitch, SPACE flare, C camera, G gear, L lights, B bingo, M chart, P pause.

export const ACT_CONFIRM = 1;
export const ACT_PAUSE = 2;
export const ACT_CAMERA = 4;
export const ACT_GEAR = 8;
export const ACT_LIGHTS = 16;
export const ACT_BINGO = 32;
export const ACT_CHART = 64;
export const ACT_FLARE = 128;
export const ACT_UP = 256;
export const ACT_DOWN = 512;
export const ACT_LEFT = 1024;
export const ACT_RIGHT = 2048;
export const ACT_GOAROUND = 4096;
export const ACT_CARD1 = 8192;
export const ACT_CARD2 = 16384;
export const ACT_CARD3 = 32768;

const HOLD = {
  KeyW: 'throttleUp',
  KeyS: 'throttleDown',
  KeyA: 'bankLeft',
  KeyD: 'bankRight',
  KeyR: 'pitchUp',
  KeyF: 'pitchDown',
};

const PRESS = {
  Space: ACT_CONFIRM | ACT_FLARE,
  Enter: ACT_CONFIRM,
  KeyP: ACT_PAUSE,
  Escape: ACT_PAUSE,
  KeyC: ACT_CAMERA,
  KeyG: ACT_GEAR,
  KeyL: ACT_LIGHTS,
  KeyB: ACT_BINGO,
  KeyM: ACT_CHART,
  KeyQ: ACT_GOAROUND,
  Digit1: ACT_CARD1,
  Digit2: ACT_CARD2,
  Digit3: ACT_CARD3,
  ArrowUp: ACT_UP,
  ArrowDown: ACT_DOWN,
  ArrowLeft: ACT_LEFT,
  ArrowRight: ACT_RIGHT,
};

export function createInput(target) {
  const held = { throttleUp: false, throttleDown: false, bankLeft: false, bankRight: false, pitchUp: false, pitchDown: false };
  let actions = 0;
  let pointer = { x: 0, y: 0, down: false, clicked: false };

  window.addEventListener('keydown', (event) => {
    const key = HOLD[event.code];
    if (key) held[key] = true;
    else if (PRESS[event.code] !== undefined) {
      if (!event.repeat) actions |= PRESS[event.code];
    } else return;
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    const key = HOLD[event.code];
    if (key) held[key] = false;
  });

  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    for (const key of Object.keys(held)) held[key] = false;
  });

  function pointerAt(event) {
    const rect = target.getBoundingClientRect();
    pointer = {
      x: ((event.clientX - rect.left) / rect.width) * 1024,
      y: ((event.clientY - rect.top) / rect.height) * 640,
      down: pointer.down,
      clicked: true,
    };
  }
  target.addEventListener('pointerdown', (event) => {
    pointerAt(event);
    pointer.down = true;
    pointer.clicked = true;
    actions |= ACT_CONFIRM;
  });
  target.addEventListener('pointerup', (event) => {
    pointerAt(event);
    pointer.down = false;
  });
  target.addEventListener('pointermove', (event) => {
    if (pointer.down) pointerAt(event);
    else {
      const rect = target.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 1024;
      pointer.y = ((event.clientY - rect.top) / rect.height) * 640;
    }
  });

  return {
    /** The held control state, for the flight model. */
    controls() {
      return held;
    },
    /** -1, 0 or 1 for the bank keys. */
    bank() {
      return (held.bankRight ? 1 : 0) - (held.bankLeft ? 1 : 0);
    },
    throttleAxis() {
      return (held.throttleUp ? 1 : 0) - (held.throttleDown ? 1 : 0);
    },
    pitchAxis() {
      return (held.pitchUp ? 1 : 0) - (held.pitchDown ? 1 : 0);
    },
    /** The one-shot presses since the last call, as ACT_* bits. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last pointer position and whether it is pressed, in playfield pixels. */
    pointer() {
      return pointer;
    },
    clearPointer() {
      pointer.clicked = false;
    },
  };
}
