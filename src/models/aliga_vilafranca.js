// The eagle of the Festa Major: first written about in 1601; ochre, folded wings, the arms of the town on its chest and a dove in its beak (ca.wikipedia.org, Àliga de Vilafranca). The one that dances is fibreglass, by Dolors Sans, 2002, 106 kg.
// Its height, its plumage and the drawing of the arms are ESTIMATED.
import { crown } from './_festa.js';
export const meta = {
  id: 'aliga_vilafranca', name: 'Àliga de Vilafranca', kind: 'monument',
  about: 'The eagle has danced before the authorities since 1601. It carries a dove in its beak and has never been seen to swallow.',
};
export function build(k, detail) {
  const { body, ball, put, cyl, shade, hash, plate, box, rod, THREE } = k, far = detail > 0, S = far ? 10 : 24, matte = [], O = 0xb9822e, L = 0xd9a84a, B = 0x7d521b, c = new THREE.Color();
  const warm = g => shade(g, (x, y, z, o) => { o.lerp(c.set(B), Math.max(0, .75 - y * .5)); o.multiplyScalar(.86 + .28 * hash(Math.round(x * 24), Math.round(y * 24) + Math.round(z * 24) * 7)); });
  matte.push(warm(body([{ at: [0, .1, .12], r: [.36, .34] }, { at: [0, .45, .06], r: [.47, .42] }, { at: [0, .85, 0], r: [.5, .43] }, { at: [0, 1.2, -.05], r: [.41, .36] }, { at: [0, 1.48, -.1], r: [.25, .24] }, { at: [0, 1.68, -.15], r: [.185, .19] }], O, S)));
  // feathers in rows over chest and back
  const feather = (w, h, hex) => plate([[-w / 2, 0], [w / 2, 0], [w * .46, -h * .6], [0, -h], [-w * .46, -h * .6]], .012, hex); if (!far) for (let r = 0; r < 11; r++) { const y = .32 + r * .125, t = (y - .1) / 1.6, X = t < .5 ? .38 + t * .28 : .52 - (t - .5) * .62, Z = X * .9 + .03, n = Math.round(X * 34); for (let i = 0; i < n; i++) { const a = (i + (r % 2) / 2) / n * Math.PI * 2, h = new THREE.Color(hash(r, i) > .5 ? O : L).multiplyScalar(.75 + .4 * hash(i, r + 5)); matte.push(put(feather(.105, .19, h), { at: [Math.sin(a) * X, y + .06, .1 - t * .22 + Math.cos(a) * Z * (Math.cos(a) > 0 ? 1.04 : 1)], rot: [.16, a, 0] })); } }
  // folded wings: three layers of long quills
  for (const q of [-1, 1]) { matte.push(warm(body([{ at: [q * .4, 1.34, -.02], r: [.07, .16] }, { at: [q * .53, 1.05, .06], r: [.07, .27] }, { at: [q * .53, .65, .2], r: [.055, .23] }, { at: [q * .43, .25, .42], r: [.03, .11] }], O, far ? 8 : 16))); for (let l = 0; l < 3; l++) for (let i = 0; i < (far ? 3 : 8); i++) { const t = i / (far ? 2 : 7), h = new THREE.Color(l ? L : B).lerp(new THREE.Color(O), hash(i, l)); matte.push(put(feather(.1, .62 - l * .15, h), { at: [q * (.58 - t * .02 + l * .012), 1.0 + l * .17 - t * .12, -.17 + t * .5], rot: [-.32 - t * .3, q * Math.PI / 2, 0] })); } }
  // the tail behind, spread
  for (let i = -3; i <= 3; i++) matte.push(put(feather(.15, .75, i % 2 ? L : O), { at: [i * .085, .55, .4], rot: [-.55, 0, -i * .09] }));
  // head: flat brow, hooked beak, a crown
  matte.push(warm(put(ball(.215, L), { at: [0, 1.82, -.2], scale: [.9, .95, 1.1] })), body([{ at: [0, 1.82, -.36], r: [.085, .09] }, { at: [0, 1.82, -.47], r: [.06, .07] }, { at: [0, 1.785, -.56], r: [.038, .045] }, { at: [0, 1.72, -.59], r: .012 }], 0xe9b93c, 12), body([{ at: [0, 1.755, -.36], r: [.06, .03] }, { at: [0, 1.74, -.5], r: [.035, .018] }], 0xc9962c, 10));
  for (const q of [-1, 1]) matte.push(put(ball(.04, 0xf6d45a), { at: [q * .145, 1.87, -.335], scale: [.6, 1, 1] }), ball(.019, 0x120d08, q * .165, 1.87, -.35), put(box(.03, .03, .19, B), { at: [q * .14, 1.925, -.33], rot: [.18, q * .25, 0] }));
  const K = crown(k, .15, 1.985, -.17, far);
  // the dove
  const W = 0xf4f1ea; matte.push(body([{ at: [-.17, 1.7, -.62], r: .012 }, { at: [-.09, 1.715, -.63], r: .042 }, { at: [0, 1.715, -.63], r: .052 }, { at: [.08, 1.74, -.635], r: .034 }, { at: [.115, 1.77, -.64], r: .03 }, { at: [.14, 1.768, -.645], r: .01 }], W, 12), put(ball(.05, W), { at: [-.02, 1.75, -.63], scale: [1.5, .3, 1.5], rot: [0, 0, .3] }), rod([.13, 1.76, -.645], [.165, 1.74, -.65], .004, 0x4e6a35), ball(.018, 0x4e7a3a, .17, 1.735, -.65));
  // arms on the chest: four red pales on gold and a cross, as a painted shield
  const shield = (s, d, hex) => plate([[-.17, .2], [.17, .2], [.17, -.04], [.1, -.17], [0, -.24], [-.1, -.17], [-.17, -.04]].map(([x, y]) => [x * s, y * s]), d, hex); const at = { at: [0, 1.0, -.5], rot: [.16, 0, 0] }, paint = [put(shield(1.1, .03, 0x5a3a14), at), put(shield(1, .045, 0xe8bd3c), at), ...[-1.5, -.5, .5, 1.5].map(i => put(box(.036, .34 - Math.abs(i) * .05, .052, 0xb3202a, i * .074, .02 + Math.abs(i) * .015, 0), at)), ...K.paint];
  matte.push(...[-1, 1].flatMap(q => [body([{ at: [q * .17, .2, -.1], r: .09 }, { at: [q * .18, .06, -.2], r: .05 }], 0xd9a03a, 10), ...[-1, 0, 1].map(i => body([{ at: [q * .18 + i * .03, .05, -.2], r: .034 }, { at: [q * .18 + i * .075, .035, -.34], r: .026 }, { at: [q * .18 + i * .09, .01, -.4], r: .008 }], 0xd9a03a, 8))]));
  return { parts: { matte, paint, gold: K.gold, stone: [cyl(.62, .66, .06, 0x8f8a80, far ? 14 : 36, 0, .03, 0)] } };
}
