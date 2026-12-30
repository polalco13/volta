import { U, clamp, angleTo } from '../../data.js';
import { rise } from '../../land.js';
import { isReady } from '../../outline.js';
import { CarBody, OWN, GROUND } from '../body.js';
import { CARS } from '../steal.js';
import { Under } from '../under.js';
import { Pilot } from '../race/pilot.js';
import { racingLine } from '../race/route.js';

const CLOSE = 62, SLOWLY = 8, LOOKS = [0, .22, -.22, .5, -.5, .95, -.95, 1.5, -1.5], SWAY = .7, WAIT = 2.2, HOPELESS = 4, GONE = 330, BEHIND = 185, HEAVY = 2700;
/** How strong a police car is beside the one it hunts. */
const FASTER = heat => .78 + heat * .12;
/** Where the cars of a box stand round a car that hardly moves: metres ahead and to the right of it. */
const BOX = [[-6, 0], [5.8, 0], [.4, -2.9], [.4, 2.9], [-5.4, 3.6], [-5.4, -3.6], [6.4, 3.2], [6.4, -3.2]];

/** A police car in a chase: the same physics as every other car. Far off it follows the streets with a Pilot; with the target in view it drives at the target itself, to ram it, to push its tail round, or to stand in its way. `item` is what src/traffic.js draws. */
export class Unit {
  /** at: { x, z, yaw, v }; way: how it gets to the target, from ways.js, or null; n: its number in this chase; heat: 1 to 5; prey: what the hunted car can do, as OWN in body.js. The first who come are a little slower than that, the last much faster. */
  constructor({ traffic, streets, obstacles, room, ask }, at, way, n, heat, prey = OWN) {
    Object.assign(this, { traffic, streets, obstacles, room, ask, n, heat }); const ti = traffic.types.findIndex(t => t.id === 'guardia_urbana'), T = traffic.types[ti], heavy = heat > 3 && n % 3 === 2; this.order = this.attackSide = null;
    this.body = new CarBody({ ...OWN, ...CARS.guardia_urbana, petrol: null, frontalArea: 2.6, mass: heavy ? HEAVY : 1820, push: Math.max(4, prey.push * FASTER(heat)), power: Math.max(62, prey.power * FASTER(heat)), top: Math.max(44, prey.top * (.9 + heat * .045)), grip: Math.max(1.02, prey.grip * (.96 + heat * .022)), hl: T.L / 2, hw: T.w, track: T.w * 1.72, front: T.L * .3, back: T.L * .31 }); this.body.frail = .22; this.body.tender = heavy ? 1 : 2.1; this.body.police = true;
    this.under = new Under(streets); this.skill = 1.04 + heat * .05; this.pilot = null; this.look = 0; this.turn = 0; this.still = this.back = this.lost = 0; this.asked = -9; this.sees = false; this.age = 0; this.seenFor = 0;
    this.item = { ...traffic.fresh(ti, 0, 0, 1, { x: 0, z: 0, dx: 0, dz: -1 }), color: 0xffffff, loose: this.body, chasing: true, racer: true, dirt: .1 }; this.item.state.siren = 1; this.body.vehicle = this.item; this.outline = { x: 0, z: 0, fx: 0, fz: -1, hl: T.L / 2, hw: T.w, v: 0, drive: true, body: this.body };
    this.body.place(at.x, at.z, at.yaw); this.body.vx = this.body.fx * (at.v || 0); this.body.vz = this.body.fz * (at.v || 0); if (way) this.follow(way); this.tell();
  }
  get dead() { return !!this.body.damage?.dead; }
  get x() { return this.body.x; } get z() { return this.body.z; }
  far(t) { return Math.hypot(t.x - this.body.x, t.z - this.body.z); }

  follow(way) { this.line = racingLine(way, this.streets); this.pilot = new Pilot(this.line, this.skill, this.n + 11); this.pilot.calm = 1e9; }
  /** Asks for the way to x, z anew, now and then; whoever is already on a good way keeps it. */
  async route(x, z, cutoff) {
    const c = this.body; if (this.asking || this.age - this.asked < WAIT) return; const end = this.line?.at(-1); if (end && this.pilot.i < this.line.length - 8 && Math.hypot(end.x - x, end.z - z) < 45) return; this.asking = true; this.asked = this.age;
    try { const w = await this.ask('way', { from: [c.x, c.z], to: [x, z], mode: 'siren', heading: c.yaw }); if (w && w.len > 14 && w.len < 2600 && this.order?.cutoff === cutoff) this.follow(w); } catch { /* the old way is still there */ } finally { this.asking = false; }
  }

  /** target: { x, z, vx, vz, fx, fz, speed, hl, hw, afoot }, or where it was last seen; known: is it in somebody's view? slot: its place in the box. */
  step(dt, target, others, known, slot) {
    this.age += dt; const c = this.body; if (this.dead) return this.wreck(dt);
    const cutoff = this.order?.cutoff, goal = cutoff || target, d = this.far(goal), direct = known && d < CLOSE && (d < 16 || this.streets.clear(c.x, c.z, goal.x, goal.z)); let h;
    if (direct) h = this.hunt(dt, target, d, slot); else { this.attackSide = null; this.route(goal.x + (goal.vx || 0) * 2.2, goal.z + (goal.vz || 0) * 2.2, cutoff); h = this.pilot ? this.road(dt, others, d) : { go: 0, brake: .3, steer: 0, hold: false, stick: true }; }
    this.drive(dt, h); if (c.speed < 1 && h.go && !(direct && d < 9)) this.jam = (this.jam || 0) + dt; else this.jam = Math.max(0, (this.jam || 0) - dt * 2); this.lost = Math.max(this.pilot && !direct ? this.pilot.lost : 0, this.jam);
  }
  road(dt, others, d) { this.pilot.pace = clamp(.96 + d / 620, 1, 1.24); if (this.pilot.i >= this.line.length - 4) return { go: 0, brake: .6, steer: 0, hold: false, stick: true }; return this.pilot.hands(dt, this.body, others, this.streets); }

  /** Straight at the target, round whatever is between. */
  hunt(dt, t, d, slot) {
    const c = this.body, rx = c.x - t.x, rz = c.z - t.z, ahead = rx * t.fx + rz * t.fz; let gx, gz, want;
    const place = (a, b) => { gx = t.x + t.fx * a - t.fz * b; gz = t.z + t.fz * a + t.fx * b; };
    if (t.afoot) { const l = Math.max(d, .1); gx = t.x + rx / l * 5.2; gz = t.z + rz / l * 5.2; want = clamp((d - 5.4) * 1.3, 0, 16); }
    else if (this.order) { gx = this.order.x; gz = this.order.z; want = this.order.speed; }
    else if (t.speed < SLOWLY) { place(...(this.heat === 1 ? [-6 - slot * 5, 0] : BOX[slot % BOX.length])); const g = Math.hypot(gx - c.x, gz - c.z); want = clamp(g * 1.25 + t.speed * .8, 0, 17); if (g < 1.5) want = t.speed; }
    else {
      const gap = 6 + slot * 5 + t.speed * .16, aligned = c.fx * t.fx + c.fz * t.fz > .6;
      place(aligned && ahead < 0 ? Math.max(ahead + 6, -gap + t.speed * .6) : -gap, 0);
      want = t.speed + clamp((d - gap) * 1.2, -8, 9 + this.heat * 4);
    }
    if ((this.look -= dt) <= 0) { this.look = .09; this.turn = this.pick(gx, gz); }
    const v = Math.max(0, c.v), sharp = Math.abs(this.turn); want = Math.min(want, sharp > 1.1 ? 7 : sharp > .55 ? 14 : 99, sharp > .16 ? Math.sqrt(11 * c.grip * Math.max(8, Math.hypot(gx - c.x, gz - c.z)) / (2 * sharp)) : 99);
    this.still = c.speed < 1.2 && want > 4 ? this.still + dt : Math.max(0, this.still - dt * 2); if (this.still > 1.1) { this.still = 0; this.back = 1.1 + (this.n % 3) * .25; }
    const steer = clamp(Math.atan2(2 * c.length * Math.sin(this.turn), Math.max(5, 5 + v * .45)) / c.lockAt(v), -1, 1); if (this.back > 0) { this.attackSide = null; this.back -= dt; return { go: 0, brake: 1, steer: -Math.sign(steer || 1) * .8, stick: true, hold: false }; }
    return { go: v < want ? clamp((want - v) * .5, .2, 1) : 0, brake: v > want + 1 ? clamp((v - want) * .3, .15, 1) : 0, steer, stick: true, hold: sharp > 1.2 && v > 9 };
  }
  /** The bearing, seen from the bonnet, that leads to x, z and is free of walls, posts and cars. */
  pick(x, z) {
    const c = this.body, to = angleTo(c.yaw, Math.atan2(x - c.x, c.z - z)), d = Math.hypot(x - c.x, z - c.z), far = Math.min(d, 7 + c.speed * .75); if (!isReady(c.x, c.z)) return to; let best = to, cost = Infinity;
    for (const o of LOOKS) { const a = c.yaw + to + o, free = this.room.open(c.x, c.z, Math.sin(a), -Math.cos(a), far, { r: c.hw * .92, low: true, mine: c }), k = Math.abs(o) * 1.4 + Math.abs(to + o - this.turn) * .25 + (free < far - .3 ? (1 - free / far) * 5 : 0); if (k < cost) { cost = k; best = to + o; } if (!o && free >= far - .3) break; }
    return best;
  }

  drive(dt, h) {
    const c = this.body, near = isReady(c.x, c.z), kind = near ? this.streets.surface(c.x, c.z) : 0, world = { kind, under: near ? this.under.look(c.x, c.z) : null, ground: GROUND[kind] || GROUND[0], wet: U.uWet.value, climb: rise(c.x, c.z, c.fx, c.fz, 1.4), limit: c.top }, n = Math.max(1, Math.ceil(c.speed * dt / .4));
    for (let i = 0; i < n; i++) { c.drive(dt / n, h, world); if (near) this.obstacles.settle(c, () => {}); } this.brake = h.brake > .3 || h.hold; this.tell();
  }
  /** Out of the chase: it rolls to a stop, and its lamps go dark. */
  wreck(dt) { this.order = this.attackSide = null; this.item.state.siren = 0; this.item.chasing = false; this.drive(dt, { go: 0, brake: .5, steer: this.turn > 0 ? .3 : -.3, stick: true, hold: true }); }
  tell() { const c = this.body, v = this.item, o = this.outline; if (c.fresh) c.rest(isReady(c.x, c.z) ? this.under : null); const R = c.ride; v.x = c.x; v.z = c.z; v.yaw = c.yaw; v.v = c.v; v.brake = this.order?.flash ?? (this.brake ? 1 : 0); v.y = R.y; v.pitch = R.pitch + c.pitch * SWAY; v.roll = -R.lean - c.lean * SWAY; o.x = c.x; o.z = c.z; o.fx = c.fx; o.fz = c.fz; o.v = c.v; }
  /** No use any more: too far behind, or stuck. */
  hopeless(d) { return d > GONE || d > BEHIND && !this.sees && this.age > 9 || this.lost > HOPELESS && d > 40; }
}
