// The other point of view: a pigeon that takes off from her tray; while one rides there is none. Joins bird, flight, camera, model, world and switch to the game; main.js calls it in a few places.
import * as THREE from 'three';
import { mischief } from './mischief.js';
import { Courier } from './courier.js';
import { SplatCamera } from './splat-camera.js';
import { bird, held, stick, press, parts, emit, on, FEET } from './bird.js';
import { PigeonWorld } from './world.js';
import { Flight } from './flight.js';
import { Camera } from './camera.js';
import { Model } from './model.js'; import { standsOn } from './light.js';
import { Switch } from './ui.js';
import { Wings } from './wings.js';
import { Down } from './down.js';
import { clamp, damp } from '../data.js'; import { H, under, based, baseDepth } from '../land.js'; import { G as LEAVES } from '../green/mat.js';
const MINE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyE', 'KeyV', 'KeyR', 'KeyB', 'KeyC', 'KeyQ', 'KeyJ', 'KeyF', 'KeyG']);
const OVER = 1.5, soft = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, Z = new THREE.Vector3();

export class Pigeon {
  /** o: { scene, renderer, camera, canvas, streets, ground, city, world, props, traffic, life, bike, ui, sound, game, gp, mode() } */
  constructor(o) {
    Object.assign(this, o); this.o = o; this.solid = new PigeonWorld(o); this.flight = new Flight(this.solid, o.streets); this.view = new Camera(this.solid, this.flight); this.model = new Model(o.scene); this.wings = new Wings(o.sound); this.down = new Down(o.scene, this.solid); o.camera.add(this.model.own); o.scene.add(o.camera); this.swap = new Switch(o.ui.root, k => this.go(k)); this.seat = new THREE.Object3D(); this.seat.position.set(.0, .945, -.515); o.bike.head.add(this.seat); this.t = 0; this.fly = null; this.bird = bird; this.ground = { x: 0, y: 0, z: 0 };
    this.keys(); on('landed', e => { if (e.what === 'water') this.flight.takeoff(); });
  }
  async load() { const o = { ...this.o, solid: this.solid, view: this.view, model: this.model, flight: this.flight }; await Promise.all(parts.map(p => p.load?.(o))); this.courier = new Courier(this, mischief.game); this.splatCamera = mischief.game.splatCamera = new SplatCamera(this); this.model.root.traverse(q => { if (q.material && !q.userData.true) { q.userData.true = true; based(q.material); q.customDepthMaterial = baseDepth(); } }); /* one height for all its feathers: hold() below */ return this; }
  get on() { return bird.on; }
  /** Whose surroundings the town must fill: the bird's while one flies. */
  get at() { return bird.on ? this.ground : this.bike.pos; }

  // ---------- hands
  keys() {
    const riding = () => this.mode() === 'ride' && !this.busy?.(), typing = e => e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey; addEventListener('keydown', e => { if (typing(e)) return; if (e.code === 'Tab' && riding()) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.turn(); return; } if (!bird.on || !riding() || !(MINE.has(e.code) || e.code === 'Enter' && this.activity?.run)) return; e.preventDefault(); e.stopImmediatePropagation(); this.sound.start(); held[e.code] = true; if (e.repeat) return; this.press(e.code); }, true);
    addEventListener('keyup', e => { if (held[e.code]) { held[e.code] = false; } }, true); addEventListener('blur', () => { for (const k in held) held[k] = false; });
    // the mouse is a stick while a button is down: away from where it went down. The right button looks about
    const c = this.canvas; let at = null; c.addEventListener('pointerdown', e => { if (!bird.on || !riding()) return; e.stopImmediatePropagation(); this.sound.start(); c.setPointerCapture(e.pointerId); if (at) return; at = { id: e.pointerId, x: e.clientX, y: e.clientY, reach: e.pointerType === 'touch' ? 76 : 170, look: e.button === 2 };  this.view.look.on = at.look; }, true);
    c.addEventListener('pointermove', e => { if (!at || e.pointerId !== at.id) return; e.stopImmediatePropagation(); if (at.look) { this.view.look.x += e.movementX * .005; this.view.look.y = clamp(this.view.look.y - e.movementY * .004, -1.2, 1.2); return; } stick.x = clamp((e.clientX - at.x) / at.reach, -1, 1); stick.y = clamp((at.y - e.clientY) / at.reach, -1, 1); if (Math.abs(stick.y) < .12) stick.y = 0; }, true); const up = e => { if (!at || e.pointerId != null && e.pointerId !== at.id) return; at = null; this.view.look.on = false; stick.x = stick.y = 0; }; c.addEventListener('pointerup', up, true); c.addEventListener('pointercancel', up, true); c.addEventListener('lostpointercapture', up, true); addEventListener('blur', up);
  }
  pad() { const g = navigator.getGamepads?.()?.find?.(q => q?.connected && q.axes.length > 1); if (!g) { if (this.padded) { stick.x = stick.y = 0; stick.flap = stick.dive = stick.brake = false; this.padded = false; } return; } const dead = v => Math.abs(v) < .14 ? 0 : v, b = i => !!g.buttons[i]?.pressed; if (!this.padded && !g.buttons.some(q => q.pressed) && !dead(g.axes[0]) && !dead(g.axes[1])) return; this.padded = true; stick.x = dead(g.axes[0]); stick.y = -dead(g.axes[1]); stick.flap = b(0); stick.dive = b(7) || b(5); stick.brake = b(6) || b(1); const was = this.was || {}; for (const [i, code] of [[2, 'Space'], [3, 'KeyE'], [9, 'Tab'], [4, 'KeyV']]) { if (b(i) && !was[i]) { if (code === 'Tab') this.turn(); else this.press(code); } was[i] = b(i); } this.was = was; }
  press(code) {
    if (this.splatCamera?.active) {
      this.splatCamera.stop();
      if (code === 'Space' || code === 'KeyE') return;
    }
    if (this.courier?.key(code)) return;
    if (this.activity && (code === 'KeyE' || code === 'Enter' && this.activity.run)) return this.landFor(this.activity);
    if (code === 'KeyV') this.turnView();
    if (code === 'KeyR') this.flight.crashHome?.();
    press(code);
  }
  turnView() { bird.view = (bird.view + 1) % 3; if (bird.view === 2 && bird.mode === 'air') this.ui.toast('Round about', 'The view turns round you as soon as you sit.', '', 1800); }

  // ---------- from bike to bird and back
  go(k) {
    if (this.mode() !== 'ride' || this.busy?.()) return; if (k === 'pigeon' && !bird.on) this.leave(); else if (k === 'bike' && bird.on) this.back(); else if (k === 'call' && bird.on) this.call(); this.canvas.focus();
  }
  /** Tab; src/play/walk.js puts its own in place, which knows of feet too. */
  turn() { this.go(bird.on ? 'bike' : 'pigeon'); }
  cam0() { const c = this.camera; return { p: c.position.clone(), q: c.quaternion.clone(), f: c.fov }; }
  leave() {
    this.sound.bell(); this.traffic.people.bell(this.bike.pos.x, this.bike.pos.z); this.bike.hero?.bell(); bird.on = true; bird.t = 0; this.stood = null; this.wait = 0; bird.view = 0; this.swap.set(true); this.onTray(); const f = this.flight; f.rest = 0; this.model.watch = [Math.PI * .8, .5]; this.wait = .34; this.fly = { t: 0, d: OVER, from: this.cam0() }; this.view.reset(); this.view.a = bird.yaw; emit('pigeon', { on: true }); for (const p of parts) p.turn?.(true); this.solid.look(bird.pos.x, bird.pos.z);
  }
  back(quick = false) { this.activity = null; this.splatCamera.stop(); this.courier.stop(); this.arrive?.(this.bike.pos.x, this.bike.pos.z); bird.on = false; this.swap.set(false); for (const k in held) held[k] = false; stick.x = stick.y = 0; this.fly = quick ? null : { t: 0, d: Math.min(2.6, OVER + this.camera.position.distanceTo(this.bike.pos) / 160), from: this.cam0(), home: true }; this.traffic.people.B0 = null; emit('pigeon', { on: false }); for (const p of parts) p.turn?.(false); }
  /** The bike rolls to the nearest street under the bird, and one is on it again. */
  call() { const g = this.streets.nearest(bird.pos.x, bird.pos.z, 260, 6); if (!g) return this.ui.toast('No street down there', 'The bike cannot find you. Fly on a little.', '', 2400); this.put(g); this.back(); }
  /** The bird sits on the tray. */
  onTray() { const s = this.seat, g = this.game.tray; if (g !== this.goods) { this.goods = g; s.position.y = .945; if (g?.parent) { g.parent.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(g); s.position.y = Math.max(.945, box.max.y - this.bike.y); } } /* on top of the goods, if there are any */ this.bike.root.updateMatrixWorld(true); s.getWorldPosition(bird.pos); bird.pos.y += FEET; bird.yaw = this.bike.yaw; bird.roll = 0; bird.pitch = 0; bird.mode = 'perch'; bird.what = 'tray'; bird.ref = null; bird.vel.set(0, 0, 0); this.flight.at = null; this.flight.walk = 0; this.flight.v = 0; }

  // ---------- each frame
  /** Runs before the traffic. live: the clock runs. Gives the place the town should be busy about. */
  update(dt, live) {
    this.t += dt; const b = bird, f = this.flight; this.swap.show(/ride|foot/.test(this.mode()) && !this.busy?.()); if (!live) return; if (!b.on) { if (this.home > 0) this.home -= dt; for (const p of parts) p.idle?.(dt, this.t); return; }
    this.pad();
    if (this.splatCamera.active) return;
    const P = this.bike.pos, B0 = this.stood ||= P.clone(); if (B0.distanceTo(P) > 30 && this.wait <= 0) { this.courier.stop(); this.onTray(); this.view.reset(); this.view.a = b.yaw; f.takeoff(); } B0.copy(P); /* the bike was put elsewhere from the map: the bird goes with it */ this.bike.v = damp(this.bike.v, 0, 3.5, dt); if (this.wait > 0) { this.wait -= dt; this.onTray(); f.fan = f.flap = 0; if (this.wait <= 0) { this.model.watch = null; f.takeoff(1.05); held.auto = .9; } } else if (!this.courier.steer(dt)) f.update(dt);
    if (this.courier.scene) held.auto = 0;
    if (held.auto > 0) { held.auto -= dt; f.gamma = Math.max(f.gamma, .5); f.v = Math.max(f.v, 5.5); f.flap = 1; } this.solid.update(b.pos, b.vel); this.courier.update(dt); for (const p of parts) p.update?.(dt, this.t); this.ground.x = b.pos.x; this.ground.y = b.pos.y; this.ground.z = b.pos.z; this.wings.update(dt, b, f, true);
  }
  /** Runs after the bike's own camera: puts the camera where the bird has it, and draws the bird. */
  draw(dt) {
    const b = bird, m = this.model, cam = this.camera, ride = this.mode() === 'ride'; if (!b.on && this.bike.root.visible) { this.onTray(); this.flight.fold = this.flight.fan = this.flight.flap = this.flight.brake = 0; } if (!b.on) { this.flight.rest += dt; m.watch = null; } m.show(this.mode() !== 'aloft' && (b.on || !!this.fly)); /* on the bike there is none: the switch calls it */ if (this.courier.scene) this.courier.handoff.sit();
    const lift = this.hold(dt); standsOn(lift); b.pos.y += lift; m.pose(dt, b, this.flight, this.t); b.pos.y -= lift; this.view.head = m.head; if (m.head) m.head.y -= lift;
    this.courier.handoff.draw();
    if (b.on && (ride || this.mode() === 'photo')) { const f = cam.fov; this.view.put(cam, ride ? dt : 0); if (!ride) { cam.fov = f; cam.updateProjectionMatrix(); } } const inside = b.on && b.view === 1 && !this.fly && !this.splatCamera.active; m.through(inside); if (inside !== this.vivid) { this.vivid = inside; this.canvas.style.filter = inside ? 'saturate(1.24) contrast(1.03)' : ''; }
    const F = this.fly; if (F) { F.t += dt / F.d; if (F.t >= 1) this.fly = null; else { const k = soft(clamp(F.t, 0, 1)), q = cam.quaternion.clone(), p = Z.copy(cam.position); cam.position.lerpVectors(F.from.p, p, k); cam.position.y += Math.sin(Math.PI * k) * (F.home ? .5 : .7); cam.quaternion.slerpQuaternions(F.from.q, q, k); cam.fov = F.from.f + (cam.fov - F.from.f) * k; cam.updateProjectionMatrix(); } }
    LEAVES.uPart.value = damp(LEAVES.uPart.value, b.on ? 1 : 0, 6, dt);
    this.down.update(dt, b); for (const p of parts) p.draw?.(dt); if (this.splatCamera.active) this.splatCamera.draw(dt); else this.courier.post.draw(); if (!b.on) this.wings.update(dt, b, this.flight, false);
  }
  /** The land comes up to bird and camera smoothly: at once near the ground, slowly from high above, or every fold of a hill would shake the picture. Gives how high the bird itself is lifted. */
  hold(dt) {
    const c = this.camera, b = bird, F = this.fly; if (!b.on && !F) { this.level = undefined; delete c.userData.hold; return H(this.bike.pos.x, this.bike.pos.z); } const h = b.on && b.what !== 'tray' ? H(b.pos.x, b.pos.z) : H(this.bike.pos.x, this.bike.pos.z); if (this.level === undefined) this.level = under(c);
    this.level = F && b.on && F.t < .02 ? this.level : damp(this.level, h, b.on ? 25 - 23 * clamp((b.pos.y - 4) / 40, 0, 1) : 5, dt); c.userData.hold = this.level; return b.on ? this.level : H(this.bike.pos.x, this.bike.pos.z);
  }
  /** How near the camera may see things: the bird is only a hand's breadth away. */
  get nearest() { return bird.on || this.fly ? (bird.view === 1 ? .02 : bird.pos.y > 40 ? .22 : .12) : 0; }
  fwd() { return [Math.sin(bird.yaw), -Math.cos(bird.yaw)]; }
  /** What the number at the bottom right shows. */
  get pace() { return bird.speed; }
}
