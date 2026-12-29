// Treasure: the sauce of a xató in its mortar, and next to it the biscuit that Vilafranca puts in and others do not.
export const meta = {
  id: 'xato_morter', name: 'Sauce for a xató',
  about: 'Endive, salt cod, tuna, anchovies, olives, and a sauce of nuts and dried peppers over which five towns disagree. In Vilafranca the secret is said to be three Maria biscuits.',
  kind: 'treasure',
};
export function build(k, detail) {
  const { lathe, put, rod, ball, cyl, hash, shade } = k, far = detail > 0, S = far ? 14 : 34, P = { timber: [], matte: [], paint: [] };
  P.timber.push(cyl(.19, .186, .014, 0x8d6138, S, 0, -.007, 0));
  P.paint.push(shade(lathe([[0, 0], [.075, 0], [.082, .006], [.08, .014], [.105, .06], [.122, .1], [.128, .112], [.12, .117], [.108, .105], [.09, .062], [0, .045]], 0xe3c24a, S), (x, y, z, c) => { if (hash(Math.round(Math.atan2(x, z) * 9), Math.round(y * 60)) > .8) c.setHex(0x4d7a3a); })); for (const a of [0, 1.571, 3.142, 4.712]) P.paint.push(put(ball(.02, 0xd9b640), { at: [Math.cos(a) * .124, .098, Math.sin(a) * .124], scale: [1, .6, 1] }));
  P.paint.push(shade(put(ball(.1, 0xb5532a), { at: [0, .078, 0], scale: [1, .13, 1] }), (x, y, z, c) => c.multiplyScalar(.8 + .5 * hash(Math.round(x * 220), Math.round(z * 220))))); P.timber.push(rod([.02, .088, .01], [.115, .235, .05], .021, 0xb0824c, .0125, far ? 7 : 16), put(ball(.017, 0xb0824c), { at: [.117, .238, .051] }));
  const biscuit = (at, rot) => { const g = [put(cyl(.032, .032, .006, 0xd9a55a, far ? 12 : 30), { at, rot })]; if (!far) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; g.push(put(ball(.0032, 0xcf974a), { at: [at[0] + Math.cos(a) * .032, at[1], at[2] + Math.sin(a) * .032] })); } return g; };
  P.matte.push(...biscuit([-.13, .005, .1], [0, 0, 0]), ...biscuit([-.125, .012, .096], [0, .4, 0]), ...biscuit([-.135, .019, .104], [0, .8, 0])); for (let i = 0; i < 9; i++) P.matte.push(put(ball(.009, i % 3 ? 0xa8703c : 0xd9b98a), { at: [.09 + hash(i, 1) * .07, .006, -.11 - hash(i, 2) * .05], rot: [0, i, 0], scale: [.75, .6, 1.25] }));
  for (const s of [0, 1]) P.paint.push(put(ball(.024, 0x5c1016), { at: [-.12 + s * .055, .02, -.115 - s * .02], rot: [0, s * 2, .3], scale: [1, .8, 1.05] })), P.timber.push(rod([-.12 + s * .055, .036, -.115 - s * .02], [-.112 + s * .055, .055, -.12 - s * .02], .0028, 0x6a7a3a, .002, 5)); for (const L of Object.values(P)) for (const g of L) put(g, { at: [0, .014, 0] }); return { parts: P };
}
