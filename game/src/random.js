// The one random source: a seeded mulberry32. The same seed gives the same bay, the same ring
// route and the same weather, which is what makes a screenshot repeatable.

import { mulberry32 } from './math3d.js';

export function createRandom(seed) {
  return mulberry32(seed);
}

/** An integer seed from a URL parameter, or a fresh one. */
export function seedFromParam(text) {
  const value = Number.parseInt(text ?? '', 10);
  return Number.isInteger(value) ? value >>> 0 : Math.floor(Math.random() * 4294967296);
}
