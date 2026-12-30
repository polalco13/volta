// Roofs as the laser scan of the ICGC saw them (LiDAR Territorial, CC BY 4.0), for a town that has <data>/roofs.json: made by tools/town_scan.py, drawn by src/buildings.js. Barcelona has none.
// A house: [its number on the map, x, z of its middle in decimetres, how far its front stands above the roof in cm, roof]. A roof is a plan cut in two by straight lines, again and again:
// a cut is [direction of its normal in degrees, distance from the middle in cm, the roof beyond it, the roof on this side]; a sloping piece [rise to the east, rise to the south, in mm a metre, height over the middle in cm, colour]; a level one [height, colour].
// Heights are over the ground of the game at the middle of the house; colours have a digit each for red, green and blue.
import { BCN } from './city.js';

const all = new Map(), RAD = Math.PI / 180, tone = c => (c >> 8) * 17 << 16 | (c >> 4 & 15) * 17 << 8 | (c & 15) * 17;
const open = t => typeof t[2] === 'object' ? { x: Math.cos(t[0] * RAD), z: Math.sin(t[0] * RAD), d: t[1] / 100, kids: [open(t[2]), open(t[3])] } : t.length < 3 ? { a: 0, b: 0, y: t[0] / 100, color: tone(t[1]), level: true } : { a: t[0] / 1000, b: t[1] / 1000, y: t[2] / 100, color: tone(t[3]) };
export const takeRoofs = ({ houses }) => { for (const [id, x, z, lip, t] of houses) all.set(id, new Roof(x / 10, z / 10, lip / 100, open(t))); };
export async function loadRoofs(url = './data/roofs.json') {
  if (BCN) return; try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); takeRoofs(await r.json()); } catch (e) { console.warn('Roofs go without the scan:', e.message); }
}
/** What was measured of house `id`, if it still stands where it stood when the scan was read. */
export const roofOf = (id, x, z) => { const r = all.get(id); return r && Math.hypot(r.x - x, r.z - z) < .3 ? r : null; };
/** How high the houses of a pack of the map stand on the whole, for the pictures from above and the far shadows: the mean of the measured roof, or what the map says less the hollow of a pitched one. null where nothing was measured. */
export function heights(p) {
  if (!all.size) return null; const h = p.get('h'), rh = p.get('rh'), id = p.get('gid'), L = p.lines('ring'), at = p.get('rings'), out = new Float32Array(h.length);
  for (let i = 0; i < h.length; i++) { const P = L.of(at[i]), n = P.length / 2; let x = 0, z = 0; for (let k = 0; k < n; k++) { x += P[k * 2] / n; z += P[k * 2 + 1] / n; } const r = roofOf(id[i], x, z); let A = 0, V = 0;
    if (r) for (const { e, P: Q } of r.pieces(Array.from({ length: n }, (_, k) => [P[k * 2] - r.x, P[k * 2 + 1] - r.z]))) for (let k = 1; k + 1 < Q.length; k++) { const [a, b, c] = [Q[0], Q[k], Q[k + 1]], w = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); A += w; V += w * (e.y + e.a * (a[0] + b[0] + c[0]) / 3 + e.b * (a[1] + b[1] + c[1]) / 3); } out[i] = Math.abs(A) > 1 ? V / A : h[i] - rh[i] * .4; }
  return out;
}

const cutAt = (P, n, s) => { const o = [], side = p => (p[0] * n.x + p[1] * n.z - n.d) * s; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], u = side(p), v = side(q); if (u >= 0) o.push(p); if ((u >= 0) !== (v >= 0)) { const t = u / (u - v); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return o; };
/** Everything here is in metres from the middle of the house. */
class Roof {
  constructor(x, z, lip, tree) { this.x = x; this.z = z; this.lip = lip; this.tree = tree; this.cuts = []; this.ends = []; const go = t => { if (!t.kids) { this.ends.push(t); return; } this.cuts.push(t); t.kids.forEach(go); }; go(tree); }
  /** The one level this roof is, or nothing. */
  get flat() { return this.tree.level ? this.tree : null; }
  end(x, z) { let t = this.tree; while (t.kids) t = t.kids[x * t.x + z * t.z > t.d ? 0 : 1]; return t; }
  /** The line from (x1, z1) to (x2, z2) in stretches over one piece each, looked at `off` metres to its left: [{ t0, t1, e, y0, y1 }], t from 0 to 1. */
  along(x1, z1, x2, z2, off = .12) {
    const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz) || 1, nx = -dz / L * off, nz = dx / L * off, T = [0, 1], out = []; for (const c of this.cuts) { const k = dx * c.x + dz * c.z; if (Math.abs(k) < 1e-6) continue; const t = (c.d - (x1 + nx) * c.x - (z1 + nz) * c.z) / k; if (t > .02 / L && t < 1 - .02 / L) T.push(t); } T.sort((a, b) => a - b);
    for (let i = 1; i < T.length; i++) { const t0 = T[i - 1], t1 = T[i]; if (t1 - t0 < 1e-5) continue; const m = (t0 + t1) / 2, e = this.end(x1 + dx * m + nx, z1 + dz * m + nz), h = t => e.y + e.a * (x1 + dx * t) + e.b * (z1 + dz * t), q = out[out.length - 1]; if (q?.e === e) { q.t1 = t1; q.y1 = h(t1); } else out.push({ t0, t1, e, y0: h(t0), y1: h(t1) }); }
    return out;
  }
  /** The pieces of roof over an outline: [{ e, P }]. */
  pieces(P) { const out = [], go = (t, Q) => { if (Q.length < 3) return; if (t.kids) { go(t.kids[0], cutAt(Q, t, 1)); go(t.kids[1], cutAt(Q, t, -1)); } else out.push({ e: t, P: Q }); }; go(this.tree, P); return out; }
  /** Where two pieces meet at different heights: [{ x1, z1, x2, z2, low, y1, y2 }], a wall that stands on the lower one and faces it. */
  steps(P) {
    const out = [], go = (t, Q) => {
      if (Q.length < 3 || !t.kids) return; const ux = -t.z, uz = t.x, ox = t.x * t.d, oz = t.z * t.d, X = []; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length], u = p[0] * t.x + p[1] * t.z - t.d, v = q[0] * t.x + q[1] * t.z - t.d; if (u >= 0 === v >= 0) continue; const k = u / (u - v); X.push((p[0] + (q[0] - p[0]) * k) * ux + (p[1] + (q[1] - p[1]) * k) * uz); } X.sort((a, b) => a - b);
      for (let i = 0; i + 1 < X.length; i += 2) { const a = X[i], b = X[i + 1]; if (b - a < .1) continue; const at = s => [ox + ux * s, oz + uz * s], [x1, z1] = at(a), [x2, z2] = at(b), A = this.along(x1, z1, x2, z2, .03), B = this.along(x1, z1, x2, z2, -.03), T = [...new Set([...A, ...B].flatMap(q => [q.t0, q.t1]))].sort((p, q) => p - q);
        for (let k = 1; k < T.length; k++) { const s = T[k - 1], e = T[k], m = (s + e) / 2; if ((e - s) * (b - a) < .05) continue; const p = A.find(q => q.t0 <= m && q.t1 >= m)?.e, r = B.find(q => q.t0 <= m && q.t1 >= m)?.e; if (!p || !r || p === r) continue; const S = at(a + (b - a) * s), E = at(a + (b - a) * e), h = (e, v) => e.y + e.a * v[0] + e.b * v[1], ps = h(p, S), pe = h(p, E), rs = h(r, S), re = h(r, E); if (Math.max(Math.abs(ps - rs), Math.abs(pe - re)) < .06) continue; const up = ps + pe > rs + re; out.push({ p: up ? [...E, ...S] : [...S, ...E], y: up ? [pe, ps] : [rs, re], low: Math.min(ps, pe, rs, re), over: up ? p : r }); } }
      go(t.kids[0], cutAt(Q, t, 1)); go(t.kids[1], cutAt(Q, t, -1)); }; go(this.tree, P); return out;
  }
}
