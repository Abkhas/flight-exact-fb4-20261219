// The screenshot scenes behind ?shot=cover|cockpit|turnaround|debrief. Each one stages the game's
// own state and then lets the renderer paint it, so a screenshot is a real frame of the game: the
// same HUD, the same dials, the same world. The camera eye for each frame is computed here and
// recorded in shots.json: 768 for the wide cover, 384 for the cockpit, 192 for the shed.

import { SORTIES, sortieById, stageOf } from './missionGoals.js';
import { createScoreLedger, addScore, addRing, addLanding } from './scoreLedger.js';
import { createLadder } from './disciplineLadder.js';
import { recordTouchdown, createRecorder } from './touchdownRecorder.js';
import { awardFeat } from './featLedger.js';
import { refitOptions } from './turnaroundEconomy.js';
import { frontById } from './stormFronts.js';
import { radioLine } from './radioScript.js';
import { createCamera } from './math3d.js';
import { createDowndraughts } from './downdraughtColumns.js';
import { createGustCells } from './gustCells.js';
import { createRandom } from './random.js';

export const EYE = { cover: 768, cockpit: 384, turnaround: 192, debrief: 0 };

function finalRoute(bay, gates, spacing, altFt, passed) {
  const runway = bay.runway;
  const rad = (runway.heading * Math.PI) / 180;
  const dirX = Math.sin(rad);
  const dirZ = Math.cos(rad);
  const points = [];
  const list = [];
  const startD = gates * spacing;
  for (let i = 0; i < gates; i += 1) {
    const d = -(startD - i * spacing);
    const x = runway.x + dirX * d;
    const z = runway.z + dirZ * d;
    points.push({ x, z, heading: runway.heading });
    list.push({
      index: i + 1,
      x,
      z,
      heading: runway.heading,
      altFt: altFt + Math.sin(i * 1.4) * 18,
      radius: 26,
      passed: i < passed,
      active: i === passed,
    });
  }
  return { points, gates: list, heading: runway.heading, goal: { x: runway.x, z: runway.z, heading: runway.heading, type: 'land', label: 'ON RAILS' }, length: gates * spacing };
}

function setPlane(world, plane, values) {
  Object.assign(plane, values);
  world.damage.airframe = values.airframe ?? world.damage.airframe;
  world.damage.hull = values.hull ?? world.damage.hull;
  world.float.integrity = values.hull ?? world.float.integrity;
}

export function stageShot(world, name) {
  switch (name) {
    case 'cover':
      return cover(world);
    case 'cockpit':
      return cockpit(world);
    case 'turnaround':
      return turnaround(world);
    case 'debrief':
      return debrief(world);
    default:
      return preview(world);
  }
}

/** The title screen's backdrop: the boat over the bay at sunset, a ring ahead. */
export function preview(world) {
  world.startSortie(9);
  world.front = frontById(3);
  world.sunset = true;
  world.sun = { azimuth: 258, elevation: 6, size: 38 };
  world.route = finalRoute(world.bay, 12, 230, 340, 9);
  world.ringsPassed = 9;
  world.ringsTotal = 12;
  world.ladder = createLadder();
  world.ladder.streak = 9;
  world.ladder.index = 3;
  world.ladder.multiplier = 8;
  world.plane.x = -1450;
  world.plane.z = 178;
  world.plane.altFt = 300;
  world.plane.speedKt = 92;
  world.plane.heading = 277;
  world.plane.roll = 18;
  world.plane.pitch = -1;
  world.plane.throttle = 0.44;
  world.plane.onWater = false;
  world.clock = 268;
  world.screen = 'title';
  world.shotEye = 768;
  return world;
}

function cover(world) {
  world.startSortie(9);
  world.front = frontById(3);
  world.gustShown = 32;
  world.sunset = true;
  world.sun = { azimuth: 260, elevation: 5.4, size: 42 };
  world.route = finalRoute(world.bay, 12, 260, 340, 11);
  world.ringsPassed = 11;
  world.ringsTotal = 12;
  world.ladder = createLadder();
  world.ladder.streak = 11;
  world.ladder.index = 3;
  world.ladder.multiplier = 8;
  world.ladder.best = 11;
  world.clock = 287;
  world.stageClock = 287;
  world.stage.goal = { type: 'land', label: 'ON RAILS' };
  const plane = world.plane;
  const d = -430;
  const rad = (world.bay.runway.heading * Math.PI) / 180;
  setPlane(world, plane, {
    x: world.bay.runway.x + Math.sin(rad) * d,
    z: world.bay.runway.z + Math.cos(rad) * d,
    altFt: 311,
    speedKt: 93,
    heading: 277,
    pitch: -1.5,
    roll: 12,
    throttle: 0.42,
    fuel: 12,
    airframe: 89,
    hull: 88,
    onWater: false,
    flaps: 0.3,
    gearsDown: false,
  });
  // Karst framing the final approach, so the cover shows the bay and not open water.
  world.bay.islands.push(
    { x: 150, z: 430, radius: 185, height: 205, tint: 0.6, profile: [0.82, 1.08, 0.9, 1.04, 0.86, 1.02, 0.92], tower: false, caves: 1 },
    { x: 1080, z: 520, radius: 175, height: 190, tint: 0.45, profile: [0.9, 1.0, 0.85, 1.12, 0.9, 1.0, 0.95], tower: false, caves: 0 },
    { x: -420, z: -260, radius: 150, height: 165, tint: 0.55, profile: [0.85, 1.05, 0.9, 1.0, 0.95, 1.1, 0.88], tower: false, caves: 2 },
  );
  world.bingo.called = true;
  world.bingo.homeDistanceM = 44 * 1852;
  world.progress.rescued = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  world.progress.economy.owned = ['prop-balance', 'hull-patch', 'flap-rig'];
  world.progress.economy.credits = 8400;
  world.progress.feats = { earned: ['first-light', 'greaser', 'ring-runner', 'on-rails', 'wall-runner'], total: 5 };
  world.progress.frontsFlown = [1, 2, 3];
  world.progress.grades = { 1: 'GREASER', 2: 'ON RAILS', 3: 'BINGO', 4: 'GREASER', 5: 'TURNAROUND', 6: 'ON RAILS', 7: 'BINGO', 8: 'ON RAILS' };
  world.progress.stagesDone = { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 2, 9: 1 };
  const ledger = createScoreLedger();
  addScore(ledger, 'carried', 205450, 'PRIOR SORTIES · 8 FLOWN');
  addRing(ledger, 1, 'GATE 11 · x1');
  world.score = ledger;
  world.recorder = createRecorder();
  world.message = radioLine('ring');
  world.chartOpen = true;
  world.cells = createGustCells(world.front, world.route, createRandom(9));
  world.columns = createDowndraughts(world.front, world.route, createRandom(11));
  world.wall = { x: 1500, z: -1250, width: 700, heading: 277, density: 2.8, crossed: false };
  world.sea.swell = 0.86;
  world.sea.wind = 58;
  world.sea.whitecaps = 1;
  world.screen = 'fly';
  world.camera = 'chase';
  world.shotEye = EYE.cover;
  world.camera = 'chase';
  return world;
}

function cockpit(world) {
  world.startSortie(4);
  world.lastGoalPos = { x: 980, z: -140 };
  world.startStage(1);
  world.front = { ...frontById(2), sky: '#455a63', skyLow: '#a9b4ae', sea: '#2f4852', fog: '#93a3a4' };
  world.sunset = false;
  world.sun = { azimuth: 168, elevation: 24, size: 20 };
  world.camera = 'cockpit';
  const plane = world.plane;
  setPlane(world, plane, {
    x: 530,
    z: 283,
    altFt: 141,
    speedKt: 74,
    heading: 242,
    pitch: 0.5,
    roll: -6,
    throttle: 0.34,
    fuel: 63,
    airframe: 92,
    hull: 94,
    onWater: false,
    flaps: 0.55,
    gearsDown: true,
  });
  world.lightsOn = true;
  plane.lights = true;
  world.downdraughtNow = 420;
  world.clock = 194;
  world.stageClock = 194;
  world.downUnder = 420;
  world.message = radioLine('downdraught');
  world.bingo.called = false;
  world.progress.rescued = [1, 2, 3, 4];
  world.progress.feats = { earned: ['first-light', 'greaser', 'ring-runner', 'wall-runner'], total: 4 };
  world.progress.economy.owned = ['prop-balance', 'hull-patch'];
  const ledger = createScoreLedger();
  addScore(ledger, 'carried', 80400, 'PRIOR SORTIES · 3 FLOWN');
  addScore(ledger, 'rescue', 5000, 'THREE ABOARD');
  world.score = ledger;
  world.progress.frontsFlown = [1, 2];
  // Karst on both sides of the final, and a junk below for scale.
  world.bay.islands.push(
    { x: 120, z: 470, radius: 150, height: 158, tint: 0.5, profile: [0.84, 1.06, 0.92, 1.02, 0.9, 1.04, 0.94], tower: false, caves: 1 },
    { x: 640, z: -420, radius: 120, height: 122, tint: 0.6, profile: [0.9, 1.0, 0.86, 1.1, 0.92, 1.02, 0.96], tower: false, caves: 0 },
  );
  world.bay.fleets.push({ x: 380, z: 180, name: 'MEDEVAC', boats: [{ x: 380, z: 180, heading: 20, sails: 1, lantern: true, phase: 1 }] });
  world.screen = 'fly';
  world.shotEye = EYE.cockpit;
  return world;
}

function turnaround(world) {
  world.startSortie(3);
  world.sunset = true;
  world.sun = { azimuth: 268, elevation: 8, size: 34 };
  world.stageIndex = 1;
  world.stage = stageOf(sortieById(3), 1);
  world.stageResult = { ok: true, grade: 'ON RAILS', notes: ['Straight down the rails'], clock: 158 };
  world.progress.grades = { 1: 'GREASER', 2: 'ON RAILS', 3: 'ON RAILS' };
  world.progress.stagesDone = { 1: 2, 2: 2, 3: 2 };
  world.progress.rescued = [1, 2, 3];
  world.progress.frontsFlown = [1, 2];
  world.progress.feats = { earned: ['first-light', 'greaser', 'ring-runner'], total: 3 };
  world.progress.economy.credits = 6400;
  world.progress.economy.owned = ['prop-balance'];
  world.recorder = createRecorder();
  recordTouchdown(world.recorder, { sortie: 'CHECK RIDE', stage: 'RECOVERY', grade: 'GREASER', vs: -92, speedKt: 72, roll: 2, headingError: 2, lateral: 4, clock: '3:10' });
  recordTouchdown(world.recorder, { sortie: 'NARROWS', stage: 'CLEAR', grade: 'ON RAILS', vs: -168, speedKt: 78, roll: 4, headingError: 4, lateral: 7, clock: '2:46' });
  recordTouchdown(world.recorder, { sortie: 'STORM WARNING', stage: 'RUN FOR COVER', grade: 'ON RAILS', vs: -151, speedKt: 80, roll: 5, headingError: 5, lateral: 9, clock: '2:58' });
  world.score = createScoreLedger();
  addScore(world.score, 'carried', 96800, 'SORTIES 01–03');
  addRing(world.score, 8, 'GATE 12 · x8');
  addLanding(world.score, 'ON RAILS', 9000);
  world.damage.airframe = 74;
  world.damage.hull = 71;
  world.float.integrity = 71;
  world.plane.fuel = 38;
  world.plane.hull = 71;
  world.plane.airframe = 74;
  world.clock = 742;
  world.screen = 'turnaround';
  world.shotEye = EYE.turnaround;
  world.turnaroundOptions = refitOptions(world.progress.economy, 4);
  return world;
}

function debrief(world) {
  world.startSortie(1);
  world.stageIndex = 0;
  world.stage = stageOf(sortieById(1), 0);
  world.ringsPassed = 4;
  world.ringsTotal = 4;
  world.clock = 246;
  world.stageClock = 146;
  world.plane.fuel = 68;
  world.plane.airframe = 96;
  world.damage.airframe = 96;
  world.throttle.inBand = 74;
  world.minMargin = 12;
  world.stageResult = { ok: true, grade: 'GREASER', notes: ['Butter. Not a ripple.', 'Straight down the rails'], clock: 146 };
  world.recorder = createRecorder();
  recordTouchdown(world.recorder, { sortie: 'CHECK RIDE', stage: 'CIRCUIT', grade: 'GREASER', vs: -88, speedKt: 71, roll: 2, headingError: 2, lateral: 3, clock: '4:06' });
  world.progress.grades = { 1: 'GREASER' };
  world.progress.stagesDone = { 1: 1 };
  world.progress.frontsFlown = [1];
  world.progress.feats = { earned: ['first-light', 'greaser', 'smooth'], total: 3 };
  world.score = createScoreLedger();
  addRing(world.score, 1, 'GATE 1 · x1');
  addRing(world.score, 2, 'GATE 2 · x2');
  addRing(world.score, 2, 'GATE 3 · x2');
  addRing(world.score, 4, 'GATE 4 · x4');
  addLanding(world.score, 'GREASER', 12000);
  addScore(world.score, 'stage', 15000, 'CIRCUIT');
  world.screen = 'debrief';
  world.shotEye = EYE.debrief;
  world.message = radioLine('greaser');
  return world;
}
