// Fuel planning: remaining fuel, the burn rate the throttle implies, the range still in the
// tanks, and the bingo point. The HUD's fuel bar and the BINGO light read this module, and the
// debrief uses it to say whether the boat came home with a margin or on fumes.

import { FUEL } from './config.js';
import { clamp } from './math3d.js';

export function createFuelPlanner() {
  return { fuel: FUEL.full, bingo: false, bingoSaid: false, rangeKm: 0, burnKt: 0, reserve: FUEL.reserve };
}

export function stepFuel(fuel, dt, plane) {
  fuel.fuel = plane.fuel;
  const burnPerHour = 62 * (0.35 + plane.throttle * 0.65);
  fuel.burnKt = burnPerHour;
  const hoursLeft = plane.fuel / Math.max(1, burnPerHour);
  fuel.rangeKm = hoursLeft * Math.max(40, plane.speedKt) * 1.852;
  fuel.bingo = plane.fuel <= FUEL.bingo;
  return fuel;
}

export function fuelState(fuel, distanceToHomeM) {
  const needed = distanceToHomeM / 1000 / 1.852;
  const hoursLeft = fuel.fuel / Math.max(1, fuel.burnKt);
  const reachable = hoursLeft * 90;
  if (fuel.fuel <= 0) return 'DRY';
  if (needed > reachable * 0.92) return 'BINGO';
  if (needed > reachable * 0.6) return 'TIGHT';
  return 'OK';
}

export function fuelFraction(fuel) {
  return clamp(fuel.fuel / FUEL.full, 0, 1);
}
