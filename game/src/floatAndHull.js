// Float and hull: the flying boat's water behaviour. Hull integrity falls with every hard
// contact, a holed hull takes on water and drags the boat down, and at zero the boat is lost.
// The landing grader asks this module whether the water was calm enough to touch.

export function createFloatAndHull() {
  return { integrity: 100, water: 0, drag: 0, lastContact: 0, contacts: 0 };
}

export function hullContact(float, vs, speedKt, swell, dt) {
  float.contacts += 1;
  float.lastContact = Math.abs(vs);
  const hard = Math.max(0, -vs - 140) / 30;
  const chop = swell * 0.6;
  const speedFactor = Math.max(0, speedKt - 88) * 0.35;
  const damage = hard + chop + speedFactor;
  float.integrity = Math.max(0, float.integrity - damage);
  float.water = Math.min(1, float.water + (float.integrity < 60 ? dt * 0.05 : 0));
  float.drag = float.water * 1.8;
  return damage;
}

export function hullState(float) {
  if (float.integrity <= 0) return 'FLOODED';
  if (float.integrity < 40) return 'TAKING WATER';
  if (float.integrity < 75) return 'WEEPING';
  return 'TIGHT';
}
