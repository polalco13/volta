import { U } from '../data.js';
import { CarBody } from './body.js';
import { COLOURS } from './colours.js';
import { LanePath } from './lane-path.js';
import { CarLook } from './look.js';
import { TESLAS } from './teslas.js';
import { postTouch } from './touch.js';

const MODELS = Object.values(TESLAS), APPROACH = 25, REACH = 14, SPEED = 6;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function clear(drive, body, p) {
  const box = { x: p.x, z: p.z, fx: p.dx, fz: p.dz, hl: body.hl + .4, hw: body.hw + .12 };
  const at = drive.bike.pos;
  return !postTouch(box, at.x, at.z, .55) && drive.obstacles.free(box);
}

/** Find a clear approach in the direction of traffic, favouring a short walk to the driver's door. */
function approach(drive, body) {
  const { streets: S, traffic, obstacles } = drive, at = drive.bike.pos, edges = new Set();
  for (const i of S.grid.near(at.x, at.z, REACH)) edges.add(S.segs[i][0]);
  let best = null, score = Infinity;
  for (const e of edges) {
    if (S.rank[e] > 6 || S.len[e] < 10) continue;
    const s = S.along(e, at.x, at.z);
    if (distance(S.at(e, s), at) > REACH + S.w[e] / 2) continue;
    for (const reverse of S.one[e] ? [false] : [false, true]) {
      const near = reverse ? S.len[e] - s : s, startS = Math.max(0, near - APPROACH - REACH);
      const len = Math.min(S.len[e], near + REACH) - startS;
      const path = new LanePath({ len, startS, cuts: [[0, e, reverse]] }, { streets: S, traffic, obstacles, body });
      let first = 0;
      for (let m = 0; m <= path.len; m++) {
        const p = path.at(m);
        if (!clear(drive, body, p)) { first = m + 1; continue; }
        const walk = distance(p, at);
        if (walk > REACH || m - first < 8) continue;
        while (first < m - 8 && distance(path.at(first), at) > APPROACH + .5) first++;
        const cost = walk + .45 * Math.abs(distance(path.at(first), at) - APPROACH);
        if (cost < score) { best = { path, m: first, end: m }; score = cost; }
      }
    }
  }
  return best;
}

/** A driverless replacement uses the traffic lanes without moving the player, camera or GPS goal. */
export class Summon {
  constructor(drive) { this.drive = drive; this.garage = new Map(); }
  get active() { return this.loading || !!this.trip; }
  get waiting() {
    const d = this.drive;
    return d.walk.way === 'walk' && d.walk.above && !d.theft.busy && !d.held;
  }
  async start() {
    if (this.active || !this.waiting) return;
    const d = this.drive, old = d.tesla, model = MODELS[(MODELS.indexOf(TESLAS[old.id]) + 1) % MODELS.length];
    const colour = (old.colour + 1) % COLOURS.length;
    this.loading = true;
    d.ui.toast('Tesla Summon', `Calling a ${model.name}…`, '', 3000);
    try {
      if (this.wreck?.look.id === model.id) this.clearWreck();
      let look = this.garage.get(model.id);
      if (!look) {
        look = new CarLook(d.scene, d.streets);
        look.root.removeFromParent();
        await look.load();
        look.choose(model, colour);
        await look.equip(d.prepare);
        if (!look.own) throw new Error(`Could not load ${model.name}`);
        this.garage.set(model.id, look);
      } else look.paint(colour);
      if (!this.waiting) return;
      const body = new CarBody(model.spec), route = approach(d, body);
      if (!route) return d.ui.toast('No clear approach', 'Walk to a quieter stretch of road and press N again.', '', 3600);
      const p = route.path.at(route.m);
      body.place(p.x, p.z, Math.atan2(p.dx, -p.dz));
      look.park(body);
      d.scene.add(look.root);
      this.trip = { ...route, body, look, model, stopped: 0 };
      d.ui.toast('Tesla Summon', `${model.name} · ${Math.round(distance(p, d.bike.pos))} m away`, '', 3000);
    } catch (error) {
      console.warn('Tesla Summon', error);
      d.ui.toast('Summon unavailable', 'Check your connection and press N to try again.', '', 3200);
    } finally { this.loading = false; }
  }
  step(dt) {
    const d = this.drive, t = this.trip;
    if (this.wreck) {
      if (distance(this.wreck.body, d.bike.pos) > 160) this.clearWreck();
      else this.outline(this.wreck.body);
    }
    if (!t || dt <= 0) return;
    const { body, look, path, end } = t;
    if (!this.waiting || distance(body, d.bike.pos) > 65) {
      look.root.removeFromParent(); this.trip = null; return;
    }
    const speed = Math.min(SPEED, Math.sqrt(5 * (end - t.m))), next = Math.min(end, t.m + speed * dt), p = path.at(next);
    const moving = clear(d, body, p);
    if (moving) {
      body.x = p.x; body.z = p.z;
      body.yaw = Math.atan2(p.dx, -p.dz); body.turn();
      for (const wheel of body.wheels) wheel.turn += (next - t.m) / wheel.radius;
      t.m = next; t.stopped = 0;
    } else t.stopped += dt;
    body.vx = moving ? body.fx * speed : 0; body.vz = moving ? body.fz * speed : 0;
    body.rest(d.under);
    look.pose(dt, body, { brake: !moving || speed < SPEED, night: U.uNight.value });
    if (t.m === end || t.stopped > 3) this.arrive(t);
    else this.outline(body);
  }
  outline({ x, z, fx, fz, hl, hw, v }) {
    this.drive.traffic.riders.push({ x, z, fx, fz, hl, hw, v, drive: true });
  }
  arrive({ body, look, model }) {
    const d = this.drive;
    this.swap(body, look);
    this.trip = null;
    d.ui.toast(`${model.name} · ${Math.round(distance(body, d.bike.pos))} m`, 'Press E beside the car to get in.', '', 4500);
  }
  /** From now on this is the player's own car. The old one waits in the garage, or burns out where it is. */
  swap(body, look) {
    const d = this.drive;
    if (d.out && d.mine.damage?.dead) {
      this.clearWreck();
      this.wreck = { body: d.mine, look: d.tesla };
      d.obstacles.heap.push(d.mine);
    } else d.tesla.root.removeFromParent();
    if (d.tesla.own) {
      d.tesla.own.doors.close();
      d.tesla.own.doors.step(Infinity);
      this.garage.set(d.tesla.id, d.tesla);
    }
    body.player = true; body.place(body.x, body.z, body.yaw); look.park(body);
    d.tesla = d.looks = look; d.mine = d.body = d.obstacles.mine = body;
    d.out = true; d.wrecked = false;
  }
  clearWreck() {
    if (!this.wreck) return;
    this.wreck.look.root.removeFromParent();
    const o = this.drive.obstacles;
    o.heap = o.heap.filter(q => q !== this.wreck.body);
    this.wreck = null;
  }
}
