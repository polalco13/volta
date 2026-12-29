import { U } from '../../data.js';
import { rise } from '../../land.js';
import { isReady } from '../../outline.js';
import { CarBody, OWN, GROUND } from '../body.js';
import { Under } from '../under.js';
import { Pilot } from './pilot.js';
import { LocalPilot } from './local.js';

const NEVER = 6, TOWED = 3, SWAY = .7;

/** A car that races against the player: the same physics, somebody else at the wheel. `item` is what src/traffic.js draws. */
export class Rival {
  constructor(who, index, { traffic, streets, obstacles, line, race, gates }) {
    Object.assign(this, { who, index, traffic, streets, obstacles });
    const ti = Math.max(0, traffic.types.findIndex(t => t.id === who.car)), T = traffic.types[ti];
    this.gates = race?.elimination ? gates : null;
    this.pilot = race && race.id === who.home ? new LocalPilot(line, who.skill, index + 1, who.home) : new Pilot(line, who.skill, index + 1);
    this.body = new CarBody({ ...OWN, hl: T.L / 2, hw: T.w, track: T.w * 1.72, front: T.L * .3, back: T.L * .31 }); this.under = new Under(streets); this.held = true;
    this.item = { ...traffic.fresh(ti, 0, 0, 1, { x: 0, z: 0, dx: 0, dz: -1 }), color: who.color, kit: who.kit, loose: this.body, racer: true, dirt: .05 }; this.outline = { x: 0, z: 0, fx: 0, fz: -1, hl: T.L / 2, hw: T.w, v: 0, drive: true, body: this.body };
  }
  get m() { return this.pilot.m; }
  place(p) { this.body.place(p.x, p.z, p.yaw); this.pilot.start(p.at); this.tell(0); }

  /** others: outlines of all that is on the road. go: the light is green. */
  step(dt, others, go) {
    const c = this.body, h = go ? this.pilot.hands(dt, c, others, this.streets) : { go: 0, brake: 0, steer: 0, hold: true }, near = isReady(c.x, c.z), kind = near ? this.streets.surface(c.x, c.z) : 0;
    const world = { kind, under: near ? this.under.look(c.x, c.z) : null, ground: GROUND[kind] || GROUND[0], wet: U.uWet.value, climb: rise(c.x, c.z, c.fx, c.fz, 1.4) }, n = Math.max(1, Math.ceil(c.speed * dt / .45));
    const extra = go && this.pilot.power ? this.pilot.power(world.climb) : 1, { push, power } = c;
    if (extra !== 1) { c.push *= extra; c.power *= extra; }
    for (let i = 0; i < n; i++) { c.drive(dt / n, h, world); if (near) this.obstacles.settle(c, () => {}); }
    if (extra !== 1) { c.push = push; c.power = power; }
    const next = this.gates?.[this.gate];
    if (this.pilot.lost > NEVER || next && this.pilot.line[this.pilot.i].way > next.m + next.r) this.tow();
    this.brake = h.brake > .3 || h.hold; this.tell(dt);
  }
  /** Hopelessly stuck: put back on the road a little way on, where there is room. */
  tow() {
    const L = this.pilot.line, next = this.gates?.[this.gate];
    let k = this.pilot.i + TOWED;
    if (next) while (k > 0 && (!L[k] || L[k].way > next.m)) k--;
    const step = next && L[k].way > next.m - next.r ? -1 : 1;
    for (let i = 0; i < 40 && L[k]; i++, k += step) {
      const q = L[k]; if (next && q.way > next.m) break;
      if (!this.obstacles.free({ x: q.x, z: q.z, fx: q.dx, fz: q.dz, hl: this.body.hl + .4, hw: this.body.hw + .2 })) continue;
      this.body.place(q.x, q.z, Math.atan2(q.dx, -q.dz)); this.pilot.start(k); return;
    }
    this.pilot.lost = 2;
  }
  tell(dt) {
    const c = this.body, v = this.item, o = this.outline, R = c.ride; if (c.fresh) c.rest(isReady(c.x, c.z) ? this.under : null); v.x = c.x; v.z = c.z; v.yaw = c.yaw; v.v = c.v; v.brake = this.brake ? 1 : 0; v.y = R.y;
    v.pitch = R.pitch + c.pitch * SWAY; v.roll = -R.lean - c.lean * SWAY; o.x = c.x; o.z = c.z; o.fx = c.fx; o.fz = c.fz; o.v = c.v;
  }
}
