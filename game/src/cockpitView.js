// The cockpit: the frame the pilot looks through. The outside world is drawn first by the sea
// renderer with the camera at the pilot's eye, then this module lays the canopy over it: the
// corner posts, the top brow, the glareshield, the wingtip in the left window, and the checklist
// card. It is a drawn cockpit, not a photograph, but it is the aircraft's own frame.

import { FIELD } from './config.js';

export function drawCockpitFrame(ctx, world, time) {
  const w = FIELD.width;
  const h = FIELD.height;

  // The top brow, a solid band across the windscreen's head.
  const brow = ctx.createLinearGradient(0, 0, 0, 64);
  brow.addColorStop(0, '#0d1114');
  brow.addColorStop(1, '#1d2429');
  ctx.fillStyle = brow;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, 34);
  ctx.quadraticCurveTo(w * 0.5, 72, 0, 34);
  ctx.closePath();
  ctx.fill();

  // Corner posts, drawn as two narrow wedges so the glass between them stays open.
  for (const side of [0, 1]) {
    ctx.save();
    if (side === 1) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    const post = ctx.createLinearGradient(0, 40, 40, 470);
    post.addColorStop(0, '#161c20');
    post.addColorStop(1, '#0c1013');
    ctx.fillStyle = post;
    ctx.beginPath();
    ctx.moveTo(0, 30);
    ctx.lineTo(34, 44);
    ctx.lineTo(16, 470);
    ctx.lineTo(0, 470);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(201,164,92,0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(30, 46);
    ctx.lineTo(14, 468);
    ctx.stroke();
    ctx.restore();
  }

  // Glareshield.
  const shield = ctx.createLinearGradient(0, 400, 0, 470);
  shield.addColorStop(0, '#1a2025');
  shield.addColorStop(1, '#2b3338');
  ctx.fillStyle = shield;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(0, 424);
  ctx.quadraticCurveTo(w * 0.5, 396, w, 424);
  ctx.lineTo(w, 470);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,164,92,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 424);
  ctx.quadraticCurveTo(w * 0.5, 396, w, 424);
  ctx.stroke();

  // The left wing, out in the window, rolling with the bank.
  const wingY = 352 - world.plane.roll * 0.4;
  ctx.save();
  ctx.beginPath();
  ctx.rect(18, 60, 250, 336);
  ctx.clip();
  ctx.fillStyle = 'rgba(233,228,210,0.92)';
  ctx.beginPath();
  ctx.moveTo(-40, wingY + 70);
  ctx.lineTo(150, wingY - 6);
  ctx.lineTo(196, wingY + 18);
  ctx.lineTo(-40, wingY + 104);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b33a34';
  ctx.beginPath();
  ctx.moveTo(150, wingY - 6);
  ctx.lineTo(196, wingY + 18);
  ctx.lineTo(180, wingY + 26);
  ctx.lineTo(142, wingY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // A wiper arc on the glass.
  ctx.strokeStyle = 'rgba(180,195,200,0.12)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(150, 470, 210, Math.PI * 1.1, Math.PI * 1.55);
  ctx.stroke();

  // The pitot boom, hanging out of the right side of the glass.
  ctx.strokeStyle = '#0b0e11';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w - 8, 150);
  ctx.lineTo(w - 86, 168);
  ctx.stroke();
  ctx.fillStyle = '#e5534b';
  ctx.beginPath();
  ctx.arc(w - 90, 169, 4, 0, Math.PI * 2);
  ctx.fill();
}

export function drawCockpitHints(ctx, world) {
  // Small stencils in the corners of the glass.
  ctx.fillStyle = 'rgba(233,226,207,0.45)';
  ctx.font = '600 8px ui-monospace, monospace';
  ctx.fillText('DO NOT OPEN IN FLIGHT', 34, 92);
  ctx.textAlign = 'right';
  ctx.fillText('KESTREL FB-2', FIELD.width - 34, 92);
  ctx.textAlign = 'left';
}
