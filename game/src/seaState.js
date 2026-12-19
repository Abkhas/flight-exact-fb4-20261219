// The sea: one slow swell running through the bay plus a chop whose height follows the wind. The
// renderer asks for the water height and the streak phase at a world point; the landing grader asks
// for the swell at the touchdown spot, so a landing into a heavy sea is genuinely harder.

export function createSeaState() {
  return { time: 0, swell: 0.35, chop: 0.25, wind: 12, whitecaps: 0.2, foam: 0 };
}

export function stepSea(sea, dt, windKt, rain) {
  sea.time += dt;
  const targetSwell = 0.2 + Math.min(1, windKt / 60) * 0.9;
  sea.swell += (targetSwell - sea.swell) * Math.min(1, dt * 0.25);
  sea.chop = 0.12 + Math.min(0.7, windKt / 80) + rain * 0.25;
  sea.wind = windKt;
  sea.whitecaps = Math.min(1, windKt / 55);
  sea.foam = Math.min(1, sea.foam + rain * dt * 0.5) * 0.998;
  return sea;
}

/** Water height in metres at a point, the sum of two crossing swells. */
export function waterHeight(sea, x, z) {
  const t = sea.time;
  const swell = Math.sin(x * 0.012 + t * 0.7) * sea.swell * 0.9;
  const cross = Math.sin(z * 0.019 - t * 0.95 + x * 0.004) * sea.swell * 0.55;
  const chop = Math.sin(x * 0.09 + z * 0.06 + t * 3.1) * sea.chop * 0.22;
  return swell + cross + chop;
}

/** A 0..1 foam mask for the whitecap streaks the sea renderer lays down. */
export function foamAt(sea, x, z) {
  const a = Math.sin(x * 0.021 + z * 0.017 + sea.time * 1.6);
  const b = Math.sin(x * 0.05 - z * 0.03 + sea.time * 2.7);
  return Math.max(0, (a * 0.6 + b * 0.4) * sea.whitecaps);
}

export function seaStateName(sea) {
  const h = sea.swell * 2.4;
  if (h < 0.6) return 'GLASS';
  if (h < 1.2) return 'SLIGHT';
  if (h < 2.0) return 'MODERATE';
  if (h < 2.8) return 'ROUGH';
  return 'VERY ROUGH';
}
