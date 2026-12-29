// What grows and lies on the wild ground of the hills, near the rider: dry grass, low shrubs, agaves, stones. The ground itself is painted by lawn.js out of the same two functions, so grass stands where straw is painted and none on a trodden line.
import { hash, clamp } from '../data.js';
import { KERB } from '../ground.js';
import { reachFrom } from '../sticky.js';
import { wildAt, GROUND, WILD_REACH } from './woods.js';
export const TILE = 6, SMALL = 19; // side of a square; how far small tufts and stones reach
const S = Math.sin, step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** How far, in metres, the nearest trodden line is; about right below 6 m. */
export const trackAt = (x, z) => Math.abs(S(x * .047 + 1.9 * S(z * .031 + 4.96) + .6 * S(z * .083 + 3.33) + 2.13) + .35 * S(z * .057 - x * .021 + 3.87)) / .055;
/** How thick the grass is, 0..1. */
export const thickAt = (x, z) => step(-.75, .5, S(x * .21 + 1.3 * S(z * .17)) * S(z * .19 + 1.1 * S(x * .13 + 2)) + .45 * S(x * .53 + z * .31 + S(z * .47)) + .3 * S(x * 1.13 - z * .97 + S(x * .71)));
/** The same two for the shader: x metres to the trodden line, y how thick the grass is. */
export const WILD_GROUND = /* glsl */`
#ifndef WILD_GROUND
#define WILD_GROUND
vec2 wildAt(highp vec2 p) { return vec2(abs(sin(p.x * .047 + 1.9 * sin(p.y * .031 + 4.96) + .6 * sin(p.y * .083 + 3.33) + 2.13) + .35 * sin(p.y * .057 - p.x * .021 + 3.87)) / .055, smoothstep(-.75, .5, sin(p.x * .21 + 1.3 * sin(p.y * .17)) * sin(p.y * .19 + 1.1 * sin(p.x * .13 + 2.)) + .45 * sin(p.x * .53 + p.y * .31 + sin(p.y * .47)) + .3 * sin(p.x * 1.13 - p.y * .97 + sin(p.x * .71)))); }
#endif
`;
export class Wild {
  /** kinds: { grass, shrub, agave, pear, stones }: lists of the forest's kinds, one for each shape. */
  constructor(woods, kinds) { this.w = woods; this.s = woods.s; this.k = kinds; this.tiles = new Map(); this.later = new Map(); /* squares whose ground was not there yet: when to ask again */ }
  /** The agave or prickly pear on one square of 6 m, if there is one. Greenery makes those beside a road solid. */
  thorn(i, j) {
    const x = (i + hash(i + 5, j)) * TILE, z = (j + hash(j, i + 15)) * TILE, g = wildAt(x, z), e = hash(i + 25, j + 77), c = hash(j + 5, i * 3 + 5); if (!g || g === GROUND.lawn || g === GROUND.litter || g === GROUND.vine || e > .07 || trackAt(x, z) < 2.6) return; const on = this.s.surface(x, z); if (on !== 2 && on !== 3 || this.w.path(x, z, 2.2)) return;
    const pear = c <= .55, s = pear ? .9 + .9 * c : .6 + 7 * e; return { x, z, y: KERB + .012, yaw: hash(i * 7, j + 5) * 6.283, tint: hash(i + 5, j), phase: hash(j, i + 15), kind: (pear ? this.k.pear : this.k.agave)[0], sx: s, sy: s, wide: pear ? .5 * s : .3 * s };
  }
  /** Everything on one square of 6 m; null while its ground is not there yet. */
  tile(i, j) {
    const x0 = i * TILE, z0 = j * TILE, L = [], { grass, shrub, stones } = this.k; let any = 0; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [.5, .5]]) any |= wildAt(x0 + a * TILE, z0 + b * TILE); if (!any) return L; let blank = false;
    const lay = (gap, salt, f) => { const n = Math.round(TILE / gap); for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const I = i * n + a, J = j * n + b, p = hash(I + salt, J), q = hash(J, I + salt * 3), x = (I + p) * gap, z = (J + q) * gap, g = wildAt(x, z); if (!g || g === GROUND.lawn || g === GROUND.vine && (salt > 1 && salt < 4 || p > .3)) continue; const on = this.s.surface(x, z); if (on < 0) { blank = true; continue; } if (on !== 2 && on !== 3) continue; const o = f(x, z, g, hash(I + salt * 5, J + 77), hash(J + salt, I * 3 + 5)); if (o) L.push({ x, z, y: KERB + .012, yaw: hash(I * 7, J + salt) * 6.283, tint: p, phase: q, ...o }); } }, edge = (x, z) => { const d = trackAt(x, z); return this.w.path(x, z, 1.1) ? 0 : d; };
    const shade = g => g === GROUND.litter ? .3 : 1;
    lay(.43, 1, (x, z, g, e, c) => { const t = thickAt(x, z), d = trackAt(x, z), k = (.26 + .7 * t) * step(.4, 1.3, d) * shade(g) * (g === GROUND.bare ? .75 : 1); if (e > k || edge(x, z) < .45) return; const s = .6 + .75 * c * (.5 + t * .6); return { kind: grass[c < .62 ? 1 : 2], sx: s * 1.05, sy: s * (.75 + .5 * e), near: 1 }; });
    lay(1.2, 2, (x, z, g, e, c) => { const t = thickAt(x, z), d = trackAt(x, z), rim = step(.9, 1.7, d) * (1 - step(2.6, 6, d)), k = (.12 + .6 * t * t + .3 * rim) * step(.8, 1.4, d) * shade(g) * (g === GROUND.bare ? .8 : 1); if (e > k || edge(x, z) < .8) return; const s = .55 + .75 * c * c + .2 * t; return { kind: grass[c > .96 ? 3 : 0], sx: s, sy: s * (.8 + .5 * hash(Math.round(x * 9), Math.round(z * 9))) }; });
    lay(2, 3, (x, z, g, e, c) => { const d = trackAt(x, z); if (e > (g === GROUND.scrub ? .27 : g === GROUND.litter ? .12 : .1) * step(1.5, 2.6, d) || edge(x, z) < 1.5) return; const s = .55 + .7 * c; return { kind: shrub[Math.floor(e * 971) % shrub.length], sx: s * 1.08, sy: s }; });
    lay(1.5, 4, (x, z, g, e, c) => { if (e > .2 + .12 * (1 - thickAt(x, z))) return; const s = .5 + c * c * 1.1; return { kind: stones[Math.floor(e * 877) % stones.length], sx: s, sy: s * .9, y: KERB - .01, near: s < .95 }; });
    { const o = this.thorn(i, j); if (o) L.push(o); }
    return blank ? null : L;
  }
  /** A square that is ready, or made now. */
  made(i, j) { const k = i * 65536 + j; let L = this.tiles.get(k); if (!L && (L = this.tile(i, j))) this.tiles.set(k, L); return L; }
  /** Called every frame: makes two squares a little ahead of the reach, so that nobody waits for a whole row of them. */
  grow(x, z, rise) {
    if (reachFrom(WILD_REACH, rise) < WILD_REACH - 6) return; const n = Math.ceil((WILD_REACH + 12) / TILE), I = Math.floor(x / TILE), J = Math.floor(z / TILE), t = this.turn = (this.turn || 0) + 1; let left = 2;
    for (let j = J - n; j <= J + n; j++) for (let i = I - n; i <= I + n; i++) { const k = i * 65536 + j; if (this.tiles.has(k) || this.later.get(k) > t) continue; if (!this.made(i, j)) this.later.set(k, t + 90); if (!--left) return; }
  }
  /** What stands within reach of x, z, nearest first. */
  near(x, z, rise) {
    const R = reachFrom(WILD_REACH, rise), F = reachFrom(SMALL, rise), out = []; if (!R) return out; if (this.tiles.size > 900) { this.tiles.clear(); this.later.clear(); } const fresh = !this.at || Math.hypot(x - this.at[0], z - this.at[1]) > 20; this.at = [x, z];
    for (let j = Math.floor((z - R) / TILE); j <= (z + R) / TILE; j++) for (let i = Math.floor((x - R) / TILE); i <= (x + R) / TILE; i++) { const far = Math.hypot((i + .5) * TILE - x, (j + .5) * TILE - z) > 30, L = far && !fresh ? this.tiles.get(i * 65536 + j) : this.made(i, j); if (L) for (const o of L) { const d = Math.hypot(o.x - x, o.z - z); if (d < (o.near ? F : R)) { o.d = d; out.push(o); } } }
    return out.sort((a, b) => a.d - b.d);
  }
}
