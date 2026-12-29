// A human tower on Plaça de la Vila, as on 30 August, the day of Sant Fèlix: a "tres de vuit" of the green shirts at the moment when the child on top lifts a hand.
// In the game it stands there every day of the year. The people are invented; sizes are those of people.
import * as M from '../monument.js';
import { casteller, SHOULDER, GREEN } from './_casteller.js';
const R = 4.3, RING = Array.from({ length: 16 }, (_, i) => [+(Math.cos(i / 8 * Math.PI) * R).toFixed(2), +(Math.sin(i / 8 * Math.PI) * R).toFixed(2)]);
export const meta = {
  id: 'castell_vilafranca', name: 'Tres de vuit', city: 'vilafranca',
  about: 'Eight storeys of people, three to a storey. The crowd at the foot, the pinya, is there to hold it up, and to be fallen on.',
  kind: 'landmark', at: [41.34640, 1.69805], solid: [RING],
};
export async function build(k, detail) {
  const { put } = M, near = detail === 0, far = detail === 1, m = M.mason(meta.id, detail), cloth = M.stone('render', { color: 0xffffff, color2: 0xf2efe8, dirt: .12, wash: 0, relief: .1, flood: { color: 0xffe2b8, power: .5, lamps: [[-6, .3, 6, 14], [6, .3, 6, 14], [0, .3, -8, 14]] } }), h2 = (i, j) => k.hash(i + 11, j + 5);
  const skin = [0xc68e6c, 0xd6a483, 0xa8714f, 0xb98262, 0x8a5a3e], hair = [0x2a1d16, 0x4a3323, 0x15110f, 0x6d5136, 0x8b8a86], who = (i, j) => ({ ...GREEN, skin: skin[Math.floor(h2(i, j) * 5)], hair: hair[Math.floor(h2(j, i + 3) * 5)], shirt: [0x2f8f57, 0x2c8a52, 0x34965d][Math.floor(h2(i + 7, j) * 3)] });
  // the trunk: five storeys of three, then the two, the one who crouches and the one who waves
  let y = 0; for (let f = 0; f < 5; f++) { const h = 1.78 - f * .075, r = .52 - f * .02; for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * Math.PI + .3; m.add(cloth, put(casteller(h, { arms: 'clasp', dress: who(f, i), n: near ? 8 : 5, top: f > 0, apart: .12 }), { at: [Math.sin(a) * r, y, Math.cos(a) * r], rot: [0, a + Math.PI, 0] })); } y += h * SHOULDER - .02; }
  for (const s of [-1, 1]) m.add(cloth, put(casteller(1.36, { arms: 'clasp', dress: who(6, s + 2), n: near ? 8 : 5, top: true, apart: .15 }), { at: [s * .3, y, 0], rot: [0, -s * Math.PI / 2, 0] })); y += 1.36 * SHOULDER - .02;
  m.add(cloth, put(casteller(1.16, { arms: 'press', dress: who(7, 1), n: near ? 8 : 5, top: true, apart: .3 }), { at: [0, y - .02, 0], rot: [.16, .3, 0], scale: [1, .72, 1.1] })); y += 1.16 * SHOULDER * .72; m.add(cloth, put(casteller(1.1, { arms: 'wave', dress: who(8, 2), n: near ? 8 : 5, top: true, apart: .13 }), { at: [0, y - .04, -.05], rot: [0, .3, 0] }));
  // the pinya: rings of people with their arms on the backs in front of them, closer together than anybody would like
  const rings = far ? [[1.2, 9], [2.6, 16], [3.9, 22]] : [[1.02, 9], [1.55, 13], [2.1, 18], [2.66, 22], [3.22, 27], [3.8, 32]]; rings.forEach(([r, n], j) => { for (let i = 0; i < n; i++) { const a = (i + (j % 2) / 2) / n * 2 * Math.PI + (h2(i, j) - .5) * .08, d = r + (h2(j, i) - .5) * .14, h = 1.6 + h2(i + 3, j) * .24; m.add(cloth, put(casteller(h, { arms: j < 1 ? 'hold' : 'press', dress: who(i, j + 9), n: near ? 5 : 4, top: j < rings.length - 1, apart: .1 }), { at: [Math.sin(a) * d, 0, Math.cos(a) * d], rot: [.1, a + Math.PI, 0] })); } });
  return m.done();
}
