// How a small fast boat moves: thrust against drag, a hull that slides a little when it turns, and soft blows against whatever it touches.
// Units: metres, seconds, radians. yaw is a compass bearing: the bow points to (sin yaw, -cos yaw).

/**
 * top: metres a second at full throttle; rush: with Shift. push: first acceleration. turn: radians a second at walking pace; ease: the speed at which half of that is left.
 * bite: how fast a slide sideways dies. heel, rise, trim, hump: leaning into a turn, lifting out of the water, the bow up while planing and while it climbs on its own wave. low: how much deeper than its drawn waterline it lies at rest.
 */
export const DRIVE = {
  rib: { top: 16, rush: 20, push: 5.2, astern: 3.4, turn: 1.25, ease: 17, bite: 1.9, heel: .21, rise: .05, trim: .06, hump: .075, low: .11 },
  jet: { top: 22, rush: 27, push: 9.5, astern: 2.6, turn: 1.9, ease: 19, bite: 2.7, heel: .42, rise: .04, trim: .07, hump: .1, low: .12 },
};
/** The outline of a hull as shares of half its length and half its beam: 1 is the bow. */
const PLAN = [[1, 0], [.82, .42], [.82, -.42], [.5, .85], [.5, -.85], [.15, 1], [.15, -1], [-.3, 1], [-.3, -1], [-.7, 1], [-.7, -1], [-1, .8], [-1, -.8], [-1, 0]];
/** STEP: metres it moves between two looks at what it touches. SPRING: how much of a blow comes back. */
const STEP = .22, SPRING = .32;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Hull {
  /** kind: 'rib' or 'jet'. sea: src/boats/sea.js. */
  constructor(kind, sea, { length, beam }) {
    Object.assign(this, { kind, sea, length, beam, d: DRIVE[kind] });
    this.place(0, 0, 0);
  }
  place(x, z, yaw) {
    Object.assign(this, { x, z, yaw });
    this.vx = this.vz = this.helm = this.gas = this.speed = this.plane = 0;
    this.pitch = this.roll = this.surge = this.t = 0; this.lift = -this.d.low;
    /** The hardest blow, metres a second, and the line it has crossed; whoever reads them clears them. */
    this.blow = 0; this.over = null;
  }
  /** How many places of its edge touch something at a pose, and which way is free. */
  jam(x, z, yaw) {
    let n = 0, nx = 0, nz = 0;
    const s = Math.sin(yaw), c = Math.cos(yaw);
    for (const [u, w] of PLAN) {
      const a = u * this.length / 2, b = w * this.beam / 2, px = x + s * a + c * b, pz = z - c * a + s * b;
      if (this.sea.touch(px, pz, this)) { n++; nx += x - px; nz += z - pz; }
    }
    const l = Math.hypot(nx, nz) || 1;
    return { n, nx: nx / l, nz: nz / l };
  }
  /** gas: -1 to 1; helm: -1 left to 1 right; rush: Shift is held. */
  step(dt, { gas = 0, helm = 0, rush = false } = {}) {
    if (dt <= 0) return;
    const d = this.d; this.t += dt; this.gas = damp(this.gas, gas, 6, dt); this.helm = damp(this.helm, helm, 4, dt);
    // how much water the rudder or the jet has to work with; going astern it turns the other way
    const s0 = this.speed, hold = s0 >= 0 ? Math.min(1, .22 * Math.abs(this.gas) + s0 / 4) : -Math.min(1, -s0 / 3);
    const yaw = this.yaw + this.helm * d.turn * hold / (1 + Math.abs(s0) / d.ease) * dt;
    let contact = this.jam(this.x, this.z, this.yaw);
    if (yaw !== this.yaw) {
      const turned = this.jam(this.x, this.z, yaw);
      if (turned.n <= contact.n) { this.yaw = yaw; contact = turned; }
    }

    const fx = Math.sin(this.yaw), fz = -Math.cos(this.yaw), top = rush ? d.rush : d.top; let along = this.vx * fx + this.vz * fz, across = this.vz * fx - this.vx * fz;
    if (this.gas > .02) along += this.gas * d.push * (rush ? 1.2 : 1) * (along > top ? -.4 : 1 - (Math.max(0, along) / top) ** 2) * dt;
    else if (this.gas < -.02) along = along > .4 ? along * Math.exp(-1.1 * dt) - 1.6 * dt : damp(along, this.gas * d.astern, 1.1, dt);
    along *= Math.exp(-(Math.abs(this.gas) < .05 ? .42 : .02) * dt); across *= Math.exp(-d.bite * dt);
    this.vx = fx * along - fz * across; this.vz = fz * along + fx * across;

    const edge = this.sea.limit(this.x, this.z);
    if (edge) { // no wall out here: the boat is slowed and turned back, more the further it goes
      this.over = edge.why; const out = this.vx * edge.nx + this.vz * edge.nz, k = clamp(edge.deep / 10, .15, 1), back = 2.5 + edge.deep * .15;
      if (out < back) { const add = (back - out) * (1 - Math.exp(-3.2 * k * dt)); this.vx += edge.nx * add; this.vz += edge.nz * add; }
    }
    this.travel(dt, contact);
    this.speed = this.vx * fx + this.vz * fz;
    this.lie(dt, s0);
  }
  /** Moves by its speed in short steps; what it meets takes the part of the speed that points into it. */
  travel(dt, left) {
    const n = Math.max(1, Math.ceil(Math.hypot(this.vx, this.vz) * dt / STEP));
    for (let k = 0; k < n; k++) {
      const x = this.x + this.vx * dt / n, z = this.z + this.vz * dt / n, hit = this.jam(x, z, this.yaw);
      if (!hit.n || hit.n < left.n) { this.x = x; this.z = z; left = hit; continue; }
      const into = -(this.vx * hit.nx + this.vz * hit.nz);
      if (into > 0) {
        this.blow = Math.max(this.blow, into); const back = into + Math.min(1.6, into * SPRING);
        this.vx = (this.vx + hit.nx * back) * .97; this.vz = (this.vz + hit.nz * back) * .97;
        // a glancing blow swings the bow along the wall
        const swing = (Math.sin(this.yaw) * hit.nz + Math.cos(this.yaw) * hit.nx) * Math.min(.03, into * .008), yaw = this.yaw + swing;
        if (this.jam(this.x, this.z, yaw).n <= left.n) this.yaw = yaw;
      }
      const px = this.x + hit.nx * .04, pz = this.z + hit.nz * .04, off = this.jam(px, pz, this.yaw); if (off.n <= left.n) { this.x = px; this.z = pz; left = off; }
    }
  }
  /** How it lies in the water: the bow comes up while it climbs on its own wave, then it planes. before: its speed one step ago. */
  lie(dt, before) {
    const { d, t } = this, v = Math.abs(this.speed), run = clamp(v / d.top, 0, 1.2), p = clamp((run - .16) / .34, 0, 1), calm = p * p * (3 - 2 * p);
    this.surge = damp(this.surge, clamp((this.speed - before) / dt, -9, 9), 5, dt); this.plane = calm;
    const hump = Math.sin(clamp(run / .55, 0, 1) * Math.PI) * d.hump, chop = Math.min(1, v / 9), at = (this.x + this.z * .7) * .42;
    const pitch = hump + calm * d.trim + this.surge * .006 + Math.sin(t * 1.35 + 1) * .011 + chop * (.013 * Math.sin(at * 1.9 + t * 3.1) + .009 * Math.sin(at * 3.7 - t * 2));
    const roll = -this.helm * d.heel * clamp(run * 1.5, 0, 1) + Math.sin(t * 1.05) * .016 + chop * .012 * Math.sin(at * 2.6 + t * 2.3);
    this.pitch = damp(this.pitch, pitch, 7, dt); this.roll = damp(this.roll, roll, 6, dt);
    this.lift = damp(this.lift, calm * d.rise - d.low + Math.sin(t * 1.7) * .02 + chop * .03 * Math.sin(at * 2.1 + t * 4), 9, dt);
  }
}
