// Treasure: an open box of catànies: almonds under a cream of nuts and a dust of cocoa.
export const meta = {
  id: 'catanies_box', name: 'Catànies',
  about: 'Marcona almonds, caramelised, wrapped in a paste of almond, hazelnut and milk, and rolled in cocoa. The Cudié family has made them in Vilafranca since 1946.',
  kind: 'treasure',
};
export function build(k, detail) {
  const { box, put, ball, hash, tube, shade } = k, far = detail > 0, W = .3, D = .22, H = .05, red = 0x7c1f2b, P = { matte: [], cloth: [], gold: [] };
  P.matte.push(box(W, .006, D, red, 0, .003, 0), box(W, H, .006, red, 0, H / 2, D / 2), box(W, H, .006, red, 0, H / 2, -D / 2), box(.006, H, D, red, W / 2, H / 2, 0), box(.006, H, D, red, -W / 2, H / 2, 0));
  P.matte.push(put(box(W + .006, .006, D + .006, red), { at: [0, H + .098, D / 2 + .05], rot: [-1.12, 0, 0] })); P.gold.push(put(box(W * .72, .001, D * .5, 0xd8b25c), { at: [0, H + .1, D / 2 + .0445], rot: [-1.12, 0, 0] }), put(box(W * .9, .001, .003, 0xd8b25c), { at: [0, H + .03, D / 2 + .012], rot: [-1.12, 0, 0] }));
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { const x = (i - 3) * .041, z = (j - 2) * .041, gone = i === 5 && j === 1; P.matte.push(put(k.lathe([[0, 0], [.012, 0], [.018, .014], [.0175, .0145], [.011, .002]], 0xf3ead8, far ? 6 : 14), { at: [x, .008, z] })); if (!gone) P.cloth.push(shade(put(ball(.0165, 0x5a3420), { at: [x, .026, z], rot: [hash(i, j), i, j], scale: [1, .86, 1.14] }), (a, b, c, col) => col.multiplyScalar(.75 + .6 * hash(Math.round(a * 700), Math.round((b + c) * 700))))); }
  P.cloth.push(tube([[-W / 2 - .004, .02, .02], [-W / 2 - .05, .012, .05], [-W / 2 - .075, .004, .02], [-W / 2 - .09, .003, .07]], .004, 0xe8d9ae, far ? 5 : 18, 5)); return { parts: P };
}
