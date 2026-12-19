// The six decision keys and what they mean in flight. C opens the checklist, G flies a go-around,
// L switches the lights, B confirms bingo, M opens the chart, P pauses. Every use is written to
// the decisions log the debrief prints, so the strip "C G L B M P" is a record, not a legend.

export const DECISIONS = [
  { key: 'C', name: 'CHECKLIST', detail: 'Gear, flaps, lights, go-around armed' },
  { key: 'G', name: 'GO AROUND', detail: 'Climb away, fly the pattern again' },
  { key: 'L', name: 'LIGHTS', detail: 'Landing light and nav lights' },
  { key: 'B', name: 'BINGO', detail: 'Confirm bingo, turn direct home' },
  { key: 'M', name: 'CHART', detail: 'Open the bay chart' },
  { key: 'P', name: 'PAUSE', detail: 'Hold the sim' },
];

export function createDecisionLog() {
  return { entries: [], checklist: { gear: false, flaps: false, lights: false, goAround: true } };
}

export function logDecision(log, key, clock, note) {
  log.entries.push({ key, clock, note });
  return log;
}

export function toggleChecklist(log, item) {
  if (item in log.checklist) log.checklist[item] = !log.checklist[item];
  return log.checklist;
}

export function decisionStrip(log) {
  return log.entries.slice(-6).map((entry) => entry.key);
}

export function checklistReady(log) {
  return log.checklist.gear && log.checklist.flaps && log.checklist.lights;
}
