// Vil·la Lorda: an invented house on an empty plot above Pedralbes, open to anybody who walks up its steps. docs/VILLA.md
// The outside is an ordinary landmark (src/models/vila_lorda.js). This part grows its trees, brings the rooms when somebody is near, and lets her walk in without a cut: the city goes on round her.
import { H } from '../land.js';
import { hash } from '../data.js';
import { CORNER, LEVEL, PIANO, RISE, SEATS, STEPS, TURN, floorsOf, plotLeft, plotRight, toHouse, toWorld } from './plan.js';

const [MX, MZ] = toWorld(24, 25), BRING = 150, DROP = 230, GREEN = 1500;
const breath = () => new Promise(requestAnimationFrame);
const CHORDS = [[57, 64, 69, 72, 76], [53, 60, 65, 69, 72], [48, 55, 64, 67, 72], [55, 62, 67, 71, 74]];

export class Villa {
  constructor(below) { this.b = below; this.G = below.G; this.foot = below.foot; this.foot.more.push(this); }
  get on() { return !!this.floors && this.foot.floor === this.floors; }
  get base() { return H(...toWorld(...CORNER)) + RISE; }

  /** Every picture, whoever looks: the rider, the bird, the free camera. */
  frame(dt, camera) {
    const { foot } = this, d = Math.hypot(camera.position.x - MX, camera.position.z - MZ);
    if (d < GREEN && !this.trees) this.trees = this.plant();
    if (d < BRING) { this.floors ??= floorsOf(this.base); if (!this.rooms && !this.busy && !this.failed) this.bring(); }
    else if (d > DROP && this.rooms && !this.on) { this.rooms.dispose(); this.rooms = null; this.welcomed = false; }
    this.rooms?.update(dt);
    if (!this.floors || !foot.on) return;
    const [u, w] = toHouse(foot.pos.x, foot.pos.z);
    if (!foot.away && u > STEPS.u0 && u < STEPS.u1 && w > 0.1 && w < 1.2) this.enter();
    else if (this.on && w < -0.15) { foot.land(null); this.seat = null; }
  }
  enter() {
    this.foot.land(this.floors); if (this.welcomed) return; this.welcomed = true;
    this.G.ui.toast('Vil·la Lorda', 'An invented house on a real, empty plot.', 'Nobody is at home and the doors are open. The steps lead up to the pool.', 5200);
  }
  async bring() {
    this.busy = true;
    try { const { furnish } = await import('./rooms.js'), rooms = await furnish(breath); await this.b.above.ready(this.b.street, rooms.root, breath); this.b.street.add(rooms.root); this.rooms = rooms; }
    catch (e) { this.failed = true; console.error('Vil·la Lorda', e); } finally { this.busy = false; }
  }
  /** Cypresses along the walls, palms at the corners, olives in pots: the kinds the town has already. */
  plant() {
    const forest = this.G.props.green?.forest; if (!forest) return null; const L = [], base = this.base;
    const add = (id, v, u, w, tall, y) => { const kind = forest.by.get(id)?.[v]; if (!kind) return; const [x, z] = toWorld(u, w), i = L.length, s = tall / kind.geo.userData.h; L.push({ x, z, y: y === undefined ? 0.05 : base + y - H(x, z), yaw: hash(i, 7) * 6.28, sx: s ** 0.8, sy: s, tint: 0.2 + 0.5 * hash(i, 9), phase: hash(i, 12), kind }); };
    for (let w = 4; w < 48; w += 2.7) add('cypress', 0, plotLeft(w) + 0.9 - (w < 8 ? 0.8 : 0), w, 7.5 + 2.5 * hash(w * 10, 3));
    for (let u = -7; u < 52; u += 3.2) add('cypress', 0, u, 48.7, 8 + 3 * hash(u * 10, 4)); for (let w = 13; w < 46; w += 3.5) add('cypress', 0, plotRight(w) - 0.9, w, 7 + 2.5 * hash(w * 10, 5));
    for (const u of [12, 20, 28, 36]) add('olive_tree', 0, u, 4.2, 2.9, LEVEL.garden + 0.55);
    for (const [u, w, h, y] of [[46.6, 29.2, 8.4, LEVEL.main], [47, 35, 9.6, LEVEL.main], [1.5, 36.6, 9, LEVEL.main]]) add('palm', 2, u, w, h, y);
    for (const _ of forest.plant({ x: MX, z: MZ, put: m => this.b.street.add(m) }, L)); forest.last = null; return L;
  }

  // ---- what one can do there
  near() {
    const f = this.foot; if (!this.on || f.sat || f.act) return null; const [u, w] = toHouse(f.pos.x, f.pos.z), y = f.y - this.floors.fy; if (Math.abs(y - LEVEL.main) > 0.3 && Math.abs(y - LEVEL.beds) > 0.3) return null;
    if (y < LEVEL.beds - 1 && Math.hypot(u - PIANO.u, w - PIANO.w) < 1.3) return { ...PIANO, name: 'at the piano and play', piano: true };
    let b = null, bd = 1.15; for (const [su, sw, look, high, name, up] of SEATS) { const d = Math.hypot(su - u, sw - w); if (d < bd && !!up === y > LEVEL.beds - 1) { bd = d; b = { u: su, w: sw, look, high, name }; } } return b;
  }
  hint() { const s = this.near(); return s ? `<kbd class="tap">E</kbd> Sit ${s.name}` : ''; }
  key(k) {
    if (k !== 'use' || !this.on || this.foot.sat) return false; const s = this.near(); if (!s) return false;
    const f = this.foot, yaw = s.look * Math.PI / 2 - TURN, [x, z] = toWorld(s.u, s.w); this.seat = { ...s, back: [f.pos.x, f.pos.z] }; this.note = 0; this.beat = 0.8;
    f.glide(); f.pos.set(x + 0.32 * Math.sin(yaw), 0, z - 0.32 * Math.cos(yaw)); f.sat = s; this.G.walk.head = yaw; f.play('sit', { high: s.high, face: yaw }); f.h = ''; this.G.ui.hint('<kbd class="tap">E</kbd> Stand up'); return true;
  }
  update(dt) {
    const f = this.foot, s = this.seat; if (!s) return;
    if (!this.on || !f.sat && !f.act) { if (this.on) { f.pos.set(s.back[0], 0, s.back[1]); f.glide(); } this.seat = null; this.G.ui.hint(''); return; }
    if (s.piano && f.sat && (this.beat -= dt) < 0) { // slow broken chords
      const n = this.note++, bar = Math.floor(n / 8), C = CHORDS[bar % 4], i = [0, 1, 2, 3, 4, 3, 2, 1][n % 8], hz = m => 440 * 2 ** ((m - 69) / 12); this.beat += 0.27;
      this.G.sound.ping(hz(C[i]), 1.5, i ? 0.05 : 0.075, 'triangle'); if (n % 8 === 4 && hash(bar, 5) > 0.35) this.G.sound.ping(hz(C[4] + [0, 3, 5, 7][Math.floor(hash(bar, 9) * 4)]), 2, 0.035, 'sine');
    }
  }
}
