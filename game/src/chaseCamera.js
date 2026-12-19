// The chase camera and the flying boat seen from it. The camera sits behind and above the
// aircraft, follows its bank and its pitch, and shakes in a buffet; the boat is drawn as a real
// silhouette with a high wing, two engines, a hull and wing floats, so a frame shows the aircraft
// in frame and the instruments are readable beside it.

import { FIELD, PALETTE } from './config.js';
import { DEG, clamp, createCamera, project, setCamera } from './math3d.js';

const CREAM = '#e9e4d2';
const RED = '#b33a34';
const DARK = '#23282c';

export function computeCamera(world, view, eye = 0) {
  const plane = world.plane;
  const camera = createCamera();
  if (view === 'cockpit') {
    const eyeFt = 5.6;
    setCamera(camera, plane.x, plane.altFt * 0.3048 + eyeFt, plane.z, plane.heading, plane.pitch, plane.roll, FIELD.width / 2, 300);
    camera.focal = 520;
    return camera;
  }
  const distance = view === 'wide' ? 40 + eye * 0.012 : 26 + eye * 0.01;
  const height = view === 'wide' ? 14 + eye * 0.006 : 7.5 + eye * 0.008;
  const rad = (plane.heading * DEG);
  const x = plane.x - Math.sin(rad) * distance;
  const z = plane.z - Math.cos(rad) * distance;
  const y = plane.altFt * 0.3048 + height;
  setCamera(camera, x, y, z, plane.heading, clamp(plane.pitch - 7.5, -30, 20), plane.roll * 0.72, FIELD.width / 2, view === 'wide' ? 300 : 316);
  camera.focal = view === 'wide' ? 430 : 470;
  return camera;
}

export function drawChasePlane(ctx, world, camera, time, shake) {
  const plane = world.plane;
  const p = project(camera, plane.x, plane.altFt * 0.3048 + 0.6, plane.z);
  if (!p) return;
  const s = clamp(p.scale * 13, 30, 260);
  ctx.save();
  ctx.translate(p.x + shake.x, p.y + shake.y);
  ctx.rotate((plane.roll * Math.PI) / 180);

  // Wing floats, seen under the wing.
  ctx.fillStyle = DARK;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * s * 0.5, s * 0.1, s * 0.1, s * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wing: a long trapezoid with dihedral and a red tip.
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.moveTo(-s * 0.94, -s * 0.02);
  ctx.lineTo(-s * 0.1, s * 0.05);
  ctx.lineTo(s * 0.1, s * 0.05);
  ctx.lineTo(s * 0.94, -s * 0.02);
  ctx.lineTo(s * 0.9, s * 0.11);
  ctx.lineTo(s * 0.08, s * 0.19);
  ctx.lineTo(-s * 0.08, s * 0.19);
  ctx.lineTo(-s * 0.9, s * 0.11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = RED;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * s * 0.94, -s * 0.02);
    ctx.lineTo(side * s * 0.9, s * 0.11);
    ctx.lineTo(side * s * 0.72, s * 0.1);
    ctx.lineTo(side * s * 0.76, -s * 0.015);
    ctx.closePath();
    ctx.fill();
  }

  // Engines and props.
  for (const side of [-1, 1]) {
    const ex = side * s * 0.4;
    const ey = s * 0.09;
    ctx.fillStyle = '#cfc9b6';
    ctx.beginPath();
    ctx.ellipse(ex, ey, s * 0.1, s * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,44,48,0.8)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    const spin = time * 40 + side;
    ctx.fillStyle = 'rgba(40,44,48,0.35)';
    ctx.beginPath();
    ctx.ellipse(ex, ey - s * 0.02, s * 0.085, s * 0.008, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,34,38,0.55)';
    ctx.lineWidth = 1;
    for (let blade = 0; blade < 2; blade += 1) {
      const a = spin + blade * Math.PI;
      ctx.beginPath();
      ctx.moveTo(ex, ey - s * 0.02);
      ctx.lineTo(ex + Math.cos(a) * s * 0.09, ey - s * 0.02 + Math.sin(a) * s * 0.018);
      ctx.stroke();
    }
  }

  // Fuselage.
  const body = ctx.createLinearGradient(0, -s * 0.02, 0, s * 0.4);
  body.addColorStop(0, '#f3eedd');
  body.addColorStop(1, '#c9c3b1');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-s * 0.1, s * 0.06);
  ctx.lineTo(s * 0.1, s * 0.06);
  ctx.lineTo(s * 0.13, s * 0.3);
  ctx.lineTo(s * 0.06, s * 0.42);
  ctx.lineTo(-s * 0.06, s * 0.42);
  ctx.lineTo(-s * 0.13, s * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = RED;
  ctx.fillRect(-s * 0.128, s * 0.24, s * 0.256, s * 0.03);
  ctx.fillStyle = 'rgba(60,60,60,0.35)';
  ctx.fillRect(-s * 0.09, s * 0.31, s * 0.18, s * 0.05);
  // Hull step and the wake behind the tail.
  ctx.fillStyle = '#8e8b7d';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.42, s * 0.06, s * 0.02, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tail: fin and stabiliser.
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.moveTo(-s * 0.015, s * 0.1);
  ctx.lineTo(s * 0.015, s * 0.1);
  ctx.lineTo(s * 0.03, -s * 0.3);
  ctx.lineTo(-s * 0.03, -s * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.moveTo(s * 0.02, -s * 0.3);
  ctx.lineTo(s * 0.03, -s * 0.3);
  ctx.lineTo(s * 0.045, -s * 0.15);
  ctx.lineTo(s * 0.02, -s * 0.15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, -s * 0.27);
  ctx.lineTo(-s * 0.02, -s * 0.3);
  ctx.lineTo(s * 0.02, -s * 0.3);
  ctx.lineTo(s * 0.34, -s * 0.27);
  ctx.lineTo(s * 0.32, -s * 0.24);
  ctx.lineTo(-s * 0.32, -s * 0.24);
  ctx.closePath();
  ctx.fill();

  // Registration.
  ctx.fillStyle = '#1a1d20';
  ctx.font = `700 ${Math.max(7, s * 0.11)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('07', 0, s * 0.2);
  ctx.textAlign = 'left';
  ctx.restore();
}

export function drawPlaneShadow(ctx, world, camera) {
  const plane = world.plane;
  const p = project(camera, plane.x, 0.1, plane.z);
  if (!p) return;
  const s = clamp(p.scale * 13, 18, 120);
  ctx.fillStyle = 'rgba(20,10,16,0.18)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, s * 0.7, s * 0.12, (plane.heading - 90) * (Math.PI / 180) + camera.roll, 0, Math.PI * 2);
  ctx.fill();
}

export function drawWake(ctx, world, camera, time) {
  const plane = world.plane;
  if (!plane.onWater) return;
  const rad = (plane.heading * DEG);
  ctx.strokeStyle = `rgba(235,245,245,${0.22 + Math.sin(time * 4) * 0.05})`;
  ctx.lineWidth = 1.4;
  for (const side of [-1, 1]) {
    const a = project(camera, plane.x - Math.sin(rad) * 14 + Math.cos(rad) * side * 3, 0.25, plane.z - Math.cos(rad) * 14 - Math.sin(rad) * side * 3);
    const b = project(camera, plane.x - Math.sin(rad) * 120 + Math.cos(rad) * side * 16, 0.25, plane.z - Math.cos(rad) * 120 - Math.sin(rad) * side * 16);
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

export { PALETTE };
