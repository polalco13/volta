// The dragon of the Festa Major: written about since 1600, of the national interest since 2024. 3.95 m long, 1.35 m high, 1.10 m wide, 107 kg, with six places for fire: three in the mouth, one on each wing, one on the tail (ca.wikipedia.org, Drac de Vilafranca).
// Its measures are real. Black, with orange in the mouth, the ears and the crest, after photographs on Wikimedia Commons (docs/CITIES.md); its face is made here, not copied: an ESTIMATE.
import { folds } from './_festa.js';
export const meta = {
  id: 'drac_vilafranca', name: 'Drac de Vilafranca', kind: 'monument',
  about: 'The dragon has opened the way for the Festa Major since 1600 at the latest. It weighs 107 kilos and spits fire from six places.',
};
export function build(k, detail) {
  const { body, ball, put, cyl, rod, shade, hash, tube, plate, both, paint, skin, THREE } = k, far = detail > 0, S = far ? 10 : 26, matte = [], cloth = [], metal = [], G = 0x26272a, D = 0x0d0d0f, Y = 0xd98f2b, R = 0xb93a1c, c = new THREE.Color(), c2 = new THREE.Color();
  // scales: a darker back, an orange belly, rows of plates painted on
  const scaly = g => shade(g, (x, y, z, o) => { const a = Math.sin(z * 34 + Math.round(y * 14) * 1.57) * .5 + .5; o.lerp(c.set(D), a * .55); o.multiplyScalar(.82 + .36 * hash(Math.round(z * 30), Math.round(y * 30) + Math.round(x * 30))); });
  const belly = (g, f) => shade(g, (x, y, z, o) => { const t = f(x, y, z); if (t > 0) o.lerp(c2.set(Y), Math.min(1, t)); });
  // the barrel of the body, which two men wear, and the skirt that hides them
  matte.push(scaly(body([{ at: [0, .84, .98], r: [.24, .2] }, { at: [0, .9, .72], r: [.42, .33] }, { at: [0, .93, .3], r: [.54, .4] }, { at: [0, .93, -.2], r: [.55, .41] }, { at: [0, .93, -.6], r: [.45, .36] }, { at: [0, .95, -.86], r: [.3, .28] }], G, S)));
  cloth.push(folds(k, { y0: .06, y1: .86, r: [[.5, .92], [.53, .96], [.55, 1]], n: 18, deep: .05, hex: (u, v) => v > .86 ? 0xc9a23a : Math.floor(u * 18) % 2 ? 0x1a1a1d : 0x232327 }, far));
  // the neck rises, the head looks ahead
  matte.push(belly(scaly(body([{ at: [0, .98, -.72], r: [.27, .26] }, { at: [0, 1.06, -.98], r: [.21, .21] }, { at: [0, 1.13, -1.2], r: [.175, .18] }, { at: [0, 1.15, -1.38], r: [.18, .17] }], G, S)), (x, y, z) => (1.02 - (z + .72) * .28 - y) * 9 - .3));
  // skull, snout above, jaw below, wide open
  matte.push(scaly(body([{ at: [0, 1.17, -1.3], r: [.19, .16] }, { at: [0, 1.21, -1.46], r: [.205, .145] }, { at: [0, 1.2, -1.62], r: [.165, .1] }, { at: [0, 1.2, -1.8], r: [.13, .075] }, { at: [0, 1.215, -1.95], r: [.115, .07] }, { at: [0, 1.2, -2.0], r: [.07, .045] }], G, S)), scaly(body([{ at: [0, 1.07, -1.36], r: [.17, .09] }, { at: [0, 1.01, -1.54], r: [.145, .055] }, { at: [0, .94, -1.74], r: [.115, .04] }, { at: [0, .9, -1.88], r: [.08, .03] }], G, S)));
  matte.push(body([{ at: [0, 1.12, -1.4], r: [.14, .07] }, { at: [0, 1.09, -1.56], r: [.12, .05] }, { at: [0, 1.08, -1.68], r: [.08, .03] }], 0xc06a1c, far ? 8 : 16), body([{ at: [0, 1.05, -1.45], r: [.05, .016] }, { at: [0, 1.03, -1.65], r: [.055, .014] }, { at: [0, 1.04, -1.82], r: [.045, .012] }, { at: [0, 1.0, -1.98], r: [.02, .008] }], R, 10));
  for (const q of [-1, 1]) {
    for (let i = 0; i < (far ? 4 : 9); i++) { const t = i / (far ? 3 : 8), z = -1.58 - t * .38; matte.push(put(cyl(0, .017 - t * .003, .075, 0xf3ecd8, 6), { at: [q * (.128 - t * .045), 1.12, z], rot: [Math.PI, 0, 0] })); if (i < 7) matte.push(cyl(0, .015, .062, 0xf3ecd8, 6, q * (.118 - t * .04), 1.03 - t * .1, -1.56 - t * .3)); }
    matte.push(put(ball(.05, 0xf2d64a), { at: [q * .15, 1.265, -1.5], scale: [.7, 1, 1.1] }), ball(.022, 0x14100c, q * .183, 1.268, -1.515), put(body([{ at: [0, 0, .1], r: .03 }, { at: [0, .03, 0], r: .05 }, { at: [0, 0, -.1], r: .02 }], D, 8), { at: [q * .14, 1.31, -1.5] }), ball(.03, D, q * .06, 1.27, -1.93), ball(.013, 0x120b08, q * .068, 1.285, -1.955));
    matte.push(tube([[q * .1, 1.31, -1.38], [q * .17, 1.42, -1.28], [q * .16, 1.52, -1.12], [q * .11, 1.56, -1.02]].map(p => [p[0], p[1] - .0, p[2]]), .034, 0xd9c79a, 14, 8), put(body([{ at: [0, 0, 0], r: [.03, .05] }, { at: [q * .1, .03, .05], r: [.016, .075] }, { at: [q * .2, .06, .13], r: [.006, .02] }], R, 8), { at: [q * .17, 1.2, -1.36] }));
    // half-folded wings on their ribs, a rocket holder at each tip
    const root = [q * .42, 1.12, -.35], tip = [[q * .72, 1.72, .1], [q * .95, 1.55, .42], [q * .92, 1.3, .66], [q * .74, 1.08, .78]], el = [q * .62, 1.5, -.22]; matte.push(tube([root, el, tip[0]], .038, G, 14, 8)); for (const p of tip) matte.push(tube([el, [(el[0] + p[0]) / 2, (el[1] + p[1]) / 2 + .05, (el[2] + p[2]) / 2], p], .018, D, 10, 6));
    const rows = [root, ...tip].length, W = [], E = [tip[0], tip[1], tip[2], tip[3], [q * .5, 1.05, .55]]; for (let j = 0; j <= 6; j++) W.push(E.flatMap((p, i) => { const L = [p]; if (i < E.length - 1) { const n = E[i + 1]; L.push([(p[0] + n[0]) / 2, (p[1] + n[1]) / 2, (p[2] + n[2]) / 2].map((v, a) => v + (el[a] - v) * .16)); } return L; }).map(p => p.map((v, a) => el[a] + (v - el[a]) * j / 6))); cloth.push(both(shade(skin(W, 0x17171a), (x, y, z, o) => o.lerp(c.set(0x7a2413), Math.max(0, Math.min(1, .9 - Math.hypot(x - el[0], y - el[1], z - el[2]) * 1.2)))), .004));
    metal.push(rod(tip[0], [tip[0][0], tip[0][1] + .2, tip[0][2] - .02], .012, 0x4a4d50), cyl(.03, .03, .05, 0x5a5d60, 10, tip[0][0], tip[0][1] + .2, tip[0][2] - .02));
  }
  // the crest from the brow to the tail, and the tail
  matte.push(scaly(body([{ at: [0, .86, .82], r: [.3, .24] }, { at: [0, .84, 1.12], r: [.19, .165] }, { at: [0, .88, 1.4], r: [.125, .11] }, { at: [0, 1.0, 1.62], r: [.085, .08] }, { at: [0, 1.17, 1.78], r: [.055, .05] }], G, S)), put(plate([[0, -.14], [.13, .02], [0, .17], [-.13, .02]], .03, R), { at: [0, 1.27, 1.86], rot: [.5, 0, 0] })); metal.push(rod([0, 1.38, 1.9], [0, 1.52, 1.94], .012, 0x4a4d50), cyl(.03, .03, .05, 0x5a5d60, 10, 0, 1.52, 1.94)); metal.push(...[-1, 0, 1].map(i => cyl(.016, .016, .05, 0x5a5d60, 8, i * .05, 1.13, -1.9)));
  const line = [[1.36, -1.4], [1.33, -1.22], [1.3, -1.0], [1.27, -.75], [1.32, -.45], [1.35, -.15], [1.34, .15], [1.31, .45], [1.23, .72], [1.1, .95], [1.0, 1.18], [1.0, 1.4], [1.09, 1.58]]; line.forEach(([y, z], i) => { const h = .17 - Math.abs(i - 5) * .011; matte.push(put(plate([[-.075, -.03], [.075, -.03], [.05, h * .6], [0, h], [-.02, h * .5]], .028, i % 2 ? R : Y), { at: [0, y, z], rot: [0, Math.PI / 2, 0] })); });
  return { parts: { matte, cloth, metal } };
}
