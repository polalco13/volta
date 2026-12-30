import { Gearbox } from './gearbox.js';

/** How a car moves: a body on four springs, four tyres that load up and let go little by little, motors, brakes, and what a blow does to it. Metres, seconds, radians, kilograms. Yaw is a compass bearing, so a positive spin turns right. No three.js, no page. */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const GRAVITY = 9.81, STEP = 1 / 240, AIR_KG_M3 = 1.225;
/** push: strongest acceleration, power: watts a kilo, top: metres a second, brake: what the pedal asks for, grip: of a tyre that carries its share of the car at rest. */
export const OWN = { mass: 1828, hl: 2.36, hw: .925, track: 1.584, front: 1.4, back: 1.475, cd: .219, frontalArea: 2.34, push: 7.42, power: 142, top: 201 / 3.6, brake: 11.4, grip: 1.16, lock: .58, reverse: 9 };
/** How much a tyre holds on each surface of streets.surface(), and how much the ground slows it: road, pavement, grass, gravel, sand; the last is for where nothing is known. */
export const GROUND = [[1, 0], [.97, .1], [.5, 1.3], [.68, .9], [.52, 2.6]];
/** Metres from the hub to the road. */
export const RADIUS = .3353;
/** Springs, newtons and metres, front and rear: in and out are the dampers, bar ties left to right, roll is how much of a side force goes past the springs. high: the centre of mass, hub: kilos of a wheel, tyre: its own spring, anti: how much of a dive the arms hold back. */
const RIDE = { high: .5, spring: [27000, 31000], in: [1700, 1900], out: [3000, 3300], bar: [15000, 8000], roll: [.2, .28], hub: 42, tyre: 235000, soft: 1700, anti: .2, bump: .07, stop: 180000, droop: .1, pitch: 1.5, lean: .36 };
/** Tyres. along, across: the slip at which one holds most, forwards and sideways (front, rear); lag: metres rolled until a side force has built up; heavy: grip lost when the load doubles; round: kg m2 of a wheel. */
const TYRE = { along: .1, across: [.13, .112], lag: .3, heavy: .1, round: 1.5 };
/** How a hand on the keys turns the wheel, slow and at 130 km/h: a second to and from full lock, and the bend of the first bit. */
const steering = k => ({ out: [5 * k, 3 * k], home: [9 * k, 7.5 * k], stick: 20 * k, rate: 3 * k });
const HAND = steering(1), QUICK = steering(1.65), BEND = 1.2;
const SPIN_UP = [.9, 1.15], SKID = 1.05, HOLD = 3600, SLOW = 3;
const DEFAULTS = { radius: RADIUS, wheelInertia: TYRE.round, rearShare: .62, regen: 1.2, regenPower: Infinity, rearSteer: 0, powerFade: 0, sideRatio: 1 };
/** What is left of the grip when a tyre slips so many times as far as where it holds most. */
const tyre = slip => Math.sin(1.45 * Math.atan(1.89 * slip));

export class CarBody {
  constructor(spec = OWN) {
    Object.assign(this, DEFAULTS, spec);
    this.steering = HAND;
    this.gearbox = spec.petrol ? new Gearbox(spec.petrol) : null;
    this.drift = this.lift = this.rearChange = 0;
    this.highGear = false;
    this.suspension = spec.suspension ? { ...RIDE, ...spec.suspension } : RIDE;
    this.spec = spec; this.length = this.front + this.back; this.inertia = this.mass * (this.hl * this.hl + this.hw * this.hw) / 3 * .88;
    this.x = this.z = this.yaw = this.vx = this.vz = this.spin = this.steer = this.hand = this.gas = this.pedal = this.held = this.push2 = this.side2 = 0; this.pull = 0; this.damage = null; this.turn();
    this.pitch = this.lean = this.heave = this.slip = this.scrub = 0; this.ride = { y: 0, pitch: 0, lean: 0 }; this.y = this.vy = this.nose = this.vnose = this.tip = this.vtip = 0;
    const balance = spec.frontLoad ?? this.back / this.length;
    this.wheels = [[1, -1], [1, 1], [-1, -1], [-1, 1]].map(([a, b]) => ({
      a: a > 0 ? this.front : -this.back, b: b * (a > 0 ? this.track : this.rearTrack ?? this.track) / 2,
      arm: this.length * (a > 0 ? 1 - balance : -balance),
      radius: a > 0 ? this.radius : this.rearRadius ?? this.radius, rest: this.mass * GRAVITY * (a > 0 ? balance : 1 - balance) / 2,
      sideRatio: this.sideRatio, steer: 0, turn: 0, rate: 0, load: 1, slip: 0, ground: 0, up: 0, y: 0, vy: 0, n: 0, side: 0, along: 0, far: 0
    })); this.fresh = true;
  }
  /**
   * What the wheels and the springs do, for everything that draws, sounds or smokes. `wheels` are front left, front right, rear left, rear right, each with
   * a, b: metres ahead of the middle and to the right of it; arm: metres ahead of the centre of mass; steer: radians, right is positive; turn, rate: radians rolled so far and a second, 0 for a locked wheel;
   * load: weight on it, 1 at rest, 0 in the air; slip: metres a second the rubber scrapes over the ground, 0 while it holds; ground: the kind of streets.surface() under it; up: metres its spring is pushed in from rest; y: metres its hub stands above where it is on a level road.
   * `ride` is the plane the car stands on, calmed: its height `y`, `pitch` and `lean`. The body on its springs, over that plane: `pitch` (nose up) and `lean` (right side down) in radians, `heave` in metres (up).
   */
  settle(dt, { kind = 0, under } = {}) {
    const [p, q, r, s] = this.wheels, R = this.ride, k = 1 - Math.exp(-dt * 18), half = p.a - r.a, wide = (q.b - p.b) * 2;
    R.y += ((p.y + q.y + r.y + s.y) / 4 - (p.a + r.a) / 2 * R.pitch - R.y) * k; R.pitch += ((p.y + q.y - r.y - s.y) / 2 / half - R.pitch) * k; R.lean += ((p.y + r.y - q.y - s.y) / wide - R.lean) * k;
    this.pitch = this.nose - R.pitch; this.lean = this.tip - R.lean; this.heave = this.y - R.y; this.slip = this.scrub = 0;
    for (const w of this.wheels) {
      if (!under) w.ground = kind;
      w.turn += w.rate * dt; w.up = w.y - this.y - w.a * this.nose + w.b * this.tip; w.load = w.n / w.rest; w.slip = w.n > 0 && w.far > .8 ? Math.hypot(w.along, w.across) * ease(.8, 1.15, w.far) : 0;
      const out = Math.max(0, Math.abs(w.side) - (w.a > 0 ? .16 : .13)) * ease(3, 7, this.speed) / 2; if (w.a > 0) this.scrub += out; else this.slip += out;
    }
  }
  turn() { this.fx = Math.sin(this.yaw); this.fz = -Math.cos(this.yaw); }
  place(x, z, yaw) { this.gearbox?.reset(); this.drift = this.lift = this.rearChange = 0; this.highGear = false; this.x = x; this.z = z; this.yaw = yaw; this.clear = null; this.stuckFor = 0; this.vx = this.vz = this.spin = this.steer = this.hand = this.gas = this.pedal = this.held = this.push2 = this.side2 = 0; this.turn(); this.fresh = true; }
  /** Stands still on its springs on the ground there is. under: see under.js; without it the ground is level. */
  rest(under) {
    let y = 0, pitch = 0, lean = 0; for (const w of this.wheels) { const x = this.x + this.fx * w.a - this.fz * w.b, z = this.z + this.fz * w.a + this.fx * w.b; w.ground = under ? under.kind(x, z) : 0; w.y = under ? under.height(x, z, w.ground) : 0; w.vy = w.side = w.along = w.across = w.far = w.steer = 0; w.rate = (this.v - this.spin * w.b) / w.radius; w.n = w.rest; y += w.y / 4; pitch += Math.sign(w.a) * w.y / 2 / this.length; lean -= w.y / 4 / w.b; }
    y -= (this.front - this.back) / 2 * pitch; Object.assign(this.ride, { y, pitch, lean }); this.y = y; this.nose = pitch; this.tip = lean; this.vy = this.vnose = this.vtip = 0; this.fresh = false; this.settle(0, { under });
  }
  /** Metres a second forwards, and to the right. */
  get v() { return this.vx * this.fx + this.vz * this.fz; }
  get slide() { return this.vz * this.fx - this.vx * this.fz; }
  get speed() { return Math.hypot(this.vx, this.vz); }

  assist(focused, recovery) {
    this.steering = focused ? QUICK : HAND;
    this.wheels[2].sideRatio = this.wheels[3].sideRatio = this.sideRatio * (1 + .3 * recovery);
  }

  /** How far the front wheels turn at most at u metres a second: as much as the tyres can use, and a little more. */
  lockAt(u, most = this.grip * this.sideRatio * GRAVITY) { return clamp(Math.atan(this.length * most * .95 / Math.max(u * u, 1)) + TYRE.across[0] * .65, 0, this.lock); }

  /**
   * hands: { go, brake: 0..1, steer: -1..1, hold: the handbrake, drift: allow powered slides, stick: steer is where a stick or a driver holds the wheel, not a key }.
   * world: { ground: [grip, drag] or under: a ground for each wheel, see under.js, wet: 0..1, climb: rise of the road ahead, limit: metres a second it may not pass }.
   */
  drive(dt, hands, world) {
    this.driveTime = (this.driveTime ?? 0) + dt;
    const n = Math.max(1, Math.ceil(dt / STEP - 1e-6)), h = dt / n; this.lasted = dt; if (this.fresh) this.rest(world.under);
    for (let i = 0; i < n; i++) this.tick(h, hands, world);
    this.settle(dt, world);
  }
  /** Turns the front wheels. Keys: the hand goes out quickly in town and slower at speed, and home faster still. In a slide the wheel follows the way the car goes, as it does by itself in a real car, so that the slide can be held. */
  wheel(h, steer, stick, u, back, most) {
    const response = this.steering, fast = clamp(Math.abs(u) / 36, 0, 1), side = Math.atan2(back, Math.max(Math.abs(u), 3));
    if (stick) this.hand += (steer - this.hand) * Math.min(1, h * response.stick); else { const [a, b] = steer === 0 || steer * this.hand < 0 ? response.home : response.out; this.hand += clamp(steer - this.hand, -h * lerp(a, b, fast), h * lerp(a, b, fast)); }
    const wish = Math.sign(this.hand) * Math.abs(this.hand) ** (stick ? 1 : BEND) * this.lockAt(u, most), help = u > 0 ? Math.sign(side) * Math.max(0, Math.abs(side) - .07) * (stick ? .6 : .95) * lerp(1, .3, this.held) * ease(3, 7, u) : 0;
    this.steer += clamp(clamp(wish + help + this.pull * ease(1, 8, Math.abs(u)), -this.lock, this.lock) - this.steer, -response.rate * h, response.rate * h); return wish;
  }
  tick(h, { go = 0, brake = 0, steer = 0, hold = false, stick = false, drift = false }, { ground = GROUND[0], under = null, wet = 0, climb = 0, limit = this.top }) {
    const W = this.wheels, { fx, fz, mass, length, suspension, wheelInertia } = this, u = this.v, s = this.slide, fast = Math.abs(u), hold4 = this.grip * lerp(1, .78, wet), most = hold4 * this.sideRatio * GRAVITY * (under ? ((GROUND[W[0].ground] || GROUND[0])[0] + (GROUND[W[1].ground] || GROUND[0])[0]) / 2 : ground[0]);
    this.held = hold ? 1 : Math.max(0, this.held - h / .35);
    if (this.gearbox && go > this.gas) this.gas += (go - this.gas) * Math.min(1, h * 10);
    else this.gas += clamp(go - this.gas, -h * 14, h * (this.response ?? 9));
    this.pedal += clamp(brake - this.pedal, -h * 14, h * 10);
    const sideways = Math.abs(s) / Math.max(fast, 3);
    const slide = drift && u > 0 && !brake ? ease(4, 10, u) * (1 - ease(27, 44, u)) * ease(.4, .94, this.gas) * Math.max(ease(.35, .9, Math.abs(steer)), ease(.09, .25, sideways)) : 0;
    this.drift += (slide - this.drift) * Math.min(1, h * (slide > this.drift ? 7 : 5));
    const rearShare = lerp(this.rearShare, Math.max(this.rearShare, .86), this.drift);
    const wish = this.wheel(h, steer, stick, u, s + this.spin * W[2].arm, most), backwards = brake > 0 && !go && u < .4, onward = go > 0 && u > -.4;
    const thrust = this.gearbox?.step(h, this, u, s, brake, hold);
    if (this.rearShift) {
      const high = u > this.rearShift * (this.highGear ? .66 : 1);
      if (high !== this.highGear) this.rearChange = .14;
      this.highGear = high;
      this.rearChange = Math.max(0, this.rearChange - h);
    }
    let ask = 0, slow = 0;
    if (onward) {
      const power = this.power * (1 - this.powerFade * ease(27, 55, fast));
      const change = this.rearChange ? 1 - .26 * rearShare * Math.sin(Math.PI * this.rearChange / .14) : 1;
      ask = (thrust ?? this.gas * Math.min(this.push, power / Math.max(fast, 1)) * change) * (1 - ease(limit - .05, limit, u));
    } else if (go > 0) slow = go * this.brake;
    if (backwards) ask = -brake * 4.2 * (1 - ease(this.reverse - 2, this.reverse, -u)); else if (brake > 0) slow = this.pedal * this.brake;
    this.lift = go || brake ? 0 : Math.min(1, this.lift + h * 8);
    if (!go && !brake) {
      const resist = this.gearbox ? (this.gearbox.shift ? 0 : .35 + 1.45 * this.gearbox.rpm / this.petrol.red) : Math.min(this.regen, this.regenPower / Math.max(fast, 1));
      ask = -Math.sign(u) * resist * ease(.4, 5, fast) * (this.voice || this.gearbox ? this.lift : 1);
    }
    if (u > limit) slow = Math.max(slow, clamp((u - limit) * 2.5, 0, this.brake * .8)); if (hold) ask = Math.min(ask, 0);
    let X = 0, Y = 0, M = 0, up = 0, nod = 0, rock = 0, sum = 0, down = 0; for (const w of W) { sum += w.n; if (w.n > 0) down += .25; } sum = Math.max(sum, 1);
    const rearRatio = this.rearSteer ? this.rearSteer / this.lock * lerp(-1, .3, ease(4, 22, fast)) : 0;
    const frontTan = Math.tan(this.steer), rearTan = Math.tan(this.steer * rearRatio), slope = (frontTan - rearTan) / length;
    for (let i = 0; i < 4; i++) {
      const w = W[i], radius = w.radius, front = i < 2, x = this.x + fx * w.a - fz * w.b, z = this.z + fz * w.a + fx * w.b, k = front ? 0 : 1; let [hard, drag] = ground, floor = 0;
      if (under) { w.ground = under.kind(x, z); [hard, drag] = GROUND[w.ground] || GROUND[0]; floor = under.height(x, z, w.ground) + under.rough(x, z, w.ground); }
      w.steer = Math.atan((front ? frontTan : rearTan) / (1 - slope * w.b)); const c = Math.cos(w.steer), d = Math.sin(w.steer), uw = u - this.spin * w.b, sw = s + this.spin * w.arm, along = uw * c + sw * d, across = sw * c - uw * d, low = Math.max(Math.abs(along), SLOW);
      const n = w.n = clamp(w.rest + suspension.tyre * (floor - w.y) - suspension.soft * w.vy, 0, w.rest * 5), beside = W[i ^ 1], mu = hold4 * hard * clamp(1 - TYRE.heavy * (n / w.rest - 1), .6, 1.09) * n;
      const roll = low * h / TYRE.lag; w.side += (Math.atan2(across, low) - w.side) * roll / (1 + roll); const far = Math.tan(w.side) / TYRE.across[k], keep = t => { const r = Math.hypot(t, far); return mu * tyre(r) / Math.max(r, 1e-4); };
      const share = (front ? 1 - rearShare : rearShare) * lerp(.5, n / Math.max(n + beside.n, 1), .6), at = (w.rate * radius - along) / low / TYRE.along; let pull = ask * mass * share * radius;
      if (pull * u >= 0) { const t = front ? SPIN_UP[0] : lerp(SPIN_UP[0], SPIN_UP[1], Math.min(1, Math.abs(this.hand) + (1 - ease(2, 9, fast)))), m = keep(t) * t * radius, over = at * Math.sign(pull) - t; pull = Math.sign(pull) * Math.min(Math.abs(pull), m + 40) * clamp(1 - over, 0, 1); }
      let stop = slow * mass * radius * n / sum; if (stop > 0 && fast > 2) { const over = -at * Math.sign(along) - SKID; stop = Math.min(stop, keep(SKID) * SKID * radius * 1.04) * clamp(1 - over * 1.6, .1, 1); } if (hold && !front) stop += HOLD; if (go > 0 && u < -.4 || !go && !backwards && !(fast > .5)) stop += 200;
      const stiff = keep(at) / TYRE.along / low, turn = 1 + h / wheelInertia * radius * radius * stiff, rate = (w.rate + h / wheelInertia * (pull + radius * stiff * along)) / turn, stopped = stop * h / wheelInertia / turn; w.rate = Math.abs(rate) <= stopped ? 0 : rate - Math.sign(rate) * stopped;
      const slip = (w.rate * radius - along) / low / TYRE.along, held = keep(slip); w.far = Math.hypot(slip, far); w.along = w.rate * radius - along; w.across = across;
      const f = held * slip - Math.sign(along) * Math.min(1, Math.abs(along)) * (n * .012 + drag * mass / 4), g = -held * far * w.sideRatio * (front ? 1 : 1 - .24 * this.drift), fxw = f * c - g * d, fyw = f * d + g * c; X += fxw; Y += fyw; M += w.arm * fyw - w.b * fxw;
      const corner = this.y + w.a * this.nose - w.b * this.tip, vc = this.vy + w.a * this.vnose - w.b * this.vtip, push = w.y - corner, dv = w.vy - vc, other = beside.y - this.y - beside.a * this.nose + beside.b * this.tip;
      let p = suspension.spring[k] * push + (dv > 0 ? suspension.in : suspension.out)[k] * dv + suspension.bar[k] * (push - other); if (push > suspension.bump) p += suspension.stop * (push - suspension.bump);
      const force = Math.max(p, -w.rest) - Math.sign(w.a) * suspension.anti * fxw * suspension.high / length * 2 - Math.sign(w.b) * suspension.roll[k] * fyw * suspension.high / Math.abs(w.b);
      w.vy += (n - w.rest - force) / suspension.hub * h; w.y += w.vy * h; if (w.y - corner < -suspension.droop) { w.y = corner - suspension.droop; w.vy = Math.max(w.vy, vc); } else if (w.y - corner > suspension.droop * 1.3) { w.y = corner + suspension.droop * 1.3; w.vy = Math.min(w.vy, vc); }
      up += force; nod += w.a * force; rock -= w.b * force;
    }
    const sprung = mass - 4 * suspension.hub; this.vy += up / sprung * h; this.vnose += (nod + X * suspension.high) / (mass * suspension.pitch) * h; this.vtip += (rock - Y * suspension.high) / (mass * suspension.lean) * h; this.y += this.vy * h; this.nose += this.vnose * h; this.tip += this.vtip * h;
    this.spin += (M / this.inertia + this.steady(u, s, wish, most, stick, rearRatio) * down) * h;
    const airDrag = .5 * AIR_KG_M3 * this.cd * this.frontalArea * u * fast;
    const along = (X - airDrag) / mass - GRAVITY * climb * (fast < .5 && !go && !backwards ? 0 : 1), across = Y / mass; this.vx += (fx * along - fz * across) * h; this.vz += (fz * along + fx * across) * h;
    if (!go && !backwards && this.speed < .12 && (brake || hold || Math.abs(climb) < .3)) { this.vx = this.vz = this.spin = 0; for (const w of W) w.rate = 0; }
    this.push2 += (along - this.push2) * Math.min(1, h * 9); this.side2 += (across - this.side2) * Math.min(1, h * 9);
    this.roll(h);
  }
  /** The helping hand, radians a second squared: draws the turn of the car to what the wheels ask for, and the nose back to where it goes. Little of it with the handbrake on, less for a stick. */
  steady(u, s, wish, most, stick, rearRatio = 0) {
    const low = Math.max(Math.abs(u), 4), want = clamp(u * (Math.tan(wish) - Math.tan(wish * rearRatio)) / this.length, -most / low, most / low), side = u > 2 ? Math.atan2(s, u) : 0, k = ease(2, 7, Math.abs(u)) * (stick ? .6 : 1);
    const loose = Math.max(this.held, this.drift * .62);
    return k * ((want - this.spin) * lerp(3.6, 1.2, loose) + Math.sign(side) * clamp((Math.abs(side) - lerp(.14, .5, loose)) * 16, 0, 6.5));
  }
  roll(h) { this.x += this.vx * h; this.z += this.vz * h; this.yaw += this.spin * h; this.turn(); }

  /** How fast the point at x, z of the car moves. */
  at(x, z) { const rx = x - this.x, rz = z - this.z; return [this.vx - this.spin * rz, this.vz + this.spin * rx]; }
  kick(jx, jz, x, z) { this.vx += jx / this.mass; this.vz += jz / this.mass; this.spin += ((x - this.x) * jz - (z - this.z) * jx) / this.inertia; this.vnose = clamp(this.vnose + (jx * this.fx + jz * this.fz) * .1 / this.mass, -.7, .7); this.vtip = clamp(this.vtip - (jz * this.fx - jx * this.fz) * .2 / this.mass, -.9, .9); }
  give(nx, nz, x, z) { const r = (x - this.x) * nz - (z - this.z) * nx; return 1 / this.mass + r * r / this.inertia; }
  /** What it takes in a touch t of touch.js, with something fixed or with another CarBody. Gives how hard the blow was, in metres a second. */
  hit(t, other = null, bounce = .14, rub = .28) {
    const share = other ? other.mass / (this.mass + other.mass) : 1; this.x += t.nx * t.depth * share; this.z += t.nz * t.depth * share;
    if (other) { other.x -= t.nx * t.depth * (1 - share); other.z -= t.nz * t.depth * (1 - share); }
    const [ax, az] = this.at(t.x, t.z), [bx, bz] = other ? other.at(t.x, t.z) : [0, 0], vx = ax - bx, vz = az - bz, into = vx * t.nx + vz * t.nz;
    if (into >= 0) return 0;
    const j = -(1 + bounce) * into / (this.give(t.nx, t.nz, t.x, t.z) + (other ? other.give(t.nx, t.nz, t.x, t.z) : 0)), tx = -t.nz, tz = t.nx, along = vx * tx + vz * tz;
    const g = clamp(-along / (this.give(tx, tz, t.x, t.z) + (other ? other.give(tx, tz, t.x, t.z) : 0)), -rub * j, rub * j), jx = t.nx * j + tx * g, jz = t.nz * j + tz * g;
    this.kick(jx, jz, t.x, t.z); other?.kick(-jx, -jz, t.x, t.z); return j / this.mass;
  }
}

/** A vehicle knocked out of its lane: nobody steers it, its tyres scrape until it stands. */
export class LooseBody extends CarBody {
  constructor(mass, hl, hw) { super({ mass, hl, hw, front: hl * .6, back: hl * .6 }); }
  coast(dt, grip = 1) {
    const n = Math.max(1, Math.ceil(dt / STEP / 2)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const u = this.v, s = this.slide, a = clamp(-u / h, -3.4 * grip, 3.4 * grip), b = clamp(-s / h, -7.5 * grip, 7.5 * grip);
      this.vx += (this.fx * a - this.fz * b) * h; this.vz += (this.fz * a + this.fx * b) * h; this.spin -= clamp(this.spin, -4.5 * grip * h, 4.5 * grip * h); this.roll(h);
    }
  }
}
