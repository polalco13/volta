// The phones of the street and the words around a snatch: who carries what, what it is worth, the rank at the end of a run and the next day's headline.
// value: euros, what the phone cost new. w: how often it is that one.
import { NAME } from '../city.js';
export const ROLES = {
  tourist: { name: 'Tourist', phones: [['iPhone 16 Pro Max', 1199, 3], ['iPhone 15 Pro', 760, 3], ['Galaxy S24 Ultra', 950, 2], ['Selfie stick, phone attached', 820, 1.5], ['Galaxy Z Fold', 1799, .6]] },
  office: { name: 'Office worker', phones: [['Work phone, Teams open', 300, 4], ['iPhone 16 Pro', 999, 2], ['Second work phone', 320, 1.2], ['Galaxy Z Fold', 1799, .7]] },
  student: { name: 'Student', phones: [['Redmi Note 13', 180, 4], ['iPhone 11, cracked', 120, 3], ['Pixel 8a', 330, 2], ['iPhone 15', 640, 1]] },
  local: { name: 'Neighbour', phones: [['Redmi Note 13', 180, 4], ['Galaxy A55', 240, 3], ['iPhone 13', 390, 3], ['Nokia 3310', 3, .5]] },
  influencer: { name: 'Influencer, live', phones: [['iPhone 16 Pro on a ring light', 1400, 1]] },
};
/** Nobody's grandparents, nobody's children, and nobody pushing a pram. The guard has no phone out anyway. */
export const SPARED = new Set(['teen', 'skater', 'old_man', 'old_woman', 'mum', 'dad', 'guardia']);
/** Which part somebody of the cast plays: by what they came to the street for. */
export function roleOf(p) { const T = p.C?.tags || []; return T.includes('tour') || T.includes('sea') ? 'tourist' : T.includes('work') ? 'office' : T.includes('student') ? 'student' : 'local'; }
/** One phone for this part; r is 0 to 1. */
export function phoneOf(role, r) { const L = ROLES[role].phones; let q = r * L.reduce((a, l) => a + l[2], 0); for (const [name, value, w] of L) if ((q -= w) <= 0) return { name, value }; return { name: L[0][0], value: L[0][1] }; }
/** How many snatches in a row give what multiple: 2 give two times, 5 three, 8 four, 12 five. */
export const multOf = n => n >= 12 ? 5 : n >= 8 ? 4 : n >= 5 ? 3 : n >= 2 ? 2 : 1;
/** The rank at the end of a run, by the euros sold. */
export function rankOf(cash, busted) { if (busted && !cash) return 'Caught red-handed'; return cash <= 0 ? 'Honest citizen' : cash < 600 ? 'Pickpocket in training' : cash < 1800 ? 'Sticky fingers' : cash < 3600 ? 'Terror of the Rambla' : cash < 7000 ? 'The Bicing ghost' : 'Most wanted in Barcelona'; }
/** Tomorrow's front page. n: phones taken in the run. */
export function headline({ busted, phones, cash, r }) {
  const L = busted ? [`Cyclist stopped with ${phones} phone${phones === 1 ? '' : 's'} in her basket`, '“She was still paying for the hire bike,” says the Guardia Urbana', 'Phone thief caught: “I only stopped for a second”']
    : !phones ? [`Quiet day in ${NAME}: everybody still has their phone`, 'Hire-bike rider seen looking at the city. Police puzzled']
    : cash > 3000 ? [`${phones} phones gone in three and a half minutes. Police ask people to look up`, 'Wave of snatches from a hire bike: “I only looked down for a second”']
    : [`${phones} phone${phones === 1 ? '' : 's'} snatched from a hire bike`, '“It went by on a bike, and then my phone was gone”'];
  return L[Math.min(L.length - 1, Math.floor(r * L.length))];
}
