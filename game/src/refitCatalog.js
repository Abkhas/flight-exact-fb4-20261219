// Eighteen refits, priced: the turnaround economy's whole catalogue. Every item is a real change
// to the aircraft's numbers (thrust, fuel, hull, flare, instruments), and each one has a quote
// from ChuTu, the mechanic, so the board reads like a workshop and not a shop.

export const REFITS = [
  { id: 'prop-balance', name: 'PROP BALANCE', price: 1800, effect: 'engine', amount: 8, quote: 'Two props, one sound again.' },
  { id: 'plug-set', name: 'PLUG SET', price: 900, effect: 'engine', amount: 4, quote: 'Cheap. Do it every turn.' },
  { id: 'oil-cooler', name: 'OIL COOLER', price: 2600, effect: 'engine', amount: 10, quote: 'The right engine runs hot. This helps.' },
  { id: 'fuel-bladder', name: 'FUEL BLADDER', price: 3200, effect: 'fuel', amount: 12, quote: 'Twelve more minutes. Maybe fifteen.' },
  { id: 'drop-tank', name: 'DROP TANK', price: 5400, effect: 'fuel', amount: 22, quote: 'Wing tank. Costs you drag, buys you range.' },
  { id: 'hull-patch', name: 'HULL PATCH', price: 1400, effect: 'hull', amount: 10, quote: 'Glue and rivets. It floats.' },
  { id: 'keel-strip', name: 'KEEL STRIP', price: 3800, effect: 'hull', amount: 18, quote: 'Stainless. The swell will not eat it.' },
  { id: 'frame-rib', name: 'FRAME RIB', price: 2200, effect: 'airframe', amount: 8, quote: 'One rib. Pick the one that matters.' },
  { id: 'skin-panel', name: 'SKIN PANEL', price: 4600, effect: 'airframe', amount: 14, quote: 'New skin over the old wounds.' },
  { id: 'flap-rig', name: 'FLAP RIG', price: 2400, effect: 'stall', amount: 3, quote: 'Slower on the water, slower in the air.' },
  { id: 'flare-rack', name: 'FLARE RACK', price: 1600, effect: 'flare', amount: 2, quote: 'Two more flares. Use them early.' },
  { id: 'landing-light', name: 'LANDING LIGHT', price: 1900, effect: 'visibility', amount: 0.08, quote: 'In the wall you will want this.' },
  { id: 'radio-set', name: 'RADIO SET', price: 2100, effect: 'radio', amount: 1, quote: 'Crystal clear, even in the line.' },
  { id: 'gyro-servo', name: 'GYRO SERVO', price: 2800, effect: 'instruments', amount: 1, quote: 'The dials stop lying.' },
  { id: 'float-step', name: 'FLOAT STEP', price: 3000, effect: 'takeoff', amount: 4, quote: 'Off the water four knots sooner.' },
  { id: 'brake-chute', name: 'BRAKE CHUTE', price: 4200, effect: 'landing', amount: 6, quote: 'For the short strip at the lamp.' },
  { id: 'storm-glass', name: 'STORM GLASS', price: 3400, effect: 'wind', amount: 0.12, quote: 'Reads the gust before it hits.' },
  { id: 'night-panel', name: 'NIGHT PANEL', price: 5000, effect: 'night', amount: 1, quote: 'Last light is not last if you can see.' },
];

export function refitById(id) {
  return REFITS.find((refit) => refit.id === id) ?? null;
}

export function refitForEffect(effect) {
  return REFITS.filter((refit) => refit.effect === effect);
}

export const REFIT_COUNT = REFITS.length;
