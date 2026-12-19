// Small 3D helpers: a pinhole camera looking down a heading with pitch and roll, projection of
// world points (metres, +y up, sea at y = 0) to screen pixels, and the angle and distance
// arithmetic the navigation and the mission goals use. No state lives here.

export const DEG = Math.PI / 180;

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function approach(value, target, rate) {
  if (value < target) return Math.min(target, value + rate);
  return Math.max(target, value - rate);
}

/** Wrap an angle in degrees into -180..180. */
export function wrap180(deg) {
  let d = deg % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

export function wrap360(deg) {
  const d = deg % 360;
  return d < 0 ? d + 360 : d;
}

/** Compass bearing from a point to a point, 0 = north (+z), clockwise. */
export function bearing(fromX, fromZ, toX, toZ) {
  return wrap360(Math.atan2(toX - fromX, toZ - fromZ) / DEG);
}

export function distance2d(ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  return Math.sqrt(dx * dx + dz * dz);
}

export function createCamera() {
  return { x: 0, y: 0, z: 0, heading: 0, pitch: 0, roll: 0, focal: 470, cx: 0, cy: 0 };
}

/** Place the camera; `eye` is metres above the water, `cx`/`cy` the screen centre. */
export function setCamera(camera, x, eye, z, heading, pitch, roll, cx, cy) {
  camera.x = x;
  camera.y = eye;
  camera.z = z;
  camera.heading = heading * DEG;
  camera.pitch = pitch * DEG;
  camera.roll = roll * DEG;
  camera.cx = cx;
  camera.cy = cy;
  return camera;
}

/**
 * Project a world point. Returns {x, y, depth, scale} or null when the point is behind the lens.
 * Roll rotates the whole projected field around the screen centre, which is what banks the world.
 */
export function project(camera, x, y, z) {
  const dx = x - camera.x;
  const dy = y - camera.y;
  const dz = z - camera.z;
  const ch = Math.cos(camera.heading);
  const sh = Math.sin(camera.heading);
  const right = dx * ch - dz * sh;
  const forward = dx * sh + dz * ch;
  const cp = Math.cos(camera.pitch);
  const sp = Math.sin(camera.pitch);
  const up = dy * cp - forward * sp;
  const depth = forward * cp + dy * sp;
  if (depth < 0.6) return null;
  const sx = (right / depth) * camera.focal;
  const sy = (-up / depth) * camera.focal;
  const cr = Math.cos(camera.roll);
  const sr = Math.sin(camera.roll);
  return {
    x: camera.cx + sx * cr - sy * sr,
    y: camera.cy + sx * sr + sy * cr,
    depth,
    scale: camera.focal / depth,
  };
}

/** Where the water horizon crosses the screen at this attitude (before roll). */
export function horizonY(camera) {
  return camera.cy + camera.focal * Math.tan(camera.pitch);
}

export function mulberry32(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function mix3(hexA, hexB, t, hexC, u) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const c = hexToRgb(hexC);
  const f = (x, y, z) => Math.round(lerp(lerp(x, y, clamp(t, 0, 1)), z, clamp(u, 0, 1)));
  return `rgb(${f(a.r, b.r, c.r)},${f(a.g, b.g, c.g)},${f(a.b, b.b, c.b)})`;
}

export function mixHex(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const c = (x, y) => Math.round(lerp(x, y, clamp(t, 0, 1)));
  return `rgb(${c(ca.r, cb.r)},${c(ca.g, cb.g)},${c(ca.b, cb.b)})`;
}
