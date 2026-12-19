// The sortie board: nine rows, each with its icon, its job, its two stage names and the grade it
// has earned so far. The board screen and the debrief's proof rail read this; the row's status is
// the campaign's own progress, not a flag set by hand.

import { SORTIES } from './missionGoals.js';

const ICONS = {
  circuit: '◎',
  gorge: '≡',
  fleet: '⛵',
  swell: '≈',
  fog: '☁',
  crate: '▣',
  cliff: '▲',
  arch: '∩',
  wall: '▮',
};

export function buildBoard(progress) {
  return SORTIES.map((sortie) => {
    const done = progress.grades[sortie.id] ?? null;
    const started = progress.started.includes(sortie.id);
    const stagesDone = progress.stagesDone[sortie.id] ?? 0;
    return {
      id: sortie.id,
      code: sortie.code,
      job: sortie.job,
      icon: ICONS[sortie.icon] ?? '◎',
      front: sortie.front,
      stages: sortie.stages.map((stage, index) => ({ name: stage.name, done: stagesDone > index })),
      grade: done,
      status: done ? 'FLOWN' : started ? 'IN FLIGHT' : sortie.id <= progress.unlocked ? 'OPEN' : 'LOCKED',
      unlocked: sortie.id <= progress.unlocked,
    };
  });
}

export function boardCounts(board) {
  const flown = board.filter((row) => row.grade).length;
  const open = board.filter((row) => row.status === 'OPEN' || row.status === 'IN FLIGHT').length;
  return { flown, open, total: board.length };
}

export function nextSortie(board) {
  return board.find((row) => !row.grade && row.unlocked) ?? board[board.length - 1];
}

export function boardGrades(board) {
  return board.map((row) => ({ code: row.code, grade: row.grade }));
}
