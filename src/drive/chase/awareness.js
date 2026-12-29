import { Vector3 } from 'three';
import { H, under } from '../../land.js';
import { clamp } from '../../data.js';
import { Compass } from './compass.js';
import { Helicopter, loadHelicopter, freeHelicopter } from './helicopter.js';

export class Awareness {
  constructor(chase) {
    this.chase = chase; this.point = new Vector3(); this.next = 0; this.count = 0;
  }
  get seesFromAir() { return this.air?.sees ?? false; }
  project(x, y, z) {
    const cam = this.chase.drive.pigeon.camera;
    return this.point.set(x, y + H(x, z) - under(cam), z).project(cam);
  }
  showCop(unit) {
    if (this.chase.state !== 'search') return true;
    const v = this.project(unit.x, .9, unit.z);
    if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || Math.abs(v.z) > 1) return false;
    const p = this.chase.drive.pigeon.camera.position;
    return this.chase.streets.clear(p.x, p.z, unit.x, unit.z);
  }
  trap(dt, c) {
    const { traps, units, board } = this.chase;
    if ((this.next -= dt) <= 0) {
      this.next = .1; this.place = null; let best = 72;
      for (const [p, t] of traps.live) {
        if (t.sprung || !t.home.visible) continue;
        const d = Math.hypot(p.x - c.x, p.z - c.z);
        if (d < best) { best = d; this.place = p; }
      }
      this.count = this.place ? traps.forecast(this.place, c, units) : 0;
    }
    const p = this.place;
    if (!this.count || traps.live.get(p)?.sprung !== 0) return board.trap(0);
    const v = this.project(p.x + p.nx * 1.1, 5.85, p.z + p.nz * 1.1);
    if (v.z > 1) return board.trap(0);
    board.trap(this.count, 50 + v.x * 50, 50 - v.y * 50);
  }
  step(dt) {
    const C = this.chase, D = C.drive, hunt = C.state === 'hunt', search = C.state === 'search';
    if (!hunt && !search) return this.stop();
    const c = C.target;
    if (!this.air && hunt && D.on && C.heat >= 4) {
      this.aircraft ??= loadHelicopter(D);
      if (C.heat >= 5) { this.air = new Helicopter(C, c, this.aircraft); this.aircraft = null; }
    }
    if (this.air?.left) {
      this.air.step(dt, c); C.board.helicopter(this.air.left, this.seesFromAir);
    }
    if (D.on) this.trap(dt, c); else C.board.trap(0);
    const mode = !C.away && (search ? 'scan' : D.on && C.caught >= 1 / 3 && 'block');
    if (mode !== this.mode) {
      this.compass?.stop(); this.compass = mode ? new Compass(C.board.root) : null; this.mode = mode;
    }
    if (!mode) return;
    const e = D.pigeon.camera.matrixWorld.elements, yaw = Math.atan2(-e[8], e[10]);
    const v = this.project(c.x, .8, c.z), behind = !D.on || D.view.kind === 'behind';
    const x = behind ? clamp(50 + v.x * 50, 18, 82) : 50, y = behind ? clamp(50 - v.y * 50, 18, 80) : 58;
    if (search) this.compass.scan(dt, this, C, c, yaw, x, y);
    else this.compass.block(dt, C, c, yaw, x, y);
  }
  stop() {
    this.aircraft?.then(freeHelicopter);
    this.air?.stop(); this.air = this.aircraft = null; this.chase.board.helicopter(0, false);
    this.compass?.stop(); this.compass = this.mode = null;
    this.place = null; this.next = this.count = 0; this.chase.board.trap(0);
  }
}
