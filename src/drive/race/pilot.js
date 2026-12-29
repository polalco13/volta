import { clamp, hash } from '../../data.js';

const REACH = 2.4, TRIES = [0, -1.3, 1.3, -2.6, 2.6, -3.9, 3.9, -5.4, 5.4], ASIDE = 5.5, IDLE = 9, HOPELESS = 7, FED_UP = 1.3, BOLD = 2.6, KERB = 2.8, SHOVE = 6, SLIPS = [14, 34], LAPSE = [1.3, 2.8];

/** A fast driver: follows a line of route.js, brakes for its bends, goes round what stands in the way, and backs out when stuck. Shared by rivals and, later, by the police. */
export class Pilot {
  /** skill: about 1. seed: makes each drive a little differently. */
  constructor(line, skill = 1, seed = 0) { this.line = line; this.skill = skill; this.seed = seed; this.i = 0; this.aside = 0; this.want = 0; this.slow = Infinity; this.still = 0; this.back = 0; this.t = seed * 7; this.look = seed * .013; this.pace = 1; this.fed = this.bold = 0; this.prefer = null; this.calm = 9 + hash(seed, 41) * 14; this.lapse = 0; this.start(0); }
  start(i) { this.i = this.far = i; this.still = this.back = this.lost = this.idle = this.astray = 0; }
  /** Metres along the line. */
  get m() { return this.line[this.i].m; }

  /** car: a CarBody. others: outlines { x, z, fx, fz, hl, hw, v } of everything that drives or stands about. Gives { go, brake, steer, hold } for CarBody.drive. */
  hands(dt, car, others, streets) {
    const L = this.line, n = L.length - 1; this.t += dt; this.follow(dt, car); if (this.i > this.far) { this.far = this.i; this.idle = 0; } else if ((this.idle += dt) > IDLE && this.pace > 0) { this.idle = 0; this.lost = HOPELESS; } const q = L[this.i], v = Math.max(0, car.v);
    this.fed = this.slow < 2.5 && car.speed < 2.5 ? this.fed + dt : Math.max(0, this.fed - dt); if (this.fed > FED_UP) { this.fed = 0; this.bold = BOLD; } this.bold = Math.max(0, this.bold - dt);
    this.heed(dt, car, others, streets);
    let k = this.i; const far = 4.5 + v * .42; while (k < n && L[k].m - q.m < far) k++; const a = L[k], kerb = this.bold > 0 ? KERB : .3, s = clamp(this.aside + Math.sin(this.t * .7 + this.seed) * .22, -a.left - kerb, a.right + kerb), ex = a.x - a.dz * s - car.x, ez = a.z + a.dx * s - car.z, d = Math.hypot(ex, ez) || 1, side = ez * car.fx - ex * car.fz, ahead = ex * car.fx + ez * car.fz;
    const turn = ahead < 0 ? Math.sign(side) * car.lock : Math.atan2(2 * car.length * side / d, d); let steer = clamp(turn / car.lockAt(v), -1, 1);
    const dare = this.skill * this.pace * this.form(dt), aim = Math.min(L[Math.min(n, this.i + 1)].v * dare, this.slow), off = Math.abs((car.z - q.z) * q.dx - (car.x - q.x) * q.dz), most = off > 6 ? Math.min(aim, 11) : ahead < 0 ? 5 : aim;
    this.still = car.speed < 1.2 && this.slow > 1.5 ? this.still + dt : Math.max(0, this.still - dt * 2);
    if (this.back > 0 || car.v < -.5) {
      const backing = this.back > 0; this.back = Math.max(0, this.back - dt);
      return { go: backing ? 0 : 1, brake: backing ? 1 : 0, steer: -clamp(steer * 1.8, -1, 1), stick: true, hold: false };
    }
    if (this.still > .95) { this.back = 1.5 + (this.seed % 3) * .1; this.still = 0; this.lost++; }
    if (car.speed > 6) this.lost = Math.max(0, this.lost - dt * .4);
    return { go: v < most ? clamp((most - v) * .6, .25, 1) : 0, brake: v > most + 1 ? clamp((v - most) * .35, .2, 1) : 0, steer, stick: true, hold: false };
  }
  /** Looks out for the traffic and moves over to where there is room: `aside`, metres to the right of the line, and `slow`, the speed at which it stays free. */
  heed(dt, car, others, streets) { if ((this.look -= dt) <= 0) { this.look = .09; this.watch(car, others, streets); } this.aside += clamp(this.want - this.aside, -ASIDE * dt, ASIDE * dt); }
  /** Nobody drives a whole race without a mistake: now and then one lifts too early, or brakes too late and runs wide. Gives how much of the skill is there. */
  form(dt) { if (this.lapse > 0) { this.lapse -= dt; return this.late ? 1.16 : .66; } if ((this.calm -= dt) > 0) return 1; const n = Math.floor(this.t), r = k => hash(n + k, 97 + this.seed); this.calm = SLIPS[0] + r(1) * (SLIPS[1] - SLIPS[0]); this.lapse = LAPSE[0] + r(2) * (LAPSE[1] - LAPSE[0]); this.late = r(3) < .3; return 1; }
  /** Where on the line the car is. Looks a few places on only, or half a roundabout would be skipped to where the line passes on the far side; further when it has been off the road for a while. */
  follow(dt, car) { const L = this.line, on = this.astray > 1.5 ? 30 : 7; let best = Infinity, at = this.i; for (let k = Math.max(0, this.i - 3); k < Math.min(L.length, this.i + on); k++) { const d = (L[k].x - car.x) ** 2 + (L[k].z - car.z) ** 2; if (d < best) { best = d; at = k; } } this.i = at; this.astray = best > 200 ? this.astray + dt : 0; }

  /** Adds parked cars and posts in the next stretch of street to the moving traffic. */
  *ahead(car, others, streets) {
    yield* others;
    if (!streets) return;
    const q = this.line[this.i], reach = clamp(car.v * 1.2, 14, 36), cx = car.x + q.dx * reach / 2, cz = car.z + q.dz * reach / 2, r = reach / 2 + 3;
    const close = (a, b) => Math.abs((a - cx) * q.dz - (b - cz) * q.dx) < 7 && Math.abs((a - cx) * q.dx + (b - cz) * q.dz) < r;
    for (const [x, z, fx, fz, hl, hw] of new Set(streets.parking?.boxes.near(cx, cz, r))) if (close(x, z)) yield { x, z, fx, fz, hl, hw, v: 0 };
    for (const [x, z, radius] of new Set(streets.posts.near(cx, cz, r))) if (close(x, z)) yield { x, z, fx: q.dx, fz: q.dz, hl: radius, hw: radius, v: 0 };
  }
  /** Ten times a second: which side is free, and how slow it has to be if none is. Whoever has waited long enough behind a queue tries the kerb as well, and in the end pushes. */
  watch(car, others, streets, reach = REACH, margin = .4) {
    const L = this.line, q = L[this.i], v = Math.max(3, car.v), near = [];
    for (const o of this.ahead(car, others, streets)) {
      const x = o.x - car.x, z = o.z - car.z, d = x * x + z * z; if (o.body === car || d > 5000) continue; const f = x * q.dx + z * q.dz; if (f < -4) continue;
      let k = this.i, best = Infinity, at = k; const end = Math.min(L.length, this.i + 24); for (; k < end; k++) { const e = (L[k].x - o.x) ** 2 + (L[k].z - o.z) ** 2; if (e < best) { best = e; at = k; } } if (best > 196) continue;
      const p = L[at], along = o.fx * p.dx + o.fz * p.dz, run = o.v * along, gap = p.m - q.m + (o.x - p.x) * p.dx + (o.z - p.z) * p.dz - car.hl - o.hl * Math.abs(along) - o.hw * Math.sqrt(Math.max(0, 1 - along * along)), side = (o.z - p.z) * p.dx - (o.x - p.x) * p.dz, eta = Math.max(0, gap) / Math.max(.5, v - run);
      if (gap < -car.hl * 2 - 1 || eta > reach && gap > 9) continue; near.push({ gap, run, eta, side: side + o.v * (o.fz * p.dx - o.fx * p.dz) * Math.min(eta, 1.2), wide: car.hw + o.hw * Math.abs(along) + o.hl * Math.sqrt(Math.max(0, 1 - along * along)) + margin, p });
    }
    let best = Infinity, want = 0, slow = Infinity;
    for (const c of TRIES) {
      const far = L[Math.min(L.length - 1, this.i + 5)], more = this.bold > 0 ? KERB : 0, s = clamp(c, -far.left - more, far.right + more); if (Math.abs(s - c) > .8 && c) continue; let cost = Math.abs(s - clamp(this.prefer ?? 0, -far.left, far.right)) * .12 + Math.abs(s - this.aside) * .2, hold = Infinity;
      for (const o of near) { const deep = o.wide - Math.abs(o.side - s); if (deep <= 0) continue; cost += (3 + deep) * clamp(1.6 - o.eta / reach, .2, 1.6); hold = Math.min(hold, Math.max(0, o.run) + Math.max(0, o.gap - 1.5) * 1.1); }
      if (cost < best) { best = cost; want = s; slow = hold; }
    }
    this.want = want; this.slow = this.bold > 0 ? Math.max(slow, SHOVE) : slow;
  }
}
