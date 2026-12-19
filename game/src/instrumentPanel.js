// The instrument panel: the brass plate the dials sit on, laid out two ways. In the chase view it
// is a compact cluster in the lower left with the airspeed, the altimeter and the compass, the
// fuel and the airframe bars beside it. In the cockpit it runs the full width of the floor with
// five instruments, the engine bars and the radio. The numbers on the dials are the aircraft's
// own: 93 knots, 311 feet, heading 277 on the cover.

import { MONO, PALETTE } from './config.js';
import { clamp } from './math3d.js';
import { drawAirSpeed, drawAltimeter, drawBar, drawCompass, drawHorizon, drawLabel, drawPlate, drawTurnCoordinator } from './dialRenderer.js';

export function drawCompactPanel(ctx, world, x, y) {
  const plane = world.plane;
  drawPlate(ctx, x, y, 268, 176);
  drawLabel(ctx, 'HAI AU 07 · INSTRUMENTS', x + 12, y + 16, PALETTE.brass, 8);
  drawAirSpeed(ctx, x + 48, y + 78, 34, plane.speedKt);
  drawAltimeter(ctx, x + 132, y + 78, 34, plane.altFt);
  drawCompass(ctx, x + 216, y + 78, 34, plane.heading);
  drawBar(ctx, x + 14, y + 132, 112, 8, plane.fuel / 100, PALETTE.amber, 'FUEL', `${Math.round(plane.fuel)}%`);
  drawBar(ctx, x + 14, y + 154, 112, 8, world.damage.airframe / 100, PALETTE.green, 'AIRFRAME', `${Math.round(world.damage.airframe)}%`);
  drawBar(ctx, x + 142, y + 132, 112, 8, plane.hull / 100, PALETTE.cyan, 'HULL', `${Math.round(plane.hull)}%`);
  drawBar(ctx, x + 142, y + 154, 112, 8, world.engines.average / 100, PALETTE.steel, 'ENGINES', `${Math.round(world.engines.average)}%`);
}

export function drawCockpitPanel(ctx, world) {
  const plane = world.plane;
  const y = 468;
  drawPlate(ctx, 0, y, 1024, 172);
  // Riveted top edge.
  ctx.fillStyle = 'rgba(201,164,92,0.35)';
  for (let x = 14; x < 1024; x += 26) {
    ctx.beginPath();
    ctx.arc(x, y + 5, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  drawLabel(ctx, 'KESTREL FB-2 · HAI AU 07', 18, y + 20, PALETTE.brass, 9);
  drawAirSpeed(ctx, 96, y + 92, 46, plane.speedKt);
  drawAltimeter(ctx, 268, y + 92, 46, plane.altFt);
  drawCompass(ctx, 440, y + 92, 46, plane.heading);
  drawHorizon(ctx, 612, y + 92, 46, plane.pitch, plane.roll);
  drawTurnCoordinator(ctx, 770, y + 92, 46, world.turn.ball, world.turn.rate);

  // Engine bars and the fuel.
  drawBar(ctx, 846, y + 58, 150, 10, world.engines.left / 100, PALETTE.cyan, 'ENG L', `${Math.round(world.engines.left)}%`);
  drawBar(ctx, 846, y + 92, 150, 10, world.engines.right / 100, PALETTE.cyan, 'ENG R', `${Math.round(world.engines.right)}%`);
  drawBar(ctx, 846, y + 126, 150, 10, plane.fuel / 100, PALETTE.amber, 'FUEL', `${Math.round(plane.fuel)}%`);

  // The radio strip, brass and lit.
  ctx.fillStyle = 'rgba(10,16,20,0.9)';
  ctx.fillRect(846, y + 146, 158, 20);
  ctx.strokeStyle = 'rgba(201,164,92,0.7)';
  ctx.strokeRect(846.5, y + 146.5, 157, 19);
  ctx.fillStyle = PALETTE.brass;
  ctx.font = `600 8px ${MONO}`;
  ctx.fillText('121.500', 852, y + 160);
  ctx.fillStyle = PALETTE.green;
  ctx.beginPath();
  ctx.arc(990, y + 156, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(127,214,224,0.8)';
  ctx.font = `600 7px ${MONO}`;
  ctx.fillText('MAI', 998, y + 160);
}

/** The go-around card, pinned to the left of the cockpit glass. */
export function drawChecklist(ctx, world, x, y) {
  drawPlate(ctx, x, y, 196, 112);
  drawLabel(ctx, 'APPROACH · 27', x + 12, y + 18, PALETTE.brass, 8);
  const items = [
    ['GEAR', world.plane.gearsDown ? 'DOWN' : 'UP', world.plane.gearsDown],
    ['FLAPS', world.plane.flaps > 0.2 ? 'SET' : 'UP', world.plane.flaps > 0.2],
    ['LIGHTS', world.lightsOn ? 'ON' : 'OFF', world.lightsOn],
    ['GO AROUND', 'ARMED', true],
  ];
  items.forEach(([name, value, on], index) => {
    ctx.fillStyle = on ? PALETTE.green : PALETTE.steel;
    ctx.font = `700 9px ${MONO}`;
    ctx.fillText(name, x + 14, y + 40 + index * 17);
    ctx.textAlign = 'right';
    ctx.fillText(value, x + 182, y + 40 + index * 17);
    ctx.textAlign = 'left';
  });
  ctx.strokeStyle = 'rgba(99,208,138,0.7)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x + 8.5, y + 26.5, 180, 76);
  ctx.fillStyle = 'rgba(99,208,138,0.9)';
  ctx.font = `700 8px ${MONO}`;
  ctx.fillText('CHECKLIST C', x + 12, y + 108);
}

export function drawLadder(ctx, world, x, y) {
  const ladder = world.ladder;
  drawPlate(ctx, x, y, 132, 92);
  drawLabel(ctx, 'DISCIPLINE LADDER', x + 10, y + 15, PALETTE.brass, 7);
  const values = [1, 2, 4, 8];
  values.forEach((value, index) => {
    const lit = index <= ladder.index;
    ctx.fillStyle = lit ? (index === ladder.index ? PALETTE.amber : 'rgba(242,184,76,0.45)') : 'rgba(139,152,166,0.25)';
    ctx.fillRect(x + 10 + index * 29, y + 26, 24, 18);
    ctx.fillStyle = lit ? '#101a20' : 'rgba(233,226,207,0.5)';
    ctx.font = `700 9px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(`x${value}`, x + 22 + index * 29, y + 39);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = PALETTE.paper;
  ctx.font = `600 8px ${MONO}`;
  ctx.fillText(`RING ${world.ringsPassed}/${world.ringsTotal}`, x + 10, y + 62);
  ctx.fillText(`BEST x${Math.max(1, ladder.best >= 6 ? 8 : ladder.best >= 4 ? 4 : ladder.best >= 2 ? 2 : 1)}`, x + 10, y + 76);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(world.stage?.goal?.type === 'land' ? 'ON RAILS' : 'THREADING', x + 10, y + 88);
  ctx.textAlign = 'left';
}

export function drawEngineHealth(ctx, world, x, y) {
  drawLabel(ctx, `ENG ${Math.round(world.engines.average)}%`, x, y, clamp(world.engines.average, 0, 100) < 55 ? PALETTE.red : PALETTE.paper, 8);
}
