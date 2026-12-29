// The big-heads of the Festa Major dance before the giants: a body of human size under a head of papier-mâché. That they belong to the procession is known (ca.wikipedia.org); these four, their faces and clothes, are INVENTED.
import { folds, head, curls } from './_festa.js';
export const meta = {
  id: 'nans_vilafranca', name: 'Nans de Vilafranca', kind: 'monument',
  about: 'The big-heads dance before the giants and see the world through their own mouths. It explains a lot about how they dance.',
};
const WHO = [ // hair, coat, legs, what is on the head
  { x: -.95, z: .1, yaw: .28, skin: 0xe0a178, hair: 0x2a1c14, coat: 0x2d6a4a, legs: 0x2b2622, hat: 'barretina', nose: 1.5, smile: .07 }, { x: -.3, z: -.25, yaw: .06, skin: 0xefbd9b, hair: 0xa55a22, coat: 0xb3322c, skirt: 0x2c4a80, hat: 'scarf', nose: .9, smile: .09, lips: 0xc22f38 },
  { x: .42, z: -.2, yaw: -.1, skin: 0xd79a70, hair: 0x8c8880, coat: 0x2f3e66, legs: 0x3a332b, hat: 'top', nose: 1.8, smile: .02, stern: true, beard: 0xa8a49a }, { x: 1.05, z: .18, yaw: -.32, skin: 0xe8b18c, hair: 0x3a2416, coat: 0xd39a2c, skirt: 0x6d2347, hat: 'bun', nose: 1.1, smile: .08, lips: 0xb8303a },
];
function nan(k, far, w, n) {
  const { put, body, cyl, tube, lathe, paint, THREE } = k, ball = (r, hex) => paint(new THREE.SphereGeometry(r, far ? 6 : 12, far ? 4 : 9), hex), P = { matte: [], cloth: [], paint: [] }, S = far ? 8 : 16, skin = w.skin;
  P.cloth.push(body([{ at: [0, .72, 0], r: [.19, .14] }, { at: [0, .95, 0], r: [.2, .145] }, { at: [0, 1.12, 0], r: [.21, .135] }, { at: [0, 1.22, 0], r: [.12, .1] }], w.coat, S)); P.matte.push(body([{ at: [0, .74, 0], r: [.2, .15] }, { at: [0, .82, 0], r: [.2, .148] }], w.skirt ? 0xf1ece0 : 0x9d1b20, S));
  if (w.skirt) P.cloth.push(folds(k, { y0: .2, y1: .78, r: [[.19, .14], [.3, .26], [.37, .34]], n: 9, deep: .09, seg: 54, hex: (u, v) => v > .85 && v < .93 ? 0xf0e6cc : w.skirt }, far), put(k.plate([[-.12, .22], [.12, .22], [.16, -.2], [-.16, -.2]], .012, 0xf3eee2), { at: [0, .54, -.3], rot: [.17, 0, 0] }));
  for (const q of [-1, 1]) { if (!w.skirt) P.cloth.push(body([{ at: [q * .09, .76, 0], r: .1 }, { at: [q * .1, .45, -.01], r: .08 }, { at: [q * .1, .3, 0], r: .07 }], w.legs, S)); P.matte.push(body([{ at: [q * .1, .34, 0], r: .055 }, { at: [q * .1, .1, 0], r: .045 }], 0xf2eee4, S), body([{ at: [q * .1, .05, .06], r: [.045, .045] }, { at: [q * .1, .05, -.05], r: [.05, .042] }, { at: [q * .1, .035, -.16], r: [.035, .025] }], 0x3a2a1c, 10));
    const up = (n + (q > 0)) % 2, E = [q * .34, .98, -.06], H = up ? [q * .42, 1.18, -.22] : [q * .24, .86, -.24]; P.cloth.push(body([{ at: [q * .2, 1.13, 0], r: .07 }, { at: E, r: .06 }, { at: [(E[0] + H[0]) / 2, (E[1] + H[1]) / 2, (E[2] + H[2]) / 2], r: .05 }, { at: H, r: .05 }], w.coat, S)); P.matte.push(put(ball(.052, skin), { at: [H[0], H[1] + (up ? .05 : -.02), H[2] - .02], scale: [.8, 1.1, 1] })); if (n !== 2) P.paint.push(put(ball(.048, 0x6b3a1c), { at: [H[0], H[1] + (up ? .12 : .02), H[2] - .06], scale: [1, .5, 1] })); }
  const s = .74, lift = L => L.map(g => put(g, { at: [0, 1.13, 0], scale: s })); P.matte.push(...lift(head(k, { ...w, wide: 1.02, neck: 1.5, blush: .7, brows: w.hair }, far)));
  P.matte.push(...lift(curls(k, 210, w.hair, (i, N) => { const a = (i * 2.39996) % (Math.PI * 2), y = 1.0 - i / N * .72, r = Math.sqrt(Math.max(.05, 1 - ((y - .5) / .53) ** 2)); return Math.cos(a) < -.4 && y < .85 ? [0, .8, .2, .07] : [Math.sin(a) * r * .53, y, .02 + Math.cos(a) * r * .48, .06 + .02 * k.hash(i, 4)]; }, far)));
  if (w.beard) P.matte.push(...lift(curls(k, 120, w.beard, i => { const a = (k.hash(i, 1) * 2 - 1) * 1.35, v = k.hash(i, 2); return [Math.sin(a) * (.42 - v * .12), .28 - v * .2, -.12 - Math.cos(a) * (.29 - v * .05), .045]; }, far)));
  if (w.hat === 'barretina') P.cloth.push(...lift([lathe([[.5, .8], [.52, .86], [.49, .92]], 0x19191c, S * 2), body([{ at: [0, .88, 0], r: [.48, .46] }, { at: [0, 1.06, .02], r: [.42, .4] }, { at: [.08, 1.2, -.04], r: [.3, .27] }, { at: [.24, 1.22, -.16], r: [.19, .17] }, { at: [.38, 1.08, -.26], r: [.13, .12] }, { at: [.43, .94, -.29], r: .08 }], 0xb81c22, S + 6)]));
  if (w.hat === 'top') P.cloth.push(...lift([cyl(.62, .62, .035, 0x17181b, S * 2, 0, .93, 0), cyl(.4, .42, .42, 0x1d1e22, S * 2, 0, 1.14, 0), cyl(.425, .425, .07, 0x9d1b20, S * 2, 0, .99, 0)]));
  if (w.hat === 'scarf') P.cloth.push(...lift([folds(k, { y0: .12, y1: 1.05, r: [[.12, .12], [.5, .47], [.57, .52], [.5, .46]], n: 6, deep: .04, open: 2.5, hex: (u, v) => Math.floor(u * 30) % 3 && Math.floor(v * 14) % 3 ? 0xf0ead9 : 0xb5333a }, far)]));
  if (w.hat === 'bun') { P.matte.push(...lift([put(ball(.21, w.hair), { at: [0, 1.06, .24] }), ...(far ? [] : [tube([[-.24, 1.05, .3], [0, 1.2, .16], [.24, 1.05, .3]], .025, 0xd9a92e, 12, 6)])])); }
  return P;
}
export function build(k, detail) { const parts = { matte: [], cloth: [], paint: [] }; WHO.forEach((w, n) => { const P = nan(k, detail > 0, w, n); for (const s in P) parts[s].push(...k.put(P[s].flat(), { at: [w.x, 0, w.z], rot: [0, w.yaw, 0] })); }); return { parts }; }
