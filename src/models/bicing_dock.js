// One docking post of a Bicing station: a red steel arch that the front wheel runs through; its head grips the plate on the fork.
// Bikes come in from +z heading -z; docked, the front axle is at z .27, y .335 and the lock plate at z .37, y .74.
import { BCN, HIRE } from '../city.js';
export const meta = {
  id: 'bicing_dock', name: 'Bicing dock',
  about: 'The front wheel rolls right through the post. A green lamp means the bike is locked and your half hour stops counting.',
  kind: 'street', demo: { light: 3 },
};
const RED = HIRE, SKIN = BCN ? '#c2140a' : '#35595f', BLK = 0x101113, GREY = 0x85888a;
const LIGHTS = [['red', -.021, 0xff0c02, 0x4a1512], ['amber', 0, 0xff7a00, 0x4d3510], ['green', .021, 0x00c81e, 0x12401f]];
// the rider's side of the head leans: from its foot P0 to its top P1 [z, y]
const P0 = [.338, .690], P1 = [.300, .838], LEAN = Math.atan2(P0[0] - P1[0], P1[1] - P0[1]), LEN = Math.hypot(P0[0] - P1[0], P1[1] - P0[1]);
const on = (x, v, out = 0) => ({ at: [x, P0[1] + (P1[1] - P0[1]) * v + Math.sin(LEAN) * out, P0[0] + (P1[0] - P0[0]) * v + Math.cos(LEAN) * out], rot: [-LEAN, 0, 0] }); // v: 0 foot .. 1 top

function art(c) { // 512 x 512: buttons left, card reader right, label for the outside
  const F = "Cabin, 'Gill Sans', 'Gill Sans MT', sans-serif", T = (t, x, y, s, col = '#f3efe8', w = 700) => { c.font = `${w} ${s}px ${F}`; c.fillStyle = col; c.fillText(t, x, y); }; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = SKIN; c.fillRect(0, 0, 512, 512); const h = (i, j) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); };
  // left panel, 256 x 384: a darker mosaic creeping in from the side, three signs over the lamps, three buttons
  for (let j = 0; j < 40; j++) for (let i = 0; i < 20; i++) if (h(i, j) > .12 + i * .075) { c.fillStyle = BCN ? '#8d0d07' : '#284549'; const x = i * 11 + h(i, j + 50) * 4, y = j * 10 + h(i + 50, j) * 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8, y + 1); c.lineTo(x + 7, y + 8); c.lineTo(x - 1, y + 6); c.fill(); }
  c.strokeStyle = '#f3efe8'; c.lineWidth = 4; c.lineCap = 'round'; [74, 128, 182].forEach((x, i) => { c.beginPath(); c.arc(x, 62, 19, 0, 7); c.stroke(); c.beginPath(); if (!i) { c.moveTo(x - 7, 55); c.lineTo(x + 7, 69); c.moveTo(x + 7, 55); c.lineTo(x - 7, 69); } else if (i === 1) { c.moveTo(x, 51); c.lineTo(x, 62); c.lineTo(x + 7, 67); } else { c.moveTo(x - 8, 62); c.lineTo(x - 2, 69); c.lineTo(x + 9, 55); } c.stroke(); });
  [1, 2, 3].forEach((n, i) => { c.fillStyle = '#eceae3'; c.beginPath(); c.arc(128, 176 + i * 76, 29, 0, 7); c.fill(); T(n, 128, 178 + i * 76, 42, '#17181a'); });
  // right panel, 256 x 384
  c.save(); c.translate(256, 0); c.lineWidth = 9; c.beginPath(); c.roundRect(48, 40, 160, 108, 50); c.stroke(); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(80, 94, 24 + i * 20, -.7, .7); c.stroke(); } T('ACOSTA', 128, 190, 34); T('LA TARGETA', 128, 226, 34); T('o escriu el codi', 128, 274, 23, '#f3efe8', 500); T('i estira la bicicleta', 128, 302, 23, '#f3efe8', 500); c.restore();
  // outside, 512 x 128
  c.fillStyle = SKIN; c.fillRect(0, 384, 512, 128); T('ESPERA LA LLUM VERDA', 256, 448, 33);
}

export function build(k, detail) {
  const { box, cyl, plate, put, shade, lathe, merge, card } = k, far = detail > 0, side = [0, -Math.PI / 2, 0], paint = [], matte = [], metal = [], extra = [], joints = {};
  const round = (pts, n) => pts.flatMap((p, i) => { const r = p[2]; if (!r || far) return [[p[0], p[1]]]; const u = q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) / l * r, p[1] + (q[1] - p[1]) / l * r]; }, a = u(pts[(i + pts.length - 1) % pts.length]), b = u(pts[(i + 1) % pts.length]); return Array.from({ length: n + 1 }, (_, j) => { const t = j / n, s = 1 - t; return [0, 1].map(m => s * s * a[m] + 2 * s * t * p[m] + t * t * b[m]); }); });
  const slab = (pts, w, hex, x = 0, b = 0) => put(plate(pts, w, hex, [], far ? 0 : b), { at: [x, 0, 0], rot: side }), dirt = g => shade(g, (x, y, z, c) => c.multiplyScalar(.8 + .2 * Math.min(1, y / .28))); // [z, y] outlines, standing across x
  // ---- two cheeks, and the thinner web between them that leaves only a slit for the tyre
  const cheek = round([[.085, .012], [.395, .012, .02], [.352, .52, .2], [P1[0] - .004, .862, .035], [.012, .862, .06]], 4);
  for (const s of [-1, 1]) {
    paint.push(dirt(slab(cheek, .062, RED, s * .127, .016)));
    paint.push(dirt(slab([[.088, .012], [.150, .012], [.118, .690], [.030, .690]], .062, RED, s * .066, .004)));
    // the wedge that steers the wheel into the slit
    const W = [[.13, .012, .035], [.385, .012, .070], [.372, .150, .078], [.240, .285, .062], [.125, .260, .035]], a = W.map(([z, y, x]) => [s * x, y, z]), b = W.map(([z, y]) => [s * .1, y, z]), tri = (...p) => p, F = []; for (let i = 1; i < W.length - 1; i++) F.push(tri(a[0], a[i], a[i + 1])); for (let i = 1; i < W.length; i++) { const j = (i + 1) % W.length; F.push(tri(a[i], b[i], b[j]), tri(a[i], b[j], a[j])); }
    const g = new k.THREE.BufferGeometry(); g.setAttribute('position', new k.THREE.Float32BufferAttribute(F.flatMap(t => (s < 0 ? [t[0], t[2], t[1]] : t).flat()), 3)); g.computeVertexNormals(); paint.push(dirt(k.paint(g, RED)));
  }
  // ---- the head: a red lid over a black box with the lock's mouth in the middle
  paint.push(slab(round([[.020, .800], [P1[0] - .010, .800], [P1[0] - .006, .858, .03], [.016, .858, .05]], 4), .20, RED, 0, 0));
  matte.push(slab([[.030, .700], [P0[0] - .012, .692], [P1[0] - .006, .836], [.022, .836]], .19, BLK));
  matte.push(put(far ? box(.30, LEN, .02, BLK) : k.rbox(.30, LEN, .026, .006, BLK), on(0, .5, -.008)));
  if (!far) { // guides, tongue and shadow of the mouth
    matte.push(put(box(.088, .070, .004, 0x030303), on(0, .42, .0062))); metal.push(...[-1, 1].map(s => put(box(.010, .076, .030, 0x6f6b52), on(s * .049, .42, .014))), put(box(.108, .010, .030, 0x6f6b52), on(0, .70, .014)), put(cyl(.0085, .0085, .09, 0xb4b8ba, 8, 0, 0, 0, 0, 0, Math.PI / 2), on(0, .40, .010)));
    for (const s of [-1, 1]) metal.push(cyl(.008, .008, .004, 0x6d7072, 6, s * .1585, .60, .19, 0, 0, Math.PI / 2), cyl(.008, .008, .004, 0x6d7072, 6, s * .1585, .16, .25, 0, 0, Math.PI / 2));
  }
  // ---- floor: red foot on a grey steel plate; the plates of a row meet
  paint.push(far ? box(.36, .010, .44, RED, 0, .013, .24) : put(plate(round([[-.18, -.21, .08], [.18, -.21, .08], [.16, .21, .10], [-.16, .21, .10]], 5), .010, RED, [], .003), { at: [0, .017, .24], rot: [-Math.PI / 2, 0, 0] }));
  metal.push(box(.78, .012, 1.02, GREY, 0, .006, .30)); if (!far) { matte.push(box(.004, .002, 1.02, 0x2a2c2e, .388, .0125, .30)); for (const x of [-.33, .33]) for (const z of [-.16, .76]) metal.push(cyl(.011, .013, .008, 0x5d6164, 6, x, .015, z)); }
  // ---- lamps, buttons and lettering
  const dot = (r, h, hex) => put(lathe([[r, 0], [r * .8, h * .7], [0, h]], hex, far ? 5 : 10), { rot: [Math.PI / 2, 0, 0] }), put2 = (g, x, v, out) => put(g, on(x, v, out));
  for (const [n, x, lit, off] of LIGHTS) { if (!far) matte.push(put2(dot(.0060, .003, off), -.1045 + x, .665, .0072)); joints[n] = { ...on(-.1045 + x, .665, .0072), parts: { signal: dot(far ? .013 : .0072, far ? .012 : .005, lit) } }; }
  const print = (w, h, [a, b, c, d], place) => { const g = card(w, h), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (a + (c - a) * u.getX(i)) / 512, 1 - (d + (b - d) * u.getY(i)) / 512); return put(g, place); };
  const L = [print(.092, LEN * .96, [2, 2, 254, 382], on(-.1045, .5, .0068)), print(.092, LEN * .96, [258, 2, 510, 382], on(.1045, .5, .0068))]; if (!far) for (const s of [-1, 1]) L.push(print(.17, .0425, [4, 386, 508, 510], { at: [s * .1587, .79, .155], rot: [0, s * Math.PI / 2, 0] }));
  extra.push(k.decal(merge(L), 512, 512, art, { key: 'bicing-dock', rough: .4, glow: .25 }));
  return { parts: { paint, matte, metal }, extra, joints, animate(J, t, s) { const l = s.light | 0; LIGHTS.forEach(([n], i) => J[n].scale.setScalar(l === i + 1 ? 1 : .001)); } };
}
