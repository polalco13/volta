// A table of a terrace with four stackable chairs of aluminium and pale slats, as they stand under the trees of the squares. No parasol: the trees do that.
export const meta = { id: 'taula_terrassa', name: 'Table under the trees', kind: 'street', about: 'Vermouth at one, coffee at four, vermouth again at eight.' };
const ALU = 0xc2c7c8, SEAT = [0xd8d2c2, 0xcbc4b2];
export function build(k, detail) {
  const { box, rod, lathe, tube, put, copy } = k, far = !!detail, metal = [], matte = [], H = k.hash, Q = Math.PI / 2;
  const chair = far ? { m: [box(.44, .025, .42, SEAT[0], 0, .45, 0), box(.44, .3, .02, SEAT[0], 0, .7, .21, .15)], a: [-1, 1].flatMap(s => [rod([s * .22, 0, -.19], [s * .22, .45, -.17], .014, ALU, .014, 3), rod([s * .22, 0, .22], [s * .22, .85, .25], .014, ALU, .014, 3)]) } : {
    m: [...Array.from({ length: 6 }, (_, i) => box(.42, .013, .056, SEAT[i % 2], 0, .45 - Math.sin(i / 5 * Math.PI) * .008, -.18 + i * .072)), ...Array.from({ length: 4 }, (_, i) => box(.42, .055, .012, SEAT[(i + 1) % 2], 0, .58 + i * .075, .2 + i * .014, .19))],
    a: [-1, 1].flatMap(s => [tube([[s * .23, .004, -.21], [s * .23, .4, -.19], [s * .235, .655, -.15], [s * .235, .665, .05], [s * .23, .655, .2]], .0115, ALU, 8, 5), tube([[s * .23, .004, .26], [s * .23, .46, .19], [s * .21, .87, .26]], .0115, ALU, 6, 5)]).concat(tube([[-.21, .87, .26], [0, .89, .268], [.21, .87, .26]], .0115, ALU, 4, 5), rod([-.23, .435, -.18], [.23, .435, -.18], .009, ALU, .009, 4), rod([-.23, .435, .19], [.23, .435, .19], .009, ALU, .009, 4)) };
  metal.push(lathe([[.33, .7], [.35, .71], [.35, .735], [0, .74]], ALU, far ? 8 : 24), rod([0, .03, 0], [0, .71, 0], .026, ALU, .026, far ? 3 : 10), ...(far ? [box(.42, .02, .42, ALU, 0, .015, 0)] : [0, 1, 2, 3].map(i => rod([0, .1, 0], [Math.sin(i * Q + .78) * .27, .014, Math.cos(i * Q + .78) * .27], .017, ALU, .013, 6))));
  for (let i = 0; i < 4; i++) { const a = i * Q + (H(i, 3) - .5) * .5, r = .6 + H(i, 5) * .14, to = { at: [Math.sin(a) * r, 0, Math.cos(a) * r], rot: [0, a + (H(i, 7) - .5) * .5, 0] }; matte.push(...put(copy(chair.m), to)); metal.push(...put(copy(chair.a), to)); }
  if (!far) { matte.push(lathe([[.03, 0], [.034, .05], [0, .05]], 0x7a2a1a, 10, .12, .741, .05), lathe([[.05, 0], [.065, .02], [0, .012]], 0xe9e5da, 12, -.1, .741, .1), box(.09, .07, .06, 0xf0ede4, -.02, .776, -.12)); }
  return { parts: { metal, matte } };
}
