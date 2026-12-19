// The renderer: one canvas, the logical 1024x640 field scaled to the window, and the screens
// painted in order. The outside world comes from the sea renderer through the camera, the boat
// from the chase camera, the cockpit from its own frame, and the panels from the ui module.

import { FIELD } from './config.js';
import { computeCamera, drawChasePlane, drawPlaneShadow, drawWake } from './chaseCamera.js';
import { drawOutside } from './seaRenderer.js';
import { drawRain, drawSpray, drawWhitecaps } from './rainAndSpray.js';
import { drawCockpitFrame, drawCockpitHints } from './cockpitView.js';
import { drawChecklist, drawCockpitPanel, drawCompactPanel, drawLadder } from './instrumentPanel.js';
import { drawBoard, drawBrief, drawChartScreen, drawDebrief, drawEnd, drawHud, drawPause, drawTitle, drawTurnaround } from './ui.js';
import { buffetShake } from './stallAndBuffet.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    scale = Math.min(width / FIELD.width, height / FIELD.height);
    offsetX = (width - FIELD.width * scale) / 2;
    offsetY = (height - FIELD.height * scale) / 2;
  }

  function begin() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b1016';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
  }

  function draw(world, screen, options = {}) {
    begin();
    const view = world.camera === 'cockpit' ? 'cockpit' : screen === 'title' ? 'wide' : 'chase';
    const camera = computeCamera(world, view, options.eye ?? world.shotEye ?? 0);
    const visibility = world.front.visibility ?? 0.7;
    drawOutside(ctx, world, camera, { sunset: world.sunset ?? false, visibility });
    const shake = buffetShake(world.stall, world.time);
    if (view === 'cockpit') {
      drawRain(ctx, world, camera, world.time, visibility, world.front.rain);
      drawCockpitFrame(ctx, world, world.time);
      drawCockpitHints(ctx, world);
      drawCockpitPanel(ctx, world);
      drawChecklist(ctx, world, 22, 120);
      drawLadder(ctx, world, 22, 250);
      if (screen === 'fly' || screen === 'pause') drawHud(ctx, world, { sunset: world.sunset });
    } else {
      drawPlaneShadow(ctx, world, camera);
      drawChasePlane(ctx, world, camera, world.time, shake);
      drawWake(ctx, world, camera, world.time);
      drawRain(ctx, world, camera, world.time, visibility, world.front.rain);
      drawSpray(ctx, world, world.time);
      drawWhitecaps(ctx, world, world.time);
      if (screen === 'fly' || screen === 'pause') {
        drawCompactPanel(ctx, world, 20, 392);
        drawHud(ctx, world, { sunset: world.sunset });
      }
    }

    switch (screen) {
      case 'title':
        drawTitle(ctx, world, world.time);
        break;
      case 'board':
        drawBoard(ctx, world, options);
        break;
      case 'brief':
        drawBrief(ctx, world, world.sortie);
        break;
      case 'debrief':
        drawDebrief(ctx, world);
        break;
      case 'turnaround':
        drawTurnaround(ctx, world, options);
        break;
      case 'chart':
        drawChartScreen(ctx, world);
        break;
      case 'end':
        drawEnd(ctx, world);
        break;
      case 'pause':
        drawPause(ctx);
        break;
      default:
        break;
    }
  }

  return { draw, resize };
}
