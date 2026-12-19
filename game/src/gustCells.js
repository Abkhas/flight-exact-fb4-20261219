// Gust cells: small rotating pockets of wind that drift across the route. Each one pushes the
// aircraft sideways and rolls the wings; the strength you feel depends on how deep inside the
// cell you are and how strong the front is. The gust gauge on the HUD reads the same number.

import { clamp, distance2d } from './math3d.js';

export function createGustCells(front, route, random) {
  const cells = [];
  const count = 4 + front.id;
  for (let i = 0; i < count; i += 1) {
    const anchor = route.points[Math.min(route.points.length - 1, 1 + Math.floor(random() * (route.points.length - 2)))];
    cells.push({
      x: anchor.x + (random() - 0.5) * 700,
      z: anchor.z + (random() - 0.5) * 700,
      radius: 160 + random() * 220,
      strength: 0.55 + random() * 0.65,
      drift: (random() - 0.5) * 14,
      phase: random() * 6.28,
    });
  }
  return cells;
}

export function stepGustCells(cells, dt, time) {
  for (const cell of cells) {
    cell.x += Math.sin(time * 0.21 + cell.phase) * cell.drift * dt;
    cell.z += Math.cos(time * 0.17 + cell.phase) * cell.drift * 0.6 * dt;
  }
}

/**
 * The gust at a point: magnitude in knots and a sideways push vector. Only the horizontal part
 * matters to the flight model, which leans the aircraft against it.
 */
export function gustAt(cells, front, x, z, time, peakKt) {
  let push = 0;
  let dirX = 0;
  let dirZ = 0;
  for (const cell of cells) {
    const d = distance2d(x, z, cell.x, cell.z);
    if (d > cell.radius) continue;
    const falloff = 1 - d / cell.radius;
    const wobble = 0.7 + 0.3 * Math.sin(time * 2.3 + cell.phase);
    const strength = cell.strength * falloff * wobble;
    push += strength;
    dirX += Math.sin(cell.phase + time * 0.4) * strength;
    dirZ += Math.cos(cell.phase + time * 0.4) * strength;
  }
  const magnitude = clamp(push, 0, 1.2) * peakKt * 0.55;
  return { kt: magnitude, dirX, dirZ, inside: push };
}

export function strongestCell(cells) {
  let best = null;
  for (const cell of cells) if (best === null || cell.strength > best.strength) best = cell;
  return best;
}
