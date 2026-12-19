// Damage: what the airframe has taken. A wall crossing at speed, a hard touchdown, a gust that
// slams the hull or a brush with karst all write here. The airframe percentage, the hull and the
// engine health the HUD shows come from this one ledger, and the crash investigator reads it.

import { clamp } from './math3d.js';

export function createDamageModel() {
  return { airframe: 100, hull: 100, engine: 100, incidents: [], total: 0 };
}

export function addDamage(damage, amount, cause) {
  const before = damage.airframe;
  damage.airframe = clamp(damage.airframe - amount, 0, 100);
  damage.total += before - damage.airframe;
  damage.incidents.push({ cause, amount, at: damage.total });
  return damage;
}

export function addHullDamage(damage, amount, cause) {
  damage.hull = clamp(damage.hull - amount, 0, 100);
  damage.incidents.push({ cause, amount, at: damage.total });
  return damage;
}

export function airframeState(damage) {
  if (damage.airframe <= 0) return 'LOST';
  if (damage.airframe < 35) return 'CRITICAL';
  if (damage.airframe < 65) return 'DAMAGED';
  if (damage.airframe < 90) return 'WORN';
  return 'SOUND';
}

export function damageFromTouchdown(vs, speedKt, rollDeg) {
  let amount = 0;
  if (vs < -120) amount += (-vs - 120) / 26;
  if (speedKt > 92) amount += (speedKt - 92) * 0.9;
  if (Math.abs(rollDeg) > 8) amount += (Math.abs(rollDeg) - 8) * 0.8;
  return amount;
}
