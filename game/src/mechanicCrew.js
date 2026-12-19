// The ground crew, and the voice the turnaround board speaks in. ChuTu runs the shed; Linh flies
// the boat; the radio operator is named Mai. Each refit gets a line from the shed, and the crew
// comments on the state of the aircraft between sorties, which is most of what makes the
// turnaround feel like a place rather than a menu.

export const CREW = {
  mechanic: { name: 'CHUTU', role: 'CHIEF MECHANIC', colour: '#f2b84c' },
  pilot: { name: 'LINH', role: 'PILOT', colour: '#7fd6e0' },
  radio: { name: 'MAI', role: 'RADIO', colour: '#63d08a' },
};

const SHED_LINES = [
  'Bring her in slow. The hull is still wet from the last one.',
  'I can give you one refit before the light goes.',
  'The right engine is tired. So am I.',
  'You fly it, I fix it. That is the deal.',
  'Two more turns and the storm is on us.',
];

export function shedLine(seed) {
  return SHED_LINES[Math.abs(seed) % SHED_LINES.length];
}

export function refitLine(refit) {
  return refit ? `${CREW.mechanic.name}: “${refit.quote}”` : '';
}

export function crewForSortie(sortieId) {
  const lines = {
    1: 'Linh: “It is only a circuit. Do not make it a story.”',
    2: 'Linh: “The narrows do not forgive a late roll.”',
    3: 'Mai: “Five fleets. Flare them before the wall.”',
    4: 'Linh: “Gentle hands. He has a broken arm.”',
    5: 'Mai: “No visual. Work the chart.”',
    6: 'ChuTu: “Do not stall over the village. They have enough problems.”',
    7: 'Linh: “One window at the lamp. Take it or wave off.”',
    8: 'ChuTu: “Right engine is sick. Fly the arch on the left.”',
    9: 'Mai: “Everyone home. No exceptions.”',
  };
  return lines[sortieId] ?? 'Radio: “You are cleared.”';
}
