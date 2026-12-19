// The three storm fronts that sit across the nine sorties, weakest first: a gust front, a rain
// wall, then the squall line itself. A front owns its wind, its rain, its sea state, how thick the
// wall is and how far it pushes a boat off the line. The palette shifts with it too, which is why
// the cover is orange and the cockpit shot is grey.

import { clamp } from './math3d.js';

export const FRONTS = [
  {
    id: 1,
    name: 'GUST FRONT',
    short: 'GUST',
    gustKt: 32,
    rain: 0.28,
    wall: 1.4,
    visibility: 0.78,
    seaState: 0.42,
    sky: '#5d7a86',
    skyLow: '#c9b28a',
    sea: '#33505c',
    fog: '#93a7ac',
    tint: '#e6c39a',
  },
  {
    id: 2,
    name: 'RAIN WALL',
    short: 'WALL',
    gustKt: 46,
    rain: 0.66,
    wall: 2.1,
    visibility: 0.44,
    seaState: 0.68,
    sky: '#33454e',
    skyLow: '#6f7a76',
    sea: '#243b45',
    fog: '#6f848a',
    tint: '#b9c2bd',
  },
  {
    id: 3,
    name: 'SQUALL LINE',
    short: 'LINE',
    gustKt: 58,
    rain: 0.88,
    wall: 2.8,
    visibility: 0.26,
    seaState: 0.86,
    sky: '#1d2a33',
    skyLow: '#4a4a52',
    sea: '#1a2b34',
    fog: '#4f6068',
    tint: '#8c9aa2',
  },
];

export function frontById(id) {
  return FRONTS[clamp(id - 1, 0, FRONTS.length - 1)];
}

/** Gust strength at the aircraft, in knots: the front's peak, breathing over time. */
export function gustNow(front, time, gust) {
  const pulse = 0.55 + 0.45 * Math.sin(time * 1.7 + gust.phase) * Math.sin(time * 0.53 + gust.phase * 0.7);
  return front.gustKt * (0.55 + 0.45 * pulse) * gust.gain;
}

/** How much of the wall the aircraft is inside: 0 clear, 1 the heart of it. */
export function wallDensity(front, x, z, wall) {
  if (!wall) return 0;
  const dx = x - wall.x;
  const dz = z - wall.z;
  const across = Math.abs(dx * Math.cos(wall.heading) - dz * Math.sin(wall.heading));
  const half = wall.width * 0.5;
  if (across > half) return 0;
  return clamp(1 - across / half, 0, 1) * front.rain;
}

export function visibilityFor(front, density) {
  return clamp(front.visibility - density * 0.22, 0.12, 1);
}

export function frontPalette(front) {
  return { sky: front.sky, skyLow: front.skyLow, sea: front.sea, fog: front.fog };
}
