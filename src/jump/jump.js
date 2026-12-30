// A jump from beginning to end: up in the lift, the walk to the edge, the fall, the canopy, the landing and back to an ordinary walk.
// Up there she stands on a carrier that belongs to the street (docs/TRANSIT.md): her y is then a true height, so she flies smoothly over a town built on slopes. What she meets on the way is asked of the pigeon's world.
//   state   '' in the street   'lift'   'deck'   'fall'   'open'   'roof'   'wet'
import * as THREE from 'three';
import { U, angleTo, clamp, damp, lerp } from '../data.js';
import { H } from '../land.js';
import { emit } from '../play/bus.js';
import { Chute } from './canopy.js';
import { deck, dispose, kiosk, target } from './deck.js';
import { CANOPY, DEPLOY, FREEFALL, fall, glide, openHeight, points, pulls, verdict } from './flight.js';
import { atLift } from './places.js';
import { falling, hanging, mix } from './poses.js';
import { Roof } from './roof.js';
import { JumpSound } from './sound.js';
import './jump.css';

const soft = (v, a, b) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, wait = ms => new Promise(ok => setTimeout(ok, ms));
const AIR = { height: () => 0, piece: () => ({ top: 60 }), resolve() {}, room: (x, y, z, dx, dz, far) => far, sound: () => 'rubber', at: 0 }, Y = new THREE.Vector3(0, 1, 0), DROP = 22; // metres it takes to jump from a roof
const KEYS = [['A D', 'Steer'], ['W', 'Faster'], ['S', 'Slower'], ['V', 'View']];

export class Jump {
  constructor(G, below) {
    Object.assign(this, { G, below, foot: G.foot, bike: G.bike, solid: G.pigeon.solid, scene: below.street, state: '', site: null, t: 0, p: { x: 0, y: 0, z: 0 }, eye: new THREE.Vector3() });
    this.car = { matrix: new THREE.Matrix4(), flat: false, outside: true, doors: [], floor: AIR }; this.sound = new JumpSound(G.sound); this.best = G.play.saved.jumps ||= {};
    this.veil = document.createElement('div'); this.veil.className = 'jump-veil'; this.veil.innerHTML = '<b></b><span></span>'; G.renderer.domElement.after(this.veil);
    this.hud = document.createElement('div'); this.hud.className = 'jump-hud off'; this.hud.innerHTML = '<b></b><small>above the ground</small><svg viewBox="-17 -17 34 34"><path fill="#ffd24a" d="M0-13 9 9 0 4-9 9Z"/></svg><small></small>';
    this.keys = document.createElement('div'); this.keys.className = 'quick-keys jump-keys'; this.keys.innerHTML = KEYS.map(([k, w]) => `<span><kbd>${k}</kbd>${w}</span>`).join(''); G.ui.root.append(this.hud, this.keys);
    const go = G.walk.go.bind(G.walk); G.walk.go = way => this.state ? G.ui.toast('Not from up here', this.flying ? 'Land first.' : 'Jump, or take the way down.', '', 2400) : go(way);
  }
  get flying() { return this.state === 'fall' || this.state === 'open'; }
  get lift() { return H(this.p.x, this.p.z); }

  // ---------- what stands near a tower
  /** place: the tower she is near, if any. Its lift stands while she is about; platform and rings come with the first ride. */
  near(place, p) {
    const S = this.site; if (S && !this.state && !this.busy && (place ? place !== S.place : Math.hypot(S.place.x - p.x, S.place.z - p.z) > 600)) { for (const o of [S.kiosk, S.deck?.group, S.rings]) dispose(o); this.site = null; if (this.chute && this.chute.state !== 'down') { this.chute.dispose(); this.chute = null; this.want = ''; } }
    if (!place || this.site) return; const L = place.lift; this.site = { place, kiosk: kiosk({ ...L, y: this.G.streets.height(L.x, L.z) }, place.name) }; this.scene.add(this.site.kiosk);
  }
  async build(S) {
    if (!this.chute) { const c = this.chute = new Chute(); c.root.visible = true; c.wear(true); await this.G.world.prepare(c.root); c.root.visible = false; this.scene.add(c.root); }
    if (S.deck) return; const { top, mark, name } = S.place, base = H(S.place.x, S.place.z), D = deck({ ...top, y: base + top.y }, name, top.len, top.y), R = target(mark, this.G.streets.height(mark.x, mark.z) + .03);
    await this.G.world.prepare(D.group); await this.G.world.prepare(R); this.scene.add(D.group, R); S.rings = R; S.deck = D; S.y = base + top.y;
  }
  /** The lift's cabin in the street is no thing of the town's own, so she is kept out of it here. */
  bump() {
    const L = this.site?.place.lift, p = this.foot.pos; if (!L || !this.foot.on || this.foot.away) return; const dx = p.x - L.x, dz = p.z - L.z, s = Math.sin(L.yaw), c = Math.cos(L.yaw), out = dx * s - dz * c, side = dx * c + dz * s;
    if (Math.abs(side) > 1.45 || out > .28 || out < -2.1) return; if (out > -.9) { p.x += s * (.28 - out); p.z -= c * (.28 - out); } else { const m = Math.sign(side) * 1.45 - side; p.x += c * m; p.z += s * m; }
  }

  // ---------- the lift
  /** Dark, something happens, light again. from, to: metres counted meanwhile. */
  async fade(work, text, from, to, ms) {
    const [n, s] = this.veil.children, t0 = performance.now(); let on = true; s.textContent = text; n.textContent = from === to ? '' : `${Math.round(from)} m`; const tick = () => { if (!on) return; const k = soft(performance.now() - t0, 300, ms); if (from !== to) n.textContent = `${Math.round(lerp(from, to, k))} m`; requestAnimationFrame(tick); }; tick(); this.veil.classList.add('on');
    try { await wait(320); await Promise.all([work.before?.(), wait(Math.max(0, ms - 320))]); work.then(); await wait(120); } finally { on = false; this.veil.classList.remove('on'); }
  }
  async ride(up) {
    const S = this.site, F = this.foot, G = this.G; if (this.busy) return; this.busy = true; const was = this.state; this.state = 'lift'; G.ui.hint(F.h = ''); F.start('lift', Infinity, {}); this.ping(up); const gone = () => up ? !F.on || F.away || F.act?.name !== 'lift' : F.car !== this.car;
    try {
      await this.fade({ before: () => up ? this.build(S) : null, then: () => { if (gone()) { this.end(); return; } if (up) this.stand(S); else this.down(S); } }, S.place.name, up ? 0 : S.place.top.y, up ? S.place.top.y : 0, 2300); this.ping(up);
    } catch (e) { console.error('parachute', e); F.act = null; this.state = was; G.ui.toast(S.place.name, 'The lift is out of order. Press E to try again.', '', 4000); } finally { this.busy = false; }
  }
  ping(up) { this.G.sound.ping(up ? 880 : 660, .7, .05); this.G.sound.ping(up ? 1320 : 440, .8, .04, 'sine', .16); }
  /** Out of the lift, on the platform. */
  stand(S) {
    const F = this.foot, T = S.place.top; F.act = F.shot = null; this.car.floor = S.deck.floor; this.car.matrix.makeRotationY(-T.yaw).setPosition(T.x, S.y, T.z); this.aboard(0, 0, -2.4); this.state = 'deck'; this.chuteOn();
    this.G.ui.toast(S.place.name, 'Walk to the end of the board and jump with Space.', S.place.about, 6500);
  }
  aboard(x, y, z) { const F = this.foot, B = this.bike; F.sat = null; if (F.car !== this.car) F.board(this.car); Object.assign(F.at, { x, y, z, yaw: 0 }); F.carry(); F.v = F.air = F.dip = F.vy = 0; F.eyeY = F.y; F.feet.reset(); F.blend = F.arm = F.join = F.drawn = null; this.face(F.yaw); B.camPitch = 0; F.nearest = .22; }
  face(yaw) { const B = this.bike; this.foot.yaw = this.foot.yaw0 = B.camYaw = this.G.walk.head = yaw; B.look = 0; }
  chuteOn() { this.want = 'pack'; this.fresh = true; }
  /** Out of the lift again, below. */
  down(S) { const L = S.place.lift; this.ashore(L.x + Math.sin(L.yaw) * 1.6, L.z - Math.cos(L.yaw) * 1.6, L.yaw); }
  /** Back in the street, without a jump. */
  ashore(x, z, yaw) { const F = this.foot; this.end(); F.act = F.shot = F.sat = null; F.land(null, x, z, undefined, yaw); this.face(F.yaw); F.blend = null; }
  /** Nothing of it is left but the canopy that settles on the ground. */
  end() { if (this.flying) this.say(''); this.state = ''; this.foot.nearest = 0; this.sound.update('', 0, -1); this.quiet(); if (this.want !== 'down') { this.want = ''; if (this.chute) this.chute.root.visible = false; } }
  quiet() { this.hud.classList.add('off'); this.G.ui.root.classList.remove('jumping'); }

  // ---------- keys
  /** What she can do now: [key, words, what happens]. */
  get act() {
    const F = this.foot; if (this.busy || this.G.pigeon.on) return null;
    if (this.state === '') return this.site && F.on && !F.away && !F.busy && atLift(this.site.place, F.pos) ? ['use', `Take the lift up ${this.site.place.name}`, () => this.ride(true)] : null;
    if (this.state === 'deck') { const a = F.at, L = this.site.place.top.len; if (a.z < -L + .7 && Math.abs(a.x) < .75) return ['hop', 'Jump', () => this.leap()]; return a.z > -1.7 ? ['use', 'Take the lift down', () => this.ride(false)] : null; }
    if (this.state === 'fall') return this.t > .5 ? ['hop', 'Open the parachute', () => this.pull()] : null;
    if (this.state === 'roof') return F.busy ? null : this.edge() ? ['hop', 'Jump again', () => this.leap()] : ['use', 'Take the stairs down', () => this.stairs()]; return null;
  }
  key(k) {
    const a = this.act; if (a?.[0] === k) { a[2](); return true; } if (this.state === 'roof' && k === 'use' && !this.busy) { this.stairs(); return true; } return this.flying || this.busy || this.state === 'wet';
  }
  /** Is there enough air before her to jump from this roof? */
  edge() { const F = this.foot, x = F.pos.x + Math.sin(F.yaw) * 2.2, z = F.pos.z - Math.cos(F.yaw) * 2.2, y = F.y + .5; return F.y - H(x, z) - this.solid.floor(x, y - H(x, z), z).y > DROP; }

  // ---------- in the air
  leap() {
    const F = this.foot; Object.assign(this.p, { x: F.pos.x, y: F.y, z: F.pos.z }); this.yaw = this.cy = F.yaw; this.from = this.state; this.state = 'fall'; this.t = 0; this.deploy = -1; this.speed = 3.4; this.sink = -2.3; this.push = this.turn = this.lag = this.dive = 0; this.over = 99; this.arm = 1;
    this.car.floor = AIR; this.set(); this.chuteOn(); F.sat = this.car; F.glide(); F.shot = { from: [0, 0, 0], at: [0, 0, 0], fov: 62 }; this.view(0); F.start('jump', Infinity, { pose: () => this.pose() }); this.say(''); this.G.sound.one('step1', .2); this.hud.classList.remove('off'); this.G.ui.root.classList.add('jumping');
    if (this.from === 'deck') this.G.ui.toast('Free fall!', 'Space opens the parachute.', 'A D turn · W faster · S slower', 3200);
  }
  pull() { if (this.state !== 'fall') return; this.state = 'open'; this.deploy = 0; this.want = 'open'; this.say(''); this.G.ui.toast('Parachute open', 'A D steer · W faster · S brake', this.from === 'deck' ? 'Aim for the rings.' : '', 3600); }
  /** A hint while she cannot be asked for one: an act of hers silences those of a walk. */
  say(html) { if (this.said === html && !this.foot.h) return; this.said = html; this.foot.h = ''; this.G.ui.hint(html); }
  /** The carrier under her goes where she flies. */
  set() { this.car.matrix.makeRotationY(-this.yaw).setPosition(this.p.x, this.p.y, this.p.z); Object.assign(this.foot.at, { x: 0, y: 0, z: 0, yaw: 0 }); }

  update(dt) {
    this.slept = (this.slept || 0) + dt; const F = this.foot; if (this.state && this.state !== 'lift' && F.car !== this.car) { this.want = ''; F.sat = null; if (F.act?.name === 'jump') F.act = null; F.shot = null; this.end(); } // the map has put her somewhere else
    if (!this.state) this.bump(); if (!this.state || !dt) return; const flat = { x: F.pos.x, y: F.y - F.lift, z: F.pos.z }; if (this.state !== 'lift') this.solid.update(flat, this.flying ? { x: Math.sin(this.yaw) * this.speed, y: -this.sink, z: -Math.cos(this.yaw) * this.speed } : { x: 0, y: 0, z: 0 });
    if (this.site?.deck) this.site.deck.sock.rotation.set(.12 + .05 * Math.sin(F.t * 3.1), .4 * Math.sin(F.t * .5) + .12 * Math.sin(F.t * 2.3), 0);
    if (this.state === 'deck' && this.act?.[0] === 'hop' && !F.I.looking && !this.G.walk.locked) this.bike.camPitch = damp(this.bike.camPitch, -.95, 3, dt); // at the edge she looks down
    if (this.state === 'roof') this.roof.stand(F.at.x, F.at.z, F.at.y);
    if (this.flying) this.fly(Math.min(dt, .05)); else if (this.state === 'wet') { this.p.y = Math.max(this.p.y - dt * 1.4, this.bed); this.set(); }
  }
  fly(dt) {
    const F = this.foot, I = F.I, p = this.p, open = this.state === 'open'; this.t += dt; if (open) this.deploy += dt; const full = open && this.deploy > DEPLOY.snivel;
    this.push = damp(this.push, (I.go ? 1 : 0) - (I.brake ? 1 : 0), 3.2, dt); this.turn = damp(this.turn, I.steer || 0, 3, dt); this.dive = damp(this.dive, Math.max(0, this.push), 2, dt); if (this.t > .5) this.yaw += this.turn * (full ? CANOPY : FREEFALL).turn * dt;
    const want = glide(full, this.push, this.turn, this.over); this.speed = damp(this.speed, want.speed, full ? 1.3 : .8, dt); this.sink = fall(this.sink, dt, this.deploy, this.push, this.turn, this.over);
    const y0 = p.y - H(p.x, p.z); p.x += Math.sin(this.yaw) * this.speed * dt; p.z -= Math.cos(this.yaw) * this.speed * dt; p.y -= this.sink * dt; this.rim(dt); this.walls(dt, full);
    const g = H(p.x, p.z), f = this.solid.floor(p.x, Math.max(y0, p.y - g) + .6, p.z); this.over = p.y - g - f.y; if (!open && this.over < openHeight(this.sink)) this.pull();
    if (this.over <= .02 && this.sink > 0) return this.touch(f, g); this.set(); this.sound.update(open ? 'open' : 'free', this.sink, this.deploy, Math.max(Math.abs(this.turn), -this.push)); this.view(dt); this.board(); this.say(this.act ? '<kbd class="tap">Space</kbd> Open the parachute' : '');
  }
  /** At the edge of the city the wind turns her back. */
  rim(dt) {
    const p = this.p, q = { x: p.x, z: p.z }, [x0, z0, x1, z1] = this.solid.bounds, m = 45, E = this.G.walk.edge, was = E?.opening; q.x = clamp(q.x, x0 + m, x1 - m); q.z = clamp(q.z, z0 + m, z1 - m); if (E) E.opening = true; this.G.ground.keepIn(q); if (E) E.opening = was; // without the card that ends a walk there
    const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < .01) return; this.yaw += angleTo(this.yaw, Math.atan2(dx, -dz)) * (1 - Math.exp(-dt * 1.8)); const k = Math.min(1, 9 * dt / d); p.x += dx * k; p.z += dz * k;
  }
  /** She slides along walls, and the canopy, which is wider, keeps her off them a little. */
  walls(dt, full) {
    const p = this.p, g = H(p.x, p.z), q = { x: p.x, y: p.y - g + 1, z: p.z }, h = this.solid.hit(q, .6);
    if (h && Math.abs(h.y) < .6) { p.x = q.x; p.z = q.z; const l = Math.hypot(h.x, h.z) || 1, nx = h.x / l, nz = h.z / l, s = Math.sin(this.yaw), c = -Math.cos(this.yaw); if (s * nx + c * nz < 0) { const side = s * -nz + c * nx > 0 ? 1 : -1, to = Math.atan2(-nz * side + nx * .35, -(nx * side + nz * .35)); this.yaw += angleTo(this.yaw, to) * (1 - Math.exp(-dt * 5)); this.speed = damp(this.speed, 2.5, 4, dt); } }
    if (!full) return; const w = { x: p.x, y: p.y - g + 9.5, z: p.z }, k = this.solid.hit(w, 3.4); if (k && Math.abs(k.y) < .75) { const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz) || 1, m = Math.min(d, 3.2 * dt); p.x += dx / d * m; p.z += dz / d * m; }
  }
  pose() {
    const t = this.t, free = () => falling(t, { lean: 1.38 * soft(t, .3, 1.5), turn: this.turn, dive: this.dive, flat: Math.max(0, -this.push), flail: 1 - soft(t, .5, 1.9) }); if (this.state === 'fall') return free();
    const c = this.chute, k = soft(this.deploy, DEPLOY.bag, DEPLOY.snivel + .2), flown = soft(this.deploy, DEPLOY.snivel, DEPLOY.inflate + .4), P = pulls(Math.min(this.push, lerp(this.push, -.9, this.flare)) * flown, this.turn * flown), h = () => hanging(t, { lean: (c.lean || 0) * .55, roll: (c.roll || 0) * .8, swing: clamp(c.swing || 0, -.25, 1), L: P.L, R: P.R, ready: this.flare }); return k >= 1 ? h() : mix(free(), h(), k);
  }
  get flare() { return this.state === 'open' && this.deploy > DEPLOY.inflate ? 1 - soft(this.over, 1.5, 9) : 0; }

  /** Where the eye is: over her while she falls, farther back under the canopy so that all of it can be seen, near her again for the landing. */
  view(dt) {
    const F = this.foot, B = this.bike, p = this.p, W = this.G.walk; if (!F.view) { F.shot = null; return; } F.shot ||= { from: [], at: [], fov: 62 }; const k = this.state === 'open' ? soft(this.deploy, .3, 1.7) : 0, low = k * (1 - soft(this.over, 6, 40)); this.cy += angleTo(this.cy, this.yaw) * (1 - Math.exp(-dt * 2.6)); this.lag = damp(this.lag, Math.max(0, this.sink) * .045, 2.6, dt);
    const a = this.cy + (W.locked ? angleTo(this.yaw, W.head) : B.look), s = Math.sin(a), c = -Math.cos(a), away = soft(this.t, 0, 1.3), back = lerp(lerp(2.6, 3.4, away), lerp(13.5, 9.5, low), k), up = lerp(lerp(2, 4.6, away) + this.lag, lerp(8.2, 4.4, low), k) - B.camPitch * lerp(3, 9, k), look = lerp(lerp(1.2, .4, away), lerp(3.4, 3.1, low), k), lead = lerp(1.5, 2, k), g = this.lift, shake = this.state === 'fall' ? .03 * (this.sink / 54) ** 2 : .09 * Math.exp(-((this.deploy - 1.05) ** 2) * 14), n = F.t;
    const at = [p.x + s * lead, p.y - g + look, p.z + c * lead], from = [p.x - s * back, p.y - g + up, p.z - c * back], d = { x: from[0] - p.x, y: from[1] - (p.y - g + 1.4), z: from[2] - p.z }, l = Math.hypot(d.x, d.y, d.z), h = this.solid.ray({ x: p.x, y: p.y - g + 1.4, z: p.z }, { x: d.x / l, y: d.y / l, z: d.z / l }, l, false), m = h ? Math.max(.12, (h.t - .5) / l) : 1; this.arm = m < this.arm ? m : damp(this.arm, m, 2, dt);
    F.shot.from = [p.x + d.x * this.arm + shake * Math.sin(n * 43), Math.max(p.y - g + 1.4 + d.y * this.arm, .5) + shake * Math.sin(n * 57), p.z + d.z * this.arm + shake * Math.sin(n * 37)]; F.shot.at = at; F.shot.fov = lerp(62 + 12 * soft(this.sink, 10, 50), 64, k);
  }
  /** Height and the way to the rings. */
  board() {
    const [n, , arrow, m] = this.hud.children, p = this.p, h = Math.max(0, Math.round(this.over)); if (this.told !== h) { n.textContent = `${this.told = h} m`; this.hud.classList.toggle('pull', this.state === 'fall' && this.over < openHeight(this.sink) * 1.6); }
    const q = this.from === 'deck' && this.site?.place.mark; arrow.style.display = m.style.display = q ? '' : 'none'; if (!q) return; arrow.style.transform = `rotate(${angleTo(this.cy, Math.atan2(q.x - p.x, p.z - q.z))}rad)`; const d = `${Math.round(Math.hypot(q.x - p.x, q.z - p.z))} m to the rings`; if (m.textContent !== d) m.textContent = d;
  }

  // ---------- down
  touch(f, g) {
    const F = this.foot, p = this.p, G = this.G, high = f.y - G.streets.height(p.x, p.z); this.quiet(); this.say(''); this.sound.update('', 0, -1); if (f.what === 'water') return this.splash();
    if (this.from === 'deck' && Math.hypot(p.x - this.site.place.top.x, p.z - this.site.place.top.z) < 9 && p.y > this.site.y - 30) return this.stand(this.site); // she never got clear of the tower's own top
    this.want = 'down'; p.y = g + f.y; const v = Math.min(this.speed, 3.4); this.sound.land(G.streets.surface(p.x, p.z) === 4);
    if (high > 2.3) { this.set(); F.sat = null; F.shot = null; F.act = null; F.glide(); this.roof = new Roof(this.solid, { ...p }); this.car.floor = this.roof; this.car.matrix.makeTranslation(p.x, p.y, p.z); F.at.yaw = this.yaw; F.carry(); this.face(this.yaw); F.v = 0; F.landed = 0; F.hit = 3; this.state = 'roof'; G.ui.toast('On a roof', 'E takes the stairs down to the street.', '', 4200); return; }
    const q = this.free(p.x, p.z); F.glide(); F.act = F.shot = F.sat = null; F.land(null, q.x, q.z, undefined, this.yaw); this.face(this.yaw); F.v = v; F.landed = 0; F.hit = 3; const from = this.from; this.end(); if (from === 'deck') this.score(Math.hypot(p.x - this.site.place.mark.x, p.z - this.site.place.mark.z)); else G.ui.toast('Safe and sound', 'Back in the street.', '', 3000); emit('parachuted', { x: p.x, z: p.z });
  }
  /** Room to stand beside a car, a bench or a bin. */
  free(x, z) { const S = this.G.streets, ok = q => { const g = S.height(q.x, q.z), f = this.solid.floor(q.x, g + 2.6, q.z); return f.what === 'ground' || f.y < g + .45; }; for (let i = 0; i < 40; i++) { const r = .32 * Math.sqrt(i) * 1.6, q = { x: x + Math.cos(i * 2.4) * r, z: z + Math.sin(i * 2.4) * r }; S.resolve(q, .28); S.bumpPosts(q, .28); if (ok(q)) return q; } return S.nearest(x, z, 400, 7) || { x, z }; }
  score(d) {
    const id = this.site.place.id, n = points(d), was = this.best[id] || 0, S = this.G.ui, far = d < 10 ? d.toFixed(1) : Math.round(d); if (n > was) { this.best[id] = n; S.save(); }
    S.toast(verdict(d), n ? `${far} m from the centre of the rings · ${n} points` : `${far} m from the rings`, n > was ? was ? `Your best from ${this.site.place.name}; it was ${was}` : '' : was ? `Your best from ${this.site.place.name}: ${was}` : '', 6500); if (n >= 500) this.G.sound.found();
  }
  async stairs() { if (this.busy) return; const p = this.foot.pos, q = this.G.streets.nearest(p.x, p.z, 500, 7); if (!q) return; this.busy = true; try { await this.fade({ then: () => { if (this.foot.car === this.car) { this.ashore(q.x, q.z, this.foot.yaw); this.G.walk.stand(q.x, q.z, this.foot.yaw); } } }, 'Down the stairs', 0, 0, 900); } finally { this.busy = false; } }
  async splash() {
    const G = this.G, p = this.p; this.state = 'wet'; this.bed = p.y - 1.5; this.want = 'down'; G.sound.one('splash', .5); this.busy = true; const q = G.streets.nearest(p.x, p.z, 2500, 7);
    try { await wait(500); await this.fade({ then: () => { if (this.foot.car !== this.car) return; this.want = ''; const at = q || this.site.place.lift; this.ashore(at.x, at.z, this.yaw); G.walk.stand(at.x, at.z, this.yaw); } }, 'A boat brings you ashore', 0, 0, 1500); G.ui.toast('Into the water', 'Wet, but in one piece.', 'The lift is still there', 4200); } finally { this.busy = false; }
  }

  // ---------- each picture
  frame(dt, camera) {
    const c = this.chute, F = this.foot, h = this.bike.hero; if (F.car === this.car) camera.userData.hold = F.lift; // the pigeon takes it off again in each picture, and from this high the land would then be that of the whole neighbourhood
    if (!c || !this.want) return void (this.slept = 0); const r = c.root, down = this.want === 'down'; if (this.fresh) { this.fresh = false; c.state = 'none'; }
    if (!down) { r.position.copy(h.root.position); r.rotation.y = h.root.rotation.y; } else if (this.state === 'wet') r.position.y = this.p.y - this.lift; else if (c.state !== 'down') { r.position.set(this.p.x, this.p.y - this.lift, this.p.z); r.rotation.y = -this.yaw; }
    this.eye.copy(camera.position).sub(r.position).applyAxisAngle(Y, -r.rotation.y); const free = this.sink > 0 ? Math.atan2(this.sink, Math.max(3, this.speed)) : 0;
    c.update(this.slept || dt, { state: this.want, deployed: this.deploy, body: h.body, turn: this.turn, push: this.push, flare: this.flare, back: (Math.PI / 2 - free) * .9, eye: this.eye, dot: 1.1 * Math.tan(camera.fov * Math.PI / 360) / (this.G.finish.rt?.height || innerHeight), bright: lerp(.03, .15, 1 - U.uNight.value) }); c.pack.visible = down || !!F.view; this.slept = 0; if (down && c.state === 'none') this.want = '';
  }
}
