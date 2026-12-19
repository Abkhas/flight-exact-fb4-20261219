// The aircraft: one flying boat with two engines, a hull that lands on water, and a fixed-step
// model of thrust, drag, lift, bank and stall. No drawing and no browser here. The caller passes
// the control state and the weather it is flying through, and gets back what changed.

import { AIRCRAFT, FUEL, KT } from './config.js';
import { DEG, clamp } from './math3d.js';

export function createPlane(runway) {
  return {
    x: runway.x,
    z: runway.z,
    altFt: 2.4,
    speedKt: 0,
    heading: runway.heading,
    pitch: 0,
    roll: 0,
    throttle: 0.12,
    fuel: FUEL.full,
    airframe: 100,
    hull: 100,
    engine: 100,
    engineLeft: 100,
    engineRight: 100,
    gearsDown: false,
    lights: false,
    flaps: 0,
    vsFpm: 0,
    stalled: false,
    onWater: true,
    buffet: 0,
    slip: 0,
    distance: 0,
    elapsed: 0,
    touchdown: null,
    lastVs: 0,
  };
}

export function stallSpeed(plane) {
  return AIRCRAFT.stallKt - plane.flaps * 5;
}

/**
 * Advance the aircraft one step. `env` holds the weather: gustKt, gustDirX, gustDirZ,
 * downdraughtFpm, wallDensity, seaSwell. Returns what happened this step as an object, never a
 * global: liftOff, stall, touchdown {vs, speedKt, roll, headingError}, overspeed.
 */
export function stepPlane(plane, dt, controls, env) {
  const events = { liftOff: false, stall: false, touchdown: null, overspeed: false, ground: null };
  const axis = controls.throttleAxis ?? 0;
  const bank = controls.bank ?? 0;
  const pitchAxis = controls.pitchAxis ?? 0;

  plane.elapsed += dt;
  plane.throttle = clamp(plane.throttle + axis * 0.5 * dt, 0, 1);

  const stallKt = stallSpeed(plane);
  const engineFactor = plane.engine / 100;
  const thrust = plane.throttle * AIRCRAFT.maxThrustKt * engineFactor;
  const drag = AIRCRAFT.dragKt * plane.speedKt * plane.speedKt
    + (plane.gearsDown ? AIRCRAFT.gearDragKt * plane.speedKt * 0.02 : 0)
    + Math.abs(Math.sin(plane.roll * DEG)) * 0.34;
  const climbCost = plane.speedKt > 0 ? Math.max(0, plane.pitch) * 0.05 : 0;
  const wallDrag = env.wallDensity * 0.9;
  const enginePull = (plane.engineRight - plane.engineLeft) / 100;
  plane.speedKt = clamp(plane.speedKt + (thrust - drag - climbCost - wallDrag) * dt, 0, AIRCRAFT.vneKt + 12);
  events.overspeed = plane.speedKt > AIRCRAFT.vneKt;

  // Bank: the stick rolls, the wings find level again when it is let go.
  if (bank !== 0) plane.roll = clamp(plane.roll + bank * AIRCRAFT.rollRateDeg * dt, -46, 46);
  else plane.roll += -Math.sign(plane.roll) * Math.min(Math.abs(plane.roll), 26 * dt);

  const turnRate = plane.speedKt > 30 ? (AIRCRAFT.turnSlope * Math.tan(plane.roll * DEG)) / plane.speedKt : 0;
  plane.heading = (plane.heading + turnRate * dt + enginePull * 6 * dt) % 360;
  if (plane.heading < 0) plane.heading += 360;
  plane.slip = clamp(turnRate * 0.6 - plane.roll * 0.06, -1, 1);

  // Pitch: held input, springing back to level when released, with a soft floor in a stall.
  if (pitchAxis !== 0) plane.pitch = clamp(plane.pitch + pitchAxis * AIRCRAFT.pitchRateDeg * dt, -AIRCRAFT.pitchLimitDeg, AIRCRAFT.pitchLimitDeg);
  else plane.pitch += -Math.sign(plane.pitch) * Math.min(Math.abs(plane.pitch), 14 * dt);

  const inStall = plane.speedKt < stallKt && !plane.onWater;
  plane.stalled = inStall;
  events.stall = inStall;
  const stallSink = inStall ? (stallKt - plane.speedKt) * 22 : 0;
  plane.buffet = inStall ? clamp((stallKt - plane.speedKt) / 12, 0, 1) : 0;

  let vs = plane.speedKt * 101.27 * Math.sin(plane.pitch * DEG) - env.downdraughtFpm - stallSink;
  if (plane.onWater) vs = 0;
  plane.vsFpm = vs;
  plane.lastVs = vs;

  if (plane.onWater) {
    const waterDrag = 0.65 + plane.speedKt * 0.008;
    plane.speedKt = Math.max(0, plane.speedKt - waterDrag * dt);
    plane.altFt = 2.4;
    plane.pitch *= 0.6;
    plane.roll *= 0.5;
    // The hull comes up on the step by itself once the throttles are open: the pilot only has to
    // hold the power on and keep the wings level.
    if (plane.speedKt > stallKt + 2 && plane.throttle > 0.6) {
      plane.pitch = 1.7;
    }
    if (plane.speedKt > stallKt + 4 && plane.pitch > 0.8) {
      plane.onWater = false;
      events.liftOff = true;
    }
  } else {
    plane.altFt += (vs / 60) * dt;
    const sea = env.seaHeight ?? 0;
    if (plane.altFt <= sea * 3.28 + 2.4) {
      events.touchdown = {
        vs: Math.min(plane.vsFpm, 0),
        speedKt: plane.speedKt,
        roll: plane.roll,
        heading: plane.heading,
        altFt: plane.altFt,
      };
      plane.touchdown = events.touchdown;
      plane.onWater = true;
      plane.altFt = sea * 3.28 + 2.4;
      plane.pitch = 0;
    }
  }

  // Fuel: the burn follows the throttle and a rough engine.
  plane.fuel = Math.max(0, plane.fuel - FUEL.burnPerSecond * (0.35 + plane.throttle * 0.65) * (1 + (100 - plane.engine) * 0.006) * dt);

  // Wind pushes the hull sideways; the pilot leans on the bank to hold the line.
  const gustX = env.gustDirX * env.gustKt * 0.16;
  const gustZ = env.gustDirZ * env.gustKt * 0.16;
  plane.x += (gustX * dt) / 1;
  plane.z += (gustZ * dt) / 1;
  plane.x += Math.sin(plane.heading * DEG) * plane.speedKt * KT * dt;
  plane.z += Math.cos(plane.heading * DEG) * plane.speedKt * KT * dt;
  plane.distance += plane.speedKt * KT * dt;
  plane.roll = clamp(plane.roll + env.gustDirX * env.gustKt * 0.045 * dt, -60, 60);
  return events;
}

/** Ground effect for the flare: called once on the frame SPACE is pressed. */
export function flare(plane) {
  if (plane.onWater) return;
  plane.pitch = clamp(plane.pitch + 3.4, -AIRCRAFT.pitchLimitDeg, AIRCRAFT.pitchLimitDeg);
  plane.vsFpm *= 0.55;
}

export function shutDownEngine(plane, side) {
  if (side === 'left') plane.engineLeft = Math.min(plane.engineLeft, 4);
  else plane.engineRight = Math.min(plane.engineRight, 4);
  plane.engine = (plane.engineLeft + plane.engineRight) / 2;
}
