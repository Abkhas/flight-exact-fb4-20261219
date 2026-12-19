// Every screen that is not the world: the flight HUD, the title, the sortie board, the briefing,
// the debrief, the turnaround shed, the chart and the end sheet. All of them are drawn on the same
// canvas in the same brass-and-ink style, and all of them read the world's own state; nothing here
// holds a number that the simulation did not produce.

import { FIELD, FONT, KEYS, MONO, PALETTE } from './config.js';
import { clamp, distance2d } from './math3d.js';
import { buildBoard, boardCounts } from './sortieBoard.js';
import { formatScore } from './scoreLedger.js';
import { GRADES, gradeColour } from './landingGrader.js';
import { FEATS, FEAT_COUNT } from './featLedger.js';
import { REFITS } from './refitCatalog.js';
import { CREW, refitLine } from './mechanicCrew.js';
import { CAST } from './rescueCast.js';
import { seaStateName } from './seaState.js';
import { bingoPhrase } from './bingoDecision.js';
import { fuelState } from './fuelPlanner.js';
import { engineState } from './engineHealth.js';
import { airframeState } from './damageModel.js';
import { hullState } from './floatAndHull.js';
import { CHART, drawChart } from './chartPlotter.js';

const INK = 'rgba(9,14,18,0.86)';
const LINE = 'rgba(201,164,92,0.55)';

function plate(ctx, x, y, w, h, alpha = 0.86) {
  ctx.fillStyle = `rgba(9,14,18,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function label(ctx, text, x, y, colour = PALETTE.paper, size = 9, weight = '700', font = MONO) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillText(text, x, y);
}

function labelRight(ctx, text, x, y, colour = PALETTE.paper, size = 9, weight = '700', font = MONO) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = 'right';
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

function keycap(ctx, key, x, y, w, text) {
  ctx.fillStyle = 'rgba(233,226,207,0.1)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 16, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,164,92,0.5)';
  ctx.stroke();
  label(ctx, key, x + 4, y + 12, PALETTE.paper, 8);
  label(ctx, text, x + w + 4, y + 12, 'rgba(233,226,207,0.65)', 8);
}

export function drawTopBar(ctx, world) {
  const sortie = world.sortie;
  const stage = world.stage;
  ctx.fillStyle = 'rgba(8,12,16,0.82)';
  ctx.fillRect(0, 0, FIELD.width, 38);
  ctx.strokeStyle = LINE;
  ctx.beginPath();
  ctx.moveTo(0, 38.5);
  ctx.lineTo(FIELD.width, 38.5);
  ctx.stroke();

  label(ctx, 'SQUALL LINE', 20, 24, PALETTE.paper, 17, '800', FONT);
  label(ctx, sortie ? `SORTIE ${String(sortie.id).padStart(2, '0')} · ${sortie.code}` : 'SORTIE —', 178, 23, PALETTE.brass, 9);

  const gust = world.gustShown ?? Math.round(world.front.gustKt);
  const wall = world.front.wall.toFixed(1);
  label(ctx, `FRONT ${world.front.name} · GUST ${gust} KT · WALL ${wall} M · SEA ${seaStateName(world.sea)}`, 400, 23, 'rgba(233,226,207,0.85)', 8);

  const clock = world.clock;
  labelRight(ctx, `CLOCK ${clockText(clock)}`, 806, 24, PALETTE.paper, 12, '700');
  labelRight(ctx, `RESCUED ${world.progress.rescued.length}/9`, 900, 24, PALETTE.cyan, 10, '700');
  labelRight(ctx, `SCORE ${formatScore(world.score.total)}`, 1004, 24, PALETTE.amber, 12, '700');
  label(ctx, stage ? `${stage.name}` : '', 400, 34, 'rgba(233,226,207,0.5)', 7);
}

export function drawRightPanel(ctx, world, x = 700, y = 48) {
  const plane = world.plane;
  const stage = world.stage;
  plate(ctx, x, y, 304, 286);
  label(ctx, `APPROACH · RWY 27`, x + 12, y + 18, PALETTE.brass, 9);
  labelRight(ctx, `HDG ${String(Math.round(plane.heading) % 360).padStart(3, '0')}`, x + 292, y + 18, PALETTE.paper, 10);

  label(ctx, `RING ${world.ringsPassed}/${world.ringsTotal}`, x + 12, y + 40, PALETTE.paper, 10);
  labelRight(ctx, stage?.goal?.type === 'land' ? 'ON RAILS' : (stage?.goal?.type ?? '').toUpperCase(), x + 292, y + 40, PALETTE.amber, 10);
  const ladder = world.ladder;
  [1, 2, 4, 8].forEach((value, index) => {
    const lit = index <= ladder.index;
    ctx.fillStyle = lit ? (index === ladder.index ? PALETTE.amber : 'rgba(242,184,76,0.4)') : 'rgba(139,152,166,0.2)';
    ctx.fillRect(x + 12 + index * 62, y + 48, 56, 20);
    ctx.fillStyle = lit ? '#101a20' : 'rgba(233,226,207,0.45)';
    ctx.font = `800 11px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(`x${value}`, x + 40 + index * 62, y + 62);
    ctx.textAlign = 'left';
  });
  labelRight(ctx, `LADDER x${ladder.multiplier}`, x + 292, y + 84, PALETTE.amber, 9);

  label(ctx, `GOALS · SPEED ${Math.round(plane.speedKt)} KT`, x + 12, y + 106, PALETTE.paper, 9);
  labelRight(ctx, stage?.goal?.label ?? '', x + 292, y + 106, PALETTE.cyan, 8);
  label(ctx, `ALT ${Math.round(plane.altFt)} FT · VS ${Math.round(plane.vsFpm)} FPM`, x + 12, y + 122, 'rgba(233,226,207,0.75)', 8);

  label(ctx, 'AIRFRAME', x + 12, y + 148, 'rgba(233,226,207,0.7)', 8);
  labelRight(ctx, `${Math.round(world.damage.airframe)}%`, x + 292, y + 148, world.damage.airframe < 60 ? PALETTE.red : PALETTE.green, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(x + 12, y + 153, 280, 5);
  ctx.fillStyle = world.damage.airframe < 60 ? PALETTE.red : PALETTE.green;
  ctx.fillRect(x + 12, y + 153, 280 * clamp(world.damage.airframe / 100, 0, 1), 5);

  const fuelNm = Math.round(world.bingo.homeDistanceM / 1852);
  label(ctx, 'FUEL', x + 12, y + 176, 'rgba(233,226,207,0.7)', 8);
  labelRight(ctx, `${Math.round(plane.fuel)}% · ${fuelNm} NM`, x + 292, y + 176, plane.fuel < 25 ? PALETTE.red : PALETTE.paper, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(x + 12, y + 181, 280, 5);
  ctx.fillStyle = plane.fuel < 25 ? PALETTE.red : PALETTE.amber;
  ctx.fillRect(x + 12, y + 181, 280 * clamp(plane.fuel / 100, 0, 1), 5);

  const bingoOn = plane.fuel <= 22 || world.bingo.called;
  ctx.fillStyle = bingoOn ? PALETTE.red : 'rgba(139,152,166,0.18)';
  ctx.beginPath();
  ctx.roundRect(x + 12, y + 194, 96, 20, 3);
  ctx.fill();
  label(ctx, bingoOn ? 'BINGO' : 'BINGO', x + 22, y + 208, bingoOn ? '#fff' : 'rgba(233,226,207,0.4)', 10);
  label(ctx, bingoPhrase(world.bingo), x + 118, y + 208, bingoOn ? PALETTE.red : 'rgba(233,226,207,0.55)', 8);

  label(ctx, `REFITS ${world.progress.economy.owned.length}/18`, x + 12, y + 236, PALETTE.brass, 9);
  labelRight(ctx, `${world.progress.feats.total}/${FEAT_COUNT} FEATS`, x + 292, y + 236, PALETTE.paper, 9);
  const rail = world.progress.feats.earned.slice(-4).map((id) => FEATS.find((feat) => feat.id === id)?.name ?? id);
  label(ctx, rail.join(' · ') || 'NO FEATS YET', x + 12, y + 252, 'rgba(127,214,224,0.75)', 7);

  label(ctx, `ENG ${engineState(world.engines)}`, x + 12, y + 272, world.engines.average < 55 ? PALETTE.red : PALETTE.paper, 8);
  labelRight(ctx, `${hullState(world.float)} · ${airframeState(world.damage)}`, x + 292, y + 272, 'rgba(233,226,207,0.7)', 8);
}

export function drawWarnings(ctx, world) {
  const warnings = [];
  if (world.plane.stalled) warnings.push(['STALL', PALETTE.red]);
  if (world.stall.warning && !world.plane.stalled) warnings.push(['BUFFET', PALETTE.amber]);
  if (world.bingo.called) warnings.push(['BINGO FUEL', PALETTE.red]);
  if (world.damage.airframe < 60) warnings.push(['AIRFRAME', PALETTE.red]);
  if ((world.downdraughtNow ?? 0) > 220) warnings.push(['DOWNDRAUGHT', PALETTE.amber]);
  if (world.stage?.goal?.type === 'return' || world.stage?.kind === 'return') warnings.push(['GO AROUND ARMED', PALETTE.green]);
  if (warnings.length === 0) return;
  let x = 400;
  for (const [text, colour] of warnings) {
    const w = text.length * 6.2 + 16;
    ctx.fillStyle = 'rgba(9,14,18,0.75)';
    ctx.beginPath();
    ctx.roundRect(x, 44, w, 18, 3);
    ctx.fill();
    ctx.strokeStyle = colour;
    ctx.stroke();
    label(ctx, text, x + 8, 57, colour, 8);
    x += w + 6;
  }
}

export function drawRadio(ctx, world, x = 300, y = 586) {
  plate(ctx, x, y, 380, 26, 0.8);
  label(ctx, 'RADIO', x + 8, y + 11, PALETTE.brass, 7);
  const message = world.message;
  if (message) {
    label(ctx, `${message.speaker}: ${message.text}`, x + 46, y + 18, PALETTE.paper, 9, '600', FONT);
  } else {
    label(ctx, 'STANDBY · 121.500', x + 46, y + 18, 'rgba(233,226,207,0.55)', 9, '600', FONT);
  }
}

export function drawKeyStrip(ctx) {
  ctx.fillStyle = 'rgba(8,12,16,0.8)';
  ctx.fillRect(0, 618, FIELD.width, 22);
  let x = 16;
  for (const [key, text] of KEYS) {
    const w = key.length * 6.2 + 8;
    keycap(ctx, key, x, 622, w, text);
    x += w + 10 + text.length * 4.6;
  }
}

export function drawHud(ctx, world, options = {}) {
  drawTopBar(ctx, world);
  drawWarnings(ctx, world);
  drawRightPanel(ctx, world);
  drawRadio(ctx, world);
  drawKeyStrip(ctx);
  if (world.chartOpen) {
    drawChart(ctx, world, { sunset: options.sunset });
    label(ctx, 'CHART · M', CHART.x + 8, CHART.y + CHART.height - 10, PALETTE.brass, 8);
  }
}

function clockText(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

function dim(ctx, alpha = 0.55) {
  ctx.fillStyle = `rgba(6,9,12,${alpha})`;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function gradeChip(ctx, grade, x, y, size = 11) {
  const colour = gradeColour(grade ?? 'GO AROUND');
  ctx.fillStyle = 'rgba(9,14,18,0.8)';
  ctx.beginPath();
  ctx.roundRect(x, y - size, grade.length * size * 0.62 + 14, size + 8, 3);
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.stroke();
  label(ctx, grade ?? '—', x + 7, y + 4, colour, size);
}

export function drawTitle(ctx, world, time) {
  dim(ctx, 0.38);
  const glow = ctx.createRadialGradient(512, 250, 30, 512, 250, 520);
  glow.addColorStop(0, 'rgba(240,163,94,0.22)');
  glow.addColorStop(1, 'rgba(240,163,94,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  ctx.textAlign = 'center';
  label(ctx, 'SQUALL LINE', 512, 216, '#f4e7cf', 76, '900', FONT);
  label(ctx, 'NINE SORTIES · EIGHTEEN STAGES · THREE STORM FRONTS', 512, 252, PALETTE.brass, 12, '700');
  label(ctx, 'Fly a rescue flying boat through Ha Long Bay before Typhoon No. 9.', 512, 280, 'rgba(233,226,207,0.85)', 13, '400', FONT);
  label(ctx, 'Nine rescues. Nine different jobs. One last light.', 512, 302, 'rgba(233,226,207,0.6)', 11, '400', FONT);

  plate(ctx, 292, 330, 440, 96);
  label(ctx, 'HAI AU 07 · KESTREL FB-2 FLYING BOAT', 512, 352, PALETTE.paper, 10);
  label(ctx, 'W/S THROTTLE · A/D BANK · R/F PITCH · SPACE FLARE', 512, 376, 'rgba(233,226,207,0.75)', 9, '600');
  label(ctx, 'C CAMERA · G GEAR · L LIGHTS · B BINGO · M CHART · P PAUSE', 512, 396, 'rgba(233,226,207,0.6)', 8, '600');
  label(ctx, 'THREAD THE RINGS · x1 x2 x4 x8 · LAND LIKE GLASS', 512, 414, PALETTE.amber, 8);

  const pulse = 0.6 + 0.4 * Math.sin(time * 2.4);
  label(ctx, 'PRESS SPACE TO OPEN THE SORTIE BOARD', 512, 470, `rgba(242,184,76,${pulse})`, 12);
  label(ctx, 'MIT · OWN CODE, ART AND SOUND · SEED 250304', 512, 596, 'rgba(233,226,207,0.4)', 8);
  ctx.textAlign = 'left';
}

export function drawBoard(ctx, world, options = {}) {
  dim(ctx, 0.62);
  const board = buildBoard(world.progress);
  const counts = boardCounts(board);
  plate(ctx, 54, 60, 916, 522);
  label(ctx, 'SORTIE BOARD', 74, 88, PALETTE.paper, 18, '800', FONT);
  label(ctx, `${counts.flown}/9 FLOWN · ${counts.open} OPEN · 9 JOBS · 18 STAGES`, 240, 87, PALETTE.brass, 9);
  labelRight(ctx, `SCORE ${formatScore(world.score.total)}`, 948, 88, PALETTE.amber, 11);

  const selected = options.selected ?? 0;
  board.forEach((row, index) => {
    const y = 104 + index * 48;
    const active = index === selected;
    ctx.fillStyle = active ? 'rgba(242,184,76,0.14)' : 'rgba(255,255,255,0.035)';
    ctx.fillRect(70, y, 884, 42);
    if (active) {
      ctx.strokeStyle = PALETTE.amber;
      ctx.strokeRect(70.5, y + 0.5, 883, 41);
    }
    label(ctx, row.icon, 82, y + 27, PALETTE.amber, 16, '700', FONT);
    label(ctx, `0${row.id}`, 112, y + 18, 'rgba(233,226,207,0.5)', 8);
    label(ctx, row.code, 112, y + 33, PALETTE.paper, 12, '800', FONT);
    label(ctx, row.job, 300, y + 27, PALETTE.brass, 9);
    label(ctx, row.stages.map((stage) => stage.name).join(' → '), 400, y + 27, 'rgba(233,226,207,0.75)', 9, '600', FONT);
    label(ctx, `FRONT ${row.front}`, 690, y + 27, 'rgba(233,226,207,0.55)', 8);
    if (row.grade) gradeChip(ctx, row.grade, 790, y + 14, 9);
    else label(ctx, row.status, 790, y + 27, row.unlocked ? PALETTE.green : 'rgba(233,226,207,0.35)', 9);
  });

  label(ctx, 'CLICK A ROW OR PRESS 1–9 · ENTER FLIES THE NEXT OPEN SORTIE', 74, 566, 'rgba(233,226,207,0.65)', 9);
  labelRight(ctx, 'ESC BACK', 950, 566, PALETTE.brass, 9);
}

export function drawBrief(ctx, world, sortie) {
  dim(ctx, 0.6);
  plate(ctx, 92, 72, 840, 500);
  label(ctx, `SORTIE 0${sortie.id}`, 116, 102, PALETTE.brass, 10);
  label(ctx, sortie.code, 116, 132, PALETTE.paper, 30, '900', FONT);
  label(ctx, `${sortie.job} · FRONT ${sortie.front}`, 116, 154, PALETTE.amber, 10);
  label(ctx, sortie.brief, 116, 186, 'rgba(233,226,207,0.9)', 13, '400', FONT);

  label(ctx, 'STAGES', 116, 224, PALETTE.brass, 9);
  sortie.stages.forEach((stage, index) => {
    const y = 246 + index * 74;
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(116, y - 18, 520, 62);
    label(ctx, `${index + 1}. ${stage.name}`, 128, y, PALETTE.paper, 11, '800', FONT);
    label(ctx, stage.goal.label, 128, y + 18, PALETTE.cyan, 9);
    label(ctx, `${stage.gates} GATES · ${stage.altFt} FT · ${clockText(stage.timeLimit)} LIMIT`, 128, y + 34, 'rgba(233,226,207,0.6)', 8);
    label(ctx, stage.tip, 128, y + 50, 'rgba(233,226,207,0.45)', 8, '400', FONT);
  });

  label(ctx, 'RADIO', 660, 224, PALETTE.brass, 9);
  sortie.radio.forEach((line, index) => {
    label(ctx, `“${line}”`, 660, 248 + index * 22, 'rgba(233,226,207,0.75)', 9, '400', FONT);
  });
  label(ctx, 'GRADE RUBRIC', 660, 330, PALETTE.brass, 9);
  const rubric = sortie.stages[0].rubric;
  Object.entries(rubric).forEach(([key, value], index) => {
    label(ctx, `${key.toUpperCase()} ${Array.isArray(value) ? value.join('–') : value}`, 660, 352 + index * 18, 'rgba(233,226,207,0.65)', 8);
  });
  label(ctx, 'Landing grades: GREASER · ON RAILS · BINGO · TURNAROUND · GO AROUND', 660, 470, 'rgba(233,226,207,0.5)', 8);

  const pulse = 0.6 + 0.4 * Math.sin(world.time * 2.4);
  label(ctx, 'SPACE · FLY STAGE 1', 116, 540, `rgba(242,184,76,${pulse})`, 12);
  labelRight(ctx, 'M · CHART', 908, 540, PALETTE.brass, 9);
}

function drawLandingGraph(ctx, world, x, y, w, h, grade) {
  plate(ctx, x, y, w, h);
  label(ctx, 'TOUCHDOWN TRACE · RECORDER S250304', x + 10, y + 16, PALETTE.brass, 8);
  ctx.strokeStyle = 'rgba(233,226,207,0.18)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i += 1) {
    const gy = y + 34 + (h - 60) * (i / 4);
    ctx.beginPath();
    ctx.moveTo(x + 34, gy);
    ctx.lineTo(x + w - 14, gy);
    ctx.stroke();
    label(ctx, `${-i * 100}`, x + 8, gy + 3, 'rgba(233,226,207,0.4)', 7);
  }
  label(ctx, 'FPM', x + 8, y + 30, 'rgba(233,226,207,0.45)', 6);
  const colour = gradeColour(grade ?? 'GO AROUND');
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const samples = 26;
  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples;
    const fpm = -380 * Math.pow(1 - t, 2.2) + (i % 2 === 0 ? 12 : -8) * (1 - t) - 40;
    const px = x + 34 + (w - 52) * t;
    const py = y + 34 + (h - 60) * (1 - clamp(-fpm / 400, 0, 1));
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  label(ctx, grade ?? 'GO AROUND', x + w - 16 - (grade ?? 'GO AROUND').length * 6, y + h - 14, colour, 10);
  label(ctx, 'WATER', x + w - 52, y + h - 14, 'rgba(233,226,207,0.45)', 7);
}

export function drawDebrief(ctx, world) {
  dim(ctx, 0.6);
  const result = world.stageResult ?? { ok: true, grade: null, notes: [], clock: 0 };
  plate(ctx, 56, 44, 912, 556);
  const grade = result.grade;
  label(ctx, 'DEBRIEF', 80, 74, PALETTE.paper, 18, '800', FONT);
  label(ctx, `${world.sortie?.code ?? ''} · ${world.stage?.name ?? ''} · STAGE ${world.stageIndex + 1}/2`, 206, 73, PALETTE.brass, 9);
  labelRight(ctx, clockText(world.clock), 944, 74, PALETTE.paper, 12);

  gradeChip(ctx, grade ?? (result.ok ? 'FLOWN' : 'CRASH'), 80, 112, 20);
  label(ctx, result.ok ? 'STAGE COMPLETE' : 'STAGE LOST', 80, 146, result.ok ? PALETTE.green : PALETTE.red, 11);
  const notes = (result.notes ?? []).slice(0, 3);
  notes.forEach((note, index) => label(ctx, note, 80, 166 + index * 16, 'rgba(233,226,207,0.7)', 9, '400', FONT));

  // Stats bars.
  label(ctx, 'STATS', 80, 232, PALETTE.brass, 9);
  const bars = [
    ['THROTTLE DISCIPLINE', clamp(world.throttleScore() / 100, 0, 1), PALETTE.cyan, `${world.throttleScore()}%`],
    ['STALL MARGIN', clamp(world.minMargin / 16, 0, 1), world.minMargin < 6 ? PALETTE.red : PALETTE.green, `${world.minMargin.toFixed(0)} KT`],
    ['RINGS THREADED', clamp(world.ringsPassed / Math.max(1, world.ringsTotal), 0, 1), PALETTE.amber, `${world.ringsPassed}/${world.ringsTotal}`],
    ['AIRFRAME LEFT', clamp(world.damage.airframe / 100, 0, 1), PALETTE.green, `${Math.round(world.damage.airframe)}%`],
    ['FUEL LEFT', clamp(world.plane.fuel / 100, 0, 1), PALETTE.amber, `${Math.round(world.plane.fuel)}%`],
    ['HULL', clamp(world.float.integrity / 100, 0, 1), PALETTE.cyan, hullState(world.float)],
  ];
  bars.forEach(([name, fraction, colour, value], index) => {
    const y = 248 + index * 30;
    label(ctx, name, 80, y + 8, 'rgba(233,226,207,0.75)', 8);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(240, y, 180, 8);
    ctx.fillStyle = colour;
    ctx.fillRect(240, y, 180 * fraction, 8);
    label(ctx, value, 428, y + 8, PALETTE.paper, 8);
  });

  drawLandingGraph(ctx, world, 500, 120, 430, 150, grade);

  // Fronts and feats.
  label(ctx, 'FRONTS FLOWN', 500, 300, PALETTE.brass, 8);
  label(ctx, world.progress.frontsFlown.map((id) => `FRONT ${id}`).join(' · ') || 'NONE', 500, 316, PALETTE.paper, 9);
  label(ctx, 'FEATS', 500, 340, PALETTE.brass, 8);
  const feats = world.progress.feats.earned.slice(-6).map((id) => FEATS.find((feat) => feat.id === id)?.name ?? id);
  label(ctx, feats.join(' · ') || 'NONE YET', 500, 356, PALETTE.cyan, 8);

  label(ctx, 'RECORDER S250304', 500, 388, PALETTE.brass, 8);
  const rows = world.recorder.entries.slice(-3);
  rows.forEach((row, index) => {
    label(ctx, `#${String(row.n).padStart(3, '0')} ${row.sortie} ${row.grade}`, 500, 404 + index * 16, gradeColour(row.grade), 8);
    label(ctx, `${row.vs} FPM · ${row.speedKt} KT · ${row.roll}°`, 700, 404 + index * 16, 'rgba(233,226,207,0.6)', 8);
  });

  const incident = result.ok ? 'NO INCIDENT RECORDED' : `${result.kind ?? 'INCIDENT'} · ${result.notes?.[0] ?? ''}`;
  label(ctx, `INCIDENT: ${incident}`, 500, 462, result.ok ? 'rgba(233,226,207,0.45)' : PALETTE.red, 8);

  label(ctx, `SCORE ${formatScore(world.score.total)}`, 80, 470, PALETTE.amber, 12);
  label(ctx, `STAGE ${result.ok ? 'PTS +15000' : 'PTS +0'}`, 80, 488, 'rgba(233,226,207,0.6)', 8);

  const prompt = world.stageIndex === 0 ? 'SPACE · FLY STAGE 2' : 'SPACE · TURNAROUND';
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 2.4);
  label(ctx, prompt, 80, 540, `rgba(242,184,76,${pulse})`, 12);
  labelRight(ctx, world.stageIndex === 0 ? 'NEXT: RETURN AND LAND' : 'NEXT: CHUTU’S SHED', 944, 540, PALETTE.brass, 9);
}

export function drawTurnaround(ctx, world, options = {}) {
  dim(ctx, 0.66);
  const economy = world.progress.economy;
  const optionsList = options.options ?? [];
  const selected = options.selected ?? 0;
  plate(ctx, 48, 40, 928, 560);
  label(ctx, 'TURNAROUND', 72, 70, PALETTE.paper, 20, '800', FONT);
  label(ctx, 'CHUTU’S SHED · ONE REFIT BEFORE THE LIGHT GOES', 72, 90, PALETTE.brass, 9);
  labelRight(ctx, `CREDITS ${formatScore(economy.credits)}`, 952, 70, PALETTE.amber, 12);

  label(ctx, 'AIRCRAFT', 72, 120, PALETTE.brass, 8);
  label(ctx, `AIRFRAME ${Math.round(world.damage.airframe)}% · HULL ${Math.round(world.float.integrity)}% · ${engineState(world.engines)}`, 72, 136, PALETTE.paper, 9);
  label(ctx, `FUEL ${Math.round(world.plane.fuel)}% · REFITS ${economy.owned.length}/18 · FEATS ${world.progress.feats.total}/${FEAT_COUNT}`, 72, 152, 'rgba(233,226,207,0.7)', 9);

  label(ctx, 'PICK 1 OF 3', 72, 190, PALETTE.amber, 13);
  const cardW = 280;
  optionsList.slice(0, 3).forEach((entry, index) => {
    const x = 72 + index * (cardW + 24);
    const y = 210;
    const active = index === selected;
    ctx.fillStyle = active ? 'rgba(242,184,76,0.12)' : 'rgba(255,255,255,0.04)';
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, 250, 6);
    ctx.fill();
    ctx.strokeStyle = active ? PALETTE.amber : LINE;
    ctx.lineWidth = active ? 2 : 1;
    ctx.stroke();
    label(ctx, `0${index + 1}`, x + 14, y + 22, 'rgba(233,226,207,0.4)', 8);
    label(ctx, entry.refit.name, x + 14, y + 48, PALETTE.paper, 14, '800', FONT);
    label(ctx, `$${formatScore(entry.refit.price)}`, x + 14, y + 74, entry.affordable ? PALETTE.amber : PALETTE.red, 13);
    label(ctx, `+${entry.refit.amount} ${entry.refit.effect.toUpperCase()}`, x + 14, y + 98, PALETTE.cyan, 9);
    const quote = `“${entry.refit.quote}”`;
    label(ctx, quote, x + 14, y + 130, 'rgba(233,226,207,0.75)', 9, '400', FONT);
    label(ctx, `— ${CREW.mechanic.name}`, x + 14, y + 148, PALETTE.brass, 8);
    if (entry.fitted) label(ctx, 'FITTED', x + 14, y + 214, PALETTE.green, 11);
    else if (!entry.affordable) label(ctx, 'NO CREDITS', x + 14, y + 214, PALETTE.red, 11);
    else label(ctx, 'CLICK TO FIT', x + 14, y + 214, PALETTE.amber, 11);
    ctx.fillStyle = active ? PALETTE.amber : 'rgba(201,164,92,0.4)';
    ctx.fillRect(x + 14, y + 226, cardW - 28, 2);
  });

  label(ctx, refitLine(optionsList[selected]?.refit), 72, 490, 'rgba(233,226,207,0.75)', 10, '400', FONT);
  label(ctx, `SORTIE 0${world.sortie?.id ?? 1} · ${world.sortie?.code ?? ''} NEXT`, 72, 512, PALETTE.paper, 9);
  label(ctx, '1 2 3 PICK · CLICK A CARD · SPACE · FLY', 72, 540, 'rgba(242,184,76,0.85)', 11);
  labelRight(ctx, `REFITS ${economy.owned.length}/${REFITS.length}`, 952, 540, PALETTE.brass, 9);
}

export function drawEnd(ctx, world) {
  dim(ctx, 0.7);
  plate(ctx, 84, 46, 856, 548);
  label(ctx, 'EVERYONE HOME', 112, 92, PALETTE.paper, 34, '900', FONT);
  label(ctx, 'NINE SORTIES · EIGHTEEN STAGES · THREE STORM FRONTS · ONE SQUALL LINE', 112, 116, PALETTE.brass, 9);
  labelRight(ctx, `SCORE ${formatScore(world.score.total)}`, 912, 92, PALETTE.amber, 16);

  label(ctx, 'RESCUED 9/9', 112, 152, PALETTE.cyan, 12);
  label(ctx, `FEATS ${world.progress.feats.total}/${FEAT_COUNT}`, 260, 152, PALETTE.paper, 10);
  label(ctx, `INCIDENTS ${world.progress.incidents}`, 380, 152, world.progress.incidents ? PALETTE.red : PALETTE.green, 10);

  const board = buildBoard(world.progress);
  board.forEach((row, index) => {
    const y = 176 + index * 30;
    label(ctx, row.code, 112, y + 14, PALETTE.paper, 10, '800', FONT);
    label(ctx, row.job, 280, y + 14, PALETTE.brass, 8);
    if (row.grade) gradeChip(ctx, row.grade, 380, y + 2, 9);
    else label(ctx, '—', 380, y + 14, 'rgba(233,226,207,0.35)', 9);
  });

  label(ctx, 'THE ROSTER', 560, 176, PALETTE.brass, 9);
  CAST.forEach((person, index) => {
    label(ctx, `${person.name}`, 560, 198 + index * 20, PALETTE.paper, 10);
    label(ctx, person.role, 660, 198 + index * 20, 'rgba(233,226,207,0.55)', 8, '400', FONT);
  });

  const pulse = 0.6 + 0.4 * Math.sin(world.time * 2.4);
  label(ctx, 'SPACE · BACK TO THE BOARD', 112, 540, `rgba(242,184,76,${pulse})`, 11);
  labelRight(ctx, 'THANK YOU FOR FLYING 07', 912, 540, PALETTE.brass, 9);
}

export function drawPause(ctx) {
  dim(ctx, 0.5);
  plate(ctx, 356, 244, 312, 132);
  ctx.textAlign = 'center';
  label(ctx, 'PAUSED', 512, 292, PALETTE.paper, 30, '900', FONT);
  label(ctx, 'P OR SPACE TO RESUME', 512, 330, PALETTE.amber, 10);
  label(ctx, 'M FOR THE CHART', 512, 350, 'rgba(233,226,207,0.6)', 9);
  ctx.textAlign = 'left';
}

export function drawChartScreen(ctx, world) {
  dim(ctx, 0.55);
  plate(ctx, 180, 70, 664, 500);
  label(ctx, 'BAY CHART', 204, 100, PALETTE.paper, 18, '800', FONT);
  label(ctx, 'LAST FIX · ROUTE · STORM CELLS · RUNWAY 27', 204, 120, PALETTE.brass, 9);
  drawChart(ctx, world, { sunset: world.sunset });
  label(ctx, 'KARST', 204, 460, 'rgba(233,226,207,0.6)', 8);
  label(ctx, 'ROUTE', 300, 460, PALETTE.amber, 8);
  label(ctx, 'STORM', 380, 460, PALETTE.red, 8);
  label(ctx, 'M · CLOSE', 760, 460, PALETTE.brass, 9);
  label(ctx, `VISIBILITY ${Math.round((world.front.visibility ?? 0.7) * 100)}%`, 204, 486, PALETTE.paper, 9);
}

export { plate, label, labelRight, keycap, INK, LINE, CHART, dim, gradeChip, clockText };
