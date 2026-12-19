// The discipline ladder: each ring threaded in a row lifts the multiplier, x1 to x2 to x4 to x8.
// A missed gate drops it back to x1 and the HUD says so. The cover's "x8" and the debrief's
// ladder strip both come from here.

import { SCORE } from './config.js';

export function createLadder() {
  return { streak: 0, best: 0, index: 0, multiplier: 1, misses: 0 };
}

export function threadRing(ladder) {
  ladder.streak += 1;
  ladder.best = Math.max(ladder.best, ladder.streak);
  ladder.index = ladder.streak >= 6 ? 3 : ladder.streak >= 4 ? 2 : ladder.streak >= 2 ? 1 : 0;
  ladder.multiplier = SCORE.ladder[ladder.index];
  return ladder.multiplier;
}

export function missRing(ladder) {
  ladder.streak = 0;
  ladder.index = 0;
  ladder.multiplier = 1;
  ladder.misses += 1;
  return ladder;
}

export function ladderLabel(ladder) {
  return `x${ladder.multiplier}`;
}

export function ladderStrip(ladder) {
  return SCORE.ladder.map((value, index) => ({ value, lit: index <= ladder.index }));
}
