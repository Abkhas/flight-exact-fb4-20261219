// The bay: a seeded scatter of limestone karst islets, junk fleets, a lighthouse on its cliff,
// a rock arch and the water runway. Geometry only, no drawing: every shape is a lathe profile the
// renderer projects, so the same seed always gives the same skyline.

import { createRandom } from './random.js';
import { bearing, distance2d, wrap360 } from './math3d.js';

const RUNWAY = { x: 0, z: 0, heading: 277, length: 1150, width: 76, alt: 0 };

function islandProfile(random) {
  const lobes = [];
  const count = 9 + Math.floor(random() * 4);
  for (let i = 0; i < count; i += 1) {
    lobes.push(0.72 + random() * 0.52);
  }
  return lobes;
}

function makeIsland(random, x, z, radius, height, tint) {
  return {
    x,
    z,
    radius,
    height,
    tint,
    profile: islandProfile(random),
    tower: radius > 120 && random() < 0.35,
    caves: Math.floor(random() * 3),
  };
}

/**
 * Build the bay. `seed` fixes every rock, boat and lamp. `avoid` is the point the runway sits on:
 * nothing is placed within 420 m of it, so the takeoff run is always clear water.
 */
export function createBay(seed) {
  const random = createRandom(seed);
  const islands = [];
  const attempts = 260;
  for (let i = 0; i < attempts && islands.length < 34; i += 1) {
    const angle = random() * Math.PI * 2;
    const range = 520 + random() * 4200;
    const x = Math.sin(angle) * range;
    const z = Math.cos(angle) * range;
    if (distance2d(x, z, RUNWAY.x, RUNWAY.z) < 460) continue;
    let tooClose = false;
    for (const other of islands) {
      if (distance2d(x, z, other.x, other.z) < (other.radius + 180) * 0.9) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    const radius = 55 + random() * 210;
    const height = 46 + random() * 210 * (radius / 265);
    islands.push(makeIsland(random, x, z, radius, height, random()));
  }

  // The narrows: two long walls of rock that the NARROWS sortie threads.
  islands.push({
    x: 1180,
    z: 980,
    radius: 300,
    height: 168,
    tint: 0.42,
    profile: islandProfile(random),
    tower: false,
    caves: 2,
    wall: true,
    rotation: 0.6,
  });
  islands.push({
    x: 1620,
    z: 1240,
    radius: 260,
    height: 152,
    tint: 0.5,
    profile: islandProfile(random),
    tower: false,
    caves: 1,
    wall: true,
    rotation: 0.6,
  });

  // The arch of Heaven's Gate: two pillars 68 m apart, the gap at 260 ft.
  const archX = 2450;
  const archZ = 2650;
  islands.push({ x: archX - 52, z: archZ, radius: 44, height: 118, tint: 0.62, profile: islandProfile(random), tower: false, caves: 1, pillar: true });
  islands.push({ x: archX + 52, z: archZ + 8, radius: 40, height: 124, tint: 0.58, profile: islandProfile(random), tower: false, caves: 0, pillar: true });
  const arch = { x: archX, z: archZ, gap: 68, altFt: 268, span: 150 };

  // The lighthouse sits on its own cliff, the LIGHTHOUSE sortie's turning point.
  const lighthouse = { x: -2050, z: 2380, height: 96, towerHeight: 34, phase: 0 };

  // Five junk fleets scattered through the bay, each a cluster of two or three boats.
  const fleets = [];
  for (let f = 0; f < 5; f += 1) {
    const angle = random() * Math.PI * 2;
    const range = 900 + random() * 2600;
    const cx = Math.sin(angle) * range;
    const cz = Math.cos(angle) * range;
    const boats = 2 + Math.floor(random() * 2);
    const fleet = [];
    for (let b = 0; b < boats; b += 1) {
      fleet.push({
        x: cx + (random() - 0.5) * 120,
        z: cz + (random() - 0.5) * 120,
        heading: random() * 360,
        sails: 1 + (random() < 0.45 ? 1 : 0),
        lantern: random() < 0.7,
        phase: random() * 6.28,
      });
    }
    fleets.push({ x: cx, z: cz, boats: fleet, name: ['CAU VANG', 'BA HON', 'VUNG TAU', 'HON GAI', 'CAT BA'][f] });
  }

  return { seed, islands, arch, lighthouse, fleets, runway: { ...RUNWAY }, islandsSorted: null };
}

/** Distance from a point to the nearest rock face, and the rock; used for crash checks. */
export function rockAt(bay, x, z, altFt) {
  for (const island of bay.islands) {
    const d = distance2d(x, z, island.x, island.z);
    if (d > island.radius) continue;
    const taper = 0.55 + 0.45 * (1 - altFt / (island.height * 3.28 + 60));
    if (altFt / 3.28 < island.height * taper) return { island, distance: d };
  }
  return null;
}

/** The water runway's far threshold, and the bearing to it from anywhere. */
export function runwayAim(runway, x, z) {
  const rad = (runway.heading * Math.PI) / 180;
  const farX = runway.x + Math.sin(rad) * runway.length;
  const farZ = runway.z + Math.cos(rad) * runway.length;
  return { farX, farZ, bearing: bearing(x, z, farX, farZ), distance: distance2d(x, z, farX, farZ) };
}

/** Where a route point sits relative to the bay's centre line, for the chart. */
export function chartPoint(x, z) {
  return { x: 512 + x / 16, y: 320 - z / 16 };
}

export function bayExtent(bay) {
  let max = 0;
  for (const island of bay.islands) max = Math.max(max, distance2d(island.x, island.z, 0, 0) + island.radius);
  return max;
}

export { wrap360 };
