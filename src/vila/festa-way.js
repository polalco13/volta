// The way of the Festa Major through the old town, as a line one can walk along by metres, and the places along the houses where people stand and watch.
// Streets and their order are those of the town's own protocol of the feast (3.4.1 and 3.4.8, link in docs/CITIES.md): plaça de la Constitució, Vall del Castell, Oli, Jaume I, Santa Maria and plaça de la Vila. Where in the street the line runs is ours: clear of trees, benches and house fronts, measured in the running game.
import { hash } from '../data.js';
const PTS = [[62, -46.5], [46, -58.5], [34, -69.5], [22, -78.6], [10, -86.6], [.4, -91.4], [-10.5, -98.6], [-22, -106], [-35, -117.3], [-50, -123.4], [-67, -131.3], [-82, -135], [-97, -138.4], [-105.5, -138.6], [-111, -133.5], [-124, -112.5], [-137, -91.5], [-139, -84.5], [-131, -75.5], [-113, -60.8], [-95, -46.2], [-80, -35.4], [-62, -24], [-50, -18.6], [-41, -21.4], [-30, -22.8], [-19.5, -27.4], [-11.5, -26.2], [0, -19.3], [20, -7], [36, 2.8], [42.5, 9.5], [47, 17.5]];
/** A line through points, rounded at its corners, that knows its length. */
export class Way {
  constructor(P, soft = 3) {
    let L = P; for (let k = 0; k < soft; k++) { const N = [L[0]]; for (let i = 0; i < L.length - 1; i++) { const [a, b] = L[i], [c, d] = L[i + 1]; N.push([a * .75 + c * .25, b * .75 + d * .25], [a * .25 + c * .75, b * .25 + d * .75]); } N.push(L.at(-1)); L = N; } // cut the corners, three times over
    this.p = L; this.s = [0]; for (let i = 1; i < L.length; i++) this.s.push(this.s[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); this.length = this.s.at(-1);
  }
  /** The place s metres along, `side` metres to the right of it, and the way it goes there. */
  at(s, side = 0, o = {}) {
    const S = this.s, n = S.length; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const P = this.p[a], Q = this.p[b], l = S[b] - S[a] || 1, t = (s - S[a]) / l, dx = (Q[0] - P[0]) / l, dz = (Q[1] - P[1]) / l;
    o.x = P[0] + (Q[0] - P[0]) * t - dz * side; o.z = P[1] + (Q[1] - P[1]) * t + dx * side; o.yaw = Math.atan2(dx, -dz); return o;
  }
  /** The nearest place on it: metres along, and metres to the right. */
  near(x, z) { let best = 1e9, s = 0, side = 0; for (let i = 1; i < this.p.length; i++) { const [a, b] = this.p[i - 1], [c, d] = this.p[i], l = this.s[i] - this.s[i - 1] || 1, dx = (c - a) / l, dz = (d - b) / l, t = Math.max(0, Math.min(l, (x - a) * dx + (z - b) * dz)), u = x - a - dx * t, v = z - b - dz * t, r = Math.hypot(u, v); if (r < best) { best = r; s = this.s[i - 1] + t; side = -u * dz + v * dx; } } return { s, side, d: best }; }
}
export const WAY = new Way(PTS);
const mark = (x, z) => WAY.near(x, z).s;
/** Metres along the way where each place begins. */
export const AT = { constitucio: mark(46, -58.5), vall: mark(-38, -118.5), oli: mark(-109, -136), jaume: mark(-138, -87), front: mark(-80, -35.4), santa: mark(-11.5, -26.2), vila: mark(39, 6) };
/** The middle of the ring before the doors of the basilica, and the way from there to the doors. */
export const RING = { x: -72.5, z: -40 };

/** Places to stand on either side between two metres of the way, close to the fronts and clear of whatever stands there; every one looks at the way. keep: metres left free on both sides. */
export function banks(S, from, to, { gap = 1.1, keep = 2.3, deep = 4.6, rows = 2, seed = 1 } = {}) {
  const out = []; for (let s = from, i = 0; s < to; s += gap, i++) for (const k of [-1, 1]) {
    const o = WAY.at(s + hash(i, seed) * gap * .6), nx = -Math.cos(o.yaw) * -k, nz = -Math.sin(o.yaw) * -k; let far = keep; while (far < keep + deep) { const q = { x: o.x + nx * (far + .35), z: o.z + nz * (far + .35) }; if (S.resolve(q, .34) || !S.clear(o.x, o.z, q.x, q.z)) break; far += .3; } // how far it is to the houses
    for (let r = 0; r < rows; r++) { const d = far - .1 - r * .85 - hash(i * 2 + r, seed + 3) * .3, x = o.x + nx * d, z = o.z + nz * d, p = { x, z }; if (d < keep || S.bumpPosts({ ...p }, .34) || S.resolve({ ...p }, .3) || out.some(q => Math.hypot(q.x - x, q.z - z) < .62)) continue; out.push({ x, z, s, side: k * d, r, yaw: Math.atan2(o.x - x, z - o.z) + (hash(i, seed + 5 + r) - .5) * .5 }); }
  } return out;
}
