// Every tuning number, colour and key binding in one place. The playfield is a fixed 1024x640
// logical area scaled to the window, so no rule below depends on the screen size.
// World units are metres on the water plane, altitude is in feet (what the dials read), and the
// speed is in knots (also what the dials read); KT and FT convert between them.

export const FIELD = { width: 1024, height: 640 };
export const STEP = 1 / 60;
export const KT = 0.5144;
export const FT = 0.3048;

export const AIRCRAFT = {
  callsign: 'HAI AU 07',
  type: 'Kestrel FB-2 flying boat',
  stallKt: 54,
  vneKt: 152,
  maxThrustKt: 9.8,
  dragKt: 0.00042,
  gearDragKt: 0.55,
  rollRateDeg: 64,
  pitchRateDeg: 26,
  pitchLimitDeg: 18,
  turnSlope: 1091,
  engineCount: 2,
};

export const FUEL = { full: 100, burnPerSecond: 0.062, bingo: 18, reserve: 8 };

export const SCORE = {
  ring: 6000,
  ladder: [1, 2, 4, 8],
  rescue: 5000,
  drop: 3500,
  escort: 2500,
  bingo: 8000,
  stage: 15000,
  grades: { GREASER: 12000, 'ON RAILS': 9000, BINGO: 6000, TURNAROUND: 4000, 'GO AROUND': 0, CRASH: 0 },
};

export const LIMITS = {
  stageSeconds: 260,
  approachSeconds: 95,
  crashDescentFpm: -420,
  crashRollDeg: 18,
  crashSpeedKt: 108,
  touchdownKt: 96,
  hullFail: 0,
};

export const PALETTE = {
  ink: '#0b1016',
  paper: '#e9e2cf',
  brass: '#c9a45c',
  brassDark: '#7d6330',
  glass: '#101a20',
  red: '#e5534b',
  amber: '#f2b84c',
  green: '#63d08a',
  cyan: '#7fd6e0',
  steel: '#8b98a6',
  storm: '#2b3a44',
  stormLight: '#5b7480',
  sunset: '#f0a35e',
  sunsetDeep: '#b4523f',
  dusk: '#4a4a72',
  fog: '#9fb0b6',
};

export const FONT = 'system-ui, "Segoe UI", Roboto, sans-serif';
export const MONO = 'ui-monospace, "Cascadia Mono", Consolas, monospace';

/** The key strip shown on every flight frame: what each control does. */
export const KEYS = [
  ['W/S', 'THROTTLE'],
  ['A/D', 'BANK'],
  ['R/F', 'PITCH'],
  ['SPACE', 'FLARE / DROP'],
  ['C', 'CAMERA'],
  ['G', 'GEAR'],
  ['L', 'LIGHTS'],
  ['B', 'BINGO'],
  ['M', 'CHART'],
  ['P', 'PAUSE'],
];

export const STORAGE_KEY = 'squall-line.progress.v1';

export const DEFAULT_SEED = 250304;
