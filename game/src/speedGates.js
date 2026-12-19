// Ring routes: given a sortie stage, lay the gates along a bent line out from the water strip,
// and test whether the aircraft actually threaded one. A ring is a vertical hoop 26 m across; a
// pass counts only when the aircraft crosses the hoop's plane inside the hoop, which is why the
// HUD can say "11/12" honestly.

import { DEG, bearing, distance2d, wrap180, wrap360 } from './math3d.js';
import { clamp } from './math3d.js';
import { runwayAim } from './karstWorld.js';

const RING_RADIUS_M = 26;

/** Push a route point out of any rock it would thread, so the gates sit over open water. */
function clearOfRock(bay, x, z, margin) {
  let px = x;
  let pz = z;
  for (const island of bay.islands) {
    const d = distance2d(px, pz, island.x, island.z);
    const need = island.radius + margin;
    if (d >= need) continue;
    const dx = (px - island.x) / (d || 1);
    const dz = (pz - island.z) / (d || 1);
    px = island.x + dx * need;
    pz = island.z + dz * need;
  }
  return { x: px, z: pz };
}

function pointAt(startX, startZ, heading, distance) {
  const rad = heading * DEG;
  return { x: startX + Math.sin(rad) * distance, z: startZ + Math.cos(rad) * distance };
}

/**
 * Lay an outbound route from the strip along `stage.turns`. Gate 0 is 420 m off the end of the
 * strip, and every gate after it sits `step` metres on from the last, its heading bent by the
 * stage's turn list. The goal is the last gate plus one more step.
 */
export function buildOutbound(bay, stage) {
  const runway = bay.runway;
  const rad = runway.heading * DEG;
  let x = runway.x + Math.sin(rad) * 380;
  let z = runway.z + Math.cos(rad) * 380;
  let heading = runway.heading;
  const points = [];
  const gates = [];
  for (let i = 0; i < stage.gates; i += 1) {
    heading = wrap360(heading + (stage.turns?.[i] ?? 0));
    const raw = pointAt(x, z, heading, stage.step);
    const point = clearOfRock(bay, raw.x, raw.z, 130);
    x = point.x;
    z = point.z;
    points.push({ x, z, heading });
    const alt = stage.altFt + Math.sin(i * 1.7) * (stage.tight ? 22 : 46);
    gates.push({ index: i + 1, x, z, heading, altFt: alt, radius: RING_RADIUS_M, passed: false, active: i === 0 });
  }
  const goalPoint = pointAt(x, z, heading, stage.step * 0.9);
  points.push({ x: goalPoint.x, z: goalPoint.z, heading });
  return {
    points,
    gates,
    heading,
    goal: { x: goalPoint.x, z: goalPoint.z, heading, type: stage.goal.type, label: stage.goal.label },
    length: gates.reduce((sum, gate) => sum + stage.step, 0),
  };
}

/** Lay a return route from wherever the aircraft is back toward the strip, gates on the way. */
export function buildReturn(bay, from, stage) {
  const aim = runwayAim(bay.runway, from.x, from.z);
  const base = aim.bearing;
  const points = [];
  const gates = [];
  let x = from.x;
  let z = from.z;
  let heading = base;
  const total = distance2d(from.x, from.z, aim.farX, aim.farZ);
  const spacing = Math.max(280, total / (stage.gates + 1.4));
  for (let i = 0; i < stage.gates; i += 1) {
    heading = wrap360(base + (stage.turns?.[i] ?? 0) * 0.55);
    const raw = pointAt(x, z, heading, spacing);
    const point = clearOfRock(bay, raw.x, raw.z, 130);
    x = point.x;
    z = point.z;
    points.push({ x, z, heading });
    gates.push({
      index: i + 1,
      x,
      z,
      heading,
      altFt: stage.altFt + Math.sin(i * 2.1) * 40,
      radius: RING_RADIUS_M + 8,
      passed: false,
      active: i === 0,
    });
  }
  return {
    points,
    gates,
    heading: base,
    goal: { x: aim.farX, z: aim.farZ, heading: base, type: stage.goal.type, label: stage.goal.label },
    length: total,
  };
}

/**
 * Did the aircraft cross gate `gate` between the last two positions? The crossing is found in the
 * gate's own frame: along its heading (must change sign) and across it (must be inside the hoop).
 */
export function crossedGate(gate, prev, next) {
  const rad = gate.heading * DEG;
  const fx = Math.sin(rad);
  const fz = Math.cos(rad);
  const rx = Math.cos(rad);
  const rz = -Math.sin(rad);
  const before = (prev.x - gate.x) * fx + (prev.z - gate.z) * fz;
  const after = (next.x - gate.x) * fx + (next.z - gate.z) * fz;
  if (before > 0 || after <= 0) return null;
  const along = before / (before - after || 1);
  const cx = prev.x + (next.x - prev.x) * along;
  const cz = prev.z + (next.z - prev.z) * along;
  const lateral = (cx - gate.x) * rx + (cz - gate.z) * rz;
  if (Math.abs(lateral) > gate.radius) return null;
  const altitude = prev.altFt + (next.altFt - prev.altFt) * along;
  const vertical = altitude - gate.altFt;
  if (Math.abs(vertical) > gate.radius * 3.28) return null;
  return { lateral, vertical, altitude, miss: Math.abs(lateral) / gate.radius };
}

/** How well a pass threaded the hoop: 1 dead centre, 0 on the rim. */
export function threadingQuality(pass) {
  const lateral = Math.abs(pass.lateral) / RING_RADIUS_M;
  const vertical = Math.abs(pass.vertical) / (RING_RADIUS_M * 3.28);
  return Math.max(0, 1 - Math.sqrt(lateral * lateral + vertical * vertical));
}

export function nextGate(route, index) {
  return route.gates[index] ?? null;
}

export function routeBearing(route, index, x, z) {
  const gate = route.gates[index];
  if (!gate) return route.goal.heading;
  return bearing(x, z, gate.x, gate.z);
}

export function gateOffset(route, index, x, z) {
  const gate = route.gates[index];
  if (!gate) return { lateral: 0, distance: 0 };
  const rad = gate.heading * DEG;
  const lateral = (x - gate.x) * Math.cos(rad) - (z - gate.z) * Math.sin(rad);
  return { lateral, distance: distance2d(x, z, gate.x, gate.z) };
}

export { RING_RADIUS_M, wrap180 };
