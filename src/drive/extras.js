import { Group } from 'three';
import { U } from '../data.js';
import { L } from '../light/chunks.js';
import { Smoke, SMOKE, DUST, FLAME } from './smoke.js';
import { Tracks } from './tracks.js';
import { Bits, SPARK, FLAKE, LEAF } from './bits.js';
import { Trail } from './trail.js';
import { AIR, wetness } from './lit.js';
import { SMOKES, SPARKS } from './damage.js';
import { Showroom } from '../showroom/index.js';

/** What a driven car leaves behind it: each has step(dt), called once for every step of the world, also while nobody drives, so that it can fade. drive: the Drive of index.js; o: what Drive was given. */
export const extras = (drive, o) => [new Behind(drive, o), new Showroom(drive, o)];

const NONE = new Float32Array(8), PUFFS = 1400, PIECES = 8000, PIECE = .3, BITS = 700, SEEN = 110, LEAVES = [[.42, .27, .08], [.33, .19, .06], [.36, .33, .10], [.47, .33, .11]];
const spread = w => (Math.random() - .5) * w;

/** Smoke, dust, spray, marks, sparks and leaves of the player's car, of the cars it races against and of whatever it knocked out of its lane. Nothing is made before somebody first calls for a car. */
class Behind {
  constructor(drive, o) { this.drive = drive; this.o = o; this.trails = new Map(); this.rub = 0; this.look = 0; this.heap = []; }
  ready() { return this.making ??= this.make().catch(e => console.error(e)); }
  async make() {
    const { scene, streets, prepare } = this.o; this.smoke = new Smoke(PUFFS); this.tracks = new Tracks(PIECES, PIECE); this.bits = new Bits(BITS); this.all = [this.smoke, this.tracks, this.bits]; this.flying = [this.smoke.material, this.bits.material]; const home = this.home = new Group(); home.name = 'behind-cars'; home.matrixAutoUpdate = false; home.add(...this.all.map(q => q.mesh));
    await prepare?.(home); scene.add(home); this.air = { smoke: this.smoke, tracks: this.tracks, bits: this.bits, streets, low: false }; this.own = new Trail(this.air);
  }
  step(dt) {
    if (!this.air || dt <= 0) return; const D = this.drive;
    const c = D.body, eye = D.bike.pos; AIR.uNow.value += dt; AIR.uFrame.value = dt; this.air.low = L.lQ.value.z < .5; wetness(this.flying); AIR.uCar.value.set(c.x, c.z, c.fx, c.fz); AIR.uLamps.value.set(D.on ? .06 * U.uNight.value + (D.brake || 0) * (.015 + .26 * U.uNight.value) : 0, D.on ? Math.max(U.uNight.value, D.lit > 0 ? 1 : 0) : 0);
    if (D.on) { this.own.step(dt, c); if (!this.air.low) this.leaves(dt, c); } else this.own.lift();
    for (const r of D.races.rivals) this.follow(r.body, dt, eye, false); for (const v of D.traffic.police) this.follow(v.loose, dt, eye, false); for (const v of D.traffic.loose) this.follow(v.loose, dt, eye, true);
    if (D.summon.wreck) this.fume(D.summon.wreck.body, dt, eye);
    if (D.on) this.fume(c, dt, eye); if (D.out) this.fume(D.mine, dt, eye); for (const L of [D.traffic.loose, D.traffic.racers, D.traffic.police]) for (const v of L) this.fume(v.loose, dt, eye); for (const g of D.traffic.guests) if (g.wrecked) { g.vx = g.vz = 0; g.damage = Object.assign(g.damage || {}, { wear: 1, dead: true, dents: g.dents || NONE }); this.fume(g, dt, eye); } else g.damage = null;
    if (this.trails.size) for (const b of this.trails.keys()) if (this.trails.get(b).seen !== AIR.uNow.value) this.trails.delete(b);
    for (const q of this.all) q.step();
  }
  follow(body, dt, eye, scraping) {
    let t = this.trails.get(body); if (!t) this.trails.set(body, t = new Trail(this.air, .55)); t.seen = AIR.uNow.value; if (Math.hypot(body.x - eye.x, body.z - eye.z) > (this.air.low ? 55 : SEEN)) return t.lift(); t.step(dt, body, scraping);
  }
  /** Steam turns to smoke and sparks. A wreck burns for a while, then smoulders. */
  fume(body, dt, eye) {
    const d = body.damage; if (!d || d.wear < SMOKES || Math.hypot(body.x - eye.x, body.z - eye.z) > SEEN * 1.6) return; const { smoke, bits } = this, k = (d.wear - SMOKES) / (1 - SMOKES), hot = d.wear > SPARKS, dark = Math.max(.05, .8 - k * .85); d.age = d.dead ? (d.age || 0) + dt : 0;
    d.puff = Math.min(4, (d.puff || 0) + dt * (this.air.low ? .5 : 1) * (7 + 26 * k) * (d.age > 25 ? .3 : 1));
    for (; d.puff > 1; d.puff--) { const a = body.hl * (.55 + Math.random() * .3), b = spread(body.hw), x = body.x + body.fx * a - body.fz * b, z = body.z + body.fz * a + body.fx * b;
      if (d.dead && d.age < 25) {
        const y = .76 + (body.ride?.y || 0), heat = Math.min(1, (25 - d.age) / 5);
        smoke.add(FLAME, x, y, z, spread(.85), 2 + Math.random() * 2, spread(.85), .24 + Math.random() * .13, .32 * heat, .38 + Math.random() * .34, -.11, 1.4, 1, .84, .6, 0, 0, 0, 0);
      }
      smoke.add(SMOKE, x, (d.dead ? 1.35 : .85) + Math.random() * .2, z, body.vx * .55 + spread(.6), .8 + Math.random() * 1.2 + k, body.vz * .55 + spread(.6), .16 + Math.random() * .16, .05 + .16 * k, 1.6 + 1.8 * Math.random() + k, .5 + .35 * Math.random(), .5 + .5 * Math.random(), dark, dark * .98, dark * .95); if (hot && Math.random() < .35) bits.add(SPARK, x, .9, z, body.vx * .8 + spread(1.5), 1 + Math.random() * 2.5, body.vz * .8 + spread(1.5), .005 + Math.random() * .004, .25 + Math.random() * .4, 16, 6.5, 1.4); }
  }
  /** Something solid touches the player's car. blow: metres a second; t: the touch of touch.js; what: 'wall' or the thing. */
  touch(blow, t, what) {
    if (!this.air) return; const { smoke, bits } = this, c = this.drive.body, vx = c.vx - c.spin * (t.z - c.z), vz = c.vz + c.spin * (t.x - c.x), along = vx * -t.nz + vz * t.nx, rub = Math.abs(along), stone = what === 'wall'; this.rub += rub > 1.5 ? Math.min(3, rub * .09 + blow * .5) : 0; if (blow > 1.2) this.rub += Math.min(34, 5 + blow * 4); let n = 0;
    for (; this.rub > 1; this.rub--) {
      if (n++ > 40) { this.rub = 0; break; } const y = .28 + Math.random() * .5, k = .25 + Math.random() * .75, sx = -t.nz * along * k + t.nx * (.6 + Math.random() * 2) + spread(1.6 + blow * .5), sz = t.nx * along * k + t.nz * (.6 + Math.random() * 2) + spread(1.6 + blow * .5), hot = 6 + Math.random() * 16;
      if (rub > 3 || blow > 2) bits.add(SPARK, t.x, y, t.z, sx, spread(3) + 1.2, sz, .003 + Math.random() * .003, .18 + Math.random() ** 2 * .7, hot, hot * .52, hot * .15);
      if (n % 4 === 0) bits.add(FLAKE, t.x, y, t.z, sx * .4, .4 + Math.random() * 1.6, sz * .4, .004 + Math.random() * .008, 1.6 + Math.random(), .52, .54, .57);
      if (n % 3 === 0) smoke.add(DUST, t.x + spread(.2), y, t.z + spread(.2), sx * .25, .2 + Math.random() * .5, sz * .25, .1 + Math.random() * .1, .03 + .02 * Math.min(4, blow), .9 + Math.random() * 1.2, .34 + Math.random() * .2, -.08, stone ? .66 : .5, stone ? .61 : .5, stone ? .53 : .5);
    }
  }
  /** The heaps of leaves that src/road/decals.js laid under the trees: some of them go up behind a fast car. */
  leaves(dt, c) {
    if (c.speed < 7 || U.uWet.value > .3) return; const decals = this.o.ground.road?.decals; if (!decals) return;
    if ((this.look -= dt) < 0) { this.look = .35; this.heap.length = 0; const T = 256, kinds = decals.list, sq = decals.squares.get(Math.floor(c.x / T) + ',' + Math.floor(c.z / T)); if (!sq) return; for (const L of sq) for (let i = 0; i < L.length; i += 12) if (kinds[Math.floor(L[i + 6])]?.id.startsWith('leaves') && Math.abs(L[i] - c.x) < 24 && Math.abs(L[i + 2] - c.z) < 24) this.heap.push(L[i], L[i + 1], L[i + 2], 0); }
    const H = this.heap; for (let i = 0; i < H.length; i += 4) {
      if (H[i + 3]) continue; const x = H[i] - c.x, z = H[i + 2] - c.z, u = x * c.fx + z * c.fz, v = z * c.fx - x * c.fz; if (u > -1.6 || u < -5 || Math.abs(v) > 2.3) continue; H[i + 3] = 1; const k = Math.min(1, c.speed / 25);
      for (let n = 0; n < 5 + 9 * k; n++) { const q = LEAVES[n % 4], s = .7 + Math.random() * .6; this.bits.add(LEAF, H[i] + spread(1.4), H[i + 1] + .02, H[i + 2] + spread(1.4), c.vx * (.2 + Math.random() * .4) - c.fz * (Math.sign(v) * Math.random() * 2 + spread(2)), .6 + Math.random() * 3.6 * k, c.vz * (.2 + Math.random() * .4) + c.fx * (Math.sign(v) * Math.random() * 2 + spread(2)), .022 + Math.random() * .02, 3.5 + Math.random() * 2.5, q[0] * s, q[1] * s, q[2] * s); }
    }
  }
}
