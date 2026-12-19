// The world: the bay, the campaign's progress and the stage in the air, with no browser in it so a
// headless script can play a whole sortie. It owns the clock, the route, the weather, the aircraft
// and every system's state, steps them together in fixed 1/60 s ticks, and reports what happened
// as events the screens read. `world.step` is the only thing that moves the game.

import { AIRCRAFT, FUEL, LIMITS, SCORE } from './config.js';
import { createBay } from './karstWorld.js';
import { createSeaState, stepSea, waterHeight, seaStateName } from './seaState.js';
import { frontById, gustNow, wallDensity, visibilityFor } from './stormFronts.js';
import { createGustCells, stepGustCells, gustAt } from './gustCells.js';
import { createDowndraughts, downdraughtAt } from './downdraughtColumns.js';
import { buildOutbound, buildReturn, crossedGate, threadingQuality } from './speedGates.js';
import { createPlane, stepPlane, flare } from './flightModel.js';
import { createLadder, threadRing, missRing } from './disciplineLadder.js';
import { createScoreLedger, addRing, addRescue, addDrop, addStage, addLanding } from './scoreLedger.js';
import { createRecorder, recordTouchdown } from './touchdownRecorder.js';
import { createInvestigator, investigate } from './crashInvestigator.js';
import { gradeLanding } from './landingGrader.js';
import { createStallState, stepStall } from './stallAndBuffet.js';
import { createTurnCoordinator, stepTurnCoordinator } from './turnCoordinator.js';
import { createThrottleDiscipline, stepThrottleDiscipline, throttleScore } from './throttleDiscipline.js';
import { createFuelPlanner, stepFuel } from './fuelPlanner.js';
import { createBingoState, stepBingo, confirmBingo } from './bingoDecision.js';
import { createDamageModel, addDamage, addHullDamage, damageFromTouchdown } from './damageModel.js';
import { createFloatAndHull, hullContact } from './floatAndHull.js';
import { createEngineHealth, stepEngines, startSickEngine } from './engineHealth.js';
import { createFeatLedger, awardFeat } from './featLedger.js';
import { createEconomy, refitsFitted } from './turnaroundEconomy.js';
import { createDecisionLog, logDecision } from './sortieDecisions.js';
import { radioLine } from './radioScript.js';
import { SORTIES, sortieById, stageOf } from './missionGoals.js';
import { castById } from './rescueCast.js';
import { clamp, distance2d, wrap180 } from './math3d.js';
import { createRandom } from './random.js';
import { ACT_BINGO, ACT_CHART, ACT_FLARE, ACT_GEAR, ACT_GOAROUND, ACT_LIGHTS } from './input.js';

export const EVENT_RING = 1;
export const EVENT_MISS = 2;
export const EVENT_STAGE = 4;
export const EVENT_CRASH = 8;
export const EVENT_TOUCHDOWN = 16;
export const EVENT_BINGO = 32;
export const EVENT_GOAL = 64;

export function formatClock(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

function newProgress() {
  return {
    unlocked: SORTIES.length,
    started: [],
    stagesDone: {},
    grades: {},
    score: 0,
    rescued: [],
    frontsFlown: [],
    refits: 0,
    feats: createFeatLedger(),
    economy: createEconomy(),
    clock: 0,
    incidents: 0,
  };
}

export function createWorld(seed) {
  const world = {
    seed,
    bay: createBay(seed),
    screen: 'title',
    progress: newProgress(),
    sortie: null,
    stageIndex: 0,
    stage: null,
    route: null,
    plane: null,
    front: frontById(1),
    sea: createSeaState(),
    cells: [],
    columns: [],
    wall: null,
    time: 0,
    stageClock: 0,
    clock: 0,
    message: null,
    messageTime: 0,
    events: 0,
    ladder: createLadder(),
    score: createScoreLedger(),
    recorder: createRecorder(),
    investigator: createInvestigator(),
    stall: createStallState(),
    turn: createTurnCoordinator(),
    throttle: createThrottleDiscipline(),
    fuel: createFuelPlanner(),
    bingo: createBingoState(),
    damage: createDamageModel(),
    float: createFloatAndHull(),
    engines: createEngineHealth(),
    decisions: createDecisionLog(),
    stageResult: null,
    ringsPassed: 0,
    ringsTotal: 0,
    goals: { flares: 0, crates: 0, escort: 0, arch: 0, wall: 0 },
    lastGoalPos: { x: 0, z: 0 },
    target: null,
    wallCrossed: false,
    touchdownRow: null,
    camera: 'chase',
    chartOpen: false,
    lightsOn: false,
    paused: false,
    random: null,
    minMargin: 99,
    wallTime: 0,
    goAround: false,
  };

  world.resetProgress = function resetProgress() {
    world.progress = newProgress();
    world.clock = 0;
    world.score = createScoreLedger();
    world.recorder = createRecorder();
    world.investigator = createInvestigator();
    world.rescued = [];
  };

  world.startSortie = function startSortie(id) {
    const sortie = sortieById(id);
    world.sortie = sortie;
    world.stageIndex = 0;
    world.front = frontById(sortie.front);
    if (!world.progress.started.includes(id)) world.progress.started.push(id);
    if (!world.progress.frontsFlown.includes(sortie.front)) world.progress.frontsFlown.push(sortie.front);
    world.progress.frontsFlown.sort();
    world.startStage(0);
  };

  world.startStage = function startStage(index) {
    const sortie = world.sortie;
    const stage = stageOf(sortie, index);
    world.stageIndex = index;
    world.stage = stage;
    world.front = frontById(sortie.front);
    world.stageClock = 0;
    world.time += 1;
    world.events = 0;
    world.stageResult = null;
    world.wallCrossed = false;
    world.goals = { flares: 0, crates: 0, escort: 0, arch: 0, wall: 0 };
    world.ladder = createLadder();
    world.ringsPassed = 0;
    world.rescued = world.rescued ?? [];
    world.route = stage.kind === 'return'
      ? buildReturn(world.bay, world.lastGoalPos, stage)
      : buildOutbound(world.bay, stage);
    world.cells = createGustCells(world.front, world.route, world.random ?? Math.random);
    world.columns = createDowndraughts(world.front, world.route, world.random ?? Math.random);
    world.wall = makeWall(world, stage);
    world.ringsTotal = world.route.gates.length;
    world.random = createRandom(world.seed + index * 31 + world.sortie.id * 7);
    world.minMargin = 99;
    world.wallTime = 0;
    world.goAround = false;

    const plane = createPlane(world.bay.runway);
    const mods = world.progress.economy.mods;
    plane.engine = clamp(plane.engine + mods.engine, 0, 100);
    plane.engineLeft = plane.engine;
    plane.engineRight = plane.engine;
    plane.fuel = clamp(plane.fuel + mods.fuel, 0, FUEL.full + 30);
    plane.hull = clamp(plane.hull + mods.hull, 0, 100);
    plane.airframe = clamp(plane.airframe + mods.airframe, 0, 100);
    plane.gearsDown = false;
    plane.flaps = mods.flare > 0 ? 0.25 : 0.1;

    if (stage.kind === 'return') {
      plane.x = world.lastGoalPos.x;
      plane.z = world.lastGoalPos.z;
      plane.altFt = stage.altFt;
      plane.speedKt = 92;
      plane.heading = world.route.heading;
      plane.onWater = false;
      plane.throttle = 0.55;
    }
    if (sortie.id === 8) startSickEngine(world.engines, 'right', 46);
    else world.engines = createEngineHealth();
    world.engines.left = plane.engineLeft = clamp(plane.engine + mods.engine, 0, 100) * (sortie.id === 8 ? 1 : 1);
    if (sortie.id === 8) {
      world.engines.right = 46;
      world.engines.average = (world.engines.left + 46) / 2;
      plane.engineRight = 46;
      plane.engine = world.engines.average;
    }

    world.plane = plane;
    world.stall = createStallState();
    world.turn = createTurnCoordinator();
    world.throttle = createThrottleDiscipline();
    world.fuel = createFuelPlanner();
    world.bingo = createBingoState();
    world.damage = createDamageModel();
    world.float = createFloatAndHull();
    world.damage.airframe = plane.airframe;
    world.damage.hull = plane.hull;
    world.decisions = createDecisionLog();
    world.target = chooseTarget(world, stage);
    world.screen = 'fly';
    world.message = null;
    return world;
  };

  function makeWall(current, stage) {
    const route = current.route;
    const anchor = route.points[Math.max(0, route.points.length - 2)];
    return {
      x: anchor.x,
      z: anchor.z,
      width: 520,
      heading: route.heading,
      density: current.front.wall,
      crossed: false,
    };
  }

  function chooseTarget(current, stage) {
    const route = current.route;
    const goal = route.goal;
    const type = stage.goal.type;
    if (type === 'arch') return { type, x: current.bay.arch.x, z: current.bay.arch.z, altFt: current.bay.arch.altFt, radius: 90 };
    if (type === 'flare') return { type, fleets: current.bay.fleets.map((fleet) => ({ ...fleet, flared: false })) };
    if (type === 'crate') {
      const island = current.bay.islands.find((item) => item.tower) ?? current.bay.islands[0];
      return { type, x: island.x, z: island.z, radius: 150, island };
    }
    if (type === 'rescue' || type === 'escort') {
      const fleet = current.bay.fleets.reduce((best, item) => (
        distance2d(item.x, item.z, goal.x, goal.z) < distance2d(best.x, best.z, goal.x, goal.z) ? item : best
      ), current.bay.fleets[0]);
      return { type, x: fleet.x, z: fleet.z, radius: type === 'rescue' ? 220 : 300, fleet, hold: 0 };
    }
    if (type === 'wall') return { type, x: current.wall.x, z: current.wall.z, radius: 300 };
    return { type, x: goal.x, z: goal.z, radius: 240 };
  }

  /** Weather the aircraft is in this tick: gust, downdraught, wall, sea, rain, visibility. */
  function environment(plane, time) {
    const gust = gustAt(world.cells, world.front, plane.x, plane.z, time, world.front.gustKt);
    const down = downdraughtAt(world.columns, plane.x, plane.z, plane.altFt);
    const density = wallDensity(world.front, plane.x, plane.z, world.wall);
    const sea = waterHeight(world.sea, plane.x, plane.z);
    const rain = world.front.rain;
    return {
      gustKt: gust.kt,
      gustDirX: gust.dirX || 0.4,
      gustDirZ: gust.dirZ || 0.2,
      downdraughtFpm: down.fpm,
      wallDensity: density,
      rain,
      seaHeight: sea,
      visibility: visibilityFor(world.front, density),
      down,
    };
  }

  function say(key, speaker) {
    const line = radioLine(key, speaker);
    if (!line) return;
    world.message = line;
    world.messageTime = world.clock;
    world.events |= 0;
  }

  function finish(ok, kind, grade, notes) {
    const stage = world.stage;
    if (!ok) {
      world.progress.incidents += 1;
      world.stageResult = { ok: false, kind, grade: grade ?? 'CRASH', notes: notes ?? [], clock: world.stageClock };
    } else {
      world.stageResult = {
        ok: true,
        kind,
        grade: grade ?? null,
        notes: notes ?? [],
        clock: world.stageClock,
        rings: world.ringsPassed,
        ladder: world.ladder.best,
        score: world.score.total,
      };
    }
    world.events |= EVENT_STAGE | (ok ? 0 : EVENT_CRASH);
    if (ok) {
      world.lastGoalPos = { x: world.plane.x, z: world.plane.z };
      const sortie = world.sortie;
      world.progress.stagesDone[sortie.id] = Math.max(world.progress.stagesDone[sortie.id] ?? 0, world.stageIndex + 1);
      if (world.stageIndex === sortie.stages.length - 1) {
        const previous = world.progress.grades[sortie.id];
        if (!previous || (grade && grade !== previous)) world.progress.grades[sortie.id] = grade ?? 'FLOWN';
        const person = castById(sortie.id);
        if (!world.progress.rescued.includes(person.id)) world.progress.rescued.push(person.id);
        world.progress.refits = world.progress.economy.owned.length;
      }
      world.progress.score = world.score.total;
      awardStageFeats(grade);
    }
    return world.events;
  }

  function awardStageFeats(grade) {
    const feats = world.progress.feats;
    if (world.recorder.entries.length > 0) awardFeat(feats, 'first-light');
    if (grade === 'GREASER') awardFeat(feats, 'greaser');
    if (world.ringsPassed >= 8) awardFeat(feats, 'ring-runner');
    if (world.ladder.multiplier === 8 && (grade === 'GREASER' || grade === 'ON RAILS')) awardFeat(feats, 'on-rails');
    if (world.bingo.confirmed || world.plane.fuel <= FUEL.bingo) awardFeat(feats, 'bingo');
    if (world.wallCrossed) awardFeat(feats, 'wall-runner');
    if (world.goals.arch > 0) awardFeat(feats, 'arch-threader');
    if (world.engines.failure) awardFeat(feats, 'one-engine');
    if (world.goals.flares >= 5) awardFeat(feats, 'five-fleets');
    if (world.minMargin >= 8) awardFeat(feats, 'stall-margin');
    if (world.goals.escort > 0) awardFeat(feats, 'lantern');
    if (world.sortie?.id === 7 && grade) awardFeat(feats, 'cliff');
    if (world.goals.crates >= 3) awardFeat(feats, 'crate');
    if (world.progress.rescued.length >= 9) awardFeat(feats, 'nine-lives');
    if (Object.keys(world.progress.grades).length >= 9) awardFeat(feats, 'everyone-home');
    if (world.progress.frontsFlown.length >= 3) awardFeat(feats, 'three-fronts');
    if (throttleScoreNow() > 85) awardFeat(feats, 'smooth');
    if (world.damage.airframe < 60) awardFeat(feats, 'tight');
    if (world.sortie?.id === 9 && grade) awardFeat(feats, 'night-owl');
    if (world.progress.stagesDone[world.sortie?.id] === 2 && Object.keys(world.progress.grades).length >= 9) awardFeat(feats, 'full-house');
  }

  function throttleScoreNow() {
    return throttleScore(world.throttle, Math.max(1, world.stageClock));
  }

  /** One fixed step of the stage. Returns EVENT_* bits; the screens read `stageResult` after. */
  world.step = function step(dt, controls, actions) {
    const plane = world.plane;
    const stage = world.stage;
    if (!plane || !stage) return 0;
    world.clock += dt;
    world.stageClock += dt;
    world.time += dt;

    if (actions & ACT_CHART) world.chartOpen = !world.chartOpen;
    if (actions & ACT_LIGHTS) {
      world.lightsOn = !world.lightsOn;
      plane.lights = world.lightsOn;
      logDecision(world.decisions, 'L', formatClock(world.clock), world.lightsOn ? 'LIGHTS ON' : 'LIGHTS OFF');
    }
    if (actions & ACT_BINGO && world.bingo.called) {
      confirmBingo(world.bingo);
      logDecision(world.decisions, 'B', formatClock(world.clock), 'BINGO CONFIRMED');
    }
    if (actions & ACT_GEAR) {
      plane.gearsDown = !plane.gearsDown;
      logDecision(world.decisions, 'G', formatClock(world.clock), plane.gearsDown ? 'GEAR DOWN' : 'GEAR UP');
    }
    if (actions & ACT_GOAROUND && stage.kind === 'return' && !plane.onWater && plane.altFt < 320) {
      const aim = world.bay.runway;
      const rad = (aim.heading * Math.PI) / 180;
      plane.x = aim.x + Math.sin(rad) * aim.length + Math.sin(rad + 0.2) * 700;
      plane.z = aim.z + Math.cos(rad) * aim.length + Math.cos(rad + 0.2) * 700;
      plane.altFt = 300;
      plane.speedKt = 92;
      plane.heading = aim.heading;
      plane.roll = 0;
      plane.pitch = 2;
      world.goAround = true;
      logDecision(world.decisions, 'G', formatClock(world.clock), 'GO AROUND');
      say('goaround');
    }

    if (actions & ACT_FLARE && !plane.onWater) {
      flare(plane);
      if (stage.goal.type === 'flare') dropFlare(plane);
      else if (stage.goal.type === 'rescue') pickUp(plane);
      else if (stage.goal.type === 'crate') dropCrate(plane);
    }

    const env = environment(plane, world.time);
    const prev = { x: plane.x, z: plane.z, altFt: plane.altFt };
    const planeEvents = stepPlane(plane, dt, controls, env);
    world.wallTime = env.wallDensity > 0.4 ? world.wallTime + dt : world.wallTime;
    world.minMargin = Math.min(world.minMargin, plane.speedKt - (AIRCRAFT.stallKt - plane.flaps * 5));

    stepSea(world.sea, dt, world.front.gustKt * (0.6 + env.gustKt / 60), world.front.rain);
    stepGustCells(world.cells, dt, world.time);
    stepStall(world.stall, plane, dt);
    stepTurnCoordinator(world.turn, plane, dt);
    stepThrottleDiscipline(world.throttle, dt, plane, stage.rubric?.speedBand);
    stepFuel(world.fuel, dt, plane);
    stepBingo(world.bingo, world.fuel, world.bay, plane, world.clock);
    stepEngines(world.engines, dt, env, world.time);
    plane.engine = world.engines.average;
    plane.engineLeft = world.engines.left;
    plane.engineRight = world.engines.right;

    // The wall: a real crossing, wear, and the radio.
    const density = env.wallDensity;
    if (density > 0.55) {
      addDamage(world.damage, density * 1.5 * dt, 'WALL');
      plane.airframe = world.damage.airframe;
      if (!world.wallCrossed) say('wall');
      if (stage.goal.type === 'wall') world.wallCrossed = true;
      world.goals.wall = 1;
    }
    if (env.down.fpm > 220) say('downdraught');
    if (plane.stalled && world.stageClock > 2) say('stall');
    if (world.bingo.called && !world.bingo.confirmed && world.stageClock > 4) say('bingo');

    // Rings.
    const gate = world.route.gates[world.ringsPassed];
    if (gate) {
      const pass = crossedGate(gate, prev, plane);
      if (pass) {
        gate.passed = true;
        world.ringsPassed += 1;
        const multiplier = threadRing(world.ladder);
        addRing(world.score, multiplier, `GATE ${gate.index} · x${multiplier}`);
        world.events |= EVENT_RING;
        say('ring');
        if (world.ringsPassed < world.route.gates.length) world.route.gates[world.ringsPassed].active = true;
      } else {
        const behind = (plane.x - gate.x) * Math.sin((gate.heading * Math.PI) / 180) + (plane.z - gate.z) * Math.cos((gate.heading * Math.PI) / 180);
        if (behind > 260 && distance2d(plane.x, plane.z, gate.x, gate.z) > 320) {
          gate.passed = false;
          world.ringsPassed += 1;
          missRing(world.ladder);
          world.events |= EVENT_MISS;
          say('miss');
          if (world.ringsPassed < world.route.gates.length) world.route.gates[world.ringsPassed].active = true;
        }
      }
    }

    // Goals.
    const goal = stage.goal;
    if (goal.type === 'ring' || goal.type === 'wall') {
      if (world.ringsPassed >= world.route.gates.length && (goal.type !== 'wall' || world.wallCrossed)) {
        addStage(world.score, goal.label);
        finish(true, 'GOAL', null, [goal.label]);
      }
    } else if (goal.type === 'escort') {
      const d = distance2d(plane.x, plane.z, world.target.x, world.target.z);
      if (d < world.target.radius) world.target.hold = (world.target.hold ?? 0) + dt;
      else world.target.hold = Math.max(0, (world.target.hold ?? 0) - dt * 0.5);
      if (world.target.hold > 6) {
        world.goals.escort += 1;
        addRescue(world.score, 1);
        addStage(world.score, goal.label);
        finish(true, 'GOAL', null, [goal.label]);
      }
    } else if (goal.type === 'arch') {
      const arch = world.bay.arch;
      const d = distance2d(plane.x, plane.z, arch.x, arch.z);
      if (d < arch.span && Math.abs(plane.altFt - arch.altFt) < 42) {
        world.goals.arch += 1;
        addStage(world.score, goal.label);
        say('arch');
        finish(true, 'GOAL', null, [goal.label]);
      }
    }

    // Water contact: grade the landing.
    if (planeEvents.touchdown) {
      const touchdown = planeEvents.touchdown;
      const runway = world.bay.runway;
      const rad = (runway.heading * Math.PI) / 180;
      const lateral = (plane.x - runway.x) * Math.cos(rad) - (plane.z - runway.z) * Math.sin(rad);
      const grade = gradeLanding(touchdown, {
        runwayHeading: runway.heading,
        lateral,
        swell: world.sea.swell,
        goAround: false,
        rubric: stage.rubric,
      });
      world.touchdownRow = recordTouchdown(world.recorder, {
        sortie: world.sortie.code,
        stage: stage.name,
        grade: grade.grade,
        vs: touchdown.vs,
        speedKt: touchdown.speedKt,
        roll: touchdown.roll,
        headingError: grade.headingError,
        lateral,
        clock: formatClock(world.clock),
      });
      world.events |= EVENT_TOUCHDOWN;
      const hullDamage = hullContact(world.float, touchdown.vs, touchdown.speedKt, world.sea.swell, dt);
      addHullDamage(world.damage, hullDamage * 0.35, 'HULL');
      plane.airframe = world.damage.airframe;
      plane.hull = world.damage.hull;
      const hard = damageFromTouchdown(touchdown.vs, touchdown.speedKt, touchdown.roll);
      addDamage(world.damage, hard, 'TOUCHDOWN');
      plane.airframe = world.damage.airframe;

      if (grade.grade === 'CRASH') {
        investigate(world.investigator, 'water', plane, formatClock(world.clock));
        say('crash');
        finish(false, 'CRASH', 'CRASH', grade.notes);
      } else {
        addLanding(world.score, grade.grade, grade.points);
        if (goal.type === 'land' || goal.type === 'wall') {
          addStage(world.score, goal.label);
          world.lastGoalPos = { x: plane.x, z: plane.z };
          finish(true, 'LANDED', grade.grade, grade.notes);
        }
      }
    }

    // Losing the boat.
    if (!world.stageResult) {
      if (plane.fuel <= 0 && plane.altFt < 8) {
        investigate(world.investigator, 'fuel', plane, formatClock(world.clock));
        finish(false, 'FUEL', 'CRASH', ['Both tanks dry']);
      } else if (world.damage.airframe <= 0) {
        investigate(world.investigator, 'airframe', plane, formatClock(world.clock));
        finish(false, 'AIRFRAME', 'CRASH', ['Airframe failed']);
      } else if (world.float.integrity <= 0) {
        investigate(world.investigator, 'hull', plane, formatClock(world.clock));
        finish(false, 'HULL', 'CRASH', ['Hull flooded']);
      } else if (!plane.onWater && world.stageClock > 3) {
        const rock = rockHit(world.bay, plane);
        if (rock && world.clock - (world.rockTimer ?? -9) > 2) {
          world.rockTimer = world.clock;
          if (plane.speedKt > 96 || world.damage.airframe < 45) {
            investigate(world.investigator, 'rock', plane, formatClock(world.clock));
            finish(false, 'ROCK', 'CRASH', ['Struck karst']);
          } else {
            addDamage(world.damage, 16, 'KARST');
            plane.airframe = world.damage.airframe;
            plane.altFt = Math.max(plane.altFt, rock.height * 3.28 + 14);
            plane.speedKt *= 0.72;
            world.say('gust');
          }
        }
      }
      if (!world.stageResult && world.stageClock > stage.timeLimit) {
        finish(false, 'TIMEOUT', 'CRASH', ['Stage clock expired']);
      }
    }
    if (world.stageResult) world.screen = 'debrief';
    return world.events;
  };

  function dropFlare(plane) {
    const fleets = world.target.fleets;
    let best = null;
    let bestD = Infinity;
    for (const fleet of fleets) {
      if (fleet.flared) continue;
      const d = distance2d(plane.x, plane.z, fleet.x, fleet.z);
      if (d < 360 && d < bestD) {
        bestD = d;
        best = fleet;
      }
    }
    if (!best) return;
    best.flared = true;
    world.goals.flares += 1;
    addDrop(world.score, 1);
    say('flare');
    if (world.goals.flares >= 5) {
      addStage(world.score, world.stage.goal.label);
      finish(true, 'GOAL', null, ['Five fleets flared']);
    }
  }

  function pickUp(plane) {
    const target = world.target;
    const d = distance2d(plane.x, plane.z, target.x, target.z);
    if (d > target.radius || plane.altFt > 80 || plane.speedKt > 92) return;
    addRescue(world.score, 1);
    addStage(world.score, world.stage.goal.label);
    world.rescued = world.rescued ?? [];
    say('rescue');
    finish(true, 'GOAL', null, [`${castById(world.sortie.id).name} aboard`]);
  }

  function dropCrate(plane) {
    const target = world.target;
    const d = distance2d(plane.x, plane.z, target.x, target.z);
    if (d > 520) return;
    const accuracy = Math.max(0, 1 - d / 520);
    world.goals.crates += 1;
    addDrop(world.score, 1 + (accuracy > 0.75 ? 1 : 0));
    if (world.goals.crates >= 3) {
      addStage(world.score, world.stage.goal.label);
      finish(true, 'GOAL', null, ['Three crates on the mark']);
    }
  }

  function rockHit(bay, plane) {
    for (const island of bay.islands) {
      const d = distance2d(plane.x, plane.z, island.x, island.z);
      if (d < island.radius * 0.92 && plane.altFt / 3.28 < island.height * 0.9) return island;
    }
    return null;
  }

  world.throttleScore = throttleScoreNow;
  world.finish = finish;
  world.environment = environment;
  world.say = say;
  return world;
}
