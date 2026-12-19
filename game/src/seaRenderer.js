// The outside world in one pass: sky, sun, cloud bands, sea, karst silhouettes, junks, the
// lighthouse, the water runway, the rings and the rain wall. Everything is projected through the
// same pinhole camera, so banking rolls the horizon, the rocks and the runway together. Painter's
// order: sky, sea, far rocks, near rocks, boats, rings, wall.

import { FIELD } from './config.js';
import { clamp, distance2d, horizonY, mix3, mixHex, project } from './math3d.js';
import { waterHeight } from './seaState.js';

const ROCK_DARK = '#333c34';
const ROCK_LIGHT = '#565a48';

function sunPoint(camera, sun) {
  const az = (sun.azimuth * Math.PI) / 180;
  const el = (sun.elevation * Math.PI) / 180;
  const range = 9000;
  const x = camera.x + Math.sin(az) * range;
  const z = camera.z + Math.cos(az) * range;
  const y = camera.y + Math.tan(el) * range;
  return project(camera, x, y, z);
}

function horizonBasis(camera) {
  const hy = horizonY(camera);
  const roll = camera.roll;
  const dy = hy - camera.cy;
  const hx = camera.cx - dy * Math.sin(roll);
  const hyy = camera.cy + dy * Math.cos(roll);
  return { hx, hy: hyy, nx: Math.sin(roll), ny: -Math.cos(roll) };
}

export function drawOutside(ctx, world, camera, options = {}) {
  const front = world.front;
  const sunset = options.sunset ?? world.sunset ?? false;
  const visibility = options.visibility ?? 1;
  const time = world.time;

  drawSky(ctx, world, camera, sunset, visibility);
  drawSea(ctx, world, camera, sunset, visibility, time);
  drawIslands(ctx, world, camera, sunset, visibility);
  drawJunks(ctx, world, camera, sunset, visibility, time);
  drawLighthouse(ctx, world, camera, sunset, visibility, time);
  drawRunway(ctx, world, camera, sunset);
  drawRings(ctx, world, camera, time);
  drawWall(ctx, world, camera, time);
}

function drawSky(ctx, world, camera, sunset, visibility) {
  const basis = horizonBasis(camera);
  const sky = ctx.createLinearGradient(
    basis.hx + basis.nx * 620, basis.hy + basis.ny * 620,
    basis.hx - basis.nx * 40, basis.hy - basis.ny * 40,
  );
  if (sunset) {
    sky.addColorStop(0, '#262742');
    sky.addColorStop(0.55, '#6c4a5c');
    sky.addColorStop(0.85, '#c96a48');
    sky.addColorStop(1, '#f6b469');
  } else {
    sky.addColorStop(0, world.front.sky);
    sky.addColorStop(0.62, world.front.skyLow);
    sky.addColorStop(1, mixHex(world.front.skyLow, '#ffffff', 0.3));
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Sun: a disc with a wide glow, low and warm when the day is late.
  const sun = world.sun ?? { azimuth: 250, elevation: sunset ? 7 : 38, size: sunset ? 34 : 20 };
  const disc = sunPoint(camera, sun);
  if (disc) {
    const radius = sun.size * disc.scale * 8;
    const glow = ctx.createRadialGradient(disc.x, disc.y, 0, disc.x, disc.y, radius * 3.4);
    glow.addColorStop(0, sunset ? 'rgba(255,214,150,0.95)' : 'rgba(255,250,230,0.8)');
    glow.addColorStop(0.18, sunset ? 'rgba(255,170,90,0.55)' : 'rgba(255,240,200,0.35)');
    glow.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(disc.x - radius * 4, disc.y - radius * 4, radius * 8, radius * 8);
    ctx.fillStyle = sunset ? '#ffe0a8' : '#fffdf2';
    ctx.beginPath();
    ctx.arc(disc.x, disc.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cloud bands: flat decks drawn at their real height, so they bank with the horizon.
  const cloudColour = sunset ? 'rgba(58,44,66,0.55)' : 'rgba(38,52,58,0.45)';
  const rimColour = sunset ? 'rgba(240,150,90,0.35)' : 'rgba(180,200,205,0.22)';
  for (let i = 0; i < 7; i += 1) {
    const angle = ((i * 53 + 20) * Math.PI) / 180;
    const range = 3200 + i * 900;
    const y = 700 + (i % 3) * 260;
    const x = camera.x + Math.sin(angle) * range;
    const z = camera.z + Math.cos(angle) * range;
    const p = project(camera, x, y, z);
    if (!p) continue;
    const w = 260 * p.scale;
    const h = 34 * p.scale;
    ctx.fillStyle = cloudColour;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rimColour;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - h * 0.35, w * 0.8, h * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Haze at the horizon: the fog colour laid over the join.
  const haze = ctx.createLinearGradient(
    basis.hx - basis.nx * 150, basis.hy - basis.ny * 150,
    basis.hx + basis.nx * 110, basis.hy + basis.ny * 110,
  );
  haze.addColorStop(0, 'rgba(255,255,255,0)');
  haze.addColorStop(0.58, sunset ? 'rgba(240,170,110,0.22)' : `rgba(160,180,185,${0.18 + (1 - visibility) * 0.4})`);
  haze.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawSea(ctx, world, camera, sunset, visibility, time) {
  const sea = world.sea;
  const near = 60;
  const far = 9000;
  const corners = [];
  const lateral = 7000;
  for (const [f, s] of [[near, -lateral], [near, lateral], [far, lateral], [far, -lateral]]) {
    const x = camera.x + Math.sin(camera.heading) * f + Math.cos(camera.heading) * s;
    const z = camera.z + Math.cos(camera.heading) * f - Math.sin(camera.heading) * s;
    const p = project(camera, x, 0, z);
    if (p) corners.push(p);
  }
  const basis = horizonBasis(camera);
  const grad = ctx.createLinearGradient(
    basis.hx - basis.nx * 20, basis.hy - basis.ny * 20,
    basis.hx - basis.nx * 900, basis.hy - basis.ny * 900,
  );
  if (sunset) {
    grad.addColorStop(0, '#8a5344');
    grad.addColorStop(0.22, '#54373f');
    grad.addColorStop(0.6, '#33252f');
    grad.addColorStop(1, '#1c1722');
  } else {
    grad.addColorStop(0, mixHex(world.front.sea, '#a9c0c4', 0.42));
    grad.addColorStop(0.4, world.front.sea);
    grad.addColorStop(1, mixHex(world.front.sea, '#05090c', 0.5));
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (corners.length === 4) {
    ctx.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < corners.length; i += 1) ctx.lineTo(corners[i].x, corners[i].y);
  } else {
    ctx.moveTo(-40, horizonY(camera));
    ctx.lineTo(FIELD.width + 40, horizonY(camera));
    ctx.lineTo(FIELD.width + 40, FIELD.height + 40);
    ctx.lineTo(-40, FIELD.height + 40);
  }
  ctx.closePath();
  ctx.fill();

  // Swell bands: lines of real water at increasing distance, which the bank rolls correctly.
  ctx.lineWidth = 1;
  for (let band = 1; band <= 9; band += 1) {
    const d = band * band * 46 + 120;
    const alpha = clamp(0.34 - band * 0.02, 0.05, 0.34);
    ctx.strokeStyle = sunset ? `rgba(255,190,130,${alpha * 0.7})` : `rgba(190,225,230,${alpha})`;
    ctx.beginPath();
    let started = false;
    for (let s = -1800; s <= 1800; s += 150) {
      const x = camera.x + Math.sin(camera.heading) * d + Math.cos(camera.heading) * s;
      const z = camera.z + Math.cos(camera.heading) * d - Math.sin(camera.heading) * s;
      const y = waterHeight(sea, x, z);
      const p = project(camera, x, y, z);
      if (!p) continue;
      if (!started) {
        ctx.moveTo(p.x, p.y);
        started = true;
      } else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }

  // A soft warm glow on the water under the sun, not a ladder of dashes.
  if (sunset) {
    const sun = world.sun ?? { azimuth: 250, elevation: 7 };
    const az = (sun.azimuth * Math.PI) / 180;
    const d = 1600;
    const x = camera.x + Math.sin(az) * d;
    const z = camera.z + Math.cos(az) * d;
    const p = project(camera, x, waterHeight(sea, x, z), z);
    if (p) {
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 240);
      glow.addColorStop(0, 'rgba(255,190,120,0.30)');
      glow.addColorStop(0.4, 'rgba(255,160,100,0.12)');
      glow.addColorStop(1, 'rgba(255,160,100,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(p.x - 240, p.y - 240, 480, 480);
    }
  }

  // Fog over the far water.
  const fog = ctx.createLinearGradient(0, horizonY(camera) - 20, 0, horizonY(camera) + 130);
  fog.addColorStop(0, `rgba(150,170,175,${(1 - visibility) * 0.55})`);
  fog.addColorStop(1, 'rgba(150,170,175,0)');
  ctx.fillStyle = fog;
  ctx.fillRect(0, horizonY(camera) - 20, FIELD.width, 160);
}

function drawIslands(ctx, world, camera, sunset, visibility) {
  const bay = world.bay;
  const sunAz = ((world.sun?.azimuth ?? 250) * Math.PI) / 180;
  const list = bay.islands
    .map((island) => ({ island, d: distance2d(island.x, island.z, camera.x, camera.z) }))
    .filter((item) => item.d < 6200 && item.d > item.island.radius * 1.05)
    .sort((a, b) => b.d - a.d);

  for (const { island, d } of list) {
    const fog = clamp(d / 5200, 0, 0.9) * (1 - visibility * 0.25);
    const profile = island.profile;
    const n = profile.length;
    const slices = [];
    let clipped = false;
    for (let i = 0; i < n; i += 1) {
      const angle = (i / n) * Math.PI * 2;
      const r = island.radius * profile[i];
      const topR = r * 0.84;
      const topY = island.height * (0.82 + 0.18 * Math.sin(i * 2.7 + island.tint * 5));
      const b = project(camera, island.x + Math.sin(angle) * r, 0, island.z + Math.cos(angle) * r);
      const t = project(camera, island.x + Math.sin(angle) * topR, topY, island.z + Math.cos(angle) * topR);
      if (!b || !t) {
        clipped = true;
        break;
      }
      slices.push({ b, t, angle });
    }
    if (clipped || slices.length < 4) continue;

    const baseRock = island.tint > 0.55 ? ROCK_LIGHT : ROCK_DARK;
    for (let i = 0; i < slices.length; i += 1) {
      const a = slices[i];
      const b = slices[(i + 1) % slices.length];
      const facing = Math.cos(a.angle - sunAz);
      const shade = 0.5 + 0.5 * clamp(facing, 0, 1);
      const colour = mix3(baseRock, sunset ? '#e8a070' : '#d8e0d2', 0.03 + shade * 0.34, world.front.fog, fog);
      const face = ctx.createLinearGradient(0, Math.min(a.t.y, b.t.y), 0, Math.max(a.b.y, b.b.y));
      face.addColorStop(0, colour);
      face.addColorStop(1, mix3(baseRock, sunset ? '#4a2a2a' : '#10161a', 0.55, world.front.fog, fog));
      ctx.fillStyle = face;
      ctx.beginPath();
      ctx.moveTo(a.b.x, a.b.y);
      ctx.lineTo(b.b.x, b.b.y);
      ctx.lineTo(b.t.x, b.t.y);
      ctx.lineTo(a.t.x, a.t.y);
      ctx.closePath();
      ctx.fill();
    }
    // Silhouette clip, then a warm top and a few limestone streaks.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(slices[0].b.x, slices[0].b.y);
    for (let i = 1; i < slices.length; i += 1) ctx.lineTo(slices[i].b.x, slices[i].b.y);
    for (let i = slices.length - 1; i >= 0; i -= 1) ctx.lineTo(slices[i].t.x, slices[i].t.y);
    ctx.closePath();
    ctx.clip();
    const topY = Math.min(...slices.map((slice) => slice.t.y));
    const bottomY = Math.max(...slices.map((slice) => slice.b.y));
    const light = ctx.createLinearGradient(0, topY, 0, bottomY);
    light.addColorStop(0, sunset ? 'rgba(255,180,120,0.16)' : 'rgba(230,240,225,0.18)');
    light.addColorStop(0.25, 'rgba(0,0,0,0)');
    light.addColorStop(1, 'rgba(10,12,10,0.32)');
    ctx.fillStyle = light;
    ctx.fillRect(0, topY - 4, FIELD.width, bottomY - topY + 8);
    const scrub = ctx.createLinearGradient(0, topY, 0, topY + (bottomY - topY) * 0.3);
    scrub.addColorStop(0, 'rgba(52,80,54,0.72)');
    scrub.addColorStop(1, 'rgba(64,92,62,0)');
    ctx.fillStyle = scrub;
    ctx.fillRect(0, topY, FIELD.width, (bottomY - topY) * 0.3);
    ctx.strokeStyle = sunset ? 'rgba(255,220,180,0.14)' : 'rgba(230,240,225,0.12)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i += 1) {
      const a = slices[(i * 3 + 1) % slices.length];
      const b = slices[(i * 3 + 1) % slices.length].t;
      ctx.beginPath();
      ctx.moveTo(a.b.x, a.b.y);
      ctx.lineTo(b.x + (i - 2) * 3, b.y + 6);
      ctx.stroke();
    }
    ctx.restore();
    // A limestone rim along the top.
    ctx.strokeStyle = `rgba(255,232,200,${0.75 - fog * 0.5})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < slices.length; i += 1) {
      const t = slices[i].t;
      if (i === 0) ctx.moveTo(t.x, t.y);
      else ctx.lineTo(t.x, t.y);
    }
    ctx.stroke();
    // Shallow water at the base.
    const base = slices[0].b;
    ctx.fillStyle = `rgba(220,240,240,${0.18 * (1 - fog)})`;
    ctx.beginPath();
    for (let i = 0; i < slices.length; i += 1) {
      const p = slices[i].b;
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fill();
  }
}

function drawJunks(ctx, world, camera, sunset, visibility, time) {
  for (const fleet of world.bay.fleets) {
    for (const boat of fleet.boats) {
      const d = distance2d(boat.x, boat.z, camera.x, camera.z);
      if (d > 3000) continue;
      const p = project(camera, boat.x, 0.8, boat.z);
      if (!p) continue;
      const scale = p.scale * 8;
      const fade = clamp(1 - d / 3200, 0.15, 1) * (0.55 + visibility * 0.45);
      const rock = 12 * Math.sin(time * 0.9 + boat.phase) * scale * 0.04;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(rock * 0.12);
      ctx.globalAlpha = fade;
      // Hull.
      ctx.fillStyle = '#3b2a22';
      ctx.beginPath();
      ctx.moveTo(-1.6 * scale, 0);
      ctx.lineTo(1.9 * scale, 0);
      ctx.lineTo(1.2 * scale, 0.55 * scale);
      ctx.lineTo(-1.2 * scale, 0.55 * scale);
      ctx.closePath();
      ctx.fill();
      // Sail.
      if (boat.sails > 0) {
        ctx.fillStyle = sunset ? '#e7a97a' : '#d8c49a';
        ctx.beginPath();
        ctx.moveTo(0, 0.1 * scale);
        ctx.lineTo(0, -3.4 * scale);
        ctx.lineTo(1.5 * scale, -0.3 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(60,40,30,0.55)';
        ctx.beginPath();
        ctx.moveTo(0, -3.4 * scale);
        ctx.lineTo(-1.2 * scale, -0.2 * scale);
        ctx.lineTo(0, -0.1 * scale);
        ctx.closePath();
        ctx.fill();
      }
      if (boat.sails > 1) {
        ctx.fillStyle = sunset ? '#d98a5e' : '#c9ae7e';
        ctx.beginPath();
        ctx.moveTo(0.15 * scale, 0);
        ctx.lineTo(0.15 * scale, -2.6 * scale);
        ctx.lineTo(1.4 * scale, 0);
        ctx.closePath();
        ctx.fill();
      }
      // Lantern.
      if (boat.lantern) {
        const glow = ctx.createRadialGradient(0, -1.1 * scale, 0, 0, -1.1 * scale, 1.1 * scale);
        glow.addColorStop(0, 'rgba(255,214,140,0.9)');
        glow.addColorStop(1, 'rgba(255,214,140,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -1.1 * scale, 1.1 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

function drawLighthouse(ctx, world, camera, sunset, visibility, time) {
  const light = world.bay.lighthouse;
  const d = distance2d(light.x, light.z, camera.x, camera.z);
  if (d > 5200) return;
  const base = project(camera, light.x, 0, light.z);
  const top = project(camera, light.x, light.height, light.z);
  if (!base || !top) return;
  const scale = base.scale * 6;
  ctx.fillStyle = '#cfd3cd';
  ctx.beginPath();
  ctx.moveTo(base.x - 1.2 * scale, base.y);
  ctx.lineTo(top.x - 0.6 * scale, top.y);
  ctx.lineTo(top.x + 0.6 * scale, top.y);
  ctx.lineTo(base.x + 1.2 * scale, base.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b33a34';
  ctx.fillRect(top.x - 0.68 * scale, top.y, 1.36 * scale, 0.5 * scale);
  ctx.fillRect(top.x - 0.95 * scale, base.y - 0.9 * scale, 1.9 * scale, 0.42 * scale);
  const lamp = ctx.createRadialGradient(top.x, top.y - 0.2 * scale, 0, top.x, top.y - 0.2 * scale, 2.4 * scale);
  lamp.addColorStop(0, 'rgba(255,236,180,0.95)');
  lamp.addColorStop(1, 'rgba(255,236,180,0)');
  ctx.fillStyle = lamp;
  ctx.beginPath();
  ctx.arc(top.x, top.y - 0.2 * scale, 2.4 * scale, 0, Math.PI * 2);
  ctx.fill();
  // The beam, sweeping.
  const sweep = (time * 0.7) % (Math.PI * 2);
  ctx.save();
  ctx.translate(top.x, top.y - 0.2 * scale);
  ctx.rotate(Math.sin(sweep) * 0.5);
  const beam = ctx.createLinearGradient(0, 0, 220 * scale, 0);
  beam.addColorStop(0, 'rgba(255,236,180,0.35)');
  beam.addColorStop(1, 'rgba(255,236,180,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(220 * scale, -18 * scale);
  ctx.lineTo(220 * scale, 18 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRunway(ctx, world, camera, sunset) {
  const runway = world.bay.runway;
  const rad = (runway.heading * Math.PI) / 180;
  const half = runway.width / 2;
  const points = [];
  for (const [along, across] of [[0, -half], [runway.length, -half], [runway.length, half], [0, half]]) {
    const x = runway.x + Math.sin(rad) * along + Math.cos(rad) * across;
    const z = runway.z + Math.cos(rad) * along - Math.sin(rad) * across;
    const p = project(camera, x, 0.4, z);
    if (p) points.push(p);
  }
  if (points.length === 4) {
    ctx.fillStyle = sunset ? 'rgba(40,28,34,0.5)' : 'rgba(24,40,44,0.55)';
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < 4; i += 1) ctx.lineTo(points[i].x, points[i].y);
    ctx.closePath();
    ctx.fill();
  }
  // Centreline dashes.
  ctx.strokeStyle = 'rgba(240,240,220,0.65)';
  for (let d = 40; d < runway.length; d += 90) {
    const a = project(camera, runway.x + Math.sin(rad) * d, 0.6, runway.z + Math.cos(rad) * d);
    const b = project(camera, runway.x + Math.sin(rad) * (d + 40), 0.6, runway.z + Math.cos(rad) * (d + 40));
    if (!a || !b) continue;
    ctx.lineWidth = Math.max(1, a.scale * 1.2);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // Edge lights.
  for (let d = 0; d <= runway.length; d += 60) {
    for (const side of [-1, 1]) {
      const x = runway.x + Math.sin(rad) * d + Math.cos(rad) * half * side;
      const z = runway.z + Math.cos(rad) * d - Math.sin(rad) * half * side;
      const p = project(camera, x, 1.2, z);
      if (!p) continue;
      const size = Math.max(1.2, 1.6 * p.scale);
      ctx.fillStyle = side > 0 ? '#f2b84c' : '#7fd6e0';
      ctx.beginPath();
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The threshold number, painted on the water at the near end.
  const threshold = project(camera, runway.x, 0.8, runway.z);
  if (threshold && threshold.scale > 0.12) {
    ctx.fillStyle = 'rgba(240,240,220,0.85)';
    ctx.font = `700 ${Math.max(8, threshold.scale * 12)}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('27', threshold.x, threshold.y - 4);
    ctx.textAlign = 'left';
  }
}

function drawRings(ctx, world, camera, time) {
  const route = world.route;
  if (!route) return;
  for (let i = world.ringsPassed; i < route.gates.length; i += 1) {
    const gate = route.gates[i];
    const d = distance2d(gate.x, gate.z, camera.x, camera.z);
    if (d > 2200 || d < 55) continue;
    const rad = (gate.heading * Math.PI) / 180;
    const rightX = Math.cos(rad);
    const rightZ = -Math.sin(rad);
    const points = [];
    for (let n = 0; n < 28; n += 1) {
      const a = (n / 28) * Math.PI * 2;
      const x = gate.x + rightX * Math.cos(a) * gate.radius;
      const y = gate.altFt * 0.3048 + Math.sin(a) * gate.radius;
      const z = gate.z + rightZ * Math.cos(a) * gate.radius;
      const p = project(camera, x, y, z);
      if (p) points.push(p);
    }
    if (points.length < 8) continue;
    const next = i === world.ringsPassed;
    const pulse = 0.55 + 0.45 * Math.sin(time * 3 + i);
    ctx.strokeStyle = next ? `rgba(242,184,76,${0.55 + pulse * 0.35})` : 'rgba(127,214,224,0.45)';
    ctx.lineWidth = Math.max(1.5, (next ? 4.4 : 2.6) * points[0].scale * 1.6);
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let n = 1; n < points.length; n += 1) ctx.lineTo(points[n].x, points[n].y);
    ctx.closePath();
    ctx.stroke();
    if (next) {
      ctx.strokeStyle = 'rgba(255,240,200,0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
      const label = project(camera, gate.x, gate.altFt * 0.3048 + gate.radius + 8, gate.z);
      if (label) {
        ctx.fillStyle = '#f2b84c';
        ctx.font = `700 ${Math.max(9, 12 * label.scale)}px ui-monospace, monospace`;
        ctx.fillText(`G${gate.index}`, label.x, label.y);
      }
    }
  }
}

function drawWall(ctx, world, camera, time) {
  const wall = world.wall;
  if (!wall) return;
  const d = distance2d(wall.x, wall.z, camera.x, camera.z);
  if (d > 2600 || d < 80) return;
  const rad = (wall.heading * Math.PI) / 180;
  const half = wall.width * 0.5;
  const corners = [];
  for (const [along, across, y] of [[0, -half, 0], [0, half, 0], [0, half, 2400], [0, -half, 2400]]) {
    const x = wall.x + Math.sin(rad) * along + Math.cos(rad) * across;
    const z = wall.z + Math.cos(rad) * along - Math.sin(rad) * across;
    const p = project(camera, x, y, z);
    if (p) corners.push(p);
  }
  if (corners.length === 4) {
    const shade = ctx.createLinearGradient(0, corners[2].y, 0, corners[0].y);
    shade.addColorStop(0, 'rgba(30,40,46,0)');
    shade.addColorStop(0.45, 'rgba(40,52,58,0.22)');
    shade.addColorStop(1, `rgba(50,62,68,${0.42 * clamp(1 - d / 2600, 0.15, 1)})`);
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < 4; i += 1) ctx.lineTo(corners[i].x, corners[i].y);
    ctx.closePath();
    ctx.fill();
  }
  // Curtain streaks.
  ctx.strokeStyle = 'rgba(190,205,210,0.16)';
  for (let i = 0; i < 18; i += 1) {
    const across = (i / 17 - 0.5) * wall.width;
    const x = wall.x + Math.cos(rad) * across;
    const z = wall.z - Math.sin(rad) * across;
    const a = project(camera, x, 120 + (i % 4) * 90, z);
    const b = project(camera, x + (i % 3) * 6, 1400 + (i % 5) * 220, z);
    if (!a || !b) continue;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

export { sunPoint };
