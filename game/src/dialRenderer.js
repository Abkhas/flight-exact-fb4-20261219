// Brass instruments, drawn by hand on the canvas: airspeed, altimeter, compass, artificial
// horizon, turn coordinator and the two engine bars. Every dial is a dark glass face in a brass
// bezel with a needle and a printed number, because the screenshots have to read like a panel and
// not like a HUD.

import { FONT, MONO } from './config.js';

const FACE = '#0e171c';
const BRASS = '#c9a45c';
const BRASS_DARK = '#7d6330';
const PRINT = '#d9d2bd';

function bezel(ctx, x, y, r) {
  const ring = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  ring.addColorStop(0, '#e6c988');
  ring.addColorStop(0.45, BRASS);
  ring.addColorStop(1, BRASS_DARK);
  ctx.fillStyle = ring;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = FACE;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.9, 0, Math.PI * 2);
  ctx.fill();
  const glass = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 1, x, y, r * 0.9);
  glass.addColorStop(0, 'rgba(255,255,255,0.12)');
  glass.addColorStop(0.6, 'rgba(255,255,255,0)');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.9, 0, Math.PI * 2);
  ctx.fill();
}

function tick(ctx, x, y, r, angle, length, colour, width) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(angle) * (r - length), y + Math.sin(angle) * (r - length));
  ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  ctx.stroke();
}

function needle(ctx, x, y, angle, length, colour, width) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, width * 0.9, 0, Math.PI * 2);
  ctx.fill();
}

export function drawAirSpeed(ctx, x, y, r, knots) {
  bezel(ctx, x, y, r);
  const a0 = Math.PI * 0.75;
  const a1 = Math.PI * 2.25;
  for (let kt = 0; kt <= 160; kt += 10) {
    const a = a0 + ((a1 - a0) * kt) / 160;
    const major = kt % 20 === 0;
    tick(ctx, x, y, r * 0.8, a, major ? r * 0.16 : r * 0.09, PRINT, major ? 1.4 : 0.8);
    if (major) {
      ctx.fillStyle = PRINT;
      ctx.font = `600 ${Math.max(7, r * 0.2)}px ${MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(kt), x + Math.cos(a) * r * 0.52, y + Math.sin(a) * r * 0.52);
    }
  }
  const a = a0 + ((a1 - a0) * Math.min(160, Math.max(0, knots))) / 160;
  needle(ctx, x, y, a, r * 0.74, '#f2b84c', 2);
  ctx.fillStyle = '#f2b84c';
  ctx.font = `700 ${Math.max(9, r * 0.24)}px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText(Math.round(knots), x, y + r * 0.62);
  ctx.fillStyle = PRINT;
  ctx.font = `600 ${Math.max(6, r * 0.16)}px ${MONO}`;
  ctx.fillText('KNOTS', x, y + r * 0.8);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

export function drawAltimeter(ctx, x, y, r, feet) {
  bezel(ctx, x, y, r);
  for (let i = 0; i < 50; i += 1) {
    const a = (i / 50) * Math.PI * 2;
    const major = i % 5 === 0;
    tick(ctx, x, y, r * 0.8, a, major ? r * 0.15 : r * 0.08, PRINT, major ? 1.3 : 0.7);
  }
  const angle = ((feet % 1000) / 1000) * Math.PI * 2 - Math.PI / 2;
  needle(ctx, x, y, angle, r * 0.7, '#f2b84c', 2);
  ctx.fillStyle = '#f2b84c';
  ctx.font = `700 ${Math.max(9, r * 0.26)}px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText(Math.round(feet), x, y + r * 0.62);
  ctx.fillStyle = PRINT;
  ctx.font = `600 ${Math.max(6, r * 0.16)}px ${MONO}`;
  ctx.fillText('FEET', x, y + r * 0.8);
  ctx.textAlign = 'left';
}

export function drawCompass(ctx, x, y, r, heading) {
  bezel(ctx, x, y, r);
  const labels = ['N', 'E', 'S', 'W'];
  for (let i = 0; i < 36; i += 1) {
    const a = (i / 36) * Math.PI * 2 - Math.PI / 2 - (heading * Math.PI) / 180;
    const major = i % 9 === 0;
    tick(ctx, x, y, r * 0.8, a, major ? r * 0.18 : r * 0.08, major ? '#f2b84c' : PRINT, major ? 1.6 : 0.7);
    if (i % 9 === 0) {
      ctx.fillStyle = '#f2b84c';
      ctx.font = `700 ${Math.max(8, r * 0.2)}px ${MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labels[i / 9], x + Math.cos(a) * r * 0.56, y + Math.sin(a) * r * 0.56);
    }
  }
  ctx.fillStyle = PRINT;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.86);
  ctx.lineTo(x - r * 0.09, y - r * 0.66);
  ctx.lineTo(x + r * 0.09, y - r * 0.66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2b84c';
  ctx.font = `700 ${Math.max(9, r * 0.26)}px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(heading) % 360).padStart(3, '0'), x, y + r * 0.62);
  ctx.fillStyle = PRINT;
  ctx.font = `600 ${Math.max(6, r * 0.16)}px ${MONO}`;
  ctx.fillText('HEADING', x, y + r * 0.8);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

export function drawHorizon(ctx, x, y, r, pitch, roll) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.88, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#2c4a5c';
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.translate(x, y);
  ctx.rotate((-roll * Math.PI) / 180);
  const offset = pitch * r * 0.05;
  ctx.fillStyle = '#6b4a35';
  ctx.fillRect(-r, offset, r * 2, r * 2);
  ctx.strokeStyle = '#e9e2cf';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-r, offset);
  ctx.lineTo(r, offset);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(233,226,207,0.55)';
  ctx.lineWidth = 0.8;
  for (let i = -3; i <= 3; i += 1) {
    if (i === 0) continue;
    ctx.beginPath();
    ctx.moveTo(-r * 0.22, offset + i * r * 0.16);
    ctx.lineTo(r * 0.22, offset + i * r * 0.16);
    ctx.stroke();
  }
  ctx.restore();
  bezel(ctx, x, y, r);
  ctx.fillStyle = '#f2b84c';
  ctx.fillRect(x - r * 0.02, y - 2, r * 0.04, r * 0.3);
  ctx.fillRect(x - r * 0.18, y - 2, r * 0.1, 3);
  ctx.fillRect(x + r * 0.08, y - 2, r * 0.1, 3);
}

export function drawTurnCoordinator(ctx, x, y, r, ball, rate) {
  bezel(ctx, x, y, r);
  ctx.fillStyle = '#101a20';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PRINT;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.42, y + r * 0.42);
  ctx.lineTo(x + r * 0.42, y + r * 0.42);
  ctx.stroke();
  ctx.fillStyle = '#f2b84c';
  ctx.beginPath();
  ctx.arc(x + ball * r * 0.42, y + r * 0.36, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PRINT;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.34, y - r * 0.1);
  ctx.lineTo(x + r * 0.34, y - r * 0.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.1);
  ctx.lineTo(x, y - r * 0.34);
  ctx.stroke();
  ctx.fillStyle = PRINT;
  ctx.font = `600 ${Math.max(6, r * 0.15)}px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText('TURN', x, y + r * 0.72);
  ctx.textAlign = 'left';
}

export function drawBar(ctx, x, y, width, height, fraction, colour, label, value) {
  ctx.fillStyle = 'rgba(8,14,18,0.85)';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = 'rgba(201,164,92,0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  const w = Math.max(0, Math.min(1, fraction)) * (width - 4);
  ctx.fillStyle = colour;
  ctx.fillRect(x + 2, y + 2, w, height - 4);
  ctx.fillStyle = PRINT;
  ctx.font = `600 8px ${MONO}`;
  ctx.fillText(label, x, y - 3);
  if (value !== undefined) {
    ctx.textAlign = 'right';
    ctx.fillText(value, x + width, y - 3);
    ctx.textAlign = 'left';
  }
}

export function drawPlate(ctx, x, y, width, height) {
  const plate = ctx.createLinearGradient(x, y, x, y + height);
  plate.addColorStop(0, '#2b3338');
  plate.addColorStop(1, '#171d21');
  ctx.fillStyle = plate;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,164,92,0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  for (const [sx, sy] of [[x + 6, y + 6], [x + width - 6, y + 6], [x + 6, y + height - 6], [x + width - 6, y + height - 6]]) {
    ctx.fillStyle = BRASS_DARK;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawLabel(ctx, x, y, text, colour, size = 9, weight = '700') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillText(text, x, y);
}
