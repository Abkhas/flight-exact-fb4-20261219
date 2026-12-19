// The score ledger: every point is an event with a kind and a label, so the debrief can break the
// total down into rings, drops, rescues, landings and stage completion instead of showing one
// anonymous number. The cover's score and the campaign total are the same ledger summed.

import { SCORE } from './config.js';

export function createScoreLedger() {
  return { entries: [], total: 0, byKind: {} };
}

export function addScore(ledger, kind, amount, label) {
  if (amount <= 0) return ledger.total;
  ledger.entries.push({ kind, amount, label });
  ledger.total += amount;
  ledger.byKind[kind] = (ledger.byKind[kind] ?? 0) + amount;
  return ledger.total;
}

export function addRing(ledger, ladderMultiplier, label) {
  return addScore(ledger, 'ring', SCORE.ring * ladderMultiplier, label);
}

export function addRescue(ledger, count) {
  return addScore(ledger, 'rescue', SCORE.rescue * count, `${count} RESCUED`);
}

export function addDrop(ledger, count) {
  return addScore(ledger, 'drop', SCORE.drop * count, `${count} DROPS`);
}

export function addStage(ledger, label) {
  return addScore(ledger, 'stage', SCORE.stage, label);
}

export function addLanding(ledger, grade, points) {
  return addScore(ledger, 'landing', points, `LANDING ${grade}`);
}

export function scoreBreakdown(ledger) {
  return Object.entries(ledger.byKind).map(([kind, amount]) => ({ kind, amount }));
}

export function formatScore(value) {
  return value.toLocaleString('en-US');
}
