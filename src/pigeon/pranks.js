// The pigeon's mischief: what it eats and steals, what it drops and on whom, who laughs, who shakes a fist, who comes after it, and what all that is worth.
// It reads the bird and asks `place` (mischief.js, which asks world.js) what is solid. Everybody else hears of it through src/play/bus.js.
import * as THREE from 'three'; import { clamp, damp, hash, angleTo, project } from '../data.js'; import { KINDS } from '../traffic.js'; import { POSTS } from '../life.js'; import { HOLD, GRIP } from '../people/pose.js'; import { palette } from '../people/cast.js';
import { on, emit } from '../play/bus.js'; import { voiceOf } from '../play/voices.js'; import { onRambla } from '../play/thieves.js';
import { merge } from '../shapes.js'; import { fall, aim, release, leadDrop, part, Marks, Falling, Ring, proud } from './drop.js'; import { worth, spared } from './points.js'; import { HELD, bite } from './held.js'; import { Food, FEEDERS, LYING } from './food.js'; import { Foes } from './foes.js'; import { Flock } from './flock.js'; import { Card } from './card.js'; import { Dares } from './dares.js'; import { cookMischief } from './noises.js';
const COST = 7, REACH = 1.75, HATS = new Set(['old_man', 'tourist_man', 'tourist_woman', 'beach_woman', 'builder', 'sweeper', 'skater', 'guardia', 'hijab_woman']), HEAD = 5, SHOULDER = [7, 11], BUSY = new Set(['push', 'pull', 'umbrella', 'tray', 'stick']), SKULL = [.094, .1, .115], DOME = .124, SKULLZ = .006, MILK = new THREE.Color(0xf6f4ec), UP = new THREE.Vector3(0, 1, 0);
export const COLOM = project(41.3758, 2.17777), WED = [[41.38382, 2.18201], [41.38395, 2.17595]].map(q => project(...q));
// roofs and windscreens, from the tail to the nose: [share of the length, height]; glass: which stretch of it is the windscreen
const CAR = { h: [[-.5, .95], [-.4, 1.02], [-.27, 1.4], [.08, 1.45], [.27, .98], [.46, .76], [.5, .6]], glass: [.08, .28] }, VAN = { h: [[-.5, 1.9], [.2, 1.95], [.37, 1.15], [.5, .85]], glass: [.2, .38] }, BUS = { h: [[-.5, 3.15], [.46, 3.15], [.5, 2.6]], glass: [.46, .51] }, BIKE = { h: [[-.5, .8], [-.2, 1.2], [.12, 1.62], [.3, 1.1], [.5, .7]], glass: null };
const FORM = { van_white_bcn: VAN, white_van: VAN, ambulance_bcn: VAN, bin_lorry: BUS, tmb_bus: BUS, tmb_bus_long: BUS, vila_bus: BUS, aerobus: BUS, bus_turistic: BUS, moto_scooter: BIKE, cargo_bike: BIKE }, tall = (F, u) => { for (let i = 1; i < F.length; i++) if (u <= F[i][0]) { const [a, b] = F[i - 1], [c, d] = F[i]; return b + (d - b) * (u - a) / (c - a); } return F.at(-1)[1]; };
Object.assign(HOLD, { wipe: { p: [-.1, .32, .02], n: [-.35, -.9, 0], e: [.95, .35, -.1], f: [-.9, .1, .35] }, giggle: { p: [-.13, .2, .19], n: [-.2, .1, -.97], e: [.7, -1, -.1], f: [-.7, .7, .1] } }); Object.assign(GRIP, { wipe: [.1, .15], giggle: [.35, .5] }); const WIPE = [...HOLD.wipe.p];

// what a line speaks of: nobody mourns a sandwich over a stolen ice cream, or their hair over a wet shoulder
const ON_HEAD = /cap!|warm|calva|hair|peluquer/i, ON_COAT = /jaqueta/i, FOOD = { ice: /helado/i, sandwich: /sandwich|bocadillo|fuet/i, churros: /churro/i }, ANY = /sandwich|bocadillo|fuet|churro|helado|croissant/i;
const suits = on => l => on === 'shoulder' ? !ON_HEAD.test(l.text) : !ON_COAT.test(l.text), tastes = id => { const r = HELD[id].ice ? FOOD.ice : FOOD[id]; return l => !ANY.test(l.text) || !!r?.test(l.text); };

export class Mischief {
  /** o: { scene, camera, street, streets, traffic, life, props, sound, ui, bike, bird, place }. place: { floor(x, z, y): height of the highest thing under y, cover(x, y, z): is there a roof or a tree over it, cut(a, b): the first solid thing between two places, { x, y, z, n (its normal), what } or null, hurt(why, dx, dz, soft), glance(point): keep the landing point in view, eyes(): where the bird's eyes are }. */
  constructor(o) {
    Object.assign(this, o); this.people = o.traffic.people; this.bodies = o.street.bodies; this.voices = o.street.voices; this.on = false; this.t = 0; this.k = 1; this.row = 0; this.heat = 0; this.mix = 0; this.hue = new THREE.Color(0xf6f4ec); this.air = []; this.later = []; this.queue = []; this.log = []; this.mouth = null; this.M = new THREE.Matrix4(); this.B = new THREE.Matrix4(); this.V = new THREE.Vector3(); this.wet = new Map(); this.spot = {};
    const S = o.ui.saved; S.pigeon = Object.assign({ best: 0, total: 0, hits: 0, eaten: 0, row: 0, dares: {}, heads: [], ring: true }, S.pigeon); this.saved = S.pigeon; this.score = 0; this.places = {};
    this.marks = new Marks(o.scene); this.falling = new Falling(o.scene); this.pate = pate(); o.scene.add(this.pate); this.ring = new Ring(o.scene); this.food = new Food({ scene: o.scene, props: o.props, streets: o.streets }); const say = (a, b) => this.card.shout(a, b), once = (n, x, z, gain = .5, more) => this.noise(n, x, z, gain, more), floor = (x, z, y) => this.place.floor(x, z, y), cover = (x, y, z) => this.place.cover(x, y, z);
    this.card = new Card(o.ui.root, this); this.flock = new Flock({ camera: o.camera, scene: o.scene, life: o.life, floor }); this.foes = new Foes({ scene: o.scene, life: o.life, floor, cover, say, once, hurt: (...a) => this.hurt(...a) }); this.dares = new Dares(this);
    this.bit = {}; for (const id in HELD) { const g = o.traffic.people.crowd && heldMesh(id); if (g) { g.visible = false; o.scene.add(g); this.bit[id] = g; } }
    on('landed', e => { if (this.on) this.sat(e.what); }); on('peck', () => { if (this.on) this.peck(true); });
  }
  async load() { await Promise.all([this.foes.load(), this.flock.load(), Promise.resolve(this.sound.cooked).then(() => cookMischief(this.sound.bank))]); return this; }
  dice() { return hash(this.k++, 9091); }
  noise(n, x, z, gain = .5, more = {}) { this.sound.ears?.once('pigeon-' + n, x, z, { gain, ref: 5, far: 90, rate: .94 + this.dice() * .12, see: false, ...more }); }
  after(sec, fn) { this.later.push([this.t + sec, fn]); }
  turn(on) { if (this.on === on) return; this.on = on; this.card.show(on); if (on) { this.score = 0; this.row = 0; } else { this.air = []; this.flock.clear(); this.foes.clear(); this.dares.stop(); this.bird.sight = this.aimed = null; this.place.glance(null); this.ring.show(null, 0, 0, 1); this.mouth = null; for (const id in this.bit) this.bit[id].visible = false; this.food.clear(); this.keep(); } }
  keep() { const S = this.saved; S.best = Math.max(S.best, this.score); this.ui.save(); }
  get dropsLeft() { return Math.floor(this.bird.belly / COST); }
  key(code) {
    if (code === 'KeyB') {
      if (this.bird.mode === 'hit' || this.bird.belly >= 100) return;
      const { x, z } = this.bird.pos;
      this.fill({ ...LYING.seeds, fill: 100 });
      this.noise('peck', x, z);
      this.noise('gulp', x, z, .4, { at: .16 });
      emit('eat', { food: LYING.seeds.name, from: 'pouch' });
      return;
    }
    if (code === 'KeyC') {
      if (this.bird.mode !== 'air') return this.card.shout('Take off first', 'Press Space to fly');
      if (this.bird.belly < COST) return this.card.shout('Empty', 'B · Eat pocket seeds');
      this.saved.ring = true;
      this.bird.sight = this.bird.sight ? null : { x: 0, forward: 0 };
      return;
    }
    if (code === 'Space') return this.bird.mode === 'air' ? this.drop() : null; if (code === 'KeyE') return this.bird.mode === 'air' ? this.peck() : null; /* on its feet the bird pecks first, and says so */ if (code === 'KeyN') return this.dares.next(); if (code === 'KeyG') { this.bird.sight = this.aimed = null; this.saved.ring = !this.saved.ring; this.card.shout(this.saved.ring ? 'Ring on' : 'No ring', this.saved.ring ? '' : 'Half as many points again'); } }
  sat(what) { this.row = 0; this.dares.landed(what); }
  hurt(why, dx = 0, dz = 0, soft = false) { const p = this.bird.pos; this.row = 0; this.mouth = null; this.place.hurt(why, dx, dz, soft); }

  // ---- eating
  /** What E would do now: { p, id } for somebody's lunch, { q } for something that lies there, or null. */
  within() {
    const B = this.bird, P = B.pos; let best = null, bd = 9; if (this.mouth) return null; for (const p of this.people.p) { if (p.gone || p.fallen || Math.abs(p.x - P.x) > 2.4 || Math.abs(p.z - P.z) > 2.4) continue; const id = bite(p); if (!id || spared(p)) continue; const h = this.hand(p, p.has.some(h => h === id + 'L')), d = Math.hypot(h.x - P.x, h.y - P.y, h.z - P.z); if (d < REACH && d < bd) { bd = d; best = { p, id, at: h }; } }
    if (best) return best; const q = this.food.near(P, B.mode === 'air' ? 1.5 : .9); return q ? { q } : null;
  }
  peck(down) { const w = this.within(); if (this.bird.mode === 'hit') return; if (!w) { if (down) this.noise('peck', this.bird.pos.x, this.bird.pos.z, .3); return; } w.q ? this.eat(w.q) : this.snatch(w.p, w.id); }
  eat(q) { const f = this.food.take(q), P = this.bird.pos; this.noise('peck', P.x, P.z, .5); this.after(.18, () => this.noise('gulp', P.x, P.z, .35)); this.fill(f); emit('eat', { food: f.name, from: q.table ? 'table' : 'ground' }); this.card.pop(f.name, q.x, q.y + .3, q.z, 'eat'); }
  fill(f) { const B = this.bird; B.belly = Math.min(100, B.belly + f.fill); this.hue.lerp(new THREE.Color(f.mix), .62); this.mix = 6; this.saved.eaten++; this.dares.ate(f); }
  snatch(p, id) {
    const f = HELD[id], B = this.bird, P = B.pos, s = p.s0, g = p.g; p.has = p.has.filter(h => h !== id && h !== id + 'L'); if (g) g.has = p.has; /* or the gesture gives it back */ for (const q of g ? [p, g] : [p, s]) { if (q.R === 'coffee') q.R = null; if (q.L === 'coffee') q.L = null; } if (g) for (const k of ['L', 'R']) if (s[k] === 'coffee') s[k] = null; p.R = p.L = null; p.fed = 2; this.mouth = { id, f, t: 0 }; this.noise('peck', P.x, P.z, .6);
    const l = Math.hypot(B.vel.x, B.vel.z) || 1, side = this.dice() < .5 ? 1 : -1; this.bodies.start(p, side, [B.vel.x / l, B.vel.z / l]); this.bodies.look(p, 5); this.gaze(p, 2.5, .5); this.after(.05, () => this.bodies.gest(p, 'up', 1.7)); this.after(.8, () => this.chase(p)); p.fits = tastes(id); this.voices.soon('snatch', [p], 1.5); emit('snatch', { person: p }); emit('eat', { food: f.name, from: 'hand' }); this.add(50, f.name, p.x, p.y + 2.9, p.z); this.crowd(p, 9, .6); this.dares.snatched(id, p);
  }
  /** They run a few steps after you, stop, and shake a fist. */
  chase(p) { if (p.gone || p.fallen || p.sit || p.ctl) return this.bodies.gest(p, 'fist', 2.4); let n = 0; this.bodies.lead(p, 4.6, (q, dt) => { n += dt; q.dg = 0; const P = this.bird.pos; if (n < 2.3 && this.streets.surface(q.x, q.z) > 0) this.bodies.go(q, P.x, P.z, 2.6, dt, 1.6); else { q.v = damp(q.v, 0, 6, dt); q.yaw += clamp(angleTo(q.yaw, Math.atan2(P.x - q.x, q.z - P.z)), -5 * dt, 5 * dt); if (!q.shook) { q.shook = 1; this.bodies.drop(q); this.bodies.gest(q, 'fist', 2.2); } } }, () => { p.shook = 0; }); }
  /** Lunch comes into people's hands: an ice cream on the beach and the Rambla, a sandwich in the street. */
  serve() { const sea = this.places.sea || 0, busy = this.places.rambla ? 1.6 : 1; for (const p of this.people.p) { if (p.fed || p.gone) continue; p.fed = 1; const s = p.s0; if (p.id === 'old_man' && hash(p.n, 70) < .6) this.shave(p); if (p.has.length || p.g || p.ctl || spared(p) || ['sweeper', 'guardia', 'waiter', 'builder', 'runner_man', 'runner_woman'].includes(p.id) || BUSY.has(p.R) || BUSY.has(p.L)) continue; if (hash(p.n, 71) > (sea ? .6 : .34 * busy)) continue; const ids = Object.keys(HELD), w = ids.map(i => HELD[i].p * (sea && HELD[i].ice ? 3 : 1)); let r = hash(p.n, 72) * w.reduce((a, b) => a + b), i = 0; while ((r -= w[i]) > 0 && i < ids.length - 1) i++; const right = hash(p.n, 73) < .6; p.has = [ids[i] + (right ? '' : 'L')]; if (right) p.R = s.R = 'coffee'; else p.L = s.L = 'coffee'; } }

  // ---- where bodies are
  /** Matrix of a bone of p, from the pose they stand in to where they are now. */
  bone(p, b, out) { const m = this.people.crowd.bonesOf(p.row), o = b * 12, c = Math.cos(p.yaw), s = Math.sin(p.yaw), w = p.scale * p.wide; out.set(m[o], m[o + 1], m[o + 2], m[o + 3], m[o + 4], m[o + 5], m[o + 6], m[o + 7], m[o + 8], m[o + 9], m[o + 10], m[o + 11], 0, 0, 0, 1); return out.premultiply(this.B.set(c * w, 0, -s * w, p.x, 0, p.scale, 0, p.y, s * w, 0, c * w, p.z, 0, 0, 0, 1)); }
  hand(p, left, v = new THREE.Vector3()) { return v.set(0, .04, 0).applyMatrix4(this.bone(p, left ? 23 : 22, this.M)); }
  crown(p, v = new THREE.Vector3()) { const J = p.body.J[HEAD]; return v.set(J[0], p.body.H, J[2] - .015).applyMatrix4(this.bone(p, HEAD, this.M)); }
  /** Head up to the sky for so many seconds. */
  gaze(p, sec, k = .75) { p.sky = this.t + sec; p.skyk = k; }
  look() { for (const p of this.people.p) if (p.sky) { if (p.sky > this.t) p.nod = damp(p.nod, -p.skyk, 16, 1 / 60); else p.sky = 0; } }
  /** Those who saw it: they look, laugh, point, or film. */
  crowd(p, r, share = .7) { let n = 0; for (const q of this.people.p) { if (q === p || q.gone || q.ctl || q.fallen || n > 6) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > r || hash(q.n, this.k) > share) continue; n++; this.after(.25 + d * .05 + this.dice() * .3, () => { if (q.gone) return; q.stop = Math.max(q.stop || 0, this.people.t + 2.5); q.heed ??= 0; const u = this.dice(); if (!q.sit && q.mode !== 'cross' && !q.ctl) this.bodies.lead(q, 2.6, (o, dt) => { o.v = damp(o.v, 0, 8, dt); o.yaw += clamp(angleTo(o.yaw, Math.atan2(p.x - o.x, o.z - p.z)), -5 * dt, 5 * dt); }); this.gest(q, u < .4 ? 'giggle' : u < .72 ? 'point' : u < .86 ? 'film' : 'clap', 2.3); }); } return n; }

  // ---- the drop
  drop(own = true, from = this.bird, size = 1, target) {
    const B = this.bird, P = from.pos || from; if (own) { if (this.t - (this.last ?? -9) < .22) return false; if (B.belly < COST) { if (this.t - (this.dry ?? -9) > 2) { this.dry = this.t; this.card.shout('Empty', 'B · Eat pocket seeds'); this.noise('peck', P.x, P.z, .3); } return false; } this.last = this.t; B.belly -= COST; }
    const start = own ? release(B) : { x: P.x, y: P.y - .1, z: P.z, vx: from.vx, vy: from.vy - .6, vz: from.vz };
    if (target && !target.gone && !target.fallen) leadDrop(start, target, target);
    const drop = { ...start, y0: P.y, v0: B.vel.length(), hex: this.hue.getHex(), size, own, blind: !this.saved.ring };
    const p = own && !drop.blind && this.aimed?.who;
    if (p && !p.gone && !p.fallen) {
      drop.vx = this.aimed.vx;
      drop.vz = this.aimed.vz;
    }
    if (own) B.sight = null;
    this.air.push(drop);
    if (own) { this.noise('plip', P.x, P.z, .3); emit('drop', { x: P.x, y: P.y, z: P.z }); if (this.mix > 0 && --this.mix <= 0) this.hue.copy(MILK); else this.hue.lerp(MILK, .12); const targets = this.courier?.queue?.volley(p);
      this.flock.list.forEach((q, i) => this.after(.08 + hash(i, this.k) * .45, () => this.on && this.flock.list.includes(q) && this.drop(false, q, .75, targets?.[i]))); } return true;
  }
  /** What a falling drop meets on its last step, or null. d has moved from (px, py, pz). */
  meets(d, py) {
    const easy = d.own && this.saved.ring ? 1.75 : 1.25; if (d.y < 2.6) for (const p of this.people.p) { if (p.gone || p.fallen || Math.abs(p.x - d.x) > 1.1 || Math.abs(p.z - d.z) > 1.1) continue; const c = this.crown(p, this.V), top = c.y, q = { x: c.x, z: c.z, top, shade: p.has.some(h => h.startsWith('umbrella')) ? 1 : 0, hands: [] }; if (d.y > top + .4) continue; for (const h of p.has) { const l = h.endsWith('L'), k = l ? h.slice(0, -1) : h, what = HELD[k] ? HELD[k].ice ? 'icecream' : 'food' : ['phone', 'coffee', 'camera'].includes(k) ? k : null; if (what) { const v = this.hand(p, l); q.hands.push([v.x, v.y, v.z, what]); } } if (q.shade) q.top = top + .35; const w = part(q, d.y > q.top ? { ...d, y: Math.min(d.y, q.top) } : d, easy); if (w && d.y <= q.top + .05) return { p, on: w }; }
    for (const v of this.traffic.v) { const T = KINDS[v.t], dx = d.x - v.x, dz = d.z - v.z; if (v.gone || d.y > 4.4 || dx * dx + dz * dz > (T.L / 2 + 1) ** 2) continue; const fx = Math.sin(v.yaw), fz = -Math.cos(v.yaw), f = (dx * fx + dz * fz) / T.L, s = Math.abs(dz * fx - dx * fz), F = FORM[T.id] || CAR; if (Math.abs(f) > .5 || s > T.w + .06) continue; const h = tall(F.h, f); if (d.y > h) continue; if (py < h - .5) continue; d.y = h; return { v, on: F === BIKE && f > -.2 && f < .3 ? 'hat' : F.glass && f > F.glass[0] && f < F.glass[1] ? T.id === 'taxi_bcn' && v.v > 1 ? 'taxi' : 'windscreen' : 'roof', slope: (tall(F.h, f - .03) - tall(F.h, f + .03)) / (.06 * T.L) }; }
    const R = this.bike.pos, yaw = this.bike.yaw || 0; if (d.y < 1.95 && py > 1.2 && Math.hypot(d.x - R.x + Math.sin(yaw) * .1, d.z - R.z - Math.cos(yaw) * .1) < .3 * easy) return { on: 'rider' }; const g = this.foes.gull; if (g && Math.hypot(g.x - d.x, g.y - d.y, g.z - d.z) < .7) return { on: 'gull', soft: 1 }; for (const c of this.life.cats || []) if (d.y < (c.y || 0) + .35 && Math.hypot(c.x - d.x, c.z - d.z) < .35) return { on: 'cat', soft: 1 }; return null;
  }
  fly(dt) {
    for (const d of [...this.air]) { const from = this.from ||= new THREE.Vector3(), to = this.to ||= new THREE.Vector3(), end = this.end ||= {}; from.set(d.x, d.y, d.z); Object.assign(end, d); fall(end, dt); to.set(end.x, end.y, end.z); const w = this.place.cut(from, to), n = Math.max(1, Math.ceil(dt / .012)); let hit = null; for (let i = 0; i < n && !hit; i++) { const py = d.y; fall(d, dt / n); if (w && d.y <= w.y) break; hit = this.meets(d, py); } if (!hit && w) { d.x = w.x; d.y = w.y; d.z = w.z; hit = { on: 'ground', n: w.n, what: w.what }; } if (!hit) { if (d.y < -20) this.air.splice(this.air.indexOf(d), 1); continue; } this.air.splice(this.air.indexOf(d), 1); this.land(d, hit); }
  }
  land(d, hit) {
    const V = this.V, { p, v } = hit; let { on } = hit, moving = 0, mark; this.noise('splat', d.x, d.z, d.own ? .75 : .4, { ref: 7 }); const size = (d.size || 1) * (.34 + Math.min(.4, (d.y0 - d.y) * .012));
    if (p) { moving = p.v; const J = this.street.thieves.job, taker = J?.t === p && J.step === 'run'; if (spared(p)) { this.gaze(p, 2); return; } mark = this.stick(p, on, d); if (on !== 'umbrella') { if (taker) on = 'thief'; else if (p.wed) on = 'wedding'; else if (p.id === 'guardia') on = 'police'; else if (on !== 'icecream' && (p.R === 'camera' || p.g?.kind === 'film')) on = 'selfie'; else if (on === 'head') on = p.bald ? 'bald' : HATS.has(p.id) ? 'hat' : 'head'; } this.courier?.queue?.hit(p); if (!this.courier?.intercept.knock(p)) this.shame(p, on, taker, d); }
    else if (v) { moving = v.v; const T = KINDS[v.t], fx = Math.sin(v.yaw), fz = -Math.cos(v.yaw), a = Math.atan(hit.slope || 0); V.set(d.x, d.y + .01, d.z); this.marks.lay(V, new THREE.Vector3(fx * Math.sin(a), Math.cos(a), fz * Math.sin(a)), size, d.hex, m => { if (v.gone) return false; m.makeRotationY(-v.yaw).setPosition(v.x, v.y || 0, v.z); }); if (on === 'taxi' || on === 'windscreen') { v.brake = 1; v.v *= .55; this.street.honk.blow(v, 'near', false); } this.dares.bus(T.id, on, v); }
    else if (on === 'rider') { const m = this.marks.lay(V.set(d.x, 1.74, d.z), UP, .3, d.hex); this.after(3, () => m && this.marks.wipe(m)); this.sound.bell?.(); }
    else if (!hit.soft) { on = this.stone(d, hit.what) || on; const n = hit.n || UP; if (hit.what !== 'water') this.marks.lay(V.set(d.x + n.x * .012, d.y + n.y * .012, d.z + n.z * .012), n, size, d.hex); }
    if (on === 'ground') { this.near(d); emit('splat', { on, points: 0 }); return; } this.row += d.own ? 1 : 0; const w = worth({ on, high: d.y0 - d.y, speed: d.v0, moving, row: Math.max(1, this.row), blind: d.blind }), pts = d.own ? w.points : Math.round(w.points / 10) * 5; this.add(pts, w.words, d.x, d.y + .4, d.z, w); if (d.own && mark && !this.courier?.queue) this.splatCamera?.start(p, mark, w.words, pts); this.saved.hits++; this.saved.row = Math.max(this.saved.row, this.row); this.log.push({ t: +this.t.toFixed(2), on, pts, row: this.row, high: +(d.y0 - d.y).toFixed(1) }); if (this.log.length > 200) this.log.shift(); emit('splat', { on, points: pts, own: d.own }); this.dares.hit(on, { p, v, x: d.x, z: d.z, own: d.own });
  }
  /** Stone heads: Columbus first, then the living statues of the Rambla. */
  stone(d, what) { if (Math.hypot(d.x - COLOM[0], d.z - COLOM[1]) < 1.9 && d.y > 40) return 'colom'; if (what === 'human_statue') return 'statue'; if (what?.startsWith('terrassa') && d.y > .6) return 'table'; for (const [la, lo] of POSTS.human_statue) { const [x, z] = this.spot[la] ||= project(la, lo); if (Math.hypot(d.x - x, d.z - z) < .6 && d.y0 - d.y > 1) { d.y = Math.max(d.y, 1.9); return 'statue'; } } if (this.food.items.some(q => q.table && Math.hypot(q.x - d.x, q.z - d.z) < .5)) return 'table'; return null; }
  /** It just missed them: a step aside, a look at the sky. */
  near(d) { let n = 0; for (const p of this.people.p) if (!p.gone && !p.ctl && n < 3 && Math.hypot(p.x - d.x, p.z - d.z) < 1.5) { n++; this.gaze(p, 1.8); if (!p.sit) this.bodies.start(p, this.dice() < .5 ? 1 : -1, [Math.sin(p.yaw), -Math.cos(p.yaw)]); } }
  /** The splash goes where they go, until they have wiped it off. */
  stick(p, on, d) {
    const top = on === 'shoulder' || on === 'icecream' || on === 'food' || on === 'phone' || on === 'camera' || on === 'coffee' ? 0 : 1, V = this.V; let b = HEAD, at = this.crown(p, V), n = UP, size = .25; if (on === 'umbrella') { b = p.has.includes('umbrellaL') ? 23 : 22; at = V.set(0, .775, 0).applyMatrix4(this.bone(p, b, this.M)); size = .5; }
    else if (!top) { const c = at.clone(), s = Math.sign((d.x - c.x) * Math.cos(p.yaw) + (d.z - c.z) * Math.sin(p.yaw)) || 1, J = p.body.J[s < 0 ? 7 : 11]; b = s < 0 ? 6 : 10; at = V.set(J[0] * .98, J[1] + .055, J[2]).applyMatrix4(this.bone(p, b, this.M)); n = new THREE.Vector3(Math.cos(p.yaw) * s * .35, .94, Math.sin(p.yaw) * s * .35).normalize(); size = .24; } const M = new THREE.Matrix4(), m = this.marks.lay(at, n, size, d.hex, q => { if (p.gone) return false; q.copy(this.bone(p, b, M)); }, b === HEAD); if (m && on !== 'umbrella') this.wet.set(p, m);
    return m;
  }
  /** A gesture with the hand that holds nothing, so that nobody wipes their brow with an ice cream. */
  gest(p, kind, sec) { const s = p.s0; if (s.R !== 'coffee' || p.g) return this.bodies.gest(p, kind, sec); s.R = 'stick'; const ok = this.bodies.gest(p, kind, sec); if (p.g) p.g.R = 'coffee'; s.R = 'coffee'; return ok; }
  /** They freeze, look up, wipe it off, and shake a fist; the others laugh. */
  shame(p, on, taker, d) {
    const l = Math.hypot(d.vx, d.vz) || 1; if (taker) { this.street.thieves.struck(p, 5, [Math.sin(p.yaw), -Math.cos(p.yaw)], false); this.sound.m?.shot('thump', { gain: .5, send: .2 }); this.crowd(p, 14, .9); return; } if (on === 'umbrella') { this.gaze(p, 1.5); return; }
    this.gaze(p, 1.5, .8); this.bodies.look(p, 5); if (!p.sit && !p.ctl) this.bodies.lead(p, 6.4, (q, dt) => { q.v = damp(q.v, 0, 11, dt); q.dg = 0; this.bodies.step(q, Math.sin(q.yaw) * q.v * dt, -Math.cos(q.yaw) * q.v * dt); if (q.sky < this.t) q.yaw += clamp(angleTo(q.yaw, Math.atan2(this.bird.pos.x - q.x, q.z - this.bird.pos.z)), -3.5 * dt, 3.5 * dt); }); this.bodies.drop(p); this.gest(p, on === 'shoulder' || on === 'police' ? 'up' : 'wipe', 1.2);
    this.after(1.5, () => { if (p.gone) return; this.bodies.drop(p); this.gest(p, 'wipe', 1.7); const m = this.wet.get(p); if (m) { this.after(.8, () => { m.shrink = .72; }); this.after(1.5, () => { m.shrink = .45; }); this.after(26, () => { if (!m.gone) this.marks.wipe(m); this.wet.delete(p); }); } }); this.after(3.4, () => { if (!p.gone) { this.gaze(p, 1.4, .5); this.gest(p, 'fist', 2.4); } }); const near = this.people.p.filter(q => q !== p && !q.gone && voiceOf(q) === 'y' && Math.hypot(q.x - p.x, q.z - p.z) < 10); p.fits = suits(on); for (const q of near) q.fits = suits(on); this.after(.5, () => this.voices.soon('splat', near.length && this.dice() < .35 ? [near[0], p] : [p], 2)); this.crowd(p, 10);
    if (on === 'police') { this.heat = Math.min(3, this.heat + 1); this.hot = this.t; this.after(1.2, () => this.noise('whistle', p.x, p.z, .7)); } if (on === 'icecream') this.after(.4, () => { p.has = p.has.filter(h => !HELD[h.replace(/L$/, '')]); });
  }
  add(pts, words, x, y, z, w) { if (!pts) return; this.score += pts; this.saved.total += pts; if (this.score > this.saved.best) this.saved.best = this.score; this.card.pop(`+${pts}`, x, y, z, 'pts', words + (w?.chain > 1 ? `  ×${w.chain}` : '')); this.sound.ping(520 + Math.min(12, this.row) * 62, .28, .05, 'triangle'); if (pts >= 250) this.sound.ping(780 + this.row * 62, .4, .045, 'triangle', .08); }

  // ---- those on the ground who mind
  /** While you walk about: cats, wheels, a youth who runs at you, and the guard if you have made an enemy of one. */
  ground(dt) {
    const B = this.bird, P = B.pos; if (B.mode !== 'ground') { this.hunt = null; return; } if (this.t < (this.safe || 0)) return; for (const v of this.traffic.v) { const T = KINDS[v.t], dx = P.x - v.x, dz = P.z - v.z, f = dx * Math.sin(v.yaw) - dz * Math.cos(v.yaw), s = Math.abs(dx * Math.cos(v.yaw) + dz * Math.sin(v.yaw)); if (v.v > 1.5 && f > 0 && f < T.L / 2 + .5 && s < T.w + .1 && P.y < 1) { this.safe = this.t + 4; this.hurt('wheel', Math.sin(v.yaw), -Math.cos(v.yaw)); this.card.shout('Mind the traffic', 'Tyres do not brake for pigeons'); return; } }
    for (const c of this.life.cats || []) { const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < 1.5) { this.safe = this.t + 6; this.hurt('cat', (P.x - c.x) / d, (P.z - c.z) / d); this.noise('hiss', c.x, c.z, .8); this.card.shout('Cat!', 'Some feathers grow back'); return; } }
    if (!this.hunt && this.dice() < dt * .5) for (const p of this.people.p) { const d = Math.hypot(p.x - P.x, p.z - P.z), cop = p.id === 'guardia' && this.heat > .3; if (p.gone || p.ctl || p.fallen || p.sit || d > (cop ? 25 : 9) || !(cop || p.id === 'teen')) continue; this.hunt = p; if (cop) this.noise('whistle', p.x, p.z, .6); this.bodies.gest(p, 'up', 3.5); this.bodies.lead(p, 4, (q, h) => { q.dg = 0; if (this.streets.surface(P.x, P.z) > 0) this.bodies.go(q, this.bird.pos.x, this.bird.pos.z, 3.6, h, .7); if (Math.hypot(q.x - this.bird.pos.x, q.z - this.bird.pos.z) < .85 && this.bird.mode === 'ground' && this.t > (this.safe || 0)) { this.safe = this.t + 6; this.hurt(cop ? 'guard' : 'shoo', Math.sin(q.yaw), -Math.cos(q.yaw), true); this.card.shout(cop ? 'Move along' : 'Shoo!', ''); } }, () => { this.hunt = null; }); break; }
  }
  /** An old lady with a bag of seeds on the squares where there has always been one; a wedding before the church. */
  scenes() {
    const P = this.bird.pos, there = (x, z, r) => Math.hypot(P.x - x, P.z - z) < r, stand = (id, x, z, yaw, more) => { const q = { x, z }; this.streets.resolve(q, .5); return this.streets.surface(q.x, q.z) < 1 ? null : this.people.make({ id, x: q.x, z: q.z, yaw, mode: 'stand', home: [q.x, q.z, yaw], fed: 2, ...more }); };
    if (!this.lady || this.lady.gone) { this.lady = null; for (const [x, z] of FEEDERS) if (there(x, z, 85) && !there(x, z, 7)) { const a = this.dice() * 6.283, p = stand('old_woman', x + Math.cos(a) * 3, z + Math.sin(a) * 3, a - Math.PI / 2, { feeds: 1 }); if (p) { p.has = []; p.L = p.R = p.s0.L = p.s0.R = null; this.lady = p; this.sow = this.t + 2; } break; } } else if (this.t > this.sow && !this.lady.ctl) { const p = this.lady; this.sow = this.t + 6 + this.dice() * 5; this.bodies.gest(p, 'point', .8); const a = p.yaw + (this.dice() - .5) * .9, r = 1.3 + this.dice() * .9, x = p.x + Math.sin(a) * r, z = p.z - Math.cos(a) * r; this.after(.45, () => this.food.toss('seeds', x, z)); }
    if (!this.pair || this.pair.some(p => p.gone)) { this.pair = null; for (const [x, z] of WED) if (there(x, z, 80) && !there(x, z, 9)) { const L = []; for (let i = 0; i < 12 && !L.length; i++) { const a = this.dice() * 6.283, r = 6 + i * 2.5, q = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }; if (this.streets.resolve({ ...q }, 1.2) || this.streets.surface(q.x, q.z) < 1) continue; const yaw = this.dice() * 6.283, c = Math.cos(yaw), s = Math.sin(yaw); for (const [id, k] of [['suit_man', .36], ['dress_woman', -.36]]) { const p = stand(id, q.x + c * k, q.z + s * k, yaw + (k > 0 ? -.35 : .35), { wed: 1 }); if (p) { p.has = []; p.L = p.R = p.s0.L = p.s0.R = null; L.push(p); } } if (L.length === 2) { this.white(L[1]); for (let j = 0; j < 3; j++) this.food.toss('seeds', q.x + s * (.9 + j * .3) + c * (j - 1) * .4, q.z - c * (.9 + j * .3) + s * (j - 1) * .4); } } this.pair = L.length === 2 ? L : null; break; } }
  }
  /** An old man without his hat, and without much else up there. */
  shave(p) { p.bald = 1; const c = Array.from(palette(p.id, p.pal, 7)); c[7 * 4 + 3] = -1; /* crowd.js leaves out what has such a colour: the hat */ this.people.crowd.colours(p.row, c); }
  /** The dress of a bride. */
  white(p) { const c = Array.from(palette(p.id, p.pal, 7)); for (let i = 3; i < 6; i++) { c[i * 4] = c[i * 4 + 1] = .77; c[i * 4 + 2] = .74; } this.people.crowd.colours(p.row, c); }

  update(dt, clock) {
    this.t += dt; if (this.later.length) { const L = this.later.filter(q => q[0] <= this.t); if (L.length) { this.later = this.later.filter(q => q[0] > this.t); for (const q of L) q[1](); } } this.fly(dt); HOLD.wipe.p[0] = WIPE[0] + Math.sin(this.t * 13) * .05; HOLD.wipe.p[2] = WIPE[2] + Math.cos(this.t * 13) * .035; HOLD.giggle.p[1] = .2 + Math.sin(this.t * 21) * .008; this.look(); if (!this.on) return;
    const B = this.bird, P = B.pos; this.heat = Math.max(0, this.heat - dt / 40); this.food.update(dt, P.x, P.z); this.serve(); if (!this.courier?.scene) { this.ground(dt); this.foes.update(dt, B, !!this.mouth || B.belly > 70); } const f = this.flock.update(dt, B); if (f === 'join') { this.noise('coo', P.x, P.z, .3); if (this.flock.list.length === 1 || this.flock.list.length === 8) this.card.shout(this.flock.list.length === 8 ? 'A full flock' : 'A friend', 'They drop when you drop'); }
    if ((this.slow = (this.slow || 0) - dt) < 0) { this.slow = .7; this.places.rambla = onRambla(this.streets, P.x, P.z); this.places.sea = this.dares.beach(P.x, P.z); this.scenes(); } if (B.mode === 'air' && B.speed > 5.5) for (const b of this.life.birds) if (!b.f && !b.up && Math.abs(b.x - P.x) < 6 && Math.abs(b.z - P.z) < 6 && P.y - b.y < 5) b.up = this.life.t + .02 + Math.hypot(b.x - P.x, b.z - P.z) * .05; /* who races through a flock has it in the air */ this.dares.update(dt);
    if (this.mouth) { const m = this.mouth; m.t += dt; if (m.t > 1.6) { this.mouth = null; this.fill(m.f); this.noise('gulp', P.x, P.z, .4); } }
    this.want = this.within();
    this.aimed = null;
    if (this.saved.ring && B.mode === 'air' && B.belly >= COST && !this.courier?.flight.strike) {
      const start = release(B), q = aim(start, this.place.cut, this.goal ||= {});
      if (P.y - q.y > .45) this.aimed = this.target(q, P, start);
    } else B.sight = null;
    this.place.glance(this.aimed);
    this.ring.show(this.aimed, P.y - (this.aimed?.y || 0), this.aimed?.who, dt);
    if ((this.said = (this.said || 0) + dt) > 20) { this.said = 0; this.ui.save(); }
  }
  target(q, P, start) {
    let who = null, best = Infinity;
    const lock = this.courier?.intercept.lock?.person;
    for (const p of this.people.p) {
      if (p.gone || p.fallen || spared(p) || p === this.courier?.contact?.person || (lock && lock !== p)) continue;
      const x = p.x + Math.sin(p.yaw) * p.v * q.ht, z = p.z - Math.cos(p.yaw) * p.v * q.ht;
      const d = Math.hypot(x - q.hx, z - q.hz);
      if (d > 8 || q.y > p.y + .6 || P.y < p.y + 2) continue;
      const priority = this.courier?.queue?.clean(p) ? 2 : this.courier?.intercept.priority(p) || 0;
      const radius = Math.min(2.5 + 2 * priority, .85 + q.ht * (3 + priority * 2));
      const score = d - priority * 8 - (p === q.who ? .6 : 0);
      if (d > radius || score >= best) continue;
      best = score;
      who = p;
    }
    q.who = null;
    if (who) {
      const item = who.has.find(h => /^(icecream|phone|camera)/.test(h));
      const hit = leadDrop(start, who, item ? this.hand(who, item.endsWith('L')) : who);
      if (hit && !this.place.cut(P, hit)) Object.assign(q, hit, { who, vx: start.vx, vz: start.vz });
    }
    return q;
  }
  crowns() { const q = this.pate, M = this.M, C = new THREE.Matrix4(); q.count = 0; for (const p of this.people.p) { if (!p.bald || p.d > 45 || q.count > 5) continue; const J = p.body.J[HEAD]; this.bone(p, HEAD, M).multiply(C.makeScale(...SKULL).setPosition(J[0], p.body.H - DOME, J[2] + SKULLZ)); q.setMatrixAt(q.count++, M); } if (q.count) q.instanceMatrix.needsUpdate = true; }
  /** After the camera has moved: everything that sticks to somebody, and the words over the street. */
  draw(dt) {
    this.marks.update(dt); this.falling.draw(this.air); this.crowns(); if (this.on) { const B = this.bird, P = B.pos; this.flock.draw(this.t, P.x, P.z); this.foes.draw(this.t, P.x, P.z); for (const id in this.bit) this.bit[id].visible = this.mouth?.id === id; if (this.mouth) { const g = this.bit[this.mouth.id], k = 1 - clamp((this.mouth.t - .7) / .9, 0, 1) * .85, c = Math.cos(B.pitch || 0); const H = this.place.eyes(), f = .052, side = .05 * k; g.position.set(H.x + Math.sin(B.yaw) * f * c + Math.cos(B.yaw) * side, H.y - .012 + Math.sin(B.pitch || 0) * f, H.z - Math.cos(B.yaw) * f * c + Math.sin(B.yaw) * side); /* held across the beak by its thin end */ if (B.view === 1) { this.camera.updateMatrixWorld(); const e = this.camera.matrixWorld.elements, q = (i, a, b, c) => e[12 + i] + e[i] * a + e[4 + i] * b - e[8 + i] * c; g.position.set(q(0, side, -.1, .16), q(1, side, -.1, .16), q(2, side, -.1, .16)); } /* through its own eyes the beak hangs before the camera, model.js */ g.rotation.set(0, -B.yaw, -1.45 + Math.sin(this.t * 19) * .12, 'YXZ'); g.scale.setScalar(.85 * k); } } this.card.draw(dt, this.camera);
  }
}
/** A bald crown with its ring of hair left standing: shiny, and laid over the crown of whoever is without a hat. */
const pate = () => { const g = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, 1.12), m = new THREE.MeshStandardMaterial({ color: 0xb08c78, roughness: .34 }); m.name = 'pate'; proud(m, .02); const q = new THREE.InstancedMesh(g, m, 6); q.name = 'pate'; q.count = 0; q.frustumCulled = false; q.castShadow = q.receiveShadow = true; return q; };
let paintM; const heldMesh = id => { paintM ||= Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), { name: 'in-beak' }); const m = new THREE.Mesh(merge(HELD[id].parts().map(g => g.index ? g.toNonIndexed() : g)), paintM); m.name = 'beak-' + id; m.castShadow = true; m.frustumCulled = false; return m; };
