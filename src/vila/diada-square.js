// Where everybody stands on Plaça de la Vila on the day of Sant Fèlix. Metres of the game.
// The four groups of the day and their colours are those of 30 August 2026 (Ara, "Sant Fèlix bestia", https://es.ara.cat/misc/sant-felix-bestia_1_5835821.html): Vella de Valls in pink, Jove de Tarragona in lilac, Vilafranca in green, Joves de Valls in red. Which corner each of them has, and that nearly two thousand people fit, is ESTIMATED.
import { H } from '../land.js'; import { forOwner } from '../facade/names.js'; import { rnd } from './figarot-people.js';
const PI = Math.PI, off = a => Math.atan2(Math.sin(a), Math.cos(a));
export const T = [37.66, 22.21], R = 4.6; // the middle of the tower: where the tower of the album stands on other days; the ground its own people need
/** colour of the shirt; at: the way from the tower they stand (radians, 0 south, a quarter turn east), wide: half the angle, from and to: metres */
export const COLLES = [
  { id: 'verds', name: 'Castellers de Vilafranca', shirt: 'green', at: 1.9, wide: 1.25, from: 0, to: 9.4 },
  { id: 'vella', name: 'Colla Vella dels Xiquets de Valls', shirt: 0xd98a9c, at: .42, wide: .3, from: 8.5, to: 17 },
  { id: 'jove', name: 'Colla Jove Xiquets de Tarragona', shirt: 0x7d62a8, at: 1.12, wide: .26, from: 10.4, to: 21 },
  { id: 'joves', name: 'Colla Joves Xiquets de Valls', shirt: 0xb3262b, at: -.32, wide: .28, from: 7.5, to: 15 },
];
/** The way in for her: from the corner of Plaça de Sant Joan to the green shirts. A lane that stays open. */
export const LANE = [[51.6, 39.35], [40.95, 26.12]];
/** The angle she stands at in the pinya, seen from the middle; the gralles and timbals beside the lane, whoever leads at its end. */
export const HER = .7, BAND = [[42.5, 24.9, 'g'], [43, 24.2, 'g'], [43.4, 23.4, 'g'], [43.9, 25.2, 't'], [44.3, 24.3, 't']], LEAD = [40.3, 27.4];
const BACK = LANE[0].map((v, i) => v + (v - LANE[1][i]) * .26), WAY = [BACK, LANE[1]]; // it begins behind her, or the eye would stand in the crowd
const lane = (x, z) => { let d = 99; for (let i = 1; i < WAY.length; i++) { const [a, b] = WAY[i - 1], [c, e] = WAY[i], l = (c - a) ** 2 + (e - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (e - b)) / l)); d = Math.min(d, Math.hypot(x - a - (c - a) * t, z - b - (e - b) * t)); } return d; };
/** A place for everybody who can see the tower from where they stand. S: the streets; most: how many at most */
export function places(S, most = 1900, far = 47) {
  const out = [], step = .58, n = Math.ceil(far / step), grid = new Map(), key = (x, z) => Math.floor(x) * 4096 + Math.floor(z), cand = [];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const k = (i + n) * 211 + j + n, x = T[0] + (i + (j & 1) * .5) * step + (rnd(k, 1) - .5) * .3, z = T[1] + j * step + (rnd(k, 2) - .5) * .3, d = Math.hypot(x - T[0], z - T[1]); if (d < R || d > far) continue; cand.push([x, z, d, k]); }
  cand.sort((a, b) => a[2] - b[2]);
  for (const [x, z, d, k] of cand) {
    if (out.length >= most) break; if (d > 24 && rnd(k, 3) < (d - 24) / 40) continue; if (lane(x, z) < .62 || BAND.some(q => Math.hypot(q[0] - x, q[1] - z) < .66) || Math.hypot(LEAD[0] - x, LEAD[1] - z) < .7) continue; const gap = d < 14 ? .5 : .54; let ok = true; for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1 && ok; b++) for (const q of grid.get(key(x + a, z + b)) || []) if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < gap * gap) { ok = false; break; } if (!ok) continue;
    if (S.surface(x, z) < 0 || S.resolve({ x, z }, .34) || S.posts.near(x, z, .3).some(q => !q.prop?.item?.gone && Math.hypot(q[0] - x, q[1] - z) < q[2] + .3)) continue; const u = T[0] + (x - T[0]) / d * (R - .05), v = T[1] + (z - T[1]) / d * (R - .05); if (!S.clear(u, v, x, z)) continue;
    const a = Math.atan2(x - T[0], z - T[1]), c = COLLES.find(q => Math.abs(off(a - q.at)) < q.wide + (rnd(k, 5) - .5) * .12 && d > q.from && d < q.to + rnd(k, 4) * 1.6) || (d < 6.6 ? COLLES[0] : null), yaw = Math.atan2(T[0] - x, z - T[1]) + (rnd(k, 6) - .5) * .5, o = { x, z, yaw, dress: c && (d < 6.7 || rnd(k, 7) < .93) ? c.shirt : 'plain', deep: d < R + .8 || lane(x, z) < 1.3 ? .35 : .9 };
    out.push(o); const g = key(x, z); if (!grid.has(g)) grid.set(g, []); grid.get(g).push([x, z]);
  }
  // the nearest of the green ones will go into the pinya: rings that follow on those of the tower (figarot-tower.js)
  const spots = [], mine = out.filter(o => o.dress === 'green' && Math.hypot(o.x - T[0], o.z - T[1]) < 6.7); for (let j = 0; j < 7; j++) { const r = 2.3 + j * .38, m = Math.round(2 * PI * r / .5); for (let i = 0; i < m; i++) { const a = (i + (j & 1) * .5) / m * 2 * PI + (rnd(i, j + 60) - .5) * .06; if (Math.abs(off(a - HER)) < 1.05 / r) continue; spots.push([T[0] + Math.sin(a) * r, T[1] + Math.cos(a) * r, a, r]); } }
  for (const o of mine) { let b = null, bd = 9; const a = Math.atan2(o.x - T[0], o.z - T[1]); for (const q of spots) { if (q.taken) continue; const d = Math.hypot(q[0] - o.x, q[1] - o.z) + (4 - q[3]) * -.2; if (d < bd) { bd = d; b = q; } } if (b) { b.taken = 1; o.spot = [b[0], b[1]]; } }
  return out;
}
/** Whoever has a balcony has friends today. The balconies are those the fronts of the houses were given (src/facade), and the two of the town hall (src/models/casa_vila_vilafranca.js): [{ x, z, up, yaw, deep }] */
export function balconies(G) {
  const out = [], put = (x, z, up, k) => { const n = 9e4 + out.length * 3; out.push({ x, z, up, yaw: Math.atan2(T[0] - x, z - T[1]) + (rnd(n, 1) - .5) * .3, deep: 0, tall: 1.56 + .2 * rnd(n, 2) }); }, at = {};
  for (const c of G.city.relief?.all() || []) { if (Math.hypot(c.x - T[0], c.z - T[1]) > 90) continue; for (const f of c.L) { f.at(f.W / 2, at); if (Math.hypot(at.x - T[0], at.z - T[1]) > 46 || (T[0] - at.x) * at.nx + (T[1] - at.z) * at.nz < 0) continue; const was = f.L, L = forOwner(c.own, () => G.city.relief.dress(f, 1)); f.L = was;
    for (const q of L) { if (!/balcony|terrace/.test(q.id) || q.y < 2.4 || q.y > 13) continue; const w = q.o?.w ?? 1, n = Math.floor((w - .3) / .56); for (let i = 0; i < n; i++) { const k = out.length * 7 + i; if (rnd(k, 81) < .22) continue; f.at(q.x + (i - (n - 1) / 2) * .56 + (rnd(k, 82) - .5) * .1, at); const o = Math.max(.2, (q.o?.d ?? .45) - .2), x = at.x + at.nx * o, z = at.z + at.nz * o; if (Math.hypot(x - T[0], z - T[1]) < 40) put(x, z, (f.base ?? H(x, z)) + q.y + .06 - H(x, z)); } } } }
  const [cx, cz, s, c] = [32.65, 12.12, Math.sin(1.0739), Math.cos(1.0739)], y = H(cx, cz) + 4.7; for (const [a, b] of [[-7.4, -4.7], [-1.7, 7.2]]) for (let x = a; x <= b; x += .54) { if (rnd(x * 100 | 0, 83) < .1) continue; const X = cx + x * c + .55 * s, Z = cz - x * s + .55 * c; put(X, Z, y - H(X, Z)); } return out;
}
/** Where those of the tower itself wait, inside the ring that is kept free for them: the best places are the nearest to the middle. */
export function homes(n = 170) { const L = []; for (let i = 0; i < 9000 && L.length < n; i++) { const a = rnd(i, 71) * 2 * PI, r = Math.sqrt(rnd(i, 72)) * 4.25, x = T[0] + Math.sin(a) * r, z = T[1] + Math.cos(a) * r; if (Math.abs(off(a - HER)) < .3 && r > 2 || L.some(q => Math.hypot(q[0] - x, q[1] - z) < .5 - i / 60000)) continue; L.push([x, z, r]); } return L.sort((a, b) => a[2] - b[2]); }
