// Throttle discipline: the debrief's smoothness score. It watches three things and keeps a
// running mark out of 100: how long the throttles sat firewalled, how much the lever moved
// against the aircraft's needs, and how often the speed left the stage's band. The bars on the
// debrief screen are these numbers.

import { clamp } from './math3d.js';

export function createThrottleDiscipline() {
  return { overboost: 0, saw: 0, lastThrottle: 0.12, samples: 0, inBand: 0, band: [70, 105] };
}

export function stepThrottleDiscipline(discipline, dt, plane, band) {
  discipline.samples += 1;
  discipline.band = band ?? discipline.band;
  if (plane.throttle > 0.92) discipline.overboost += dt;
  discipline.saw += Math.abs(plane.throttle - discipline.lastThrottle);
  discipline.lastThrottle = plane.throttle;
  if (plane.speedKt >= discipline.band[0] && plane.speedKt <= discipline.band[1]) discipline.inBand += dt;
}

export function throttleScore(discipline, elapsed) {
  const over = clamp(1 - discipline.overboost / 18, 0, 1);
  const saw = clamp(1 - discipline.saw / 9, 0, 1);
  const band = elapsed > 0 ? clamp(discipline.inBand / elapsed, 0, 1) : 0;
  return Math.round((over * 0.3 + saw * 0.3 + band * 0.4) * 100);
}
