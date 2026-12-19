// The turnaround: credits earned from the sorties, refits bought from the catalogue, and the
// modifiers they leave on the aircraft. A refit is applied to `mods`, which the world hands to the
// flight model when the next stage starts, so what you buy is what you fly.

import { REFITS, refitById } from './refitCatalog.js';
import { clamp } from './math3d.js';

export function createEconomy(credits = 6000) {
  return { credits, owned: [], mods: defaultMods(), purchases: 0 };
}

export function defaultMods() {
  return { engine: 0, fuel: 0, hull: 0, airframe: 0, stall: 0, flare: 0, visibility: 0, radio: 0, instruments: 0, takeoff: 0, landing: 0, wind: 0, night: 0 };
}

export function canAfford(economy, refit) {
  return economy.credits >= refit.price && !economy.owned.includes(refit.id);
}

export function buyRefit(economy, refitId) {
  const refit = refitById(refitId);
  if (!refit || !canAfford(economy, refit)) return { ok: false, refit, reason: economy.owned.includes(refitId) ? 'FITTED' : 'NO CREDITS' };
  economy.credits -= refit.price;
  economy.owned.push(refit.id);
  economy.purchases += 1;
  economy.mods[refit.effect] = (economy.mods[refit.effect] ?? 0) + refit.amount;
  return { ok: true, refit, reason: '' };
}

export function refitOptions(economy, sortieId) {
  const preferred = {
    1: ['prop-balance', 'hull-patch', 'flap-rig'],
    2: ['frame-rib', 'gyro-servo', 'prop-balance'],
    3: ['flare-rack', 'fuel-bladder', 'radio-set'],
    4: ['hull-patch', 'flap-rig', 'keel-strip'],
    5: ['radio-set', 'landing-light', 'gyro-servo'],
    6: ['flap-rig', 'storm-glass', 'frame-rib'],
    7: ['brake-chute', 'keel-strip', 'float-step'],
    8: ['oil-cooler', 'prop-balance', 'frame-rib'],
    9: ['night-panel', 'storm-glass', 'fuel-bladder'],
  };
  const ids = preferred[clamp(sortieId, 1, 9)] ?? ['prop-balance', 'hull-patch', 'frame-rib'];
  return ids.map(refitById).filter(Boolean).map((refit) => ({ refit, affordable: canAfford(economy, refit), fitted: economy.owned.includes(refit.id) }));
}

export function spendCredits(economy, amount) {
  economy.credits = Math.max(0, economy.credits - amount);
  return economy.credits;
}

export function earnCredits(economy, amount) {
  economy.credits += amount;
  return economy.credits;
}

export function refitsFitted(economy) {
  return `${economy.owned.length}/${REFITS.length}`;
}
