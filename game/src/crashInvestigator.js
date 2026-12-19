// The incident log: when a stage ends badly the investigator writes down what the aircraft was
// doing at the moment it stopped being an aircraft. The debrief's "INCIDENT" line is this module,
// and the campaign's failure counts come from it.

export function createInvestigator() {
  return { incidents: [], last: null };
}

export function investigate(investigator, kind, state, clock) {
  const causes = {
    water: 'WATER CONTACT TOO HARD',
    rock: 'STRUCK KARST',
    wall: 'LOST IN THE WALL',
    fuel: 'FUEL EXHAUSTED',
    hull: 'HULL FLOODED',
    engine: 'BOTH ENGINES LOST',
    airframe: 'AIRFRAME FAILED',
  };
  const record = {
    kind,
    cause: causes[kind] ?? 'UNKNOWN',
    clock,
    altFt: Math.round(state.altFt ?? 0),
    speedKt: Math.round(state.speedKt ?? 0),
    vs: Math.round(state.vsFpm ?? 0),
    roll: Math.round(state.roll ?? 0),
    airframe: Math.round(state.airframe ?? 0),
    fuel: Math.round(state.fuel ?? 0),
  };
  investigator.incidents.push(record);
  investigator.last = record;
  return record;
}

export function incidentLine(investigator) {
  const last = investigator.last;
  if (!last) return 'NO INCIDENT RECORDED';
  return `${last.cause} AT ${last.clock} · ${last.speedKt} KT · ${last.altFt} FT`;
}
