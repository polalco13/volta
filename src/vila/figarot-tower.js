// A tower of the rehearsal, person by person: a pinya of rings round the baixos, the tronc on their shoulders, the pom de dalt, and the way each of them goes up and comes down.
// The order is the real one (Catalan Wikipedia, "Pinya (castell)", "Pom de dalt", "Dosos", "Aixecador", "Enxaneta"): pinya, segons, terços, dosos, aixecador, enxaneta, aleta, and then all of it backwards. How many stand in the pinya, how fast they climb and by which steps is ESTIMATED.
// Nobody ever falls here: a tower that cannot be held is taken down in order ("intent desmuntat").
import { rnd } from './figarot-people.js'; import { climb, crouch, dos, push, top, trunk, watch } from './figarot-poses.js';
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, off = a => Math.atan2(Math.sin(a), Math.cos(a));
const R0 = .43, STEP = 1.425, PACE = .92; // how far each pillar stands from the middle; from the soles of one to the soles of the next (for 1.75 m); metres climbed in a second
const TALL = [1.76, 1.72, 1.66, 1.6, 1.56], NAME = ['baix', 'segon', 'terç', 'quart', 'quint'];

export class Tower {
  /** C: the colla; S: the room; at: [x, y, z] of the middle; o: { n pillars, high storeys, turn, gap: the angle at which she stands, homes: [[x, z], ...] where they wait } */
  constructor(C, S, at, o) { this.C = C; this.S = S; this.at = at; this.o = { n: 3, high: 6, turn: 0, gap: 0, ...o }; this.men = []; this.tier = []; this.ring = []; this.tilt = 0; this.lean = 0; this.wob = 0; this.state = 'home'; this.make(); }
  add(q) { const p = this.C.add(q); if (p) this.men.push(p); return p; }
  make() {
    const { n, high, turn, gap } = this.o; this.ang = k => turn + k / n * 2 * PI; let y = 0, m = 1; const tier = (y, tall, name, men) => { this.tier.push({ y, u: tall / 1.75, name, men: men.filter(Boolean) }); };
    // the tronc: big people below, light ones above
    for (let l = 0; l < high - 3; l++) { const tall = TALL[l], u = tall / 1.75, r = this.r = R0 - .015 * l; tier(y, tall, NAME[l], Array.from({ length: n }, (_, k) => this.add({ n: 1000 + m++, tall, wide: l ? .97 : 1.04, live: 1, low: 1, hat: rnd(m, 1) < .75 ? 'band' : null, who: l ? undefined : ['office_man', 'chore_man', 'dad', 'polo_man'][k], arm: this.arms(n, r, u), knee: l ? 0 : .03, nod: l ? -.18 : -.5, form: trunk, spot: [r, this.ang(k), y, 0], by: this.ang(k) }))); y += STEP * u; }
    // the pom de dalt: two, one, one, all with a helmet. In a tower of three one of the two stands straight on one pillar and the other astride the other two; in one of four each is astride two
    const r = this.r, u2 = 1.46 / 1.75, wide = (n === 3 ? r * Math.sqrt(3) / 2 : r * Math.SQRT1_2) / u2 - .07, a0 = n === 3 ? this.ang(0) : this.ang(0) + PI / 4; tier(y, 1.46, 'dosos', [0, 1].map(k => this.add({ n: 1000 + m++, young: 1, tall: 1.46, live: 1, low: 1, hat: 'helmet', gap: .34, open: n === 3 && !k ? .1 : wide, form: dos, spot: [n === 3 ? k ? r * .5 : r * .82 : r * .7, a0 + k * PI, y, 0], by: this.ang(k * (n === 3 ? 1 : 2)) }))); y += STEP * u2;
    tier(y, 1.2, 'aixecador', [this.add({ n: 1000 + m++, young: 1, tall: 1.2, head: 1.2, live: 1, low: 1, hat: 'helmet', open: .27 * 1.75 / 1.2, form: crouch, spot: [0, a0, y, PI / 2], by: this.ang(1) })]); tier(y + .34, 1.14, 'enxaneta', [this.add({ n: 1000 + m++, young: 1, tall: 1.14, head: 1.22, live: 1, low: 1, hat: 'helmet', form: top, spot: [0, a0, y + .34, PI / 2], by: this.ang(1), down: this.ang(0) })]); this.top = y + 1.04;
    // the pinya: chest to back in rings; the first reaches up to the segons. One place is left for her
    for (const [j, r1, m1] of [[0, .84, 12], [1, 1.19, 15], [2, 1.55, 19], [3, 1.92, 22]]) for (let i = 0; i < m1; i++) { const a = turn + (i + (j % 2) * .5) / m1 * 2 * PI + (j ? (rnd(i, j) - .5) * .09 : 0), d = Math.abs(off(a - gap)); if (j === 3 && (d < .8 || rnd(i, 9) < .2) || j === 2 && d < .24) continue; this.ring.push(this.add({ n: 2000 + j * 40 + i, low: 1, form: push, spot: [r1 + (j ? (rnd(i, j + 5) - .5) * .06 : 0), a, 0, 0], ring: j, up: j ? 1.56 + .1 * rnd(i, 6) : 1.98, far: j ? .4 : .3, bow: .25 + .75 * rnd(i, 7), side: (rnd(i, 8) - .5) * .5, lean: j ? .1 + .05 * j : .05, hat: rnd(i, j + 11) < .55 ? 'band' : null, tall: 1.58 + .22 * rnd(i, j + 2) })); }
    this.ring.push(this.add({ n: 2900, low: 1, form: push, who: 'student_f', tall: 1.6, ring: -1, spot: [.02, turn, 0, 0], up: 1.95, far: .12, bow: 0, side: 0, lean: 0 })); /* an agulla in the middle, arms up */ this.ring = this.ring.filter(Boolean);
    this.tier.forEach((T, l) => T.men.forEach(p => { p.L = l; p.trip = l ? this.way(p, p.by) : null; p.back = p.down !== undefined ? this.way(p, p.down) : p.trip; }));
    // where everybody waits: those who climb nearest
    const H = this.o.homes || [], all = [...this.tier.flatMap(T => T.men), ...this.ring.sort((a, b) => a.ring - b.ring)]; all.forEach((p, i) => { p.home = H[i] || [this.at[0] + Math.cos(i * 2.4) * (3 + i * .06), this.at[2] + Math.sin(i * 2.4) * (3 + i * .06)]; p.face = Math.atan2(this.at[0] - p.home[0], -(this.at[2] - p.home[1])) + (rnd(p.n, 21) - .5) * 1.5; p.s.gest = rnd(p.n, 22) < .3 ? .8 : 0; p.fold = rnd(p.n, 23) < .4; this.idle(p); });
  }
  /** Where the right hand lies: on the near shoulder of the neighbour, in the frame of whoever reaches. */
  arms(n, r, u) { const t = 2 * PI / n, c = Math.cos(t), s = Math.sin(t); return [(r * s - .13 * c) / u, 1.44, (r * c - r - .13 * s + .05) / u]; }
  /** The way up for one of them, along the pillar at angle a: [radius, height, how flat they lie] with the metres so far. */
  way(p, a) { const [r, a1, y] = p.spot, R = this.r + .33, P = [[2.3, 0, 0], [2.02, .55, 0], [1.8, 1.12, .55], [1.35, 1.3, 1], [1, 1.42, .7], [R, 1.75, 0]]; if (y > 2) P.push([R, y - .3, 0]); P.push([r, y, 0]); let l = 0; const L = P.map((q, i) => l += i ? Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) : 0); return { P, L, len: l, a, a1: a + off(a1 - a), r1: r }; }
  /** Puts p at radius r and angle a (0: towards +z), y above the floor, looking to the middle (turned by yaw). */
  stand(p, r, a, y, yaw = 0) {
    const s = this.sway(y), w = this.S.world(this.at[0] + Math.sin(a) * r + s[0], this.at[1] + y, this.at[2] + Math.cos(a) * r + s[1], -a + yaw); p.x = w.x; p.y = w.y; p.z = w.z; p.yaw = w.yaw; if (y < .5) { p.shear = null; return; }
    const d = this.sway(y + .8), c = Math.cos(-a + yaw), q = Math.sin(-a + yaw), dx = (d[0] - s[0]) / .8, dz = (d[1] - s[1]) / .8; (p.shear ??= [0, 0])[0] = dx * c + dz * q; p.shear[1] = -dx * q + dz * c;
  }
  /** How far the tower stands out of true at height y: tilt metres at the top towards lean, and a tremble across. */
  sway(y) { const k = Math.pow(clamp(y / this.top, 0, 1.1), 1.5), t = this.tilt * k, w = this.wob * k; return [Math.cos(this.lean) * t - Math.sin(this.lean) * w, Math.sin(this.lean) * t + Math.cos(this.lean) * w]; }
  idle(p) { const [x, z] = p.home, w = this.S.world(x, this.at[1] - .03, z, p.face); Object.assign(p, { x: w.x, y: w.y, z: w.z, yaw: w.yaw }); p.pose = p.s.gest ? null : watch; p.shear = null; p.at_ = [x, z]; p.mode = 'home'; }
  /** On foot from where p is to [x, z] in the room. */
  walk(p, x, z, dt, v = 1.35) { const [a, b] = p.at_, dx = x - a, dz = z - b, l = Math.hypot(dx, dz), m = v * dt; p.pose = null; p.s.gest = 0; if (l <= m) { p.at_ = [x, z]; this.C.step(p, 0, dt); return true; } p.at_ = [a + dx / l * m, b + dz / l * m]; const w = this.S.world(p.at_[0], this.at[1], p.at_[1], Math.atan2(dx, -dz)); p.x = w.x; p.y = w.y; p.z = w.z; p.yaw += off(w.yaw - p.yaw) * Math.min(1, dt * 9); this.C.step(p, v, dt); return false; }
  spotOf(p, r = p.spot[0]) { return [this.at[0] + Math.sin(p.spot[1]) * r, this.at[2] + Math.cos(p.spot[1]) * r]; }
  /** Whoever is u metres along a way. */
  along(p, W, u, dt) { const { P, L, len } = W; u = clamp(u, 0, len); let i = 1; while (i < L.length - 1 && u > L[i]) i++; const t = (u - L[i - 1]) / (L[i] - L[i - 1]), A = P[i - 1], B = P[i], last = i === L.length - 1 ? t : 0; p.way = u; p.flat = lerp(A[2], B[2], t); p.pose = climb; this.stand(p, lerp(A[0], B[0], t), lerp(W.a, W.a1, last), lerp(A[1], B[1], t)); }

  // ---- what they are asked to do
  gather() { this.state = 'gather'; this.t = 0; }
  rise() { this.state = 'rise'; this.t = 0; this.next = 1; }
  lower() { if (this.state !== 'lower') { this.state = 'lower'; this.t = 0; this.tier.forEach(T => T.men.forEach(p => { p.held = 0; })); } }
  /** Nobody is off the ground any more, the pinya may open. */
  open() { this.state = 'open'; this.t = 0; }
  get standing() { let h = 0; this.tier.forEach((T, l) => { if (l && T.men.every(p => p.mode === 'in')) h = Math.max(h, l); }); return h; }
  /** 0..1: how much of the tower stands or climbs. */
  get load() { let h = 0; for (const T of this.tier) for (const p of T.men) if (p.mode === 'in' || p.mode === 'up' || p.mode === 'down') h = Math.max(h, p.mode === 'in' ? T.y : Math.min(T.y, (p.u || 0) * .8)); return h / this.tier.at(-1).y; }
  /** calm 0..1: how fast one can climb now. Tells about it by this.on(what, name). */
  tick(dt, calm = 1) {
    this.t += dt; const S = this.state, all = this.men; if (S === 'home') return;
    if (S === 'gather') { let ready = 0; for (const p of [...this.ring, ...this.tier[0].men]) { if (p.mode === 'in') { ready++; continue; } const wait = p.L === 0 ? 0 : p.ring < 1 ? 1.1 + rnd(p.n, 31) * .8 : .9 + p.ring * 1.25 + rnd(p.n, 32) * 1.2; if (this.t < wait) continue; p.mode = 'walk'; const far = p.spot[0] + .5, [x, z] = this.spotOf(p, p.near ? p.spot[0] : far); if (this.walk(p, x, z, dt, p.near ? .8 : 1.7)) { if (!p.near) { p.near = 1; continue; } p.near = 0; p.mode = 'in'; p.pose = p.form; this.stand(p, ...p.spot); } } if (ready === this.ring.length + this.tier[0].men.length) { this.state = 'ready'; this.on?.('ready'); } }
    if (S === 'rise') { const T = this.tier[this.next], before = this.tier[this.next - 1]; if (T && !T.sent && (this.next === 1 ? this.t > .4 : before.men.every(p => p.mode === 'in' || p.trip.len - (p.u || 0) < 1.3))) { T.sent = 1; T.t = 0; this.on?.('climb', T.name, this.next); } if (T?.sent) { T.t += dt; if (T.men.every(p => p.mode === 'in')) { this.next++; this.on?.('up', T.name, this.next - 1); if (this.next === this.tier.length) { this.state = 'full'; this.on?.('full'); } } } for (const Q of this.tier) if (Q.sent) Q.men.forEach((p, i) => { if (p.mode !== 'in' && Q.t > i * .45) this.up(p, dt, calm); }); if (T?.sent && this.tier[this.next]?.sent) this.tier[this.next].t += 0; }
    if (S === 'lower') { let left = 0; for (let l = this.tier.length - 1; l > 0; l--) { const T = this.tier[l], above = this.tier.slice(l + 1).flatMap(Q => Q.men).filter(p => p.mode === 'in' || p.mode === 'up' || p.mode === 'down'), clear = above.every(p => p.mode === 'down' && (p.heightNow ?? 9) < T.y - .6); T.men.forEach((p, i) => { if (p.mode === 'in' || p.mode === 'up') { left++; if (clear && (p.held = (p.held || 0) + dt) > i * .4) { if (p.mode === 'in') { p.u = p.back.len; this.on?.('down', T.name, l); } else p.back = p.trip; p.mode = 'down'; } else if (p.mode === 'up') this.along(p, p.trip, p.u, dt); } else if (p.mode === 'down') { left++; p.u -= dt * PACE * 1.25 * calm; const q = p.back; this.along(p, q, p.u, dt); p.heightNow = this.heightOf(q, p.u); if (p.u <= 0) { p.mode = 'off'; const a = q.a, r = 2.3; p.at_ = [this.at[0] + Math.sin(a) * r, this.at[2] + Math.cos(a) * r]; } } }); } if (!left) { this.state = 'down'; this.on?.('landed'); } }
    if (S === 'lower' || S === 'open' || S === 'down') { let out = 0; for (const p of all) { if (p.mode === 'home') { out++; continue; } if (p.mode === 'in' && S === 'open' && this.t > (p.L === 0 ? 2.6 : 2.2 - Math.max(0, p.ring) * .7 + rnd(p.n, 33))) { p.mode = 'off'; p.at_ = this.spotOf(p); } if (p.mode === 'off' && this.walk(p, ...p.home, dt)) { p.home[2] = 1; const w = p.face; this.idle(p); p.face = w; } } if (out === all.length) { this.state = 'home'; this.tier.forEach(T => { T.sent = 0; }); this.men.forEach(p => { p.u = 0; p.back = p.down !== undefined ? this.way(p, p.down) : p.trip; }); this.on?.('home'); } }
    // those who stand up there go with the tower
    for (const T of this.tier) for (const p of T.men) if (p.mode === 'in' && p.L) this.stand(p, ...p.spot);
  }
  heightOf({ P, L }, u) { let i = 1; while (i < L.length - 1 && u > L[i]) i++; return lerp(P[i - 1][1], P[i][1], clamp((u - L[i - 1]) / (L[i] - L[i - 1]), 0, 1)); }
  up(p, dt, calm) { if (p.mode !== 'up') { const a = p.trip.a, r = 2.3; if (this.walk(p, this.at[0] + Math.sin(a) * r, this.at[2] + Math.cos(a) * r, dt, 1.9)) { p.mode = 'up'; p.u = 0; } return; } p.u += dt * PACE * calm; if (p.u >= p.trip.len) { p.mode = 'in'; p.pose = p.form; p.wing = 0; this.stand(p, ...p.spot); return; } this.along(p, p.trip, p.u, dt); }
  /** The whole tower at once, for pictures. */
  whole() { for (const p of this.men) { p.mode = 'in'; p.pose = p.form; this.stand(p, ...p.spot); } this.state = 'full'; }
  clear() { for (const p of this.men) this.C.drop(p); this.men.length = 0; }
}
