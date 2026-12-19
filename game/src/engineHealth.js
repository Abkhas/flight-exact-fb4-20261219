// Two engines, not one. Each has its own health; the difference between them pulls the nose and
// rolls the wings, and a dead engine costs thrust and the climb that goes with it. HEAVEN'S GATE
// starts with the right engine sick, which is why that sortie's briefing says "hold the rudder".

import { clamp } from './math3d.js';

export function createEngineHealth() {
  return { left: 100, right: 100, average: 100, asymmetric: 0, failure: null, rough: 0 };
}

export function stepEngines(engines, dt, env, time) {
  const wallWear = env.wallDensity * 0.75 * dt;
  const wetWear = env.rain * 0.05 * dt;
  engines.left = clamp(engines.left - wallWear * (engines.left < 30 ? 1.6 : 0.6) - wetWear, 0, 100);
  engines.right = clamp(engines.right - wallWear * (engines.right < 30 ? 1.6 : 0.6) - wetWear, 0, 100);
  engines.average = (engines.left + engines.right) / 2;
  engines.asymmetric = clamp((engines.right - engines.left) / 100, -1, 1);
  engines.rough = (100 - engines.average) / 100;
  if (engines.left <= 0 && engines.failure === null) engines.failure = 'left';
  if (engines.right <= 0 && engines.failure === null) engines.failure = 'right';
  return engines;
}

export function startSickEngine(engines, side, health) {
  if (side === 'right') engines.right = health;
  else engines.left = health;
  engines.average = (engines.left + engines.right) / 2;
  return engines;
}

export function engineState(engines) {
  if (engines.failure === 'left') return 'LEFT FAILED';
  if (engines.failure === 'right') return 'RIGHT FAILED';
  if (engines.average < 55) return 'ROUGH';
  if (engines.average < 85) return 'WORN';
  return 'BOTH GOOD';
}
