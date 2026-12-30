// Bag and phone thieves, the Rambla's own sport. One theft at a time: somebody walks up to a tourist, snatches, runs for the lanes, and is knocked down by you or gets away.
// The thief is anybody of the cast by even chance: body, age, sex and skin say nothing, and neither do the clothes. Only the guard is left out, who has to make the arrest.
import { BCN } from '../city.js';
import * as THREE from 'three'; import { project, clamp, damp, angleTo, hash } from '../data.js'; import { KERB } from '../ground.js'; import { IDS } from '../people/cast.js'; import { SHORE } from '../life.js';
import { shape } from '../art/library.js'; import { emit } from './bus.js';
import { Crew } from './crew.js';
const FAST = 5.1, AWAY = 40, RAMBLA = 45, ANYBODY = IDS.filter(id => id !== 'guardia');
// where it happens: [latitude, longitude, metres, seconds between two thefts on average]
const SPOTS = [[41.38007, 2.17511, 60, 260], [41.40360, 2.17440, 230, 260]].map(([a, b, ...r]) => [...project(a, b), ...r]), RARE = 1500;
const off = (x, z, L) => { let b = 1e9; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], dx = L[i][0] - ax, dz = L[i][1] - az, u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); b = Math.min(b, Math.hypot(ax + dx * u - x, az + dz * u - z)); } return b; };
/** Is this the Rambla? The street map knows, whatever cells are loaded. */
export const onRambla = (S, x, z) => { const N = (BCN ? ['La Rambla'] : ['Rambla de Nostra Senyora', 'Rambla de Sant Francesc']).map(q => S.names.indexOf(q) + 1).filter(Boolean); for (const i of S.grid.near(x, z, 14)) if (N.includes(S.name[S.segs[i][0]])) return true; return false; };

export class Thieves {
  constructor({ scene, people, streets, props, bodies, voices, ui }) {
    Object.assign(this, { P: people, s: streets, props, bodies, voices, ui }); this.job = null; this.t = 0; this.rest = 5; this.k = 7; this.log = []; const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }); m.name = 'loot'; this.goods = {}; for (const k of ['bag', 'phone']) { const o = this.goods[k] = new THREE.Mesh(shape('props', k), m); o.name = 'loot-' + k; o.visible = false; o.castShadow = true; o.frustumCulled = false; scene.add(o); }
    this.tag = document.createElement('div'); this.tag.className = 'hunted off'; ui.root.append(this.tag);
  }
  dice() { return hash(this.k++, 6151); }
  metros() { const L = this.props.L; return L.tube_entrance || []; }
  /** Seconds between two thefts here, on average. */
  often(x, z) { if (onRambla(this.s, x, z)) return RAMBLA; for (const [a, b, r, s] of SPOTS) if (Math.hypot(a - x, b - z) < r) return s; for (const o of this.metros()) if (Math.hypot(o.x - x, o.z - z) < 40) return 420; if (off(x, z, SHORE.slice(0, 13)) < 160) return 420; return RARE; }
  ahead(p) { const B = this.B, dx = p.x - B.x, dz = p.z - B.z, d = Math.hypot(dx, dz); return { d, f: (dx * this.bf[0] + dz * this.bf[1]) / (d || 1) }; }
  /** Seconds on a rambla until the crew comes, on average. In Vilafranca the ramblas are the way to every door, not the place one goes to be robbed: whoever walks there is mostly left alone, never where E has something to do, and so is the rider who has caught one. */
  pause(walking) { if (BCN) return 6; const { walk: { foot }, missions } = this.play; return walking ? foot.h ? 1e9 : 300 : missions?.done.thief ? 120 : 6; }
  ambush() { return !this.job && !!this.play && new Crew(this).start(); }
  /** Picks a tourist well ahead and somebody who will rob them. id: who is the thief, for tests. */
  plan(id = ANYBODY[Math.floor(this.dice() * ANYBODY.length)]) {
    if (this.job) return false;
    const P = this.P, B = this.B, [lo, hi] = this.bv > 2 ? [42, 82] : [20, 40]; /* on the move there must be time for it before you are there */ const L = []; for (const p of P.p) { if (p.gone || p.sit || p.ctl || p.g || p.site || p.mode === 'cross' || p.id === 'guardia') continue; const { d, f } = this.ahead(p); if (d < lo || d > hi || f < .72 || !this.s.clear(B.x, B.z, p.x, p.z)) continue; const w = (p.C.tags?.includes('tour') ? 5 : 1) * (.5 + this.dice()) * (p.has.some(h => h === 'phone' || h === 'camera') ? 1.5 : 1); L.push([w, p]); } const who = L.sort((a, b) => b[0] - a[0]).slice(0, 5).find(q => this.voices.choose('robbed', q[1], { id }))?.[1]; /* somebody who can call for help */ if (!who) return false;
    // the thief is one of the passers-by out of your sight, or comes round a corner
    let t = null, td = 18; for (const p of P.p) { if (p === who || p.id !== id || p.gone || p.sit || p.ctl || p.g || p.site || p.mode === 'cross' || p.team) continue; const d = Math.hypot(p.x - who.x, p.z - who.z); if (d < td && d > 1.5) { td = d; t = p; } }
    if (!t) { for (let i = 0; i < 24 && !t; i++) { const a = this.dice() * 6.283, r = 5 + this.dice() * (i < 12 ? 9 : 24), q = { x: who.x + Math.sin(a) * r, z: who.z - Math.cos(a) * r }, e = this.ahead(q); if (this.s.surface(q.x, q.z) < 1 || this.s.resolve({ ...q }, .4) || !this.s.clear(q.x, q.z, who.x, who.z)) continue; if (e.d < 45 && e.f > .5 && this.s.clear(B.x, B.z, q.x, q.z)) continue; t = P.make({ id, x: q.x, z: q.z, yaw: a + Math.PI, mode: 'walk', sp: 1.3, lead: { gone: 1 } }); } if (!t) return false; }
    this.job = { who, t, step: 'stalk', at: this.t, kind: who.has.some(h => h === 'phone' || h === 'camera') ? 'phone' : 'bag' }; t.has = []; t.L = t.R = t.s0.L = t.s0.R = null; t.stray = 1; this.bodies.held.delete(t); this.bodies.lead(t, 45, (p, dt) => this.stalk(p, dt)); if (who.mode === 'walk') this.bodies.lead(who, 45, (p, dt) => { p.v = damp(p.v, 0, 4, dt); if (p.v < .05) p.v = 0; this.bodies.step(p, Math.sin(p.yaw) * p.v * dt, -Math.cos(p.yaw) * p.v * dt); p.yaw += Math.sin(this.t * .5) * .25 * dt; }); /* a tourist who stops to look about */ return true;
  }
  drop(calm) { const J = this.job; if (!J) return; J.crew?.end(); for (const p of [J.t, J.who, J.cop]) if (p && !p.gone && p.ctl && !p.fallen) this.bodies.free(p, !p.sit && p !== J.who); this.goods[J.kind].visible = false; this.tag.classList.add('off'); this.job = null; this.rest = calm ? 6 : J.crew ? 16 : 30; }
  stalk(p, dt) {
    const J = this.job; if (!J || J.t !== p) return; const w = J.who; p.dg = 0; if (w.gone || p.gone || this.t - J.at > 40) return this.drop(true); const d = Math.hypot(w.x - p.x, w.z - p.z); this.bodies.go(p, w.x, w.z, d > 6 ? 2.05 : 1.6, dt, .8); if (d > 1.05) { J.near = 0; return; }
    // close enough. It only begins when you are 15 to 40 m off with a clear view, and when the street is quiet enough to hear the scream
    const e = this.ahead(w); J.near = (J.near || 0) + dt; if (e.d < 15 || J.near > 14 || e.f < .2 || e.d > 75) return this.drop(true); if (e.d > 40 || !this.voices.open() || this.voices.kept || !this.s.clear(this.B.x, this.B.z, w.x, w.z)) { this.voices.hold = this.t + .5; return; } this.grab();
  }
  grab() {
    const J = this.job, { t, who } = J, { d } = this.ahead(who); J.step = 'run'; J.at = this.t; J.x0 = t.x; J.z0 = t.z; J.far = d; if (J.kind === 'phone') who.has = who.has.filter(h => h !== 'phone' && h !== 'camera'); if (who.s0.R === 'phone' || who.s0.R === 'camera') who.R = who.s0.R = null; if (who.s0.L === 'camera') who.L = who.s0.L = null; this.voices.say('robbed', [who], { thief: t }); this.bodies.gest(who, 'up', 3.2); this.goods[J.kind].visible = true; emit('theft', { x: t.x, z: t.z, what: J.kind }); this.log.push({ t: +this.t.toFixed(1), id: t.id, from: who.id, d: +d.toFixed(1), what: J.kind });
    who.stray = who.mode === 'walk' ? 1 : 0; let n = 0; this.bodies.held.delete(who); this.bodies.lead(who, 9, (p, dt) => { n += dt; p.dg = 0; if (n > .5 && n < 4.2) this.bodies.go(p, t.x, t.z, 2.7, dt, 2); else { p.v = damp(p.v, 0, 6, dt); if (p.v < .05) p.v = 0; p.yaw += clamp(angleTo(p.yaw, Math.atan2(t.x - p.x, p.z - t.z)), -6 * dt, 6 * dt); if (n > 4.2 && !J.shook) { J.shook = 1; this.bodies.gest(p, 'fist', 2.5); } } });
    this.flee(t.x - this.B.x, t.z - this.B.z);
  }
  flee(gx, gz) {
    const J = this.job, t = J.t, q = this.s.nearest(t.x, t.z, 60, 8), S = this.s;
    if (q) { J.way = { e: q.e, s: q.s, dir: q.dx * gx + q.dz * gz > 0 ? 1 : -1, off: clamp(q.d, 0, S.w[q.e] / 2 + 1.2) * ((t.x - q.x) * -q.dz + (t.z - q.z) * q.dx > 0 ? 1 : -1) }; } J.stuck = 0; this.bodies.held.delete(t); this.bodies.lead(t, AWAY + 30, (p, dt) => this.run(p, dt));
  }
  /** The next street: another one, narrow, away from you, and not a dead end. */
  corner(W) { const S = this.s, node = W.dir > 0 ? S.b[W.e] : S.a[W.e], B = this.B; let best = null, bs = -99; for (const e of S.adj[node]) { if (e === W.e || S.len[e] < 5) continue; const d = S.a[e] === node ? 1 : -1, o = S.at(e, d > 0 ? .5 : S.len[e] - .5), ax = o.x - B.x, az = o.z - B.z, l = Math.hypot(ax, az) || 1, end = d > 0 ? S.b[e] : S.a[e], sc = (ax * o.dx + az * o.dz) * d / l * 1.1 - Math.min(S.w[e], 14) * .13 + this.dice() * .9 - (S.adj[end].length < 2 ? 4 : 0) - (S.name[e] === S.name[W.e] ? 1.1 : 0); if (sc > bs) { bs = sc; best = [e, d]; } } if (!best) { W.dir = -W.dir; return; } W.e = best[0]; W.dir = best[1]; W.s = W.dir > 0 ? .2 : S.len[W.e] - .2; W.off = clamp(W.off, -S.w[W.e] / 2 + .8, S.w[W.e] / 2 - .8) || 0; this.job.turns = (this.job.turns || 0) + 1; }
  run(p, dt) {
    const J = this.job; if (!J || J.t !== p || J.step !== 'run') return; const S = this.s, W = J.way, T = this.t - J.at; p.dg = 0; if (!J.crew && T < .28) { p.v = 0; return; } let tx, tz;
    // down into the metro, if there is one within reach
    if (T > 10 && !J.hole) for (const o of this.metros()) if (Math.hypot(o.x - p.x, o.z - p.z) < 38 && S.clear(p.x, p.z, o.x - Math.sin(o.yaw) * -2, o.z + Math.cos(o.yaw) * -2)) J.hole = o; if (J.hole) { tx = J.hole.x + Math.sin(J.hole.yaw) * 2; tz = J.hole.z - Math.cos(J.hole.yaw) * 2; if (Math.hypot(tx - p.x, tz - p.z) < 1.4) return this.lost('metro'); }
    else if (W) { for (let i = 0; i < 5; i++) { const o = S.at(W.e, W.s), side = clamp(W.off, -S.w[W.e] / 2 - 1.4, S.w[W.e] / 2 + 1.4); tx = o.x - o.dz * side; tz = o.z + o.dx * side; const al = ((tx - p.x) * o.dx + (tz - p.z) * o.dz) * W.dir; if (al > 3.2) break; W.s += W.dir * 1.2; if (W.s < 0 || W.s > S.len[W.e]) this.corner(W); } } else { tx = p.x + Math.sin(p.yaw) * 4; tz = p.z - Math.cos(p.yaw) * 4; }
    // round people, and a swerve when you are close behind
    const y = Math.atan2(tx - p.x, p.z - tz), fx = Math.sin(y), fz = -Math.cos(y); let push = 0; for (const o of this.P.p) { if (o === p || J.crew?.blockers.has(o)) continue; const dx = o.x - p.x, dz = o.z - p.z, f = dx * fx + dz * fz; if (f < -.2 || f > 3.6) continue; const s = dz * fx - dx * fz; if (Math.abs(s) < .9) { push -= (Math.sign(s) || 1) * (1 - f / 3.8) * 1.5; if (f < 2.2 && !o.ctl && !o.g) this.bodies.start(o, Math.sign(s) || 1, [fx, fz]); } } const e = this.ahead(p); if (e.d < 9) push += Math.sin(T * 3.1) * .8;
    J.push = damp(J.push || 0, clamp(push, -1.1, 1.1), 7, dt); const want = y + J.push * .6; p.yaw += clamp(angleTo(p.yaw, want), -5.5 * dt, 5.5 * dt); p.v = damp(p.v, (J.crew?.walking ? 4.1 : FAST) * (1 - Math.min(.16, T * .004)), 3.2, dt); const x0 = p.x, z0 = p.z; this.bodies.step(p, Math.sin(p.yaw) * p.v * dt, -Math.cos(p.yaw) * p.v * dt); const m = Math.hypot(p.x - x0, p.z - z0); J.stuck = m < p.v * dt * .4 ? J.stuck + dt : Math.max(0, J.stuck - dt); if (J.stuck > .5 && W) { J.stuck = 0; if (W.off) W.off = 0; else { W.dir = -W.dir; } }
    if (e.d > 105 || (T > AWAY && (e.d > 18 || T > AWAY + 25))) this.lost(T > AWAY ? 'time' : 'far');
  }
  lost(how) { const J = this.job, p = J.t; if (J.crew) this.ui.toast('Phone lost', 'The thief got away.', '', 3000); emit('thiefgone', { x: p.x, z: p.z, how }); this.log.at(-1).end = 'gone ' + how; if (how === 'metro') p.gone = 1; this.drop(); }
  /** The bike hits p. Returns true if it was the thief. */
  struck(p, bv, bf, wheelie) {
    const J = this.job;
    if (!J || J.t !== p || J.step !== 'run') return false;
    J.step = 'down'; J.at = this.t;
    this.bodies.knock(p, ...bf, bv, { lie: 1.3, sit: Infinity });
    emit('thiefdown', { x: p.x, z: p.z, wheelie: !!wheelie, v: bv });
    this.log.at(-1).end = 'down'; this.tag.classList.add('off');
    this.voices.soon('thief', [p], 5);
    if (J.crew) {
      J.crew.end(); J.crew = null;
      this.goods.phone.visible = false;
      this.ui.toast('Phone recovered!', 'You caught the thief.', '', 3000);
    } else {
      J.fly = { x: p.x, y: 1.1, z: p.z, vx: bf[0] * bv * .5 - bf[1] * 1.6, vy: 2.6, vz: bf[1] * bv * .5 + bf[0] * 1.6, spin: 7 };
      const w = J.who; this.bodies.held.delete(w);
      if (!w.gone) { w.stray = w.mode === 'walk' ? 1 : 0; this.bodies.lead(w, 40, (q, dt) => this.fetch(q, dt)); }
    }
    this.police();
    return true;
  }
  /** The owner runs to what fell, picks it up and thanks you. */
  fetch(p, dt) { const J = this.job; p.dg = 0; if (!J) return; const F = J.fly, o = J.had ? this.B : F; if (this.bodies.go(p, o.x, o.z, J.had ? 1.5 : 3.4, dt, J.had ? 2.6 : .7)) { if (!J.had) { J.had = this.t; J.warm = 1; this.goods[J.kind].visible = false; if (J.kind === 'phone' && !p.g) { p.has = [...p.has, 'phone']; } } if (J.warm && this.t - J.had > .4) { J.warm = 0; this.voices.soon('thanks', [p], 14); this.bodies.gest(p, 'up', 2.4); } } if (J.had && this.t - J.had > 6 && p.lede) p.lede.t = 0; }
  /** Somebody of the Guàrdia Urbana comes running from out of your sight. */
  police() { const J = this.job, P = this.P, a = J.t; for (const p of P.p) if (p.id === 'guardia' && !p.ctl && !p.sit && Math.hypot(p.x - a.x, p.z - a.z) < 60) { J.cop = p; break; } for (let i = 0; i < 40 && !J.cop; i++) { const w = this.dice() * 6.283, r = 16 + this.dice() * 30, q = { x: a.x + Math.sin(w) * r, z: a.z - Math.cos(w) * r }, e = this.ahead(q); if (this.s.surface(q.x, q.z) < 1 || this.s.resolve({ ...q }, .4) || (i < 30 && !this.s.clear(q.x, q.z, a.x, a.z)) || (e.f > .3 && e.d < 34 && this.s.clear(this.B.x, this.B.z, q.x, q.z))) continue; J.cop = P.make({ id: 'guardia', x: q.x, z: q.z, yaw: w + Math.PI, mode: 'walk', sp: 1.2, lead: { gone: 1 } }); }
    if (!J.cop) return; const c = J.cop; c.stray = 1; c.L = c.R = c.s0.L = c.s0.R = null; c.has = []; let n = 0, side = 0; this.bodies.lead(c, 60, (p, dt) => { p.dg = 0; if (J.led) { n += dt; const q = J.way ? this.s.at(J.way.e, J.way.dir > 0 ? this.s.len[J.way.e] : 0) : { x: p.x + 30, z: p.z }; this.bodies.go(p, q.x, q.z, 1.25, dt, 2); return; } const [x, z] = this.bodies.middle(a); if (this.bodies.go(p, x, z, 3.7, dt, 1.25)) { side += dt; p.yaw += angleTo(p.yaw, Math.atan2(x - p.x, p.z - z)) * Math.min(1, dt * 6); if (side > .6) { J.seen = 1; this.bodies.rise(a); } } }); }
  update(dt, B, bf, bv, live, walking) {
    this.t += dt; this.B = B; this.bf = bf; this.bv = bv;
    const J = this.job;
    if (!J) {
      if ((this.rest -= dt) > 0 || !(live || walking) || bv <= 1 || dt <= 0) return;
      const s = this.often(B.x, B.z);
      if (s === RAMBLA) {
        if ((walking || !this.play?.snatch.on) && this.dice() < dt / this.pause(walking) && !this.ambush()) this.rest = 1.5;
      } else if (live && this.t > 25 && this.dice() < dt / (s - 55) && !this.plan()) this.rest = 1.5;
      return;
    }
    if (J.t.gone || (J.step === 'stalk' && J.who?.gone)) return J.step === 'run' ? this.lost('far') : this.drop();
    J.crew?.update(dt);
    if (!this.job) return;
    const g = this.goods[J.kind];
    if (J.step === 'run') { const b = this.P.crowd.bonesOf(J.t.row), o = 22 * 12, k = J.t.scale, c = Math.cos(J.t.yaw), s = Math.sin(J.t.yaw), x = b[o + 3] * k, z = b[o + 11] * k; g.position.set(J.t.x + c * x - s * z, J.t.y + b[o + 7] * k - (J.kind === 'bag' ? .2 : 0), J.t.z + s * x + c * z); g.rotation.set(0, -J.t.yaw, Math.sin(this.t * 11) * .3); }
    else if (J.step === 'down') {
      if (!J.fly) return this.led();
      const F = J.fly, floor = this.s.height(F.x, F.z) + (J.kind === 'bag' ? .055 : .012); if (!F.lies) { F.vy -= 9.81 * dt; F.x += F.vx * dt; F.z += F.vz * dt; F.y += F.vy * dt; const q = { x: F.x, z: F.z }; if (this.s.resolve(q, .2)) { F.vx = F.vz = 0; F.x = q.x; F.z = q.z; } if (F.y < floor) { F.y = floor; if (F.vy < -1.4) { F.vy *= -.3; F.vx *= .45; F.vz *= .45; } else F.lies = 1; } g.rotation.x += F.spin * dt; } else g.rotation.x = damp(g.rotation.x % 6.283, 1.571, 14, dt); g.position.set(F.x, F.y, F.z); this.led(dt); }
  }
  /** On their feet again, beside the policeman, and off. */
  led() { const J = this.job, a = J.t; if (!J.led && J.seen && !a.fallen) { J.led = this.t; const c = J.cop; this.bodies.lead(a, 60, (p, dt) => { p.dg = 0; const s = Math.sin(c.yaw), k = -Math.cos(c.yaw); this.bodies.go(p, c.x - k * .62 + s * .25, c.z + s * .62 + k * .25, 1.7, dt, .12); if (p.v < .4) p.yaw = c.yaw; }); } if (J.led && this.t - J.led > 14) return this.drop(); if (!J.cop && this.t - J.at > 9) this.bodies.rise(a); if (this.t - J.at > 45 || (!J.cop && !a.fallen && this.t - J.at > 12)) this.drop(); }
  /** The word over the thief's head while they run. */
  draw() { const J = this.job, on = J?.step === 'run'; this.tag.classList.toggle('off', !on); if (!on) return; const p = J.t, d = Math.round(Math.hypot(p.x - this.B.x, p.z - this.B.z)), [x, y] = this.voices.spot(p.x, 2.1, p.z, J.crew ? 98 : 70), w = `${J.crew ? 'Your phone' : 'Thief'} ${d} m`; if (w !== this.w) this.tag.textContent = this.w = w; this.tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }
}
