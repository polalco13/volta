// Riding the big wheel, the red aeroplane and the Talaia on the Tibidabo. The model (src/models/tibidabo_parc.js) holds shapes, joints and measures; here is what they do:
// each ride runs by itself, stops at its platform for whoever stands at the gate, and carries the player round. docs/TIBIDABO.md
//   E at the gate      up the steps, to the seat, away      E aboard   off at the platform      Shift   three times as fast      V   from outside
import * as THREE from 'three';
import { U, clamp } from '../data.js';
import { H } from '../land.js';
import { sit } from '../play/moves.js';
import { strideOf } from '../play/gait.js';
import { WHEEL, PLANE, TALAIA, idle } from '../models/tibidabo_parc.js';

const TAU = Math.PI * 2, REACH = 2.8, CALL = 15, HURRY = 3, PACE = 1.7, E = '<kbd class="tap">E</kbd> ', wrap = (a, n) => ((a % n) + n) % n;
const clock = s => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/** Something that moves along one number and can stop at a place of it: x where it is, v how fast, goal where it stops (null: it goes on). top: greatest speed, a: how it gathers and loses it. */
class Motion {
  constructor(top, a) { Object.assign(this, { top, a, x: 0, v: 0, goal: null }); }
  get brake() { return this.v * this.v / (2 * this.a); }
  get still() { return this.goal !== null && this.x === this.goal; }
  /** Stops at the next place of the row from, from + every, ... that it can still stop at. */
  next(from, every) { const least = this.x + this.brake; this.goal = from + Math.ceil((least - from) / every - 1e-4) * every; }
  step(dt) {
    if (this.still) { this.v = 0; return; }
    const left = this.goal === null ? Infinity : this.goal - this.x, way = Math.sign(left), want = way * Math.min(this.top, Math.sqrt(2 * this.a * Math.abs(left)));
    this.v = this.v * way >= 0 && Math.abs(want) < Math.abs(this.v) ? want : this.v + clamp(want - this.v, -2 * this.a * dt, 2 * this.a * dt);
    const d = (Math.abs(this.v) < this.top * .01 ? way * this.top * .01 : this.v) * dt; if (d * way >= Math.abs(left)) { this.x = this.goal; this.v = 0; } else this.x += d;
  }
  /** Seconds until it stands. */
  get wait() { const d = Math.abs(this.goal - this.x); return d / this.top + this.top / this.a / 2; }
}

export class Rides {
  constructor(foot, park) {
    this.foot = foot; this.park = park; this.on = null; this.V = new THREE.Vector3(); this.look = this.pitch = this.from = 0;
    this.wheel = new Motion(TAU / WHEEL.round, .02); this.plane = new Motion(TAU / PLANE.round, .06); this.arm = new Motion(1 / TALAIA.rise, .012); this.now = {}; this.wake();
    this.base = H(park.x, park.z) + park.y; // the true height of the terrace
    // what one is told: ask at the gate, name on the card, about when she sits
    this.list = [
      { id: 'wheel', at: WHEEL, m: this.wheel, ask: 'Ride the Giradabo', name: 'Giradabo', about: 'Twenty metres of wheel on a terrace five hundred metres up.',
        dock: () => this.wheel.next(TAU / WHEEL.n / 2, TAU / WHEEL.n), away: () => { this.wheel.goal += TAU; }, joint: () => 'pod' + wrap(Math.round((this.wheel.x + Math.PI) / TAU * WHEEL.n - .5), WHEEL.n) },
      { id: 'plane', at: PLANE, m: this.plane, ask: 'Board l’Avió', name: 'L’Avió', about: 'It has flown the same circle since 1928.', coming: 'L’Avió is coming in',
        dock: () => this.plane.next(0, TAU), away: () => { this.plane.goal += TAU * 3; }, joint: () => 'plane' },
      { id: 'talaia', at: TALAIA, m: this.arm, ask: 'Go up on the Talaia', name: 'Talaia', about: 'A balance arm of 1921 lifts the basket 550 m above the sea.', coming: 'The basket is coming down',
        dock: () => { this.arm.goal = 0; }, away: () => { this.arm.goal = 1; }, joint: () => 'basket' }];
    for (const r of this.list) { r.path = r.at.path.map(([x, y, z]) => { const X = park.x + x, Z = park.z + z; return [X, y === null ? H(X, Z) + foot.s.height(X, Z) : this.base + y, Z]; }); r.gate = r.path[0];
      const [g, q] = r.path, l = Math.hypot(g[0] - q[0], g[2] - q[2]), x = g[0] + (g[0] - q[0]) / l * 1.8, z = g[2] + (g[2] - q[2]) / l * 1.8; r.out = [x, H(x, z) + foot.s.height(x, z), z]; } // where she ends up again: a little off, or the camera behind her would stand in the fence
    // what carries her: see "floors and carriers" in src/play/foot.js
    this.car = { matrix: new THREE.Matrix4(), flat: true, doors: [], floor: { at: 0, top: 9, height: (x, z) => this.on?.leg ? this.rise(x, z) : 0, room: (x, y, z, dx, dz, want) => want, resolve() {}, piece: () => null, sound: () => this.on?.ride.id === 'plane' ? 'metal' : '' } };
  }
  /** The park has just been built: goes on from where idle() has its rides. */
  wake() { const t = this.t = U.uTime.value, q = idle(t); for (const [m, x] of [[this.wheel, q.wheel], [this.plane, q.plane], [this.arm, q.talaia]]) { m.x = x; m.v = m === this.arm ? 0 : m.top; m.goal = null; } this.arm.goal = 1; this.rest = 0; Object.assign(this.now, q); this.awake = true; }
  /** What the model's animate() takes; nothing while only its far version stands there. */
  state() { this.step(); return this.awake ? this.now : undefined; }

  // ---------- each step of the world, before she moves; it may be asked more than once
  step() {
    const o = this.on, f = this.foot; if (!this.park.near && !o) { this.awake = false; return; } if (!this.awake) this.wake();
    const t = U.uTime.value, dt = clamp(t - this.t, 0, .1); if (dt <= 0) return; this.t = t;
    if (o && (f.car !== this.car || !f.on)) this.end(); // the map or a new hire took her elsewhere
    const near = f.on && !f.away ? this.list.find(r => Math.hypot(r.gate[0] - f.pos.x, r.gate[2] - f.pos.z) < CALL) : null;
    for (const r of this.list) {
      const mine = this.on?.ride === r, m = r.m;
      if (!mine) { // nobody aboard whom we know: the plane and the basket wait for whoever comes near, the wheel never stops
        if (r.id === 'talaia') { if (near === r) m.goal = 0; else if (m.still && (this.rest += dt) > 9) { this.rest = 0; m.goal = 1 - m.goal; } }
        else if (r.id === 'plane' && near === r) { if (m.goal === null) r.dock(); } else m.goal = null;
      }
      m.step(mine && this.on.fast ? dt * HURRY : dt);
    }
    const s = this.now; s.wheel = this.wheel.x; s.plane = this.plane.x; s.talaia = this.arm.x; s.prop += this.plane.v / this.plane.top * 22 * dt;
    if (this.on) this.carry(dt);
  }

  // ---------- she
  get free() { const f = this.foot; return !this.on && !f.away && !f.air && !f.sat && !f.shot && !f.busy; }
  at(p) { return this.list.find(r => Math.hypot(r.gate[0] - p.x, r.gate[2] - p.z) < REACH); }
  landing(p) { return this.at(p)?.ask || ''; }
  ready(r) { return !r.coming || r.m.still && r.m.goal !== 1; }
  hint() { const r = this.free && this.at(this.foot.pos); return !r ? '' : this.ready(r) ? E + r.ask : r.coming; }
  key(k) {
    const o = this.on; if (k !== 'use') return false;
    if (o) { if (o.phase === 'ride') this.off(); return true; }
    const r = this.free && this.at(this.foot.pos); if (!r) return false; if (this.ready(r)) this.board(r); return true;
  }
  /** Up the steps. The wheel comes round with its next tub meanwhile. */
  board(r) {
    const f = this.foot; f.glide(); this.on = { ride: r, phase: 'up', view: f.view, fast: false }; if (r.id === 'wheel') r.dock();
    this.walk([[f.pos.x, f.y + H(f.pos.x, f.pos.z), f.pos.z], ...r.path.slice(1)], () => this.seated()); this.carry(0); f.board(this.car); f.carry();
  }
  walk(path, done) {
    const f = this.foot, o = this.on, long = path.slice(1).map((q, i) => Math.hypot(q[0] - path[i][0], q[1] - path[i][1], q[2] - path[i][2])); o.leg = { path, long, i: 0, d: 0, done, yaw: f.yaw }; o.fast = false;
    f.start('steps', Infinity, { move: (t, dt) => { const v = o.leg && !o.leg.over ? this.pace() : 0; f.v = v; if (v) f.far += v * dt / strideOf(v) / f.stepScale; } }); f.act.private = true; f.act.hurry = () => { o.fast = true; };
  }
  pace() { return PACE * (this.on.fast ? 3 : this.foot.I.sprint ? 2.2 : 1.35); }
  /** How high the steps are beside her, in the frame of the carrier. */
  rise(x, z) { const { path, i } = this.on.leg, a = path[i], b = path[Math.min(i + 1, path.length - 1)], run = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return clamp(-z, -.5, .5) * (b[1] - a[1]) / run; }
  seated() {
    const f = this.foot, o = this.on, r = o.ride; o.leg = null; o.phase = 'ride'; o.joint = r.joint(); o.leaving = false; o.stay = 0; f.glide(); f.sat = this.car; f.view = 0; this.look = r.id === 'plane' ? .95 : 0; this.pitch = -.12;
    this.carry(0); f.carry(); const t0 = f.t; f.start('ride', Infinity, { pose: () => sit(f.t, clamp((f.t - t0) / .7, 0, 1), .38) }); r.away(); f.sound.bell();
    f.ui.toast(r.name, r.about, 'E gets you off. V shows it from outside, Shift is faster.', 5200);
  }
  off() { const o = this.on, r = o.ride; if (r.m.still && this.ready(r)) return this.leave(); o.leaving = true; if (r.id !== 'wheel') r.dock(); }
  leave() {
    const f = this.foot, o = this.on, r = o.ride; f.glide(); this.unlook(); f.sat = null; f.view = o.view; o.phase = 'down'; f.ui.hint('');
    this.walk([...r.path.slice().reverse(), r.out], () => { const [x, , z] = r.out, yaw = f.yaw; this.end(); f.alight(null); f.land(null, x, z, undefined, yaw); f.s.resolve(f.pos, .28); });
  }
  unlook() { const f = this.foot; if (this.shot && f.shot === this.shot) f.shot = null; this.shot = null; delete f.camera.userData.near; f.bike.look = 0; }
  /** She is no longer on any ride, whoever took her off it. */
  end() { const o = this.on, f = this.foot; if (!o) return; this.unlook(); delete f.camera.userData.seat; f.view = o.view; this.on = null; if (o.ride.id !== 'talaia') o.ride.m.goal = null; f.ui.hint(''); }

  /** Puts the carrier where she is now: on the steps, or in the seat that moves. */
  carry(dt) {
    const o = this.on, f = this.foot, r = o.ride, L = o.leg;
    if (L) {
      L.d += this.pace() * dt; while (L.i < L.long.length && L.d > L.long[L.i]) { L.d -= L.long[L.i]; L.i++; }
      const over = L.i >= L.long.length, i = Math.min(L.i, L.long.length - 1), a = L.path[i], b = L.path[i + 1], u = over ? 1 : L.d / (L.long[i] || 1), to = Math.atan2(b[0] - a[0], a[2] - b[2]); L.over = over; if (over) L.i = L.long.length - 1;
      L.yaw += Math.atan2(Math.sin(to - L.yaw), Math.cos(to - L.yaw)) * (1 - Math.exp(-dt * 9)); this.put(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, L.yaw);
      if (over && (o.phase === 'down' || r.m.still)) { const done = L.done; L.done = null; done?.(); }
      return;
    }
    const near = this.park.near; if (!near) return; o.fast = !!f.I.sprint;
    near.tick(this.t, this.now); const J = near.J[o.joint]; J.updateWorldMatrix(true, false); const p = this.V.set(...r.at.seat).applyMatrix4(J.matrixWorld), h = this.base - this.park.y; // the shaders put the ground under the whole park
    const e = J.matrixWorld.elements, yaw = r.at.face === undefined ? Math.atan2(e[0], -e[2]) : r.at.face * Math.PI / 180; this.put(p.x, p.y + h, p.z, yaw);
    // the look stays where she turned it; A and D turn it too
    const B = f.bike; if (f.I.looking || document.pointerLockElement) { this.look = B.look; this.pitch = B.camPitch; } else { this.look += f.I.steer * dt * 1.5; B.look = this.look * Math.exp(1.6 * dt); B.camPitch = this.pitch * Math.exp(1.4 * dt); /* foot.watch() lets both sink back by just as much */ }
    f.camera.userData.near = .08; // however high she is, the rim before her knees is near
    if (f.view) this.outside(p.x, p.y + h, p.z, yaw); else if (this.shot) { f.shot = this.shot = null; this.look = this.from; f.glide(); }
    if (r.m.still) this.standing(dt, r, o); else { o.stay = 0; o.went = true; }
    if (this.on === o && o.phase === 'ride') f.ui.hint(this.words(r, o));
  }
  /** At the platform, or at the top. */
  standing(dt, r, o) {
    if (r.id === 'talaia' && r.m.goal === 1) { if (o.leaving || (o.stay += dt) > 45) r.m.goal = 0; return; }
    if (o.leaving) return this.leave(); if (!o.went) return; if ((o.stay += dt) > 10) { o.stay = 0; o.went = false; r.away(); }
  }
  words(r, o) {
    if (r.m.still && r.m.goal !== 1) return E + 'Get off'; if (r.m.goal === 1) return r.m.still ? E + 'Go down' : E + 'Back down';
    return o.leaving ? `At the platform in ${clock(r.m.wait)}` : `${E}Get off at the platform · ${clock(r.m.wait)}`;
  }
  /** Heights come in true and go out as the flat town counts them, over the land below her. The camera takes that land too (under() in src/land.js), so nothing in her view follows the slope under the ride. */
  put(x, y, z, yaw) { const f = this.foot, h = f.camera.userData.seat = H(x, z); this.car.matrix.makeRotationY(-yaw).setPosition(x, y - h, z); f.eyeY = y - h; }
  /** V: from a place beside the cabin, clear of whatever carries it. It starts with her in the middle, wherever she looked before. */
  outside(x, y, z, yaw) {
    const f = this.foot, B = f.bike, id = this.on.ride.id, [a, d, up] = id === 'plane' ? [yaw + 2.6, 10, 4.2] : id === 'wheel' ? [-1.4, 6.5, 2.2] : [yaw + 2.5, 8, 2.2]; if (!this.shot) { f.glide(); this.from = this.look; }
    const c = [x + Math.sin(a) * d, y + up - H(x, z), z - Math.cos(a) * d], w = a + Math.PI + this.look - this.from, down = clamp(B.camPitch, -.9, .8) * .8 - Math.atan2(up - 1, d) + .1;
    f.shot = this.shot ||= {}; Object.assign(this.shot, { from: c, at: [c[0] + Math.sin(w) * 9, c[1] + Math.tan(down) * 9, c[2] - Math.cos(w) * 9], fov: 58 });
  }
}
