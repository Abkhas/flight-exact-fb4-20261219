// The nine people the campaign is about. Each sortie's rescue has a name, a role and a line the
// debrief prints when they are aboard; the end sheet's "EVERYONE HOME" roster is this list.

export const CAST = [
  { id: 1, name: 'BAO', role: 'deck hand', line: 'Bao is aboard. He is wet and laughing.' },
  { id: 2, name: 'THAO', role: 'fisher', line: 'Thao brings a bucket of squid and no questions.' },
  { id: 3, name: 'NGOC', role: 'fleet elder', line: 'Ngoc counts his boats twice before he sits down.' },
  { id: 4, name: 'KIEN', role: 'deck hand, broken arm', line: 'Kien holds his arm and asks how long the flight is.' },
  { id: 5, name: 'LAN', role: 'junk skipper', line: 'Lan will not leave the lantern until the last boat is tied.' },
  { id: 6, name: 'HOA', role: 'village nurse', line: 'Hoa is already sorting the medicine crates.' },
  { id: 7, name: 'TUAN', role: 'lamp keeper', line: 'Tuan has not slept in two days. He sleeps on the floor.' },
  { id: 8, name: 'VINH', role: 'engineer', line: 'Vinh listens to the sick engine and says nothing.' },
  { id: 9, name: 'MAI LAN', role: 'the last one out', line: 'Mai Lan is the last one out. Then the door is shut.' },
];

export function castById(id) {
  return CAST.find((person) => person.id === id) ?? CAST[0];
}

export function rescuedCount(rescued) {
  return rescued.length;
}

export function rosterLines(rescued) {
  return rescued.map((id) => castById(id));
}
