// The touchdown recorder, unit S250304: every water contact is written down with its descent,
// speed, bank, heading error and the grade it earned. The debrief screen's recorder strip and the
// end-of-campaign sheet read this log; the last line is the one the cover shows.

export function createRecorder() {
  return { unit: 'S250304', entries: [], next: 1 };
}

export function recordTouchdown(recorder, entry) {
  const row = {
    n: recorder.next,
    sortie: entry.sortie,
    stage: entry.stage,
    grade: entry.grade,
    vs: Math.round(entry.vs),
    speedKt: Math.round(entry.speedKt),
    roll: Math.round(entry.roll),
    headingError: Math.round(entry.headingError),
    lateral: Math.round(entry.lateral),
    clock: entry.clock,
  };
  recorder.entries.push(row);
  recorder.next += 1;
  return row;
}

export function lastTouchdown(recorder) {
  return recorder.entries[recorder.entries.length - 1] ?? null;
}

export function greaserCount(recorder) {
  return recorder.entries.filter((entry) => entry.grade === 'GREASER').length;
}

export function recorderStrip(recorder, count = 4) {
  return recorder.entries.slice(-count);
}
