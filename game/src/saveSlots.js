// Three save slots in the browser's own storage, each holding the campaign's progress and nothing
// else. Storage can be off (private windows), so every read and write is guarded and the game
// simply starts fresh when it is.

import { STORAGE_KEY } from './config.js';

const SLOTS = 3;

function key(slot) {
  return `${STORAGE_KEY}.${slot}`;
}

export function readSlot(slot) {
  try {
    const raw = window.localStorage.getItem(key(slot));
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

export function writeSlot(slot, progress) {
  try {
    window.localStorage.setItem(key(slot), JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function clearSlot(slot) {
  try {
    window.localStorage.removeItem(key(slot));
    return true;
  } catch {
    return false;
  }
}

export function slotSummary(slot) {
  const data = readSlot(slot);
  if (!data) return { slot, empty: true, text: 'EMPTY' };
  const flown = Object.keys(data.grades ?? {}).length;
  return { slot, empty: false, text: `${flown}/9 FLOWN · ${data.score ?? 0} PTS` };
}

export function listSlots() {
  const list = [];
  for (let slot = 0; slot < SLOTS; slot += 1) list.push(slotSummary(slot));
  return list;
}

export { SLOTS };
