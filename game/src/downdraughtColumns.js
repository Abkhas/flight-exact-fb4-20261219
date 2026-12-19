// Downdraught columns: the cold sinking air under a squall, drawn as thin grey columns from the
// cloud base to the sea. Inside one the aircraft is pushed down hard; the cockpit shot's
// "DOWNDRAUGHT" warning is this module's reading, and a rescue that flies under one loses height
// it has to win back with throttle and pitch.

import { clamp, distance2d } from './math3d.js';

export function createDowndraughts(front, route, random) {
  const columns = [];
  const count = 2 + front.id;
  for (let i = 0; i < count; i += 1) {
    const anchor = route.points[Math.min(route.points.length - 1, 1 + Math.floor(random() * Math.max(1, route.points.length - 2)))];
    columns.push({
      x: anchor.x + (random() - 0.5) * 520,
      z: anchor.z + (random() - 0.5) * 520,
      radius: 90 + random() * 120,
      strength: 380 + random() * 460,
      topFt: 1800 + random() * 1400,
      phase: random() * 6.28,
    });
  }
  return columns;
}

/** Descent in feet per minute at a point, and the column that causes it. */
export function downdraughtAt(columns, x, z, altFt) {
  let fpm = 0;
  let column = null;
  for (const item of columns) {
    const d = distance2d(x, z, item.x, item.z);
    if (d > item.radius || altFt > item.topFt) continue;
    const falloff = 1 - d / item.radius;
    const strength = item.strength * falloff * falloff;
    if (strength > fpm) {
      fpm = strength;
      column = item;
    }
  }
  return { fpm, column, intensity: clamp(fpm / 800, 0, 1) };
}

export function columnDistance(columns, x, z) {
  let nearest = Infinity;
  for (const item of columns) nearest = Math.min(nearest, distance2d(x, z, item.x, item.z) - item.radius);
  return nearest;
}
