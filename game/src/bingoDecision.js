// Bingo: the moment the fuel left is only just enough to get home, the radio calls it and the
// decision keys open up. Pressing B confirms the bingo and turns the return into a straight line;
// ignoring it keeps the mission running but spends the reserve, and a dry tank is a lost airframe.

import { distance2d } from './math3d.js';
import { runwayAim } from './karstWorld.js';

export function createBingoState() {
  return { called: false, confirmed: false, calledAt: 0, marginKt: 0, homeDistanceM: 0 };
}

export function stepBingo(bingo, fuel, bay, plane, time) {
  const aim = runwayAim(bay.runway, plane.x, plane.z);
  bingo.homeDistanceM = aim.distance;
  const hoursLeft = plane.fuel / Math.max(1, fuel.burnKt);
  const reachM = hoursLeft * Math.max(60, plane.speedKt) * 1.852 * 1000;
  bingo.marginKt = Math.round((reachM - aim.distance) / 1000);
  if (!bingo.called && plane.fuel <= 22) {
    bingo.called = true;
    bingo.calledAt = time;
  }
  return bingo;
}

export function confirmBingo(bingo) {
  bingo.confirmed = true;
  return bingo;
}

export function bingoPhrase(bingo) {
  if (bingo.confirmed) return 'BINGO CONFIRMED, DIRECT HOME';
  if (bingo.called) return 'BINGO FUEL';
  return 'FUEL OK';
}
