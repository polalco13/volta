// Torre de Jaume I (Carles Buïgas, 1931), the middle support of the harbour cable car: 107 m of riveted lattice on the Barcelona quay,
// with a balcony at a third of its height. The cabins of the cable car pass through the hall at the top, one on each side of a landing: src/cablecar/ makes them, the cables and the landing.
const LINE = 1.7561; // turns -z along the cables, towards Miramar
export const meta = {
  id: 'torre_jaume_i', name: 'Torre de Jaume I',
  about: "Until 1966 no cable car in the world ran over a taller support than these 107 metres of iron.",
  kind: 'landmark', at: [41.37208, 2.18012],
  solid: [[-8, -8], [8, -8], [8, 8], [-8, 8]].map(([x, z]) => [[x - 1.1, z - 1.1], [x + 1.1, z - 1.1], [x + 1.1, z + 1.1], [x - 1.1, z + 1.1]]), demo: {},
};
export function build(k, detail) {
  const { rod, box, put, paint, THREE, decal, card } = k, far = detail > 0, PI = Math.PI, P = { paint: [], plain: [], window: [], metal: [], glow: [] }, extra = [], G = 0x4f565a, G2 = 0x5d6468;
  const HW = [[0, 8], [13, 6.9], [27, 5.9], [40, 5.1], [50, 4.7], [60, 4.35], [70, 4], [80, 3.7]], c = (i, j, f = 1) => { const [y, w] = HW[j], a = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4]; return [a[0] * w * f, y, a[1] * w * f]; }, r = (a, b, w, h = G) => P.paint.push(rod(a, b, w, h, w, far ? 3 : 5)), mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  for (let i = 0; i < 4; i++) for (let j = 0; j < HW.length - 1; j++) { const a = c(i, j), b = c(i, j + 1), d = c(i + 1, j), e = c(i + 1, j + 1), m = mid(a, e); r(a, b, j < 3 ? .42 : .32); r(b, e, .18, G2); r(a, e, .2); r(d, b, .2); if (!far) { r(mid(a, b), m, .1, G2); r(mid(d, e), m, .1, G2); r(m, mid(b, e), .09, G2); r(b, c(i + 2, j + 1), .1, G2); r(mid(a, b), mid(b, e), .08, G2); r(mid(d, e), mid(b, e), .08, G2); } }
  for (let i = 0; i < 4; i++) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; r([q[i][0] * 1.5, 0, q[i][1] * 1.5], [q[i][0] * 1.4, 79.4, q[i][1] * 1.4], .12, G2); for (let y = 2; y < 76; y += far ? 9 : 3) { r([q[i][0] * 1.5, y, q[i][1] * 1.5], [q[(i + 1) % 4][0] * 1.5, y, q[(i + 1) % 4][1] * 1.5], .06, G2); if (!far) r([q[i][0] * 1.5, y, q[i][1] * 1.5], [q[(i + 1) % 4][0] * 1.5, y + 3, q[(i + 1) % 4][1] * 1.5], .05, G2); } }
  const oct = (R, h, y, hex, slot, R2 = R) => { const g = new THREE.CylinderGeometry(R2, R, h, 8, 1).toNonIndexed(); g.rotateY(PI / 8); g.computeVertexNormals(); P[slot].push(paint(g, hex, 0, y + h / 2, 0)); }, rail = (R, y) => { for (let i = 0; i < 8; i++) { const p = a => [Math.sin(a) * R, y, Math.cos(a) * R], a = (i + .5) / 8 * 2 * PI, b = (i + 1.5) / 8 * 2 * PI, u = p(a), v = p(b); for (const h of [.55, 1.1]) r([u[0], y + h, u[2]], [v[0], y + h, v[2]], .04); if (!far) for (let j = 0; j < 5; j++) { const w = u.map((q, e) => q + (v[e] - q) * j / 5); r(w, [w[0], y + 1.1, w[2]], .03); } r([u[0] * .62, y - 3, u[2] * .62], u, .1); } };
  oct(5.6, 2.2, 37.6, 0x3d4346, 'paint', 8.6); oct(8.9, .35, 39.8, 0x474d50, 'paint'); rail(8.8, 40.1); oct(4.4, 1.4, 77.6, 0x3d4346, 'paint', 5.6);
  // the station: a hall open at both ends for the cabins, glass along its sides, a roof like a helmet, a mast
  const hall = (slot, ...g) => P[slot].push(...put(g, { rot: [0, LINE, 0] })); for (const z of [-3.9, 0, 3.9]) hall('paint', box(9.6, .5, .4, G2, 0, 79.4, z)); for (const s of [-1, 1]) {
    hall('paint', box(.3, 2.1, 8.2, 0x63696b, s * 4.6, 80.6, 0), box(.3, .5, 8.2, 0x565c5f, s * 4.6, 85.75, 0), ...[-1, 1].flatMap(e => [box(.34, 7, .34, G, s * 4.6, 82.6, e * 4), box(.24, 6.6, .24, G, s * 1.55, 82.7, e * 5.2)])); hall('window', box(.12, 3.9, 8, 0x202b33, s * 4.6, 83.6, 0)); if (!far) for (let j = -2; j <= 2; j++) hall('paint', box(.2, 3.9, .1, G, s * 4.6, 83.6, j * 1.33)); }
  oct(6.6, .4, 86, 0x565c5f, 'paint'); oct(6.1, 3.6, 86.4, 0x9a9484, 'plain', 4.2); oct(4.2, 2.1, 90, 0x8a8576, 'plain', 1.9); oct(1.6, 2.4, 92.1, 0x4c5255, 'paint'); r([0, 94, 0], [0, 107, 0], .16); r([0, 98, 0], [0, 98.1, 0], .7); for (let i = 0; i < 4; i++) r([Math.sin(i * PI / 2) * 1.5, 94.4, Math.cos(i * PI / 2) * 1.5], [0, 99, 0], .06);
  if (!far) for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; P.glow.push(put(box(1.6, .08, .12, 0xffe2ae), { at: [Math.sin(a) * 5.7, 85.9, Math.cos(a) * 5.7], rot: [0, a, 0] })); }
  // foot: concrete blocks, a glazed hall, the name over the way in
  for (let i = 0; i < 4; i++) { const p = c(i, 0); P.plain.push(box(2.2, 1.6, 2.2, 0x9b968b, p[0], .8, p[2])); } P.window.push(box(6, 4, 6, 0x26313a, 0, 2, 0)); P.plain.push(box(6.8, .4, 6.8, 0x8f8b80, 0, 4.2, 0));
  for (const s of [0, PI]) { P.paint.push(put(box(14.2, 1.5, .2, 0xcfd2d0), { at: [0, 6.4, 0], rot: [0, s, 0] }).translate(0, 0, s ? -7.5 : 7.5)); if (!far) extra.push(decal(put(card(13.6, 1.3), { at: [0, 6.4, s ? -7.62 : 7.62], rot: [0, s, 0] }), 1024, 98, (g, w, h) => { g.fillStyle = '#cfd2d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b2226'; g.font = `800 ${h * .72}px ${k.FONT}`; g.textAlign = 'center'; g.fillText('TORRE  DE  JAUME  I', w / 2, h * .76, w * .92); }, { key: 'torre-jaume' })); }
  return { parts: P, extra };
}
