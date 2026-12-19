// Boot and the one loop: input is read every frame, the flight advances in fixed 1/60 s steps,
// and the renderer paints whatever screen is current. The campaign moves title → board → brief →
// fly → debrief → (next stage) → turnaround → board, and ends on the everyone-home sheet.
//
// ?shot=cover|cockpit|turnaround|debrief stages that frame instead of running the loop, paints it
// twice and sets window.__shotReady for the screenshot tool.

import { STEP } from './config.js';
import { seedFromParam } from './random.js';
import { createWorld } from './world.js';
import { createRenderer } from './render.js';
import { ACT_CARD1, ACT_CARD2, ACT_CARD3, ACT_CAMERA, ACT_CHART, ACT_CONFIRM, ACT_DOWN, ACT_PAUSE, ACT_UP, createInput } from './input.js';
import { createSoundEngine } from './soundEngine.js';
import { preview, stageShot } from './shots.js';
import { buildBoard } from './sortieBoard.js';
import { buyRefit, refitOptions } from './turnaroundEconomy.js';
import { logDecision } from './sortieDecisions.js';
import { formatClock } from './world.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = seedFromParam(params.get('seed') ?? '250304');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
renderer.resize();
window.addEventListener('resize', () => renderer.resize());

const input = createInput(canvas);
const sound = createSoundEngine();

let screen = 'title';
let selectedSortie = 0;
let selectedCard = 0;
let cardOptions = [];
let accumulator = 0;
let last = performance.now();

function announce(text) {
  if (status) status.textContent = text;
}

/** The tab's title follows the sortie, so several open tabs read apart. */
function syncTitle() {
  const sortie = world.sortie;
  document.title = sortie ? `SQUALL LINE · ${sortie.code}` : 'SQUALL LINE';
}

function board() {
  return buildBoard(world.progress);
}

function openBoard(index = 0) {
  screen = 'board';
  selectedSortie = index;
  announce('Sortie board. Choose a sortie.');
}

function startSortie(index) {
  const rows = board();
  const row = rows[Math.max(0, Math.min(rows.length - 1, index))];
  world.startSortie(row.id);
  syncTitle();
  screen = 'brief';
  announce(`${row.code}. ${world.sortie.brief}`);
}

function afterDebrief() {
  if (!world.stageResult?.ok) {
    world.startStage(world.stageIndex);
    screen = 'fly';
    announce('Stage restarted.');
    return;
  }
  if (world.stageIndex === 0) {
    world.startStage(1);
    screen = 'fly';
    announce('Stage two. Return and land.');
  } else {
    world.startSortie(world.sortie.id);
    world.stageIndex = 1;
    world.stage = world.sortie.stages[1];
    cardOptions = refitOptions(world.progress.economy, Math.min(9, world.sortie.id + 1));
    selectedCard = 0;
    screen = 'turnaround';
    announce('Turnaround. Choose one refit.');
  }
}

function afterTurnaround() {
  const flown = Object.keys(world.progress.grades).length;
  if (flown >= 9) {
    screen = 'end';
    announce('Everyone home.');
    return;
  }
  openBoard(nextOpen());
}

function nextOpen() {
  const rows = board();
  return Math.max(0, rows.findIndex((row) => !row.grade && row.unlocked));
}

function handlePointer() {
  const pointer = input.pointer();
  if (!pointer.clicked) return;
  input.clearPointer();
  if (screen === 'board') {
    const index = Math.floor((pointer.y - 104) / 48);
    if (pointer.y >= 104 && index >= 0 && index < 9) {
      selectedSortie = index;
      startSortie(index);
    }
  } else if (screen === 'turnaround') {
    const index = Math.floor((pointer.x - 72) / 304);
    if (pointer.y >= 210 && pointer.y <= 460 && index >= 0 && index < 3) {
      selectedCard = index;
      buySelectedCard(index);
    }
  }
}

function buySelectedCard(index) {
  selectedCard = index;
  const entry = cardOptions[index];
  if (!entry) return;
  if (entry.fitted) {
    announce(`${entry.refit.name} is already fitted.`);
    return;
  }
  const result = buyRefit(world.progress.economy, entry.refit.id);
  if (result.ok) announce(`${entry.refit.name} fitted. ${world.progress.economy.credits} credits left.`);
  else announce(`${entry.refit.name} not fitted: ${result.reason}.`);
  cardOptions = refitOptions(world.progress.economy, Math.min(9, world.sortie.id + 1));
}

function handleActions(actions) {
  handlePointer();
  if (screen === 'title') {
    if (actions & ACT_CONFIRM) {
      sound.start();
      openBoard(nextOpen());
    }
    return;
  }
  if (screen === 'board') {
    if (actions & ACT_UP) selectedSortie = (selectedSortie + 8) % 9;
    if (actions & ACT_DOWN) selectedSortie = (selectedSortie + 1) % 9;
    if (actions & ACT_CONFIRM) startSortie(selectedSortie);
    if (actions & ACT_PAUSE) screen = 'title';
    return;
  }
  if (screen === 'brief') {
    if (actions & ACT_CONFIRM) {
      screen = 'fly';
      announce(`${world.sortie.code}, ${world.stage.name}.`);
    }
    if (actions & ACT_PAUSE) openBoard(selectedSortie);
    if (actions & ACT_CHART) screen = 'chart';
    return;
  }
  if (screen === 'fly') {
    if (actions & ACT_PAUSE) {
      screen = 'pause';
      announce('Paused.');
      return;
    }
    if (actions & ACT_CAMERA) {
      world.camera = world.camera === 'cockpit' ? 'chase' : 'cockpit';
      logDecision(world.decisions, 'C', formatClock(world.clock), world.camera === 'cockpit' ? 'COCKPIT' : 'CHASE');
    }
    return;
  }
  if (screen === 'pause') {
    if (actions & (ACT_PAUSE | ACT_CONFIRM)) {
      screen = 'fly';
      announce('Resumed.');
    }
    return;
  }
  if (screen === 'chart') {
    if (actions & (ACT_CHART | ACT_CONFIRM | ACT_PAUSE)) screen = 'brief';
    return;
  }
  if (screen === 'debrief') {
    if (actions & ACT_CONFIRM) afterDebrief();
    return;
  }
  if (screen === 'turnaround') {
    if (actions & ACT_CARD1) buySelectedCard(0);
    if (actions & ACT_CARD2) buySelectedCard(1);
    if (actions & ACT_CARD3) buySelectedCard(2);
    if (actions & ACT_CONFIRM) afterTurnaround();
    return;
  }
  if (screen === 'end') {
    if (actions & ACT_CONFIRM) {
      world.resetProgress();
      openBoard(0);
    }
  }
}

function stepFlight(dt) {
  const controls = {
    throttleAxis: input.throttleAxis(),
    bank: input.bank(),
    pitchAxis: input.pitchAxis(),
  };
  const actions = input.takeActions();
  handleActions(actions);
  if (screen !== 'fly') return;
  world.step(dt, controls, actions);
  if (world.stageResult) {
    screen = 'debrief';
    announce(`Stage ${world.stageResult.ok ? 'complete' : 'lost'}. ${world.stageResult.grade ?? ''}.`);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, MAX_FRAME);
  last = now;
  if (screen === 'fly' || screen === 'pause') {
    accumulator += dt;
    while (accumulator >= STEP) {
      stepFlight(STEP);
      accumulator -= STEP;
      if (screen !== 'fly') break;
    }
  } else {
    const actions = input.takeActions();
    handleActions(actions);
    world.time += dt;
    if (screen === 'title') world.clock += dt;
  }
  renderer.draw(world, screen, { selected: selectedSortie, selectedCard, options: cardOptions, eye: world.shotEye });
  if (world.plane) sound.update({ throttle: world.plane.throttle, speedKt: world.plane.speedKt, engine: world.plane.engine, rain: world.front.rain });
}

function runShot(name) {
  stageShot(world, name);
  if (name === 'turnaround') cardOptions = world.turnaroundOptions ?? refitOptions(world.progress.economy, 4);
  screen = world.screen;
  if (name === 'turnaround') screen = 'turnaround';
  if (name === 'debrief') screen = 'debrief';
  if (name === 'cover' || name === 'cockpit') screen = 'fly';
  if (name === 'preview') screen = 'title';
  let painted = 0;
  function paint() {
    renderer.draw(world, screen, { selected: 0, selectedCard: 0, options: cardOptions, eye: world.shotEye });
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

// A read-only handle for a playtest or the screenshot tool; nothing in the game reads it.
window.__game = { world, screen: () => screen };

if (shot) {
  runShot(shot);
} else {
  preview(world);
  screen = 'title';
  announce('Squall Line. Press Space to open the sortie board.');
  requestAnimationFrame(frame);
}
