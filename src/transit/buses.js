// The buses of this minute, in the traffic. The timetable says where each one ought to be; the traffic (src/traffic.js) drives it there, with its lights, queues and people.
// A bus that is late drives a little faster, one that is early takes its time and waits at the stop. Whoever is more than a minute off is put right where nobody sees it.
//   buses.v   the vehicles, each with v.run (its trip) and v.route (its way)      v.halt   metres to where its front must stop      v.open 0..1   its doors
import { clamp, damp } from '../data.js';
import { Ways } from './bus/way.js';
import { T as NET, net, runs } from './timetable.js';
import { now } from './clock.js';
import { LED } from '../models/tmb_bus.js';
import { Real } from './bus/real.js';
import { BusRide } from './busride.js';
import { Stops } from './bus/stops.js';
import { Boarding } from './bus/boarding.js';
import { spec as SHORT } from '../models/tmb_bus.js';
import { spec as ARTIC } from '../models/tmb_bus_long.js';
const NOSE = 1.3, FAR = 262, LATE = 55; // metres from the stop's post to the front of the bus; how far away buses are kept; seconds
/** Lines that run with the long bus. The timetable does not say it. */
const LONG = new Set(['H8', 'H10', 'H12', 'H16', 'D20', 'D50', 'V15', 'X1']);
export const kindOf = L => /^A[12]$/.test(L.id) ? 'aerobus' : L.op === 'urba' ? 'vila_bus' : L.op === 'amb' ? 'amb_bus' : LONG.has(L.id) ? 'tmb_bus_long' : 'tmb_bus';
const A = {}, B0 = {}, F = {};

export class Buses {
  constructor({ traffic, streets, camera }) { this.eye = camera; this.t = traffic; this.s = streets; this.board = LED; this.runs = []; this.cur = 0; this.age = 9; this.by = new Map(); this.rails = []; this.stats = { put: 0, right: 0, off: [] }; traffic.buses = this; }
  async load(data) { this.ways = new Ways(data || await fetch('./data/transit/ways.json').then(r => r.json()), this.s); const S = this.s, lines = new Map(); for (const w of this.ways.all) for (const p of w.o.p) if (typeof p[1] === 'string' && S.one[p[0] >> 1] && !(p[0] & 1)) lines.set(p[0] >> 1, 1); this.t.against = this.against = lines; return this; }
  get v() { return [...this.t.v.filter(v => v.run), ...this.rails]; }
  /** The way of a trip in our streets, or null when its line never comes into the city. */
  way(r) { const P = r.pattern; return P.street === undefined ? P.street = this.ways.find(P.line.op, P.line.id, P.stops.map(q => q.id.slice(q.id.indexOf(':') + 1))) : P.street; }
  /** Where the timetable wants the front of the bus at second s, in metres along its way. */
  target(r, s) { r.move(s - r.base); const M = this.way(r).stops, P = r.pattern.at, i = Math.min(r.i, M.length - 2); return M[i] + (M[i + 1] - M[i]) * clamp((r.m - P[i]) / Math.max(1, P[i + 1] - P[i]), 0, 1); }
  /** Seconds the front at metre m is behind the timetable (early: less than nothing). */
  late(r, m, s) { const M = this.way(r).stops, R = r.R, n = M.length; let a = 0; while (a < n - 2 && M[a + 1] <= m) a++; const k = clamp((m - M[a]) / Math.max(1, M[a + 1] - M[a]), 0, 1), u = s - r.base, t = R.dep[a] + (R.arr[a + 1] - R.dep[a]) * k; return k < .02 && u > R.arr[a] && u < R.dep[a] ? 0 : u - t; }

  /** Which trips are under way. A few are looked at each frame, so that a thousand buses cost nothing. */
  before(dt, B, on, cold) {
    this.here = B; if (!this.ways?.ok || !on) return; this.jumped(dt, B); this.age += dt; if (this.age > 2 || cold) { this.age = 0; this.runs = runs(now(), { kind: ['bus'] }); }
    const T = this.t, s = now().s; this.by.clear(); for (const v of T.v) if (v.run) this.by.set(v.run.id, v); for (const v of this.rails) this.by.set(v.run.id, v);
    for (let i = 0, n = cold ? this.runs.length : Math.min(28, this.runs.length); i < n; i++) { const r = this.runs[this.cur++ % this.runs.length]; if (!this.by.has(r.id) && this.way(r) && s < r.base + r.R.arr[r.pattern.stops.length - 1]) this.bring(r, B, s, cold ? 24 : 105, !cold); }
    this.ride?.before(dt); for (const v of T.v) if (v.route) this.tend(v, dt, s, B);
    for (let i = this.rails.length - 1; i >= 0; i--) this.rail(this.rails[i], i, dt, s, B);
  }
  /** The clock has been put forward or back, or the game has rested: everything goes to its new place, only the bus she is in drives on as if nothing had happened. */
  jumped(dt, B) { const s = now().s, by = s - (this.was ?? s) - dt; this.was = s; if (Math.abs(by) < 45) return; const v = this.ride?.v; if (v?.run) v.run = Object.assign(Object.create(Object.getPrototypeOf(v.run)), v.run, { base: v.run.base + by }); this.reset(B); }
  /** Would nobody see a bus come or go at p? Behind the eye, or so far off that it is a dot. */
  hid(p) { const c = this.eye, x = p.x - c.position.x, z = p.z - c.position.z, d = Math.hypot(x, z), e = c.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, f = -(x * e[8] + z * e[10]) / l; return d > 225 || d > 30 && f < d * .2 - 9; }
  /** Sets a bus down where the timetable has it, if it is near enough to be of use and far enough not to appear out of nothing. must: she is waiting for this one, so it gets its place even in a crush. */
  bring(r, B, s, near, live, must) {
    const T = this.t, W = this.way(r), kind = kindOf(r.line), ti = T.types.findIndex(t => t.id === kind), k = T.types[ti]; if (!k?.fleet) return null; const m0 = this.target(r, s) + NOSE - k.L / 2; W.at(m0, A); const d = Math.hypot(A.x - B.x, A.z - B.z); if (d > FAR || d < near || live && !this.hid(A)) return null;
    for (const off of must ? [0, -14, 12, -28, 26, 0] : [0, -14, 12, -28, 26]) { const last = must && ++must > 6; const m = clamp(m0 + off, 0, W.long - 1); W.at(m, A); const q = W.seq[A.i], near2 = Math.hypot(A.x - B.x, A.z - B.z); if (near2 < near || live && !this.hid(A)) continue; if (q.P) { const v = this.make(r, ti, k, 0, 0, 1, m); v.rm = m; this.pose(v, 1); this.rails.push(v); return v; }
      const e = q.n >> 1, dir = q.n & 1 ? 1 : -1; if (!last && (this.s.sig.get(e) || []).some(o => { const g = (dir > 0 ? o.s : q.L - o.s) - A.s - k.L / 2; return g > -k.L && g < 3; })) continue; const v = this.make(r, ti, k, e, clamp(A.s, .1, q.L - .1), dir, m); v.ri = A.i; T.plan(v, k); T.pose(v, 1); const me = T.box(v); if (T.v.some(o => Math.hypot(o.x - v.x, o.z - v.z) < 26 && this.hits(me, T.box(o)))) { if (!last) continue; v.squeeze = 9; } k.n++; T.v.push(v); this.stats.put++; return v; }
    return null;
  }
  hits(a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], f = Math.abs(dx * a[2] + dz * a[3]), g = Math.abs(dz * a[2] - dx * a[3]); return f < a[4] + b[4] + 2.5 && g < a[5] + b[5] + .5; }
  make(r, ti, k, e, s, dir, m) { const v = this.t.fresh(ti, e, s, dir, A); v.lane = 1; v.max = Math.max(1, v.max || 1); v.run = r; v.route = this.way(r); v.halt = 99; v.open = 0; v.dwell = 0; v.color = 0xffffff; v.row = this.board.row(r.line.id, r.headsign); v.next = v.route.stops.findIndex(q => q + NOSE > m + k.L / 2 - .5); if (v.next < 0) v.next = v.route.stops.length; return v; }

  /** Metres along its way of the middle of the bus. */
  metre(v) { return v.rm !== undefined ? v.rm : v.route.seq[v.ri].m + v.s; }
  /** Before the traffic moves: how fast it should be, and how far it is to the stop. */
  tend(v, dt, s, B) {
    const T = this.t, k = T.types[v.t], m = this.metre(v), front = m + k.L / 2 - NOSE; v.metre = m; v.late = this.late(v.run, front, s); v.hurry = clamp(1 + v.late / 100, .5, 1.45); v.halt = this.serve(v, front, dt, s); if (!v.route) return; this.free(v, k, dt);
    if (Math.abs(v.late) > LATE && v !== T.aboard && !v.called && this.hid(v) && v.next < v.route.stops.length) { const w = v.route.at(this.target(v.run, s), F); if (this.hid(w)) { this.stats.right++; return this.away(v); } }
    const next = v.route.seq[v.ri + 1]; if (v.end && !v.way.length && v.route.seq[v.ri].L - v.s < k.L / 2 + 4) { if (next?.P) { T.v.splice(T.v.indexOf(v), 1); k.n--; v.rm = m; this.rails.push(v); } else if (v !== T.aboard && !next) this.rest(v); }
  }
  /** Nose to nose with a car in a narrow street, or side by side in a bend, each waiting for the other: after a while the car pulls over to the side and the bus squeezes past. */
  free(v, k, dt) {
    const T = this.t, knot = v.v < .2 && v.at === undefined && !!v.stay && (T.ring(v) || !v.stay.run && v.stay.v < .3 && Math.cos(v.stay.yaw - v.yaw) < .3 && !(v.held && v.lit <= v.gap + .01)); v.jam = v.v > .5 ? 0 : (v.jam || 0) + (knot ? dt : 0); if (v.jam > (v === T.aboard ? 12 : 25)) { v.squeeze = 6; v.jam = 0; }
    if (!(v.squeeze > 0)) return; v.squeeze -= dt; const s = Math.sin(v.yaw), c = Math.cos(v.yaw); for (const o of v.near || []) { if (o === v || o.gone || o.run) continue; const dx = o.x - v.x, dz = o.z - v.z, right = dx * c + dz * s, on = Math.abs(dx * s - dz * c); if (on < k.L / 2 + 3 && Math.abs(right) < k.w + T.types[o.t].w + .3) { const m = Math.sign(right || 1) * .7 * dt; T.nudge(o, c * m, s * m); } }
  }
  /** Stops, opens, waits, shuts. Returns the metres to where the front must stand. */
  serve(v, front, dt, s) {
    const R = v.route.stops, T = this.t; if (v.next >= R.length) return 99; let d = R[v.next] - front; const near = v.by && v.by.run && v.by.open > .2 && d < 16; // a second bus opens behind the first
    if (v.at === undefined) { if (d < -3 || d < 30 && this.ride && !this.ride.wants(v)) { v.next++; return 99; } if ((d < 1.1 || near) && v.v < .25) { v.at = v.next; v.dwell = 0; v.steps = 0; this.heard(v, 0); } return v.at === undefined ? d : 0; }
    v.dwell += dt; const last = v.at === R.length - 1, due = v.run.base + v.run.R.dep[v.at], wait = (v.hold || v.steps > 0) && v.dwell < 40, min = 6 + (v.hue * 3), go = !wait && v.dwell > min && (last || s > due - 4 || v.dwell > (v.at ? 45 : 600) && (v.late > -25 || (v.near || []).some(o => o.stay === v))); if (go) { v.shut = true; this.heard(v, 1); }
    if (!v.shut) v.open = clamp(v.open + dt / 1.3, 0, 1) * (v.dwell > .5 ? 1 : 0); else { v.open = Math.max(0, v.open - dt / 1.5); if (!v.open) { v.shut = false; v.gone1 = v.at; v.at = undefined; v.next++; if (last) { this.end(v); return 99; } } } return 0;
  }
  /** Doors: a breath of air and the leaves; shutting, three short notes before. */
  heard(v, shut) { const S = this.sound, d = this.here ? Math.hypot(v.x - this.here.x, v.z - this.here.z) : 99; if (!S?.m || d > 34) return; const g = 1 / (1 + (d / 7) ** 2); if (shut) for (const k of [0, .22, .44]) S.m.ping?.(1480, .1, .03 * g, 'sine', k); S.m.shot('grit0', { gain: .2 * g, rate: 1.9, bus: S.m.bike, send: .15, at: shut ? .6 : .1 }); S.m.shot('gear', { gain: .12 * g, rate: .5, bus: S.m.bike, send: .15, at: shut ? 1.7 : .9 }); }
  /** The last stop: everybody out, the sign says so, and it drives on until nobody looks. */
  end(v) { if (this.t.aboard === v) return; v.row = this.board.row('', 'Fora de servei'); v.run = v.route = null; v.halt = 99; v.hurry = 1; v.end = 0; v.open = 0; }
  rest(v) { if (this.hid(v)) this.away(v); }
  away(v) { const i = this.t.v.indexOf(v); if (i >= 0) this.t.drop(i); v.gone = 1; }

  /** Where there is no street of ours, in a yard, a tunnel or beyond the edge, a bus follows the line of the timetable by itself. */
  rail(v, i, dt, s, B) {
    const T = this.t, k = T.types[v.t], W = v.route, h = k.L * .3, front = v.rm + k.L / 2 - NOSE; if (Math.hypot(v.x - B.x, v.z - B.z) > 300 && v !== T.aboard) { this.rails.splice(i, 1); v.gone = 1; return; }
    v.metre = v.rm; v.late = this.late(v.run, front, s); v.halt = this.serve(v, front, dt, s); if (!v.run) { this.rails.splice(i, 1); v.gone = 1; return; } const want = Math.min(clamp(8.5 * (1 + v.late / 90), 4, 13), Math.sqrt(Math.max(0, v.halt - .4) * 2.2)), end = W.long - k.L / 2 - .5; v.v = clamp(want, v.v - 2.5 * dt, v.v + 1.1 * dt); if (v.v < .05 && want < .05) v.v = 0; const m = Math.min(v.v * dt, Math.max(0, end - v.rm)); v.rm += m; this.pose(v, 0, m); v.brake = damp(v.brake, want < v.v || v.v < .3 ? 1 : 0, 8, dt);
    const a = W.at(v.rm - k.L / 2, F), q = W.seq[a.i]; if (q.P || W.piece(v.rm + k.L / 2) !== a.i && W.seq[W.piece(v.rm + k.L / 2)].P) return; // all of it is on a street again
    W.at(v.rm, F); const p = W.seq[F.i]; if (p.P) return; const e = p.n >> 1; v.e = e; v.dir = p.n & 1 ? 1 : -1; v.s = F.s; v.ri = F.i; v.from = F.i && W.seq[F.i - 1].n !== undefined ? W.seq[F.i - 1].n : -1; v.way = []; v.turns = [null]; v.end = 0; v.side = v.pull = 0; const me = T.box(v); if (v !== T.aboard && T.v.some(o => Math.hypot(o.x - v.x, o.z - v.z) < 26 && this.hits(me, T.box(o)))) return; v.rm = undefined; v.gone = 0; v.hidden = false; T.plan(v, k); k.n++; this.rails.splice(i, 1); T.v.push(v);
  }
  /** Front and back axle on the way, as T.pose does it for the streets. */
  pose(v, snap, m = 0) {
    const T = this.t, W = v.route, h = T.types[v.t].L * .3, put = (d, o) => { W.at(clamp(v.rm + d, 0, W.long), o); const q = W.seq[o.i]; if (!q.P) T.lane(v, q.n, o.s, o); return o; }, f = put(h, A), k = snap ? 1 : 1 - Math.exp(-m / .9); if (snap) { const b = put(-h, B0); v.rx = b.x; v.rz = b.z; v.fx = f.x; v.fz = f.z; } else { v.fx += (f.x - v.fx) * k; v.fz += (f.z - v.fz) * k; }
    let dx = v.fx - v.rx, dz = v.fz - v.rz; const l = Math.hypot(dx, dz); if (l < .01) { dx = f.dx; dz = f.dz; } else { dx /= l; dz /= l; } v.rx = v.fx - dx * h * 2; v.rz = v.fz - dz * h * 2; v.x = (v.fx + v.rx) / 2; v.z = (v.fz + v.rz) / 2; v.yaw = Math.atan2(dx, -dz); v.B = T.box(v); v.hidden = !this.s.nearest(v.x, v.z, 22, 8); // under the hill, as in the Túnel de la Rovira
  }
  /** After the traffic has moved: doors, kneeling, and the buses off the street join the picture. */
  after(dt) { const T = this.t, V = [...T.v.filter(v => v.row !== undefined), ...this.rails], at = this.here || T.v[0]; this.board.tick(V); for (const v of V) { this.lean(v, dt); if (v.at !== undefined && at) this.boarding?.tend(v, T.types[v.t].doors || (T.types[v.t].L > 14 ? ARTIC.doors : SHORT.doors), dt, at); } if (!this.real || !at) return; this.real.choose(V, at.x, at.z, this.ride.v || this.keep); this.real.draw(this.clock = (this.clock || 0) + dt); this.ride.after(dt); this.stops?.update(dt, at.x, at.z); }
  /** The clock has jumped, or she is somewhere else: all buses near p go to where they ought to be now, also those in sight. run: one that must be there. */
  reset(p, run) { const T = this.t, mine = this.ride?.v; this.was = now().s; for (let i = T.v.length - 1; i >= 0; i--) if (T.v[i].row !== undefined && T.v[i] !== mine) T.drop(i); for (const v of this.rails) if (v !== mine) v.gone = 1; this.rails = this.rails.filter(v => v === mine); this.by.clear(); if (mine?.run) this.by.set(mine.run.id, mine); this.runs = runs(now(), { kind: ['bus'] }); this.age = 0; const s = now().s; if (run) this.bring(this.runs.find(r => r.id === run.id) || run, p, s, 0, false, 1); for (const r of this.runs) if (this.way(r) && !this.by.has(r.id) && !(run && r.id === run.id)) this.bring(r, p, s, 12); }
  lean(v, dt) { v.kneel = damp(v.kneel || 0, v.open > .05 && !v.shut ? 1 : 0, 2.2, dt); v.roll = -.022 * v.kneel; v.y = -.028 * v.kneel; v.state.open = v.open; }
}

/** Called once by src/transit/index.js. G: window.LDN */
export async function buses(G) { await net(); const B = G.buses = new Buses(G); await B.load(); G.traffic.lines = null; B.real = new Real(G); B.ride = new BusRide(G, B); B.sound = G.sound; B.boarding = new Boarding({ people: G.traffic.people, streets: G.streets }); B.stops = await new Stops(G).load(); return B; }
