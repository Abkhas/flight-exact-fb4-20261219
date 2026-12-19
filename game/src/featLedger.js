// Twenty feats, each a thing the campaign actually does, awarded from the debrief's own numbers.
// The feat rail on the cover and the debrief's FEATS bar read this ledger; nothing here is text
// that was typed in for show.

export const FEATS = [
  { id: 'first-light', name: 'FIRST LIGHT', hint: 'Land once' },
  { id: 'greaser', name: 'GREASER', hint: 'A greaser landing' },
  { id: 'ring-runner', name: 'RING RUNNER', hint: 'Eight rings in one sortie' },
  { id: 'on-rails', name: 'ON RAILS', hint: 'Land with the x8 ladder' },
  { id: 'bingo', name: 'BINGO', hint: 'Land on bingo fuel' },
  { id: 'wall-runner', name: 'WALL RUNNER', hint: 'Cross a rain wall' },
  { id: 'arch-threader', name: 'ARCH THREADER', hint: "Thread Heaven's Gate" },
  { id: 'one-engine', name: 'ONE ENGINE', hint: 'Land on one engine' },
  { id: 'five-fleets', name: 'FIVE FLEETS', hint: 'Flare all five fleets' },
  { id: 'stall-margin', name: 'STALL MARGIN', hint: 'Hold 8 kt margin all stage' },
  { id: 'lantern', name: 'LANTERN', hint: 'Find the lost junk' },
  { id: 'cliff', name: 'CLIFF', hint: 'Take the lighthouse window' },
  { id: 'crate', name: 'ON THE MARK', hint: 'Three crates on the mark' },
  { id: 'nine-lives', name: 'NINE LIVES', hint: 'Rescue nine people' },
  { id: 'everyone-home', name: 'EVERYONE HOME', hint: 'Finish the campaign' },
  { id: 'three-fronts', name: 'THREE FRONTS', hint: 'Fly all three fronts' },
  { id: 'smooth', name: 'SMOOTH', hint: 'Throttle score above 85' },
  { id: 'tight', name: 'TIGHT', hint: 'Land under 60% airframe' },
  { id: 'night-owl', name: 'NIGHT OWL', hint: 'Finish LAST LIGHT' },
  { id: 'full-house', name: 'FULL HOUSE', hint: 'All eighteen stages' },
];

export function createFeatLedger() {
  return { earned: [], total: 0 };
}

export function awardFeat(ledger, id) {
  if (!FEATS.some((feat) => feat.id === id)) return false;
  if (ledger.earned.includes(id)) return false;
  ledger.earned.push(id);
  ledger.total = ledger.earned.length;
  return true;
}

export function hasFeat(ledger, id) {
  return ledger.earned.includes(id);
}

export function featName(id) {
  return FEATS.find((feat) => feat.id === id)?.name ?? id;
}

export function featRail(ledger, count = 8) {
  return ledger.earned.slice(-count).map(featName);
}

export const FEAT_COUNT = FEATS.length;
