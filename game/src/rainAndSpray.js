// Rain and spray, drawn in screen space over the world: slanted streaks whose density is the
// front's rain, a grey veil when the aircraft is inside the wall, spray thrown up by the hull on
// the water and at touchdown, and the white flecks of the sea's chop near the camera.

import { FIELD } from './config.js';
import { clamp } from './math3d.js';

function hash(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawRain(ctx, world, camera, time, visibility, intensity) {
  const rain = world.front.rain * (0.5 + visibility * 0.5);
  if (rain <= 0.02) return;
  const count = Math.floor(240 * rain);
  const speed = 1300 + world.plane.speedKt * 3;
  ctx.strokeStyle = `rgba(200,220,225,${0.1 + rain * 0.22})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < count; i += 1) {
    const seed = hash(i);
    const x = ((seed * FIELD.width * 1.4 + time * 40) % (FIELD.width + 200)) - 100;
    const y = ((hash(i + 99) * FIELD.height * 1.4 + time * speed) % (FIELD.height + 220)) - 110;
    const slant = 22 + world.plane.roll * 0.6;
    ctx.moveTo(x, y);
    ctx.lineTo(x - slant * 0.22, y + 16 + rain * 12);
  }
  ctx.stroke();

  // The veil of the wall itself.
  const density = world.wall ? wallVeil(world, camera) : 0;
  if (density > 0.02) {
    ctx.fillStyle = `rgba(120,138,145,${density * 0.5})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
}

function wallVeil(world, camera) {
  if (!world.wall) return 0;
  const dx = world.plane.x - world.wall.x;
  const dz = world.plane.z - world.wall.z;
  const across = Math.abs(dx * Math.cos(world.wall.heading) - dz * Math.sin(world.wall.heading));
  const half = world.wall.width * 0.5;
  if (across > half) return 0;
  return clamp(1 - across / half, 0, 1);
}

export function drawSpray(ctx, world, time) {
  const plane = world.plane;
  if (!plane) return;
  const onWater = plane.onWater && plane.speedKt > 8;
  const touchdown = world.touchdownRow && world.stageClock - (world.touchdownRow.at ?? 0) < 1.2;
  if (!onWater && !touchdown) return;
  const amount = onWater ? clamp(plane.speedKt / 90, 0, 1) : 0.8;
  const cx = FIELD.width / 2;
  const cy = FIELD.height * 0.74;
  for (let i = 0; i < 60 * amount; i += 1) {
    const seed = hash(i + 7);
    const life = ((time * 1.6 + seed) % 1);
    const side = i % 2 === 0 ? -1 : 1;
    const spread = (hash(i + 41) - 0.5) * 220 * life;
    const x = cx + side * (26 + life * 150) + spread;
    const y = cy + 12 - life * 70 - hash(i + 3) * 30;
    const r = 2 + life * 7;
    ctx.fillStyle = `rgba(230,240,240,${(1 - life) * 0.5})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawWhitecaps(ctx, world, time) {
  const caps = world.sea.whitecaps;
  if (caps <= 0.1) return;
  ctx.fillStyle = `rgba(235,245,245,${0.25 * caps})`;
  for (let i = 0; i < 26; i += 1) {
    const seed = hash(i + 21);
    const x = ((seed * FIELD.width + time * (12 + seed * 20)) % FIELD.width);
    const y = FIELD.height * 0.52 + hash(i + 5) * FIELD.height * 0.45;
    const w = 4 + seed * 16;
    ctx.fillRect(x, y, w, 1.4);
  }
}
