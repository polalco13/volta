// Every pharmacy of the city can be walked into: docs/PHARMACIES.md. This part is all that is loaded from the start; the shop comes with the first E at a door.
import { Color, Matrix4, Plane, Vector3, Vector4 } from 'three';
import { U } from '../data.js';
import { H } from '../land.js';
import { BCN } from '../city.js';
import { unitsOf } from '../facade/names.js';
import { Stage } from '../inside/stage.js';
import { on } from '../play/bus.js';
import { audience } from '../poblenou/audience.js';
import { dispose } from '../poblenou/kit.js';
import { ENTRY, INSIDE, PHARMACIST, within } from './plan.js';

const REACH = 2.9, FALL = 600; // metres from the door; for so many seconds a fall is worth telling
/** The register writes "Farmàcia Surname Surname, Name": over a counter the first half is enough. */
const called = name => { const n = name.split(/,| - /)[0].trim(); return BCN || /f[aàá]rm[aàá]ci/i.test(n) ? n : 'Farmàcia ' + n; };
/** The register counts opticians for feet and makers of soap as pharmacies too. */
const real = name => !BCN || /f[aàá]rm[aàá]ci/i.test(name); // elsewhere the map says so, and its names are surnames alone

const plane = new Plane(), cut = new Vector4(), q = new Vector4(), own = new Matrix4(), n = new Vector3(), at0 = new Vector3();
/** Bends the camera's near plane onto the front of the house, so that the street can be drawn without the wall one stands behind (E. Lengyel, Oblique View Frustum). */
function beyond(camera, { x, z, nx, nz }) {
  const P = camera.projectionMatrix.elements; own.copy(camera.projectionMatrix); plane.setFromNormalAndCoplanarPoint(n.set(nx, 0, nz), at0.set(x + nx * .32, 0, z + nz * .32)).applyMatrix4(camera.matrixWorldInverse); if (plane.constant > -.05) return;
  cut.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); q.set((Math.sign(cut.x) + P[8]) / P[0], (Math.sign(cut.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cut.multiplyScalar(2 / cut.dot(q)); P[2] = cut.x; P[6] = cut.y; P[10] = cut.z + 1; P[14] = cut.w;
}

export class Pharmacies {
  constructor(below) {
    this.b = below; this.G = below.G; this.foot = below.foot; this.drops = 0; this.fell = -FALL;
    this.foot.more.push(this); on('fall', () => { this.fell = performance.now() / 1000; });
  }
  get on() { return !!this.room && this.foot.floor === this.room.floors; }
  get place() { return { street: this.room.name, hood: 'Farmàcia', cross: '', two: true }; }
  /** Her own place in the shop. */
  get own() { const { fx, fz, c, s } = this.room.floors, x = this.foot.pos.x - fx, z = this.foot.pos.z - fz; return [x * c + z * s, z * c - x * s]; }

  /** The open pharmacy whose door she stands at. The fronts near by know their shops and lease() (chains.js) which opening each has. */
  near(p = this.foot.pos) {
    let best = null, bd = REACH;
    for (const c of this.G.city.relief.near || []) {
      if (p.x < c.x0 - REACH || p.x > c.x1 + REACH || p.z < c.z0 - REACH || p.z > c.z1 + REACH) continue;
      for (const { plot } of c.L) for (const u of unitsOf(plot)) {
        const f = u.kind === 'pharmacy' && real(u.name) && u.front; if (!f || f.shut) continue;
        const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz); if (d < bd && dx * f.nx + dz * f.nz > 0) { bd = d; best = { ...f, name: called(u.name), d }; }
      }
    }
    return best;
  }
  /** Outside: the door. Her own bike comes first when it is nearer. */
  door() {
    const f = this.foot, L = f.left; if (!f.on || f.away || f.act || f.sat || f.shot || f.air || f.ask.open || this.busy) return null;
    const d = this.near(); return d && !(f.near() && Math.hypot(L.x - f.pos.x, L.z - f.pos.z) < d.d) ? d : null;
  }
  landing(p) { return this.near(p)?.name || ''; }
  hint() {
    if (!this.on) { const d = this.door(); return d ? '<kbd class="tap">E</kbd> Go into ' + d.name.replace(/[<&]/g, '') : ''; }
    const what = within(...this.own); return what ? '<kbd class="tap">E</kbd> ' + { leave: 'Out to the street', weigh: 'Step on the scales', talk: 'Talk to the pharmacist' }[what] : '';
  }
  key(k) {
    if (k !== 'use') return false; if (this.busy) return true;
    if (!this.on) { const d = this.door(); if (!d) return false; this.enter(d); return true; }
    const what = within(...this.own); if (what === 'leave') this.leave(); else if (what === 'weigh') this.talk.weigh(this.foot.ask);
    else if (what === 'talk') this.talk.counter(this.foot.ask, { night: U.uNight.value > .5, fell: performance.now() / 1000 - this.fell < FALL, drops: this.drops > 0, give: () => this.give() });
    return true;
  }

  async enter(at) {
    this.busy = true; const f = this.foot, G = this.G; f.glide();
    try {
      const [{ build }, talk] = await Promise.all([import('./shop.js'), import('./talk.js')]); this.talk = talk;
      if (!this.stage) { const S = this.stage = new Stage(this.b); S.scene.name = 'Pharmacy'; S.scene.background = new Color(0xb9cdd6); S.sky.intensity = 1.15; S.sun.intensity = .9; }
      const x = at.x + at.nx, z = at.z + at.nz, room = build(at, H(x, z) + G.streets.height(x, z), at.name); this.stage.scene.add(room.root); await G.firsts.ready(room.root, this.stage.scene);
      if (!f.on || f.away || f.act || Math.hypot(f.pos.x - at.x, f.pos.z - at.z) > REACH + 1) { dispose(room.root); return; } // she went on while the shop was made
      this.room = room; this.at = at; this.view = f.view; this.open = 1; f.view = 0; this.light();
      const [a, b] = room.floors.out(...INSIDE), yaw = room.floors.fa; f.land(room.floors, a, b, room.floors.fy, yaw); f.blend = null; f.last = [a, b, f.y]; G.walk.head = yaw; G.bike.look = G.bike.camPitch = 0; this.b.mode = 'below'; f.loss.stop();
      this.staff(); this.chime();
    } catch (e) { console.error('Pharmacy', e); G.ui.toast(at.name, 'The door is stuck. Press E to try again.', '', 3000); } finally { this.busy = false; }
  }
  /** Lamps over the middle, over the counter, at the shelves and at the window. */
  light() {
    const F = this.room.floors, at = [[0, -2.3], [0, -5.1], [0, -8.4], [-2.7, -4.6], [2.7, -4.6], [0, -.9]];
    this.stage.lamps.forEach((l, i) => { l.intensity = 0; if (!at[i]) return; const [x, z] = F.out(...at[i]); l.position.set(x, F.fy + 2.7, z); l.color.setHex(0xffeed2); l.distance = 8; l.intensity = i === 2 ? 9 : 6; });
  }
  /** The street's people lend their bodies: one behind the counter, two who are choosing. Style 4 of the office man is an open jacket; in white it is a pharmacist's coat. */
  staff() {
    this.crowd = audience(this); if (!this.crowd) return; const people = this.G.traffic.people, F = this.room.floors;
    const put = (id, x, z, yaw, hold, o) => { const [a, b] = F.out(x, z), p = people.make({ id, x: a, z: b, y: F.fy - H(a, b), yaw: yaw + F.fa, mode: 'stand', how: 'inside', home: [a, b, yaw + F.fa], ...o }); if (!p) return null; p.has = []; p.L = p.R = p.s0.L = p.s0.R = hold; p.spectator = true; return p; };
    this.host = put('office_man', PHARMACIST.x, PHARMACIST.z, Math.PI, 'fold', { style: 4, pal: { hair: 0x4a3020, jacket: 0xf4f3ee, top: 0x2f8f74, bottom: 0x264b41, shoes: 0x272625 } });
    put('old_woman', 2.7, -3.1, Math.PI / 2, 'fold'); put('chore_man', -2.65, -4.4, -Math.PI / 2, 'folded');
  }
  chime() { this.G.sound.ping(988, .5, .05); this.G.sound.ping(784, .7, .05, 'sine', .22); }

  leave() {
    const f = this.foot, { x, z, nx, nz } = this.at; f.land(null, x + nx * 1.2, z + nz * 1.2, undefined, Math.atan2(nx, -nz)); this.G.streets.resolve(f.pos, .28); f.last = null; this.G.walk.head = f.yaw;
    if (f.left && !f.left.away && !f.left.dock) f.loss.start(); this.chime(); this.end();
  }
  end() { this.foot.view = this.view; this.foot.ask.close(); this.crowd?.leave(); const r = this.room; this.crowd = this.host = this.room = null; dispose(r.root); }

  /** Honey drops: running takes half the breath, and the bar shows it in green. */
  give() { this.drops = this.talk.MINUTES * 60; this.breath = this.foot.wind; this.foot.ask.windEl.firstChild.style.background = '#8fdc62'; this.G.sound.ping(1180, .2, .05); this.G.ui.toast('Honey and lemon drops', `Running takes half the breath for ${this.talk.MINUTES} minutes on foot.`, 'The bar turns green.', 5000); }
  update(dt) { // before each of her steps
    const f = this.foot;
    if (this.drops) { if (f.wind < this.breath) f.wind += (this.breath - f.wind) / 2; this.breath = f.wind; if ((this.drops -= dt) <= 0) { this.drops = 0; f.ask.windEl.firstChild.style.background = ''; this.G.ui.toast('The last honey drop is gone', 'Any pharmacy has more.', '', 3500); } }
    if (!this.on || this.busy) return; const [x, z] = this.own; if (z > .15) return this.leave();
    this.open += ((Math.abs(x) < 1.9 && z > -2.6 ? 1 : 0) - this.open) * (1 - Math.exp(-dt * 5)); this.room.leaves.forEach((q, i) => { q.position.x = (i ? 1 : -1) * (ENTRY / 4 + this.open * 1.07); });
  }
  /** Once a picture of the street: the map may have taken her away. */
  frame() { if (this.room && !this.on) this.end(); }

  render(finish, camera, dt) {
    const b = this.b, f = this.foot, S = this.stage.scene, F = this.room.floors, h = this.host; b.mode = 'below'; b.depth = 1; b.open(null); b.above.tick(); if (b.hero.parent !== S) S.add(b.hero); if (camera.parent && camera.parent !== S) S.add(camera); this.stage.follow(f.pos.x, f.y, f.pos.z);
    if (h) { const turn = Math.atan2(f.pos.x - h.x, h.z - f.pos.z) - h.home[2], d = Math.atan2(Math.sin(turn), Math.cos(turn)), to = Math.max(-.6, Math.min(.6, d)); h.yaw += (h.home[2] + to - h.yaw) * (1 - Math.exp(-dt * 3)); h.R = h.s0.R = f.ask.open && this.own[1] < -5 ? 'talk' : 'fold'; } this.crowd?.draw(camera, dt);
    const night = U.uNight.value, wet = U.uWet.value, e = camera.matrixWorld.elements, out = e[8] * F.s - e[10] * F.c > (this.own[1] > -3 ? -.7 : 0); // does she look towards the street? Only then is it drawn behind the glass
    finish.paint = (r, s, c) => {
      const clear = r.autoClear, back = s.background; if (out) { beyond(c, this.at); try { r.render(b.street, c); } finally { c.projectionMatrix.copy(own); } r.clearDepth(); r.autoClear = false; s.background = null; }
      b.swap(); U.uNight.value = U.uWet.value = 0; try { r.render(s, c); } finally { b.swap(); r.autoClear = clear; s.background = back; }
    };
    try { finish.render(S, camera, 1.7); } finally { finish.paint = null; U.uNight.value = night; U.uWet.value = wet; }
  }
}
