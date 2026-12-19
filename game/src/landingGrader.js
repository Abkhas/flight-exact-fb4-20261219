// Landing grade: the touchdown is measured against the stage's rubric and turned into one of the
// six grades the board shows. GREASER is dead centre and dead slow; ON RAILS is tidy; BINGO is
// safe; TURNAROUND is a landing the mechanic will have to look at; GO AROUND is a missed approach
// flown on purpose; CRASH is a boat that will not fly again today.

import { SCORE } from './config.js';
import { clamp, wrap180 } from './math3d.js';

export const GRADES = ['GREASER', 'ON RAILS', 'BINGO', 'TURNAROUND', 'GO AROUND', 'CRASH'];

export function gradeLanding(touchdown, context) {
  const { runwayHeading, lateral, swell, goAround, rubric } = context;
  if (goAround) {
    return {
      grade: 'GO AROUND',
      points: 0,
      vs: touchdown?.vs ?? 0,
      speedKt: touchdown?.speedKt ?? 0,
      roll: touchdown?.roll ?? 0,
      headingError: 0,
      lateral,
      notes: ['Missed approach flown on purpose', 'No touchdown recorded'],
    };
  }
  if (!touchdown) {
    return { grade: 'CRASH', points: 0, vs: 0, speedKt: 0, roll: 0, headingError: 0, lateral, notes: ['No touchdown recorded'] };
  }
  const vs = touchdown.vs;
  const speedKt = touchdown.speedKt;
  const roll = Math.abs(touchdown.roll);
  const headingError = Math.abs(wrap180(touchdown.heading - runwayHeading));
  const notes = [];
  let grade;

  const hard = vs < -600 || speedKt > 112 || roll > 18;
  if (hard) {
    if (vs < -600) notes.push(`Descent ${Math.round(vs)} fpm`);
    if (speedKt > 112) notes.push(`Fast ${Math.round(speedKt)} kt`);
    if (roll > 18) notes.push(`Wing down ${Math.round(roll)} deg`);
    grade = 'CRASH';
  } else if (vs >= -185 && speedKt >= 58 && speedKt <= 86 && roll < 4 && headingError < 6 && Math.abs(lateral) < 9 && swell < 0.9) {
    grade = 'GREASER';
    notes.push('Butter. Not a ripple.');
  } else if (vs >= -310 && speedKt <= 94 && roll < 8 && headingError < 12 && Math.abs(lateral) < 16) {
    grade = 'ON RAILS';
    notes.push('Straight down the rails');
  } else if (vs >= -460 && roll < 12 && Math.abs(lateral) < 26) {
    grade = 'BINGO';
    notes.push('Safe, not pretty');
  } else {
    grade = 'TURNAROUND';
    notes.push('ChuTu will want a look at that');
  }
  if (swell > 1.2) notes.push(`Swell ${swell.toFixed(1)} m`);
  const points = SCORE.grades[grade] ?? 0;
  return { grade, points, vs, speedKt, roll, headingError, lateral, notes, rubric };
}

export function gradeColour(grade) {
  switch (grade) {
    case 'GREASER':
      return '#63d08a';
    case 'ON RAILS':
      return '#7fd6e0';
    case 'BINGO':
      return '#f2b84c';
    case 'TURNAROUND':
      return '#e5a05c';
    case 'GO AROUND':
      return '#8b98a6';
    default:
      return '#e5534b';
  }
}

export function gradeRank(grade) {
  const index = GRADES.indexOf(grade);
  return index === -1 ? 5 : 5 - clamp(index, 0, 5);
}
