// The chart: a small plan view of the bay with the karst in ink, the route in brass, the storm
// cells in red and the aircraft in white. The M key opens it; the cover draws it as a window on
// the world with the sun low over the islands.

import { FIELD } from './config.js';

const CHART = { x: 26, y: 356, width: 250, height: 250 };
const SCALE = 12.5;

function chartXY(x, z) {
  return { x: CHART.x + CHART.width / 2 + x / SCALE, y: CHART.y + CHART.height / 2 - z / SCALE };
}

export function drawChart(ctx, world, options = {}) {
  const { x, y, width, height } = CHART;
  const bay = world.bay;
  const front = world.front;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 8);
  ctx.clip();

  const grad = ctx.createLinearGradient(x, y, x, y + height);
  grad.addColorStop(0, options.sunset ? '#2c2a3e' : '#12232a');
  grad.addColorStop(1, options.sunset ? '#6d4a3a' : '#0d1a20');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, width, height);

  if (options.sunset) {
    const glow = ctx.createRadialGradient(x + width * 0.7, y + height * 0.62, 4, x + width * 0.7, y + height * 0.62, 130);
    glow.addColorStop(0, 'rgba(240,163,94,0.55)');
    glow.addColorStop(1, 'rgba(240,163,94,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x, y, width, height);
  }

  // Water lines.
  ctx.strokeStyle = options.sunset ? 'rgba(240,180,120,0.16)' : 'rgba(127,214,224,0.12)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x, y + (height / 6) * i);
    ctx.lineTo(x + width, y + (height / 6) * i);
    ctx.stroke();
  }

  // Storm cells.
  for (const cell of world.cells ?? []) {
    const p = chartXY(cell.x, cell.z);
    ctx.fillStyle = 'rgba(229,83,75,0.22)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(3, cell.radius / 14), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(229,83,75,0.55)';
    ctx.stroke();
  }

  // Karst.
  for (const island of bay.islands) {
    const p = chartXY(island.x, island.z);
    if (p.x < x - 30 || p.x > x + width + 30 || p.y < y - 30 || p.y > y + height + 30) continue;
    const r = Math.max(1.4, island.radius / 16);
    ctx.fillStyle = options.sunset ? 'rgba(52,38,40,0.85)' : 'rgba(30,44,44,0.9)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = options.sunset ? 'rgba(240,163,94,0.5)' : 'rgba(201,164,92,0.45)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  // The route.
  if (world.route) {
    ctx.strokeStyle = options.sunset ? 'rgba(255,196,120,0.75)' : 'rgba(201,164,92,0.7)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    const start = chartXY(world.route.points[0].x, world.route.points[0].z);
    ctx.moveTo(start.x, start.y);
    for (const gate of world.route.gates) {
      const p = chartXY(gate.x, gate.z);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    for (const gate of world.route.gates) {
      const p = chartXY(gate.x, gate.z);
      ctx.fillStyle = gate.passed ? 'rgba(99,208,138,0.9)' : 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Junk fleets, as small lanterns on the chart.
  for (const fleet of bay.fleets) {
    const p = chartXY(fleet.x, fleet.z);
    ctx.fillStyle = 'rgba(255,214,140,0.9)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // The strip and the boat.
  const strip = chartXY(bay.runway.x, bay.runway.z);
  ctx.strokeStyle = '#e9e2cf';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(strip.x, strip.y);
  const rad = (bay.runway.heading * Math.PI) / 180;
  ctx.lineTo(strip.x + (Math.sin(rad) * bay.runway.length) / SCALE, strip.y - (Math.cos(rad) * bay.runway.length) / SCALE);
  ctx.stroke();

  if (world.plane) {
    const p = chartXY(world.plane.x, world.plane.z);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((world.plane.heading * Math.PI) / 180);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(3, 4);
    ctx.lineTo(0, 2);
    ctx.lineTo(-3, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Frame and label.
  ctx.strokeStyle = 'rgba(201,164,92,0.75)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x + 0.5, y + 0.5, width - 1, height - 1, 8);
  ctx.stroke();
  ctx.fillStyle = 'rgba(201,164,92,0.95)';
  ctx.font = '700 9px ui-monospace, monospace';
  ctx.fillText('HA LONG BAY · CHART', x + 8, y + 14);
  return CHART;
}

export { CHART };
