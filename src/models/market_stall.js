// A stall of the Saturday market of Vilafranca: trestle tables under an awning, with what the season gives. The other two stalls of the row are made from it.
// The market is nearly a thousand years old and has more than 200 stalls (Ajuntament de Vilafranca, "El Mercat dels dissabtes"). The stalls themselves are INVENTED, of the kind that stands on every market here.
export const meta = {
  id: 'market_stall', name: 'Market stall', kind: 'street',
  about: 'Every Saturday since the twelfth century at the latest. Peaches from Ordal, apples from Pontons, and in winter calçots by the armful.',
};
const TAU = Math.PI * 2;
/** The frame, the awning and the tables. W: metres along the row; the customer stands on -z. a, b: the two colours of the awning. */
export function booth(k, detail, { W = 3.6, a = 0x2f6b4a, b = 0xe9e2d0, cloth = 0xd8d2c2, stripes = 9 } = {}) {
  const { box, rod, put, paint, THREE } = k, far = detail > 0, P = { metal: [], cloth: [], matte: [], paint: [], plain: [] }, x = W / 2, S = [-1, 1];
  for (const s of S) { P.metal.push(rod([s * x, 0, -1.15], [s * x, 2.15, -1.15], .022, 0xa9adb0), rod([s * x, 0, 1.05], [s * x, 2.62, 1.05], .022, 0xa9adb0), rod([s * x, 2.15, -1.15], [s * x, 2.62, 1.05], .018, 0xa9adb0)); if (!far) P.metal.push(box(.16, .012, .16, 0x74787b, s * x, .006, -1.15), box(.16, .012, .16, 0x74787b, s * x, .006, 1.05)); }
  P.metal.push(rod([-x, 2.15, -1.15], [x, 2.15, -1.15], .018, 0xa9adb0), rod([-x, 2.62, 1.05], [x, 2.62, 1.05], .018, 0xa9adb0));
  // the awning sags a little between its bars, and hangs over in front with a scalloped edge
  const n = stripes, w = (W + .5) / n, tri = (p, hex) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return k.both(paint(g, hex), .006); }, sag = (u, v) => -.05 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
  for (let i = 0; i < n; i++) { const hex = i % 2 ? b : a, x0 = -W / 2 - .25 + i * w, L = far ? 1 : 4, y = v => 2.2 + v * .47, z = v => -1.5 + v * 2.65, T = []; for (let j = 0; j < L; j++) { const v0 = j / L, v1 = (j + 1) / L, u0 = i / n, u1 = (i + 1) / n, A = [x0, y(v0) + sag(u0, v0), z(v0)], B = [x0 + w, y(v0) + sag(u1, v0), z(v0)], C = [x0 + w, y(v1) + sag(u1, v1), z(v1)], D = [x0, y(v1) + sag(u0, v1), z(v1)]; T.push(...A, ...C, ...B, ...A, ...D, ...C); }
    P.cloth.push(tri(T, hex)); const E = [], m = far ? 2 : 6; for (let j = 0; j < m; j++) { const p = t => [x0 + w * t, 2.2 - .2 - .07 * Math.sin(t * Math.PI), -1.52], q = t => [x0 + w * t, 2.2, -1.5]; E.push(...q(j / m), ...q((j + 1) / m), ...p((j + 1) / m), ...q(j / m), ...p((j + 1) / m), ...p(j / m)); } P.cloth.push(tri(E, hex)); }
  // a table with a cloth to the ground
  P.plain.push(box(W - .16, .035, 1.02, 0xb59a72, 0, .8, -.62)); P.cloth.push(box(W - .12, .74, .02, cloth, 0, .44, -1.14), box(.02, .74, 1.02, cloth, -W / 2 + .06, .44, -.62), box(.02, .74, 1.02, cloth, W / 2 - .06, .44, -.62));
  return P;
}
/** A slate with a price. */
export const slate = (k, x, y, z, hue = 0) => [k.box(.16, .11, .012, 0x23272a, x, y, z, -.25), k.box(.1, .012, .014, [0xf2efe6, 0xf4d35e, 0xf2a7a0][hue % 3], x, y + .02, z - .008, -.25), k.box(.06, .012, .014, 0xf2efe6, x - .01, y - .014, z + .001, -.25)];
/** A wooden box filled with round things: hex a list of colours, r their size. */
export function crate(k, detail, hex, r, seed, { w = .52, d = .4, squash = 1, long = 1 } = {}) {
  const { box, hash, paint, THREE, put } = k, far = detail > 0, g = [], h = .13, wood = 0xc7a06a; for (const s of [-1, 1]) g.push(box(w, h, .014, wood, 0, h / 2, s * d / 2), box(.014, h, d, wood, s * w / 2, h / 2, 0)); g.push(box(w - .02, .02, d - .02, 0x8d6f47, 0, .06, 0));
  const nx = Math.max(2, Math.floor(w / (r * 2.02))), nz = Math.max(2, Math.floor(d / (r * 2.02 * long))), paints = []; for (let l = 0; l < (far ? 1 : 2); l++) for (let i = 0; i < nx - l; i++) for (let j = 0; j < nz - l; j++) { const s = seed * 97 + l * 31 + i * 7 + j * 13, c = hex[Math.floor(hash(s, 3) * hex.length)], q = new THREE.SphereGeometry(r * (.92 + .14 * hash(s, 5)), far ? 5 : 8, far ? 4 : 6); q.scale(1, squash, long); paints.push(paint(q, c, (i + .5 + l * .5) * (w - .03) / nx - (w - .03) / 2 + (hash(s, 1) - .5) * r * .3, .085 + r * .75 + l * r * 1.35 * squash, (j + .5 + l * .5) * (d - .03) / nz - (d - .03) / 2, 0, hash(s, 9) * TAU, 0)); }
  return { wood: g, fruit: paints };
}
export function build(k, detail) {
  const { put, box, hash, rod, paint, THREE } = k, far = detail > 0, P = booth(k, detail), lean = { rot: [-.2, 0, 0] };
  const L = [[[0xd9412c, 0xc83324, 0xe05a36], .036], [[0xf0a25a, 0xe8864a, 0xf2b877], .038], [[0xe4c13a, 0xd8b22e], .034, { long: 1.35 }], [[0x3f2450, 0x4b2a5c], .046, { long: 1.9 }], [[0x6a8f35, 0x86a544], .034, { long: 1.9 }], [[0xc7402f, 0x9f2f28], .04]], M = [[[0xb7c96a, 0x9db653], .038], [[0xf07d1c, 0xf29433], .042], [[0x8fae4c, 0x5f8436], .075, { squash: .8 }], [[0xe9e2cf, 0xd9cfb4], .038], [[0xf0d23c, 0xe9c52c], .036, { long: 1.25 }], [[0xa63a32, 0xc04a35], .036]];
  [L, M].forEach((R, row) => R.forEach(([hex, r, o], i) => { const c = crate(k, detail, hex, r, i + row * 9, o), at = { at: [-1.4 + i * .56, .83 + row * .13, -.88 + row * .5], rot: lean.rot }; P.plain.push(...put(c.wood, at)); P.paint.push(...put(c.fruit, at)); if (!far && (i + row) % 2 === 0) P.matte.push(...slate(k, -1.4 + i * .56, 1.02 + row * .13, -.72 + row * .5, i)); }));
  // calçots in bundles hang from the bar, garlic in plaits
  if (!far) { for (let i = 0; i < 5; i++) { const x = -1.35 + i * .67; if (i % 2) for (let j = 0; j < 9; j++) { const q = new THREE.SphereGeometry(.03, 7, 5); P.matte.push(paint(q, 0xefe7d8, x + (j % 2 ? .024 : -.024), 1.98 - j * .045, -1.06)); } else for (let j = 0; j < 9; j++) { const a = j / 9 * TAU, u = Math.cos(a) * .035, v = Math.sin(a) * .035; P.matte.push(rod([x + u * .4, 2.08, -1.06 + v * .4], [x + u, 1.78, -1.06 + v], .011, 0x5f8a3a), rod([x + u, 1.78, -1.06 + v], [x + u * 1.2, 1.55, -1.06 + v * 1.2], .013, 0xf0eee0)); } }
    P.plain.push(box(.34, .3, .3, 0xb08a58, 1.25, .15, .45), box(.34, .3, .3, 0xa57f50, .85, .15, .5), box(.34, .3, .3, 0xb08a58, 1.05, .45, .48)); P.metal.push(box(.26, .1, .24, 0xbfc4c6, -1.45, 1.13, .02), box(.3, .015, .26, 0xd5d8da, -1.45, 1.2, .02)); }
  return { parts: P };
}
