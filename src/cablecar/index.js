// The harbour cable car: E at the foot of a tower takes the lift up, she waits on the landing, steps into a cabin, rides over the harbour and steps out at another tower. docs/CABLECAR.md
import { project, clamp } from '../data.js';
import { now, skip } from '../transit/clock.js';
import { STOPS, MIRAMAR } from './line.js';

const NEAR = 1300, GONE = 1700, REACH = 4.2, E = '<kbd class="tap">E</kbd> ', T = '<kbd class="tap">T</kbd> ', RAD = Math.PI / 180, GAP = ' &nbsp; ';
const A = project(...STOPS[0].at), Z = project(...MIRAMAR), l2 = (Z[0] - A[0]) ** 2 + (Z[1] - A[1]) ** 2;
/** Where she stands before each portal, with her back to it. */
const FEET = STOPS.map(({ foot }) => { const [x, z] = project(...foot.at), yaw = foot.yaw * RAD; return { x: x + Math.sin(yaw) * 1.7, z: z - Math.cos(yaw) * 1.7, yaw }; });
/** Metres from the line. */
const off = (x, z) => { const t = clamp(((x - A[0]) * (Z[0] - A[0]) + (z - A[1]) * (Z[1] - A[1])) / l2, 0, 1); return Math.hypot(A[0] + (Z[0] - A[0]) * t - x, A[1] + (Z[1] - A[1]) * t - z); };
const clock = s => `${String(Math.floor(s / 3600) % 24).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`, wait = s => s < 60 ? 'less than a minute' : `${Math.round(s / 60)} min`;

export class CableCar {
  /** below: src/transit/below.js, which calls update() before she moves and frame() before each picture. */
  constructor(below) { this.G = below.G; this.foot = this.G.foot; this.stage = null; this.t = 0; this.fresh = false; this.tone = null; this.said = -1; this.foot.more.push(this); }
  /** The cabin or the landing she is on, or null. */
  get aboard() { const c = this.foot.car; return c?.cablecar ? c : null; }
  get cabin() { const c = this.aboard; return c?.cabin === undefined ? null : this.stage.cabins[c.cabin]; }
  get landingNow() { const c = this.aboard; return c?.landing === undefined ? null : this.stage.landings[c.landing]; }
  /** For the plate that names the street. */
  get place() { const q = this.cabin, l = this.landingNow; if (!q && !l) return null; const at = l ? l.i : q.state.at, line = 'Telefèric del Port'; return { street: at >= 0 ? STOPS[at].name : line, hood: at >= 0 ? line : 'Next: ' + STOPS[q.state.to].name, cross: '', two: true }; }

  // ---- built near the line, gone far from it
  need() { return this.coming ??= import('./stage.js').then(m => new m.Stage(this.G.scene, this.G.streets).build(this.G.world.prepare)).then(s => { s.place(now().s); return this.stage = s; }).catch(e => { console.error('cable car', e); this.coming = null; this.t = -20; return null; }); }
  follow() { const { x, z } = this.G.camera.position, d = off(x, z); if (d < NEAR) this.need(); else if (d > GONE && this.stage && !this.aboard && !this.busy) { this.stage.dispose(); this.stage = this.coming = null; } }

  // ---- keys and what they are called
  foothold(p) { return FEET.findIndex(f => Math.hypot(f.x - p.x, f.z - p.z) < REACH); }
  landing(p) { return this.foothold(p) < 0 ? '' : 'Ride the harbour cable car'; }
  atLift(l) { return Math.hypot(this.foot.at.x - l.out[0], this.foot.at.z - l.out[1]) < 1.35; }
  /** The cabin that stands at her landing with its doors open, on her side if there are two. */
  standing(l) { const x = this.foot.at.x; return this.stage.cabins.filter(q => q.state.at === l.i && q.state.doors > .7 && !q.state.rests).sort((a, b) => b.side * x - a.side * x)[0]; }
  hint() {
    if (this.busy) return ''; const q = this.cabin, l = this.landingNow; if (q) return this.riding(q); if (l) return this.waiting(l);
    if (this.foot.away) return ''; const i = this.foothold(this.foot.pos); return i < 0 ? '' : E + (i === 2 ? 'Go in to the cable car' : 'Take the lift up to the cable car');
  }
  waiting(l) {
    const down = this.atLift(l) ? E + (l.i === 2 ? 'Out to the gardens' : 'Down to the street') + GAP : '', q = this.standing(l); if (q) return `${down}Step in for ${STOPS[q.state.to].short}`;
    const n = this.stage.times.next(l.i, now().s); return down + (n.wait > 5400 ? `${T}First cabin at ${clock(now().s + n.wait)}` : `Cabin to ${STOPS[n.to].short} in ${wait(n.wait)}${n.wait > 40 ? `${GAP}${T}Skip the wait` : ''}`);
  }
  riding(q) { const w = q.state; if (w.rests) return 'The last cabin of the day. Step out'; if (w.at >= 0) return w.doors > .7 ? `Leaves for ${STOPS[w.to].short} in ${Math.ceil(w.left)} s, or step out` : ''; return `${STOPS[w.to].short} in ${wait(w.left)}${w.left > 32 ? `${GAP}${T}Nearly there` : ''}`; }
  key(k) {
    const l = this.landingNow, q = this.cabin; if (k !== 'use' && k !== 'time') return false; if (this.busy) return true; if (k === 'time') { if (!l && !q) return false; this.sooner(l, q); return true; }
    if (q) return true; if (l) { if (this.atLift(l)) this.down(l); return true; }
    const F = this.foot, i = F.away || F.sat || F.air || F.shot ? -1 : this.foothold(F.pos); if (i < 0) return false; this.up(i); return true;
  }
  /** On the landing to the moment the next cabin glides in, on board to the last metres before the tower: behind closed eyes, as at a bus stop. */
  sooner(l, q) { const w = l ? this.stage.times.next(l.i, now().s).wait - 14 : q.state.at < 0 ? q.state.left - 18 : 0; if (w > 12) this.shut(() => skip(w)); }
  async shut(then) {
    const v = this.veil ||= Object.assign(document.createElement('div'), { style: 'position:fixed;inset:0;background:#0b0d10;opacity:0;pointer-events:none;transition:opacity .35s' }), rest = ms => new Promise(r => setTimeout(r, ms)); if (!v.parentNode) this.G.ui.root.before(v);
    this.busy = true; this.foot.ui.hint(this.foot.h = ''); requestAnimationFrame(() => v.style.opacity = 1); await rest(380); try { await then(); } finally { await rest(260); v.style.opacity = 0; this.busy = false; }
  }

  // ---- up, across, down
  up(i) { return this.shut(async () => { const s = await this.need(), F = this.foot; if (!s) return F.ui.toast('The cable car is not running', 'Try again in a moment.', '', 3000); if (F.away || !F.on) return; const l = s.landings[i]; this.set(l.car, ...l.out, l.looks < 0 ? 0 : Math.PI); this.G.sound.ping(988, .5, .04); F.ui.toast(STOPS[i].name, i === 2 ? 'Over the harbour to the beach' : `${Math.round(STOPS[i].floor)} m above the quay`, 'Wait at a yellow gate and walk into the cabin', 5200); }); }
  /** Stands her in the frame of a carrier. */
  set(car, x, z, yaw) { const F = this.foot, e = car.matrix.elements; F.act = F.arm = null; F.v = F.air = F.vy = F.dip = 0; F.pos.set(e[12], 0, e[14]); F.board(car); Object.assign(F.at, { x, y: 0, z, yaw }); F.y = e[13]; F.yaw = F.yaw0 = F.bike.camYaw = yaw + F.carYaw(car); if (this.G.walk.locked) this.G.walk.head = F.yaw; F.carry(); F.y = F.eyeY = e[13]; F.feet.reset(); F.bike.look = 0; F.stand(); F.tell(); }
  down(l) { return this.shut(() => { const F = this.foot, { x, z, yaw } = FEET[l.i]; if (this.landingNow !== l) return; this.G.sound.ping(988, .5, .04); F.alight(null); F.land(null, x, z, undefined, yaw); if (this.G.walk.locked) this.G.walk.head = yaw; }); }
  /** In a cabin she looks out through her own eyes, afterwards as before; V changes it at any time. */
  eyes(on) { const F = this.foot; if (on && this.view === undefined) { this.view = F.view; F.view = 0; } else if (!on && this.view !== undefined) { F.view = this.view; this.view = undefined; } }
  /** Over the threshold: she walks towards an open gate or an open door, and is on the other floor. */
  cross() {
    const F = this.foot, a = F.at, l = this.landingNow, q = this.cabin; if (F.act || F.air || !(F.v > .2) || Math.abs(a.z) > 1.05) return; const out = Math.sin(a.yaw), z = clamp(a.z, -.4, .4);
    if (l) { const c = this.standing(l); if (c && out * c.side > .35 && a.x * c.side > 1.25) { this.step(c.car, -c.side * .72, z); this.eyes(true); this.said = -1; } }
    else if (q.state.at >= 0 && (q.state.doors > .7 || q.state.rests) && -out * q.side > .35 && -a.x * q.side > .72) { this.step(this.stage.landings[q.state.at].car, q.side * 1.2, z); this.eyes(false); }
  }
  step(car, x, z) { const F = this.foot, yaw = F.yaw - F.carYaw(car); F.glide(); F.alight(null); F.board(car); Object.assign(F.at, { x, y: 0, z, yaw }); F.carry(); F.feet.reset(); }

  // ---- every step, every picture
  update() { if (!this.stage) return; this.stage.place(now().s); this.fresh = true; if (!this.aboard) return this.eyes(false); if (!this.busy) this.cross(); const q = this.cabin; if (q) this.speak(q); }
  frame(dt) { if ((this.t += dt) > .5) { this.t = 0; this.follow(); } if (!this.stage) return; if (!this.fresh && !this.aboard) this.stage.place(now().s); this.fresh = false; this.hum(); }
  /** The next tower, once on each leg, and a chime when the doors move. */
  speak(q) {
    const w = q.state, G = this.G, open = w.doors > 0, over = Math.abs(w.m - this.stage.line.stops[1]) < 9 && w.at < 0; if (w.at >= 0) this.said = -1; else if (this.said !== w.to && Math.abs(w.v) > 1) { this.said = w.to; G.below.trains?.ride?.caption(`Propera parada: ${STOPS[w.to].name}.`, 5); }
    if (open !== this.open) { this.open = open; G.sound.one('gear', .12, { rate: .55 }); if (open) G.sound.ping(880, .5, .04); } if (over !== this.over) { this.over = over; G.sound.thud(.1); }
  }
  /** Wind about the cabin and the wheels on the cable: brown noise through a filter. */
  hum() {
    const m = this.G.sound.m, q = this.cabin; if (!m || !q && !this.tone) return; let h = this.tone; if (h && h.c !== m.c) h = this.tone = null;
    if (!h) { const c = m.c, n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let a = 0; for (let i = 0; i < n; i++) { a = a * .97 + (Math.random() * 2 - 1) * .2; d[i] = a * Math.min(1, i / 3000, (n - i) / 3000); } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 300; f.Q.value = .6; g.gain.value = 0; s.connect(f).connect(g).connect(m.bike); s.start(); h = this.tone = { c, f, g }; }
    const v = q ? Math.abs(q.state.v) / 3 : 0; m.to(h.g.gain, q ? .05 + .09 * v : 0, .3); m.to(h.f.frequency, 240 + 160 * v + 40 * Math.sin(performance.now() / 1700), .4);
  }
}
