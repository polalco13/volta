// A tower of the rehearsal, person by person: a pinya of rings round the baixos, the tronc on their shoulders, the pom de dalt, and the way each of them goes up and comes down.
// The order is the real one (Catalan Wikipedia, "Castell", "Pinya (castell)", "Pom de dalt", "Dosos", "Aixecador", "Enxaneta"): pinya, segons, terços, dosos, aixecador, enxaneta, aleta, and then all of it backwards. How many stand in the pinya and how long each of them takes is ESTIMATED.
// Nobody ever falls here: when a tower cannot be held, it is taken down in order.
import * as THREE from 'three';
import { rnd } from './figarot-people.js'; import { climb, crouch, dos, push, top, trunk } from './figarot-poses.js';
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const R0 = .43, STEP = 1.425; // how far each pillar stands from the middle, and from the soles of one to the shoulders that carry the next (for 1.75 m)

export class Tower {
  /** C: the colla; at: [x, y, z] in the frame of the room; world(x, y, z, yaw): into the world; o: { n pillars, high storeys, turn, gap: the angle where she stands } */
  constructor(C, S, at, o) { this.C = C; this.S = S; this.at = at; this.o = { n: 3, high: 6, turn: 0, ...o }; this.men = []; this.tier = []; this.tilt = 0; this.tall = 0; this.make(); }
  add(q) { const p = this.C.add(q); if (p) this.men.push(p); return p; }
  make() {
    const { n, high, turn } = this.o, ang = k => turn + k / n * 2 * PI; this.ang = ang; let y = 0, m = 1;
    // the tronc: big people below, light ones above
    for (let l = 0; l < high - 3; l++) { const tall = [1.76, 1.72, 1.66, 1.6, 1.56][l], u = tall / 1.75, L = this.tier[l] = { y, u, men: [], name: ['baix', 'segon', 'terç', 'quart', 'quint'][l] }, r = R0 - .015 * l; L.r = r; for (let k = 0; k < n; k++) L.men.push(this.add({ n: 1000 + m++, tall, wide: l ? .97 : 1.04, pose: trunk, live: 1, low: !l, hat: rnd(m, 1) < .75 ? 'band' : null, who: l ? undefined : ['office_man', 'chore_man', 'dad', 'polo_man'][k], arm: this.arms(n, r, u), knee: l ? 0 : .03, nod: l ? -.18 : -.5, L: l, k })); y += STEP * u; }
    // the pom de dalt: two, one, one, all with a helmet
    const u2 = 1.46 / 1.75, last = this.tier[high - 4], r = last.r, D = this.tier[high - 3] = { y, u: u2, men: [], name: 'dosos', r }; this.shoulder = r;
    for (let k = 0; k < 2; k++) D.men.push(this.add({ n: 1000 + m++, young: 1, tall: 1.46, pose: dos, live: 1, hat: 'helmet', gap: .34, open: n === 3 && !k ? .1 : (n === 3 ? r * Math.sqrt(3) / 2 - .07 : r * Math.SQRT1_2 - .07) / u2, k, L: high - 3 })); y += STEP * u2;
    const u3 = 1.2 / 1.75, A = this.tier[high - 2] = { y, u: u3, name: 'aixecador', men: [this.add({ n: 1000 + m++, young: 1, tall: 1.2, head: 1.2, pose: crouch, live: 1, hat: 'helmet', open: .27 / u3, L: high - 2, k: 0 })] }; this.tier[high - 1] = { y: A.y + .34, u: 1.14 / 1.75, name: 'enxaneta', men: [this.add({ n: 1000 + m++, young: 1, tall: 1.14, head: 1.22, pose: top, live: 1, hat: 'helmet', L: high - 1, k: 0 })] };
    this.top = this.tier[high - 1].y + .7;
    // the pinya: twelve rays, chest to back; the first ring reaches up to the segons
    this.ring = []; for (const [j, r1, m1] of [[0, .84, 12], [1, 1.19, 15], [2, 1.55, 19], [3, 1.92, 22]]) for (let i = 0; i < m1; i++) { const a = turn + (i + (j % 2) * .5) / m1 * 2 * PI + (j ? (rnd(i, j) - .5) * .09 : 0), off = Math.abs(Math.atan2(Math.sin(a - this.o.gap), Math.cos(a - this.o.gap))); if (j === 3 && (off < .75 || rnd(i, 9) < .2) || j === 2 && off < .2) continue; const p = this.add({ n: 2000 + j * 40 + i, pose: push, low: 1, a, r: r1 + (j ? (rnd(i, j + 5) - .5) * .06 : 0), up: j ? 1.56 + .1 * rnd(i, 6) : 1.98, far: j ? .4 : .3, bow: .25 + .75 * rnd(i, 7), side: (rnd(i, 8) - .5) * .5, lean: j ? .1 + .05 * j : .05, hat: rnd(i, j + 11) < .55 ? 'band' : null, tall: 1.58 + .22 * rnd(i, j + 2) }); if (p) { p.ring = j; this.ring.push(p); } }
    // one agulla in the middle, arms up
    const g = this.add({ n: 2900, pose: push, who: 'student_f', tall: 1.6, a: turn, r: .02, up: 1.95, far: .12, bow: 0, side: 0, lean: 0 }); if (g) { g.ring = -1; this.ring.push(g); }
    for (const p of this.ring) this.stand(p, p.r, p.a, 0, 0); this.rest();
  }
  /** Where the right hand lies: on the near shoulder of the neighbour, in the frame of whoever reaches. */
  arms(n, r, u) { const t = 2 * PI / n, x = r * Math.sin(t), z = -(r - r * Math.cos(t)), c = Math.cos(t), s = Math.sin(t); /* the neighbour's shoulder that is nearer: .15 along its own side */ return [(x - .13 * c) / u, 1.44, (z - .13 * s + .05) / u]; }
  /** Puts p at radius r and angle a (0: towards +z), y above the floor, looking to the middle (or turned by yaw). */
  stand(p, r, a, y, yaw = 0) { const s = this.sway(y), x = this.at[0] + Math.sin(a) * r + s[0], z = this.at[2] + Math.cos(a) * r + s[1], w = this.S.world(x, this.at[1] + y, z, -a + yaw); p.x = w.x; p.y = w.y; p.z = w.z; p.yaw = w.yaw; const d = this.sway(y + .8), e = this.sway(y), c = Math.cos(-a + yaw), q = Math.sin(-a + yaw), dx = (d[0] - e[0]) / .8, dz = (d[1] - e[1]) / .8; p.shear = this.tilt ? [dx * c + dz * q, -dx * q + dz * c] : null; }
  /** How far the tower stands out of true at height y: this.tilt is the metres at the top, this.lean the direction. */
  sway(y) { const t = this.tilt * Math.pow(clamp(y / this.top, 0, 1.1), 1.5), a = this.lean ?? 0; return [Math.cos(a) * t, Math.sin(a) * t + this.wob * Math.pow(clamp(y / this.top, 0, 1), 1.5)]; }
  wob = 0;
  /** Where a member of a storey stands when up. */
  place(p) { const T = this.tier[p.L], h = this.o.high, n = this.o.n; if (p.L < h - 3) return [T.r, this.ang(p.k), T.y, 0]; if (p.L === h - 3) return n === 3 ? p.k ? [T.r * .5, this.ang(0) + PI, T.y, 0] : [T.r * .82, this.ang(0), T.y, 0] : [T.r * .7, this.ang(0) + PI / 4 + p.k * PI, T.y, 0]; const a = n === 3 ? this.ang(0) : this.ang(0) + PI / 4; return [.0, a, T.y, PI / 2]; }
  /** Everybody in place: a whole tower, or only the first `up` storeys. */
  rest(up = 99) { this.tier.forEach((T, l) => T.men.forEach(p => { if (!p) return; const [r, a, y, yaw] = this.place(p); p.gone = l >= up; p.pose = l < this.o.high - 3 ? trunk : l === this.o.high - 3 ? dos : l === this.o.high - 2 ? crouch : top; this.stand(p, r, a, y, yaw); })); }
  dispose() { for (const p of this.men) this.C.drop(p); this.men.length = 0; }
}
