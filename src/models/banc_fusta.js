// Barcelona's wooden bench: long slats of oiled hardwood on two cast legs with a curled arm. 1.8 m long, the sitter faces -z.
import { CITY } from '../city.js';
export const meta = {
  id: 'banc_fusta', name: 'Wooden bench', kind: 'street',
  about: 'The city has thousands of benches of this kind. The ones in the shade are taken by eleven in the morning.',
};
const WOOD = [0x8a5c37, 0x7d5230, 0x946540, 0x84573a, 0x8f5f36], CAST = 0x3b3f40;
// [z, y, lean, width]: middle of each slat, seen from the side; lean 0 is flat, 1.57 upright
const SEAT = [[-.262, .418, .3, .05], [-.198, .43, .06, .062], [-.128, .43, -.03, .062], [-.058, .426, -.06, .062], [.012, .421, -.06, .062], [.082, .418, -.02, .062], [.15, .424, .2, .062]];
const BACK = [[.222, .53, 1.38, .066], [.24, .612, 1.35, .066], [.26, .694, 1.32, .066], [.282, .776, 1.3, .066], [.306, .856, 1.27, .07]];

export function build(k, detail) {
  const far = !!detail, { put, box, plate } = k, Q = Math.PI / 2, timber = [], paint = [], metal = [], h = k.hash;
  const slat = ([z, y, lean, w], i) => {
    const t = .027, a = w / 2, b = t / 2, r = .006, sag = -.003 * (i % 3), hex = WOOD[Math.floor(h(i, 3) * 5)];
    if (far) return put(box(1.8, t, w, hex), { rot: [-lean, 0, 0], at: [0, y, z] });
    const g = plate([[a - r, -b], [a, -b + r], [a, b - r], [a - r, b], [-a + r, b], [-a, b - r], [-a, -b + r], [-a + r, -b]], 1.8 - h(i, 1) * .006, hex, [], .003); put(g, { rot: [0, Q, 0] }); put(g, { rot: [-lean, (h(i, 5) - .5) * .002, 0], at: [(h(i, 6) - .5) * .006, y + sag * .3, z] });
    return k.shade(g, (x, Y, Z, c) => { const e = Math.max(0, Math.abs(x) - .82) / .08, worn = i < 7 ? .16 * Math.max(0, 1 - Math.abs(Math.abs(x) - .45) / .3) : 0; c.multiplyScalar(1 - e * .28 + worn); }); // grey ends, seats polished by use
  };
  const all = [...SEAT, ...BACK]; (far ? [[-.23, .425, .1, .12], [-.08, .428, 0, .13], [.08, .42, 0, .13], [.236, .57, 1.36, .13], [.268, .73, 1.32, .13], [.302, .85, 1.27, .08]] : all).forEach((s, i) => timber.push(slat(s, i)));
  /** Flat bar of width w bent along a path [[z, y], ...], t thick. */
  const bent = (path, w, t, hex = CAST) => { const n = path.length, L = [], R = []; path.forEach(([z, y], i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = (Array.isArray(w) ? w[i] : w) / 2, nz = -(b[1] - a[1]) / l * q, ny = (b[0] - a[0]) / l * q; L.push([z + nz, y + ny]); R.unshift([z - nz, y - ny]); }); return put(plate([...R, ...L], t, hex, [], far ? 0 : .006), { rot: [0, -Q, 0] }); };
  const curve = (pts, n) => far ? pts : new k.THREE.CatmullRomCurve3(pts.map(([z, y]) => new k.THREE.Vector3(z, y, 0))).getPoints(n).map(p => [p.x, p.y]);
  for (const s of [-1, 1]) {
    const L = [], leg = curve([[-.31, .012], [-.262, .07], [-.225, .2], [-.236, .33], [-.262, .39]], 9), back = curve([[.3, .012], [.246, .08], [.196, .22], [.176, .36], [.236, .52], [.275, .67], [.33, .89]], 13);
    L.push(bent(leg, far ? .05 : leg.map((_, i) => .05 - .014 * i / 9), .05), bent(back, far ? .045 : back.map((_, i) => .054 - .022 * i / 13), .05), bent(far ? [[-.26, .388], [.18, .386]] : curve([[-.268, .388], [-.19, .402], [0, .394], [.1, .388], [.185, .398]], 9), .034, .05));
    L.push(bent(curve([[-.25, .4], [-.278, .52], [-.262, .625], [-.2, .652], [0, .636], [.15, .632], [.262, .65]], 14), .03, .045)); if (!far) {
      L.push(bent(curve([[-.224, .2], [-.13, .235], [0, .21], [.1, .225], [.197, .21]], 9), .022, .03), ...[-.302, .292].map(z => box(.075, .014, .095, CAST, 0, .007, z)));
      const curl = []; for (let i = 0; i <= 11; i++) { const a = -.2 + i / 11 * 4.9, r = .042 - i * .0026; curl.push([-.237 + Math.cos(a) * -r, .604 + Math.sin(a) * r]); } L.push(bent(curl, .012, .038));
      for (const z of [-.302, .292]) metal.push(k.cyl(.011, .011, .012, 0x9a9d9c, 6, s * .62 + .024 * s, .02, z));
    }
    paint.push(...put(L, { at: [s * .62, 0, 0] }));
    if (!far) for (const [z, y, lean] of all) metal.push(put(k.cyl(.0085, .0085, .005, 0xa3a6a4, 8), { rot: [-lean, 0, 0], at: [s * .62, y + Math.cos(lean) * .0145, z - Math.sin(lean) * .0145] }));
  }
  if (!far) { metal.push(k.rod([-.6, .3, .02], [.6, .3, .02], .009, 0x55595a, .009, 6)); for (const g of paint) k.shade(g, (x, y, z, c) => { if (y < .25) c.lerp(new k.THREE.Color(0x5c5344), .5 * (1 - y / .25)); }); }
  const cuts = far ? [] : [k.decal(k.merge([put(k.card(.5, .055), { rot: [Q - 1.3, Math.PI, 0], at: [-.2, .7765, .2665] }), put(k.card(.4, .05), { rot: [-Q, 0, 0], at: [.28, .4445, -.128] })]), 512, 64, (c, w, H) => { c.clearRect(0, 0, w, H); c.font = 'italic 700 34px serif'; c.fillStyle = 'rgba(48,30,18,.9)'; c.fillText('Laia + Pau', 26, 42); c.font = '700 26px sans-serif'; c.fillStyle = 'rgba(232,230,220,.9)'; c.fillText(CITY === 'vilafranca' ? 'VILAFRANCA' : 'POBLE SEC', 250, 40); c.fillStyle = 'rgba(48,30,18,.8)'; c.fillText('2019', 430, 41); }, { key: 'banc-fusta-cuts', clear: 1, rough: .7 })]; // initials cut with a key
  return { parts: { timber, paint, ...(far ? {} : { metal }) }, extra: cuts };
}
