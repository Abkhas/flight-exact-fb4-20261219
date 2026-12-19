// Stall and buffet: the margin above the stall speed in knots, the warning stage, and the shake
// the cockpit and chase cameras add when the wing gives up. A stall is not an instant loss here;
// it is a sink and a roll-off the pilot has to fly out, which is what makes the SUPPLY stage's
// "keep 8 kt over the stall" a rule you can feel.

import { clamp } from './math3d.js';
import { stallSpeed } from './flightModel.js';

export const MARGIN_CLEAN = 14;
export const MARGIN_WARN = 6;

export function createStallState() {
  return { marginKt: 20, warning: false, stalling: false, buffet: 0, recovered: 0 };
}

export function stepStall(state, plane, dt) {
  const stall = stallSpeed(plane);
  state.marginKt = plane.speedKt - stall;
  state.stalling = state.marginKt < 0 && !plane.onWater;
  state.warning = state.marginKt < MARGIN_WARN && !plane.onWater;
  const target = state.stalling ? clamp(-state.marginKt / 10, 0.2, 1) : state.warning ? 0.25 : 0;
  state.buffet += (target - state.buffet) * Math.min(1, dt * 5);
  if (state.stalling) state.recovered = 0;
  else if (state.marginKt > MARGIN_WARN) state.recovered = Math.min(1, state.recovered + dt * 0.4);
  return state;
}

export function buffetShake(state, time) {
  const a = state.buffet;
  if (a <= 0.01) return { x: 0, y: 0 };
  return { x: Math.sin(time * 43) * a * 5, y: Math.cos(time * 37) * a * 4 };
}
