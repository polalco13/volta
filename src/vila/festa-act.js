// What the acts in the streets have in common: people, beasts, music and fire are fetched once and shared, the town makes way while an act is on, and everything is put back the moment it ends, however it ends.
import * as THREE from 'three';
import { H } from '../land.js'; import { gait } from '../play/gait.js'; import { Foot } from '../play/foot.js'; import { REST } from '../hero/body.js'; import { HAND, INDEX } from '../hero/rig.js';
import { Folk } from './festa-folk.js'; import { Entremesos } from './festa-beasts.js'; import { Fire } from './festa-fire.js'; import { Lane } from './festa-lane.js'; import { band } from './festa-band.js'; import { WAY, banks } from './festa-way.js';
export const V = (...a) => new THREE.Vector3(...a), E = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), soft = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }, angleTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const shared = {};
/** People, beasts and fire, made at the first act and kept. */
export async function company(G) { const S = shared; S.folk ??= new Folk(G, G.scene, 170); S.beasts ??= new Entremesos(G); S.fire ??= new Fire(G); await Promise.all([S.ready ??= S.folk.ready(), S.beasts.need(), S.fire.need()]); return S; }

export class Act {
  constructor(G) { this.G = G; this.F = G.foot; this.I = this.F.I; }
  async need() { Object.assign(this, await company(this.G)); }
  /** Whoever comes by bike gets off it first. */
  async afoot() { const [x, z] = this.metres; if (!this.F.on) await this.G.walk.set(x, z, this.yaw * Math.PI / 180, true); }
  /** Begins: `run(dt)` is called every step from now on, until done(result). */
  open(run) {
    const { G, F } = this, T = G.traffic; this.stop(); this.live = true; this.run = run; this.beat = 0; this.quiet = { density: T.density }; T.density = .001; T.clear(); this.fire.start(); this.lane = new Lane(G); this.band = band(G); this.band?.heard(1); this.props = []; this.news = []; this.own = G.ui.toast; G.ui.toast = (...a) => { this.news.push(a); }; this.idle = this.held = this.since = 0; this.was = null; this.crowd = []; this.tied = false;
    F.before.add(this.tick = dt => this.pulse(dt)); this.parts ??= { frame: dt => { if (this.live) this.picture(dt); } }; if (!this.hung) { this.hung = true; G.below.use(this.parts); } this.lent = ['hints', 'key'].map(k => [k, Object.hasOwn(F, k) && F[k]]); /* the hire bikes have hung their own E there */ F.hints = () => {}; F.key = k => k === 'use' && !F.ask.open && this.live && !F.act ? (this.key?.(k), true) : Foot.prototype.key.call(F, k); /* in the parade E is for the parade, not for the cars and doors she passes */ this.towed = []; this.look0 = 0; G.play.runs.group.visible = false; G.ui.hint(F.h = '');
    return new Promise(ok => this.over = ok);
  }
  done(r) { const f = this.over; this.over = null; f?.(r); }
  pulse(dt) {
    if (!this.live) return; const F = this.F, p = F.pos; if (this.tied ? !F.act?.festa : this.was && Math.hypot(p.x - this.was[0], p.z - this.was[1]) > 14 && !this.moved) return this.done(null); /* the map took her elsewhere */ this.moved = false; this.idle = 0; this.since += dt; if ((this.look0 -= dt) < 0) { this.look0 = .7; this.tow(p); const T = this.G.traffic; if (T.density !== .001) { this.quiet.density = T.density; T.density = .001; T.clear(); } /* the picture chose another quality meanwhile */ } this.beat += dt / this.pace(); this.fire.step(dt); this.run(dt); if (!this.live) return; this.was = [p.x, p.z]; this.fire.send(); this.band?.tick(this.beat);
    if (F.act?.private && this.I.brake) { this.held += dt; if (this.held > .8) this.done(null); } else this.held = 0;
  }
  pace() { return .5; }
  /** No parking on the way of the feast: the cars are towed as she comes near, and stand there again afterwards. */
  tow(p) { const K = this.G.streets.parking; for (const q of new Set(K?.stood?.near(p.x, p.z, 48) || [])) if (WAY.near(q.x, q.z).d < 4.6) { K.take(q); this.towed.push(q); } }
  untow() { const { streets, cells } = this.G, K = streets.parking, L = this.towed || []; this.towed = []; if (!L.length) return; const here = new Set([...cells.live.values()].flatMap(c => c.stood || [])); for (const q of L) { K.taken.delete(q.key); if (!here.has(q)) continue; q.gone = false; K.stood.add(q, ...q.at); K.boxes.add(...q.box); for (const o of q.drawn) o.gone = false; } for (const f of K.fleets) if (f) f.dirty = true; }
  picture(dt) { this.idle += dt; if (this.idle > .3) { this.band?.fire(0); return; } if (!this.F.on) return this.done(null); this.folk.draw(dt, 7); this.drawn?.(dt); }
  /** Sets her down somewhere of the act. */
  put(x, z, yaw) { const F = this.F; this.moved = true; F.pos.set(x, 0, z); F.yaw = F.yaw0 = yaw; F.v = 0; F.y = F.ground(); this.G.bike.camYaw = yaw; this.G.bike.look = 0; this.arm = null; F.drawn = F.join = null; }
  /** Dark for a moment while the scene changes behind it. */
  async fade(work) { const v = this.G.below.trains.ride.veil, was = v.style.transition, on = this.run; v.style.opacity = 1; await new Promise(r => setTimeout(r, 300)); if (this.live && this.run === on) work(); await new Promise(r => setTimeout(r, 260)); v.style.opacity = 0; v.style.transition = was; }
  /** People along the way between two metres of it, looking on. */
  line(from, to, o = {}) { for (const p of this.crowd) this.folk.drop(p); this.crowd = []; const { S = this.G.streets, max = 56, pose, as = 'public' } = o, L = banks(S, from, to, o); const k = Math.max(1, L.length / max); for (let i = 0; i < L.length; i += k) { const q = L[Math.floor(i)], p = this.folk.add({ as, pose, x: q.x, z: q.z, yaw: q.yaw, s: undefined, live: false }); if (!p) break; p.at = q; p.clap = 0; this.crowd.push(p); } }
  /** Something in her hand, along the thumb. */
  hold(geo, mat, side = 'R') { const b = this.G.bike.hero.body.bones[INDEX['hand' + side]], m = new THREE.Mesh(geo, mat), g = new THREE.Group(), m1 = side === 'L' ? 1 : -1, c = a => V(-a[0] * m1, a[1], -a[2]), t = c(HAND.t).normalize(), n = c(HAND.n).normalize(), d = c(HAND.d).normalize(); g.quaternion.setFromUnitVectors(V(0, 0, -1), t); g.position.copy(d).multiplyScalar(.075).addScaledVector(n, .025); g.add(m); m.position.set(0, .08, 0); b.add(g); this.props.push(g); return g; }
  /** Something on her: made round a joint of the people, put on hers. */
  dress(geo, mat, bone, x = 0, y = 0, z = 0, s = 1) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.setScalar(s); this.G.bike.hero.body.bones[INDEX[bone]].add(m); this.props.push(m); return m; }
  /** Where a hand of hers is. */
  hand(side = 'R') { const b = this.G.bike.hero.body.bones[INDEX['hand' + side]]; return b.getWorldPosition(V()); }
  /** Ends everything at once; may be called at any time, also twice. */
  stop() {
    if (!this.live) return; this.live = false; const { G, F } = this; F.before.delete(this.tick); for (const [k, f] of this.lent) if (f) F[k] = f; else delete F[k]; G.play.runs.group.visible = true; this.untow(); if (F.act?.festa) F.act = null; F.shot = null; this.folk.clear(); this.beasts.hide(); this.fire.stop(); this.lane.remove(); this.band?.stop(); for (const m of this.props) m.removeFromParent(); this.props = []; const T = G.traffic; T.density = this.quiet.density; T.clear(); G.bike.hero.show(true); this.shut?.(); G.ui.toast = this.own; this.news.slice(0, 3).forEach((a, i) => setTimeout(() => G.vila.festa.act || G.ui.toast(...a), 900 + i * 5200)); /* sights she passed */ this.done(null);
  }
  /** She does one thing until it is over: pose(t) her body, move(t, dt) where she goes. */
  busy(pose, move) { const F = this.F; this.tied = this.moved = true; F.start('festa', Infinity, { pose, move, end() {} }); F.act.private = true; F.act.festa = true; F.act.hurry = () => this.hit?.(); }
  free() { if (this.tied) this.moved = true; this.tied = false; if (this.F.act?.festa) this.F.act = null; }
}
export { WAY, H, gait, REST };
