// The cast-iron lamps of Plaça de Jaume I, read from photographs: a foot in drums, a plain tapering shaft, and lanterns that widen upwards under a crowned lid.
const IRON = 0x1b1e1f, EDGE = 0x2a2e2f, FROST = 0xf6e6c4, TAU = Math.PI * 2;
/** arms: 0, one lantern on the shaft; 2, one more on either side of it. top: where the lantern in the middle starts. */
export function lantern(k, detail, { arms, top }) {
  const { lathe, rod, put, copy } = k, far = !!detail, paint = [], glow = [], n = far ? 6 : 20, OUT = .5, ARM = top - .28;
  paint.push(lathe([[.2, 0], [.2, .1], [.17, .13], [.165, .5], [.15, .56], [.15, .62], [.115, .66], [.105, 1.02], [.12, 1.05], [.12, 1.1], [.062, 1.16]], IRON, n), lathe([[.062, 1.14], [.044, top - .42], [.044, top - .4]], IRON, far ? 5 : 14));
  if (!far) { for (const [r, y] of [[.182, .16], [.178, .46], [.12, .7], [.115, .98], [.066, 1.2], [.056, 1.9], [.056, 2.4]]) paint.push(lathe([[r - .02, y - .02], [r, y - .012], [r, y + .012], [r - .02, y + .02]], EDGE, 20)); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; paint.push(put(k.box(.03, .24, .012, EDGE), { at: [Math.sin(a) * .166, .31, Math.cos(a) * .166], rot: [0, a, 0] })); } }
  paint.push(lathe([[.045, top - .42], [.075, top - .38], [.08, top - .3], [.05, top - .24], [.035, top - .1], [.03, top]], EDGE, far ? 5 : 14));
  const one = (x, y) => {
    const m = far ? 6 : 12; glow.push(lathe([[.088, y + .07], [.15, y + .4]], FROST, m, x, 0, 0)); if (!far) k.shade(glow[glow.length - 1], (a, b, c, col) => col.multiplyScalar(.7 + .3 * Math.min(1, (b - y - .07) / .2)));
    paint.push(lathe([[.02, y - .03], [.045, y], [.05, y + .03], [.1, y + .05], [.1, y + .075], [.08, y + .08]], EDGE, m, x, 0, 0), lathe([[.15, y + .39], [.18, y + .4], [.18, y + .425], [.15, y + .45], [.12, y + .49], [.07, y + .53], [.07, y + .56], [.04, y + .57], [.04, y + .62], [0, y + .63]], IRON, m, x, 0, 0)); if (far) return;
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU, s = Math.sin(a), c = Math.cos(a); paint.push(rod([x + s * .092, y + .07, c * .092], [x + s * .155, y + .4, c * .155], .006, IRON, .006, 4)); }
    const spike = (N, r, y0, h, lean) => { for (let i = 0; i < N; i++) { const a = i / N * TAU, s = Math.sin(a), c = Math.cos(a), q = .5 * r * TAU / N, L = [x + s * r - c * q, y0, c * r + s * q], R = [x + s * r + c * q, y0, c * r - s * q], T = [x + s * (r + lean), y0 + h, c * (r + lean)]; paint.push(k.skin([[L, R], [T, T]], IRON, { smooth: false }), k.skin([[R, L], [T, T]], IRON, { smooth: false })); } };
    spike(10, .178, y + .42, .07, .02); spike(6, .042, y + .6, .1, .03); // the crown on the lid, and the small one on top
  };
  one(0, top); if (arms) for (const s of [-1, 1]) {
    one(s * OUT, ARM); if (far) { paint.push(rod([0, top - .34, 0], [s * OUT, ARM, 0], .022, IRON, .022, 3)); continue; }
    paint.push(k.tube([[s * .05, top - .34, 0], [s * .16, top - .43, 0], [s * .32, top - .46, 0], [s * .44, top - .41, 0], [s * OUT, ARM - .02, 0]], .02, IRON, 14, 6), k.tube([[s * .06, top - .18, 0], [s * .16, top - .2, 0], [s * .24, top - .29, 0], [s * .21, top - .37, 0], [s * .15, top - .35, 0], [s * .16, top - .3, 0]], .011, IRON, 14, 5), k.tube([[s * .3, top - .45, 0], [s * .37, top - .34, 0], [s * .32, top - .28, 0], [s * .28, top - .33, 0], [s * .31, top - .36, 0]], .009, IRON, 12, 5), lathe([[0, ARM - .16], [.018, ARM - .13], [.03, ARM - .09], [.015, ARM - .04]], EDGE, 8, s * OUT, 0, 0));
  }
  if (!far) { const mud = new k.THREE.Color(0x544c3f); for (const g of paint) k.shade(g, (x, y, z, c) => { if (y < .6) c.lerp(mud, .45 * (1 - Math.max(0, y) / .6) ** 1.4); }); }
  return { parts: { paint, glow } };
}
