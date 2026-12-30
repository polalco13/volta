// Torre de Sant Sebastià (Carles Buïgas, 1931), the beach end of the harbour cable car: four lattice legs, 78 m high, the restaurant and the landing on top.
const T = -.17, turn = ([x, z]) => [+(x * Math.cos(T) - z * Math.sin(T)).toFixed(2), +(x * Math.sin(T) + z * Math.cos(T)).toFixed(2)];
export const meta = {
  id: 'torre_sant_sebastia', name: 'Torre de Sant Sebastià',
  about: "The red cabins were planned for the 1929 fair, but the work was harder than expected and they first ran in September 1931.",
  kind: 'landmark', at: [41.37316, 2.18779],
  covers: [[[-15.5, -11], [-12, 12], [15, 7], [11, -13]]], solid: [[[-5.8, -5.8], [5.8, -5.8], [5.8, 5.8], [-5.8, 5.8]].map(turn)],
};
export function build(k, detail) {
  const { rod, box, cyl, put, paint, THREE } = k, far = detail > 0, PI = Math.PI, P = { paint: [], plain: [], window: [], metal: [], glow: [], brick: [] }, G = 0x5d6468, G2 = 0x6d7478;
  const Y = [0, 9, 18.2, 27.4, 36, 44.2, 52, 59.2], hw = y => 6.7 - 1.75 * Math.min(1, y / 59.2) ** .8, c = (i, y, f = 1) => { const a = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4], w = hw(y) * f; return [a[0] * w, y, a[1] * w]; }, r = (a, b, w, h = G) => P.paint.push(rod(a, b, w, h, w, far ? 3 : 5)), mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  for (let i = 0; i < 4; i++) for (let j = 0; j < Y.length - 1; j++) {
    const a = c(i, Y[j]), b = c(i, Y[j + 1]), d = c(i + 1, Y[j]), e = c(i + 1, Y[j + 1]); r(a, b, .36); r(b, e, .17, G2); r(a, e, .19); r(d, b, .19);
    if (!far) { const m = mid(a, e); r(mid(a, b), mid(d, e), .1, G2); r(mid(b, e), m, .09, G2); for (const [p, q] of [[a, m], [d, m], [b, m], [e, m]]) r(mid(p, q), mid(p, [p[0], p[1] < m[1] ? p[1] + (m[1] - p[1]) * 2 : p[1] - (p[1] - m[1]) * 2, p[2]]), .07, G2); r(b, c(i + 2, Y[j + 1]), .09, G2); }
  }
  // the lift shaft and the stairs in the middle
  for (let i = 0; i < 4; i++) r(c(i, 0, .24), c(i, 60, .33), .13, G2); for (let y = 2; y < 59; y += far ? 8 : 2.6) for (let i = 0; i < 4; i++) { r(c(i, y, .24 + .09 * y / 60), c(i + 1, y, .24 + .09 * y / 60), .06, G2); if (!far) r(c(i, y, .26), c(i + 1, y + 2.6, .27), .05, G2); }
  if (!far) for (let y = 3; y < 57; y += 3.2) P.metal.push(put(box(4.4, .08, .9, 0x55595b), { at: [0, y, 2.2 * (Math.round(y / 3.2) % 2 ? 1 : -1)], rot: [0, 0, Math.round(y / 3.2) % 2 ? .6 : -.6] }));
  // brackets, the two floors at the top, the roof
  const oct = (R, h, y, hex, slot, R2 = R) => { const g = new THREE.CylinderGeometry(R2, R, h, 8, 1).toNonIndexed(); g.rotateY(PI / 8); g.computeVertexNormals(); P[slot].push(paint(g, hex, 0, y + h / 2, 0)); };
  oct(5.8, 2.8, 58.4, 0x565c5f, 'paint', 8.6); oct(8.7, .5, 61.2, 0x4c5255, 'paint'); oct(8.3, 5.2, 61.7, 0xc2bda9, 'plain'); oct(8.8, .35, 66.9, 0x565c5f, 'paint'); oct(8, 4.4, 67.2, 0x24303a, 'window'); oct(9.2, .5, 71.6, 0x61676a, 'paint', 9.9); oct(9.8, 1.7, 72.1, 0x787d7e, 'metal', 4); oct(3.2, 1.6, 73.8, 0xa9a698, 'plain'); P.paint.push(cyl(.08, .14, 3, G, 6, 0, 76.9, 0));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, R = 8.3 * Math.cos(PI / 8), w = 2 * 8.3 * Math.sin(PI / 8), at = (g, d, y, slot) => P[slot].push(put(g, { at: [Math.sin(a) * d, y, Math.cos(a) * d], rot: [0, a, 0] })); if (!far) { if (i !== 6) for (let j = 0; j < 3; j++) at(box(.5, .5, .06, 0x2a333a, (j - 1) * 1.7, 0, 0), R + .02, 64.8, 'window'); for (let j = 0; j <= 4; j++) at(box(.12, 4.3, .14, 0xb9b6a6, (j / 4 - .5) * (w - .2), 0, 0), 8 * Math.cos(PI / 8) + .05, 69.4, 'paint'); at(box(w + .5, .1, .08, G, 0, 0, 0), 9.4 * Math.cos(PI / 8), 68.3, 'paint'); at(box(.5, .1, .1, 0xffe2ae, 0, 0, 0), 9 * Math.cos(PI / 8), 71.4, 'glow'); } if (i === 6) at(box(4.6, 3.8, .1, 0x33383b, 0, 0, 0), R + .02, 63.7, 'paint'); /* the way out to the cabins: src/cablecar/ */ }
  // the low entrance house at the foot
  P.paint.push(box(9.4, 3.3, 9.4, 0x34393c, 0, 1.65, 0), box(10, .25, 10, 0x4a5053, 0, 3.4, 0)); for (const s of [-1, 1]) P.window.push(box(3.2, 2.3, .1, 0x26313a, 1.6, 1.3, s * 4.73), box(.1, 2.3, 3.2, 0x26313a, s * 4.73, 1.3, -1.6)); P.paint.push(box(2.2, 1, .2, 0xb3261f, -2.6, 2.6, -4.8)); for (let i = 0; i < 4; i++) { const p = c(i, 0); P.plain.push(box(2, 1.1, 2, 0x9b968b, p[0], .55, p[2])); }
  for (const n in P) put(P[n], { rot: [0, -T, 0] });
  return { parts: P };
}
