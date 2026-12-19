// Turn coordinator: the little ball in the glass. The turn rate comes from the flight model, the
// bank from the stick, and the ball sits where the slip is: centred in a coordinated turn, off to
// one side in a skid. The instrument panel and the debrief's smoothness bar both read it.

import { clamp } from './math3d.js';

export function createTurnCoordinator() {
  return { slip: 0, rate: 0, ball: 0, coordinated: 0 };
}

export function stepTurnCoordinator(turn, plane, dt) {
  const rate = plane.speedKt > 40 ? (1091 * Math.tan((plane.roll * Math.PI) / 180)) / plane.speedKt : 0;
  const targetSlip = clamp(rate * 0.55 - plane.roll * 0.055, -1, 1);
  turn.slip += (targetSlip - turn.slip) * Math.min(1, dt * 3.2);
  turn.rate = rate;
  turn.ball = clamp(-turn.slip, -1, 1);
  turn.coordinated = clamp(1 - Math.abs(turn.slip) * 1.4, 0, 1);
  return turn;
}
