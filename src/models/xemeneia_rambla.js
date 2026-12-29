// One of the steel drums along Rambla de Sant Francesc that let the car park below breathe. 1.45 m across (measured on the orthophoto), 3.4 m tall (estimated from people).
export const meta = { id: 'xemeneia_rambla', name: 'Chimney of the car park', kind: 'street', about: 'There is a car park under the Rambla. This is how it breathes.' };
const STEEL = 0xa3a8aa;
export function build(k, detail) {
  const { lathe, box, put } = k, far = !!detail, paint = [], matte = [], R = .725, H = 3.4, n = far ? 12 : 40;
  const m = far ? 1 : 4; for (let i = 0; i < m; i++) { const a = .06 + (H - .06) * i / m, b = .06 + (H - .06) * (i + 1) / m; paint.push(lathe([[R - .006, a], [R, a + .006], [R, b - .012], [R - .006, b - .006]], STEEL, n)); }
  paint.push(lathe([[R, H - .01], [R - .03, H], [R - .06, H - .02], [R - .06, H - .35]], STEEL, n)); matte.push(lathe([[R - .02, 0], [R - .02, .07]], 0x3c3f40, n), lathe([[R - .05, H - .3], [0, H - .28]], 0x17191a, n));
  if (!far) { for (let i = 0; i < 9; i++) paint.push(put(box(Math.sqrt((R - .07) ** 2 - ((i - 4) * .14) ** 2) * 2, .02, .03, 0x7f8486), { at: [0, H - .08, (i - 4) * .14] })); for (let j = 0; j < 6; j++) for (let i = 0; i < m; i++) { const a = j / 6 * 6.2832 + i * .5; paint.push(put(box(.004, .8, .006, 0x6c7173), { at: [Math.sin(a) * (R + .001), .48 + i * .835, Math.cos(a) * (R + .001)], rot: [0, a, 0] })); } for (const g of paint) k.shade(g, (x, y, z, c) => { c.multiplyScalar(.9 + .14 * k.hash(Math.round(Math.atan2(x, z) * 3), Math.floor(y / .835)) - (y < .5 ? .16 * (1 - y / .5) : 0)); }); }
  return { parts: { paint, matte } };
}
