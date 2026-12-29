// Baskets and birds for the errands of Vilafranca. Metres, y up; a bird looks along -z.
/** A round basket of woven cane, r wide and h high, with a rim. */
export function basket(k, r, h, far, hex = 0xb98a50) {
  const { hash, tube, torus, cyl } = k, L = [cyl(r * .8, r * .78, .012, 0x8a6236, far ? 12 : 28, 0, .008, 0)], rows = far ? 4 : 11, posts = far ? 10 : 26;
  for (let j = 0; j < rows; j++) { const y = .014 + j / (rows - 1) * (h - .02), R = r * (.8 + .2 * y / h), P = []; for (let i = 0; i <= posts * 2; i++) { const a = i / (posts * 2) * Math.PI * 2; P.push([Math.cos(a) * (R + ((i + j) % 2 ? .005 : -.005)), y, Math.sin(a) * (R + ((i + j) % 2 ? .005 : -.005))]); } L.push(tube(P, h / rows * .62, new k.THREE.Color(hex).multiplyScalar(.78 + .34 * hash(j, 5)).getHex(), posts * (far ? 2 : 4), far ? 4 : 6)); }
  L.push(torus(r + .002, .0085, 0x8f6535, 0, h, 0, Math.PI / 2)); return L;
}
/** Straw, or whatever lies loose in a basket: n blades within r at height y. */
export const straw = (k, n, r, y, hex) => Array.from({ length: n }, (_, i) => { const a = i * 2.4, d = Math.sqrt(k.hash(i, 1)) * r; return k.box(.05 + k.hash(i, 2) * .05, .0022, .0026, new k.THREE.Color(hex).multiplyScalar(.75 + k.hash(i, 3) * .4).getHex(), Math.cos(a) * d, y + k.hash(i, 4) * .012, Math.sin(a) * d, (k.hash(i, 5) - .5) * .5, i * 1.9, (k.hash(i, 6) - .5) * .5); });
/** A sitting bird. o: hex(u, v) of the feathers, s its size, comb and wattles (a cock), tail: how many sickle feathers, fan: a flat tail. */
export function bird(k, o, far) {
  const { skin, shade, hash, put, tube, ball, rod, THREE } = k, n = far ? 10 : 26, rows = [], S = o.s || 1, body = [], bare = [], horn = [], up = o.neck ?? .15;
  // a hull of rings from the tail to the head: [z, y, half width, half height]
  const H = [[.15, .115, .012, .014], [.13, .11, .04, .04], [.08, .095, .07, .066], [0, .085, .082, .075], [-.07, .095, .07, .07], [-.105, .125, .046, .055], [-.115, .125 + up * .4, .03, .036], [-.12, .125 + up * .75, .024, .027], [-.13, .125 + up, .025, .026], [-.15, .13 + up, .018, .018], [-.163, .128 + up, .006, .006]];
  H.forEach(([z, y, w, h], j) => { const q = H[Math.min(H.length - 1, j + 1)], p = H[Math.max(0, j - 1)], t = Math.atan2(q[1] - p[1], p[0] - q[0]); rows.push(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a) * w, s = Math.sin(a) * h; return [c, y + s * Math.cos(t), z + s * Math.sin(t)]; })); });
  body.push(shade(skin(rows, 0xffffff, { closeU: true }), (x, y, z, c) => c.setHex(o.hex(x, y, z)).multiplyScalar(.82 + .36 * hash(Math.round((z + y) * 130), Math.round(x * 110)))));
  for (const s of [-1, 1]) for (let i = 0; i < (far ? 3 : 9); i++) { const t = i / 8; body.push(put(ball(.03, o.wing ?? o.hex(s * .08, .1, .02)), { at: [s * (.075 - t * .012), .1 - t * .012 + (i % 3) * .009, -.045 + t * .15], rot: [.25, s * .12, 0], scale: [.3, .62, 1.35] })); }
  for (let i = 0; i < (o.tail || 0); i++) { const a = (i / Math.max(1, o.tail - 1) - .5) * .9, l = .75 + .5 * hash(i, 8); body.push(put(tube([[0, .1, .12], [Math.sin(a) * .03, .1 + .13 * l, .17], [Math.sin(a) * .07, .1 + .19 * l, .23], [Math.sin(a) * .1, .1 + .15 * l, .29], [Math.sin(a) * .11, .1 + .07 * l, .315]], .0075, i % 3 ? 0x0f1c1a : 0x123a34, far ? 5 : 12, far ? 3 : 5), { scale: [1.6, 1, 1] })); }
  if (o.fan) for (let i = -3; i <= 3; i++) body.push(put(k.box(.022, .004, .1, 0xe9e8e4), { at: [i * .012, .115, .19], rot: [.12, i * .13, 0] }));
  const y = .125 + up; horn.push(rod([0, y + .002, -.15], [0, y - .008, -.186], .009, o.beak ?? 0x4a4238, .001, 7)); for (const s of [-1, 1]) horn.push(ball(.0052, 0x120d0a, s * .021, y + .008, -.138)), bare.push(put(ball(.0085, o.eye ?? 0xc4552c), { at: [s * .0185, y + .008, -.137], scale: [.5, 1, 1] }));
  if (o.comb) { for (let i = 0; i < 6; i++) bare.push(put(ball(.013, 0xc21d22), { at: [0, y + .03 + Math.sin(i / 5 * Math.PI) * .014, -.158 + i * .0125], rot: [-.5 + i * .2, 0, 0], scale: [.38, 1.5, .75] })); for (const s of [-1, 1]) bare.push(put(ball(.012, 0xb81a20), { at: [s * .009, y - .031, -.153], scale: [.45, 1.7, .8] }), put(ball(.009, 0xf1ead9), { at: [s * .024, y - .006, -.122], scale: [.3, 1.2, .9] })); }
  const all = { body, bare, horn }; for (const L of Object.values(all)) for (const g of L) put(g, { scale: S }); return all;
}
