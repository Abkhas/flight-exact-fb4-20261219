// Headless check: no browser, no canvas. It builds the bay, starts every sortie and both of its
// stages, flies a stage forward with the controls held, and asserts the counts the campaign
// promises: 9 sorties, 18 stages, 3 fronts, 18 refits, 20 feats, 30+ modules. Any throw fails it.

import { readdirSync } from 'node:fs';
import { createWorld } from '../game/src/world.js';
import { SORTIES, STAGE_COUNT } from '../game/src/missionGoals.js';
import { FEATS } from '../game/src/featLedger.js';
import { REFITS } from '../game/src/refitCatalog.js';
import { FRONTS } from '../game/src/stormFronts.js';
import { buildBoard } from '../game/src/sortieBoard.js';
import { formatClock } from '../game/src/world.js';

const assert = (condition, message) => {
  if (!condition) throw new Error(`ASSERT: ${message}`);
};

const world = createWorld(250304);
assert(world.bay.islands.length >= 20, 'bay has karst');
assert(SORTIES.length === 9, 'nine sorties');
assert(STAGE_COUNT === 18, 'eighteen stages');
assert(FRONTS.length === 3, 'three fronts');
assert(REFITS.length === 18, 'eighteen refits');
assert(FEATS.length === 20, 'twenty feats');

const modules = readdirSync(new URL('../game/src', import.meta.url)).filter((file) => file.endsWith('.js'));
assert(modules.length >= 30, `30+ modules (${modules.length})`);

let steps = 0;
for (const sortie of SORTIES) {
  for (let stageIndex = 0; stageIndex < 2; stageIndex += 1) {
    world.startSortie(sortie.id);
    if (stageIndex === 1) {
      world.lastGoalPos = { x: 1200, z: -400 };
      world.startStage(1);
    }
    const controls = { throttleAxis: 1, bank: 0, pitchAxis: 0 };
    for (let i = 0; i < 240; i += 1) {
      world.step(1 / 60, controls, 0);
      steps += 1;
    }
    assert(world.plane, `plane exists for ${sortie.code}`);
    assert(Number.isFinite(world.plane.x) && Number.isFinite(world.plane.z) && Number.isFinite(world.plane.altFt), `finite state for ${sortie.code}`);
    assert(world.plane.altFt > 0 || world.plane.onWater, `altitude sane for ${sortie.code}`);
  }
}

world.startSortie(1);
for (let i = 0; i < 600; i += 1) world.step(1 / 60, { throttleAxis: 1, bank: 0, pitchAxis: 0 }, 0);
assert(world.plane.speedKt > 20, 'the boat moves on the water');

// Ring crossing: line up 70 m before the first gate and fly straight through it.
world.startSortie(1);
{
  const gate = world.route.gates[0];
  const rad = (gate.heading * Math.PI) / 180;
  const plane = world.plane;
  plane.x = gate.x - Math.sin(rad) * 70;
  plane.z = gate.z - Math.cos(rad) * 70;
  plane.altFt = gate.altFt;
  plane.heading = gate.heading;
  plane.speedKt = 90;
  plane.onWater = false;
  plane.throttle = 0.5;
  let passed = 0;
  for (let i = 0; i < 90; i += 1) {
    world.step(1 / 60, { throttleAxis: 0, bank: 0, pitchAxis: 0 }, 0);
    passed = world.ringsPassed;
  }
  assert(passed >= 1, 'a straight run through a gate counts as a ring');
}

// A gentle touchdown: 60 m before the threshold, 24 ft up, 70 kt, a degree of nose-down.
world.startSortie(1);
world.lastGoalPos = { x: 300, z: -60 };
world.startStage(1);
{
  const runway = world.bay.runway;
  const rad = (runway.heading * Math.PI) / 180;
  const plane = world.plane;
  plane.x = runway.x - Math.sin(rad) * 60;
  plane.z = runway.z - Math.cos(rad) * 60;
  plane.altFt = 26;
  plane.speedKt = 70;
  plane.heading = runway.heading;
  plane.pitch = -1.2;
  plane.onWater = false;
  plane.throttle = 0.2;
  for (let i = 0; i < 1500 && !world.stageResult; i += 1) {
    const pitchAxis = world.plane.pitch > -1.2 ? -1 : 0;
    world.step(1 / 60, { throttleAxis: 0, bank: 0, pitchAxis }, 0);
  }
  assert(world.stageResult !== null, 'a landing ends the stage');
  assert(world.stageResult.grade !== 'CRASH', `the gentle touchdown is not a crash (${world.stageResult.grade})`);
  assert(world.recorder.entries.length >= 1, 'the touchdown recorder wrote a line');
}

const board = buildBoard(world.progress);
assert(board.length === 9, 'board rows');
assert(board.every((row) => row.stages.length === 2), 'two stages per row');
assert(formatClock(287) === '4:47', 'clock reads 4:47');

console.log(`headless ok: ${steps} steps, ${modules.length} modules, ${world.bay.islands.length} islands, ${world.bay.fleets.length} fleets`);
