// Treasure: a porró of red wine on a tray, with bread rubbed with tomato. No glasses: that is the point.
export const meta = {
  id: 'porro_tray', name: 'Porró',
  about: 'One drinks from it without touching it: the wine arrives in an arc from the long spout. The wine museum of Vilafranca owns a great many.',
  kind: 'treasure',
};
export function build(k, detail) {
  const { lathe, put, rod, cyl, torus, box, hash, shade } = k, far = detail > 0, S = far ? 12 : 30, P = { timber: [], glass: [], matte: [], cloth: [] };
  P.timber.push(cyl(.17, .165, .014, 0x9b6a3c, S, 0, .007, 0), torus(.168, .007, 0x7f532c, 0, .016, 0, Math.PI / 2)); const at = { at: [-.045, .014, 0] };
  const wine = (x, y, z, c) => c.setHex(y < .082 ? 0x4d0a19 : y < .09 ? 0x8a2436 : 0xb9cbc4); P.glass.push(put(shade(lathe([[0, 0], [.056, 0], [.0615, .008], [.061, .025], [.053, .065], [.0455, .081], [.0445, .083], [.0405, .0905], [.0395, .092], [.032, .105], [.0165, .135], [.0145, .17], [.018, .2], [.0195, .215]], 0xffffff, S), wine), at), put(rod([.03, .05, 0], [.08, .091, 0], .0145, 0x4d0a19, .0105, far ? 6 : 14), at), put(rod([.08, .091, 0], [.17, .165, 0], .0105, 0xb9cbc4, .0035, far ? 6 : 14), at));
  for (let i = 0; i < 3; i++) { const b = { at: [.055 + (i % 2) * .035, .021 + (i === 2 ? .02 : 0), .075 - i * .05], rot: [i === 2 ? .2 : 0, .4 + i * 1.1, 0] }; P.matte.push(put(shade(put(cyl(.042, .042, .016, 0xcf9a55, far ? 10 : 22), { scale: [1.35, 1, .85] }), (x, y, z, c) => { if (y > .004) c.setHex(hash(Math.round(x * 260), Math.round(z * 260)) > .42 ? 0xd4552f : 0xefd6a4); }), b)); }
  P.cloth.push(put(box(.1, .006, .075, 0xf1ece0), { at: [.07, .017, -.09], rot: [0, .4, 0] }), put(box(.1, .002, .006, 0xa81d22), { at: [.07, .021, -.105], rot: [0, .4, 0] })); return { parts: P };
}
