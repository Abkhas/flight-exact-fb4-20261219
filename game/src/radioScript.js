// The radio: every call the campaign makes, keyed by what happened. The flight HUD's brass radio
// strip shows the current line; the debrief lists the last few. Lines carry a speaker so the
// strip can colour them: tower, the boat, the shed.

const SPEAKERS = { tower: 'TOWER', boat: 'HAI AU 07', shed: 'SHED', mai: 'MAI' };

const LINES = {
  takeoff: { tower: 'HAI AU 07, cleared for the water run, runway 27.', boat: 'Rolling.' },
  ring: { boat: 'Gate. Clean through.', tower: 'Nice line, 07.' },
  miss: { tower: 'You missed the gate, 07. Ladder is back to one.' },
  stall: { boat: 'Buffet. Nose down.', tower: 'Watch your margin.' },
  gust: { boat: 'Gust. Holding left.', tower: 'Wind is across the bay.' },
  downdraught: { boat: 'Sinking hard. Throttle up.', tower: 'Column under you, 07.' },
  wall: { tower: 'You are in the wall. Instruments only.', boat: 'Instruments.' },
  bingo: { boat: 'Bingo fuel.', tower: 'Confirm bingo, 07.' },
  flare: { boat: 'Flare away.', tower: 'Fleet has it. They are running.' },
  rescue: { boat: 'We have him. Coming home.', tower: 'Good. Bring him gently.' },
  escort: { boat: 'Lantern in sight. He is following.', tower: 'Walk him home.' },
  touchdown: { tower: 'Touchdown. Welcome back, 07.' },
  greaser: { tower: 'That was a greaser. Drinks are on ChuTu.' },
  goaround: { boat: 'Going around.', tower: 'Copy go-around, 07.' },
  crash: { tower: 'Zero seven, say again. ... Zero seven.' },
  dry: { boat: 'Both tanks dry.', tower: 'Glide her in, 07.' },
  sickengine: { boat: 'Right engine rough. Holding rudder.', tower: 'Understood. Arch is yours.' },
  arch: { boat: 'Through the gate.', tower: 'Heaven’s gate. Well flown.' },
  done: { tower: 'Stage complete, 07. Turnaround when ready.' },
};

export function radioLine(key, speakerOverride) {
  const entry = LINES[key];
  if (!entry) return null;
  if (speakerOverride) {
    const text = entry[speakerOverride];
    if (text) return { speaker: SPEAKERS[speakerOverride] ?? speakerOverride, text, key };
  }
  const first = Object.keys(entry)[0];
  return { speaker: SPEAKERS[first] ?? first, text: entry[first], key };
}

export function allKeys() {
  return Object.keys(LINES);
}
