import * as THREE from 'three';
import { hash } from '../../data.js';
import { LooseBody } from '../body.js';
import { CARS } from '../steal.js';
import { carTouch } from '../touch.js';
import { spikeSign } from './spike-sign.js';

const NEAREST = 190, FARTHEST = 340, PATROL_RANGE = 275, CORNER = 13, LANE = 1.4, BEFORE = 9, STRIP = .34, PASSED = 26, BLOCKS = 4;
const offset = (q, along, right) => ({ x: q.x + q.dx * along - q.dz * right, z: q.z + q.dz * along + q.dx * right });

/** Follows the streets straight on from where a driver is, and gives the places between `from` and `to` metres ahead: { e, s, dir, x, z, dx, dz, w, m }. */
export function ahead(streets, x, z, yaw, from = NEAREST, to = FARTHEST, step = 12) {
  const S = streets, q = S.nearest(x, z, 26, 5); if (!q) return []; let e = q.e, dir = Math.sin(yaw) * q.dx - Math.cos(yaw) * q.dz < 0 ? -1 : 1, s = q.s, m = 0; const L = [], o = {};
  for (let i = 0; i < 40 && m < to; i++) {
    const left = dir > 0 ? S.len[e] - s : s; for (let k = Math.max(0, Math.ceil((from - m) / step) * step); k < left && m + k < to; k += step) { const p = s + dir * k; if (p < CORNER || p > S.len[e] - CORNER) continue; S.at(e, p, o); L.push({ e, s: p, dir, x: o.x, z: o.z, dx: o.dx * dir, dz: o.dz * dir, w: S.w[e], m: m + k }); }
    m += left; const node = dir > 0 ? S.b[e] : S.a[e], h = S.at(e, dir > 0 ? S.len[e] - .5 : .5, {}); let best = -1, bs = .35, bd = 1; for (const f of S.adj[node]) { if (f === e || S.rank[f] > 5) continue; const g = S.a[f] === node ? 1 : -1, u = S.at(f, g > 0 ? .5 : S.len[f] - .5, {}), c = (u.dx * h.dx + u.dz * h.dz) * g * dir - (S.one[f] && g < 0 ? .25 : 0) - S.rank[f] * .02; if (c > bs) { bs = c; best = f; bd = g; } } if (best < 0) break; e = best; dir = bd; s = dir > 0 ? 0 : S.len[e];
  } return L;
}

/** Police cars across the road, plastic barriers in the gaps, officers behind them and, when it gets serious, a strip of spikes in front. */
export class Blocks {
  constructor({ scene, streets, traffic, obstacles, prepare, sound }) { Object.assign(this, { scene, streets, traffic, obstacles, prepare, sound }); this.list = []; this.k = 0; this.making = null; }
  ready() { return this.making ??= this.make().catch(e => console.error(e)); }
  async make() {
    const home = this.home = new THREE.Group(); home.name = 'roadblocks';
    const reflective = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const steel = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: .45, metalness: .7 });
    reflective.name = 'reflective barrier'; steel.name = 'spikes';
    this.fence = new THREE.InstancedMesh(barrier().scale(LANE / 2, 1, 1), reflective, BLOCKS * 2);
    this.strip = new THREE.InstancedMesh(spikes(), steel, BLOCKS);
    this.signs = { left: new THREE.InstancedMesh(spikeSign('left'), reflective, BLOCKS * 2), right: new THREE.InstancedMesh(spikeSign('right'), reflective, BLOCKS * 2) };
    for (const m of [this.fence, this.strip, ...Object.values(this.signs)]) { m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; home.add(m); }
    await this.prepare?.(home); this.made = true;
  }
  /** Closes the road ahead of target; nail: with spikes. eye: must not see it being put up. Gives the block, or null if there is no good place. */
  raise(target, { nail = false, hidden = () => true } = {}) {
    if (!this.made) { this.ready(); return null; }
    if (this.list.length >= BLOCKS) return null;
    const ti = this.traffic.types.findIndex(t => t.id === 'guardia_urbana'), T = this.traffic.types[ti];
    const side = hash(++this.k, 9) < .5 ? -1 : 1;
    const sites = ahead(this.streets, target.x, target.z, Math.atan2(target.vx, -target.vz), NEAREST, PATROL_RANGE)
      .filter(q => q.m > 235 || hidden(q)).map(q => this.layout(q, T, side)).filter(Boolean);
    const b = sites[Math.floor(hash(this.k, 71) * sites.length)]; if (!b) return null;
    for (let i = this.traffic.v.length - 1; i >= 0; i--) if (Math.hypot(this.traffic.v[i].x - b.x, this.traffic.v[i].z - b.z) < 20) this.traffic.drop(i);
    for (const p of b.patrols) {
      const v = { ...this.traffic.fresh(ti, 0, 0, 1, b), x: p.x, z: p.z, yaw: p.yaw, color: 0xffffff, dirt: .1, keep: 1, rest: 9, v: 0, blocking: true };
      const body = v.loose = new LooseBody(CARS.guardia_urbana.mass, T.L / 2, T.w);
      body.place(p.x, p.z, p.yaw); body.vehicle = v; body.police = true; v.state.siren = 1; v.state.empty = 1;
      T.n++; this.traffic.loose.push(v); b.cars.push(v);
    }
    for (const sign of [-1, 1]) {
      const p = offset(b, -1.6, b.lane + sign * LANE / 2), f = new LooseBody(8, .15, LANE / 2);
      f.place(p.x, p.z, b.yaw); f.side = sign; b.fences.push(f);
      const { x, z } = offset(b, 5.5, b.lane + sign * (LANE + 1));
      const man = this.traffic.people.make({ id: 'guardia', x, z, yaw: b.yaw + Math.PI, mode: 'stand', how: 'work', home: [x, z, b.yaw + Math.PI], until: 1e9 });
      if (man) b.officers.push(man);
    }
    if (nail) {
      const half = (b.edge - side * b.lane - LANE) / 2, p = offset(b, -BEFORE, side * (b.edge - half));
      b.nail = { ...p, half, dx: b.dx, dz: b.dz, yaw: b.yaw, side: side < 0 ? 'left' : 'right' };
    }
    this.list.push(b); return b;
  }
  layout(q, car, side) {
    const [left, right] = this.streets.parking?.room(q.e, q.s) || [q.w / 2, q.w / 2];
    const lo = q.dir > 0 ? -left : -right, hi = q.dir > 0 ? right : left, need = LANE + car.w * 2 + .04;
    if (hi - lo < 2 * need) return null;
    const lane = Math.max(lo + need, Math.min(hi - need, -side * Math.min(1, (hi - lo - 2 * need) / 4)));
    if (!this.obstacles.free({ ...offset(q, -3, lane), fx: q.dx, fz: q.dz, hl: BEFORE + 2, hw: LANE })) return null;
    const yaw = Math.atan2(q.dx, -q.dz), patrols = [];
    for (const sign of [-1, 1]) {
      const width = (sign < 0 ? lane - lo : hi - lane) - LANE, count = Math.ceil(width / (car.L + 1)), space = width / count;
      const angle = space >= car.L + .04 ? Math.PI / 2 : Math.asin((space - .04) / Math.hypot(car.L, 2 * car.w)) - Math.atan2(2 * car.w, car.L);
      for (let i = 0; i < count; i++) patrols.push({ ...offset(q, i % 2, lane + sign * (LANE + space * (i + .5))), yaw: yaw - sign * angle });
    }
    return { ...q, lane, yaw, patrols, edge: side < 0 ? -lo : hi, cars: [], fences: [], nail: null, officers: [], t: 0, state: 'up', half: q.w / 2 };
  }
  /** target: the hunted car, or null. tell(what, block): 'burst', 'through' or 'past'. */
  step(dt, target, tell) {
    for (const b of this.list) {
      b.t += dt; const x = target ? target.x - b.x : 0, z = target ? target.z - b.z : 0, a = x * b.dx + z * b.dz, c = z * b.dx - x * b.dz, was = b.a ?? a; b.a = a;
      if (b.nail && target && !target.afoot && onSpikes(target, b.nail)) { b.nail = null; tell('burst', b); }
      for (const f of b.fences) {
        if (!f.fly && target && !target.afoot && target.speed > .2) {
          const touch = carTouch(target, f);
          if (touch) {
            target.hit(touch, f);
            const aside = f.side * Math.min(8, target.speed * .35);
            f.vx -= b.dz * aside; f.vz += b.dx * aside; f.spin = f.side * 6;
            f.vy = 1 + Math.min(4, target.speed * .14); f.fly = true; f.tip = 0;
            this.sound?.one('knock', .28, { rate: 1.5 });
          }
        }
        if (f.fly && (f.y > 0 || f.vy > 0)) {
          f.vy -= 9.81 * dt; f.y = Math.max(0, f.y + f.vy * dt); f.roll(dt); f.tip = Math.min(1.5, f.tip + dt * 5);
          if (f.y === 0) { f.vy = f.vy < -2 ? -f.vy * .3 : 0; f.vx *= .5; f.vz *= .5; f.spin *= .5; }
        }
      }
      if (b.state === 'up' && target && Math.abs(c) < b.half + 5 && was < 2 && a >= 2 && Math.abs(a - was) < 12) { b.state = 'past'; tell('through', b); } if (b.state === 'up' && (b.t > 70 || target && Math.hypot(x, z) > FARTHEST + 90)) { b.state = 'past'; tell('missed', b); }
    }
    for (let i = this.list.length - 1; i >= 0; i--) { const b = this.list[i]; if (b.state !== 'up' && (!target || Math.hypot(target.x - b.x, target.z - b.z) > PASSED)) { this.open(b); this.list.splice(i, 1); } } this.draw();
  }
  /** The road is free again: its cars are towed as soon as nobody looks. */
  open(b) { for (const v of b.cars) v.keep = 0; for (const p of b.officers) { p.mode = 'walk'; p.until = 0; p.lead = { gone: 1 }; } }
  draw() {
    if (!this.made) return;
    if (!this.list.length) { this.home.removeFromParent(); return; }
    if (!this.home.parent) this.scene.add(this.home);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3();
    for (const m of this.home.children) m.count = 0;
    for (const b of this.list) {
      for (const f of b.fences) this.fence.setMatrixAt(this.fence.count++, M.compose(P.set(f.x, f.y, f.z), Q.setFromEuler(E.set(f.tip, -f.yaw, 0)), S.set(1, 1, 1)));
      const n = b.nail; if (!n) continue;
      Q.setFromEuler(E.set(0, -n.yaw, 0));
      this.strip.setMatrixAt(this.strip.count++, M.compose(P.set(n.x, .01, n.z), Q, S.set(n.half * 2, 1, 1)));
      const sign = this.signs[n.side];
      for (const end of [-n.half, n.half]) {
        const p = offset(n, 0, end);
        sign.setMatrixAt(sign.count++, M.compose(P.set(p.x, 0, p.z), Q, S.set(1, 1, 1)));
      }
    }
    for (const m of this.home.children) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
  }
  clear() { for (const b of this.list) this.open(b); this.list.length = 0; this.draw(); }
}

function onSpikes(car, strip) {
  const dx = car.x - strip.x, dz = car.z - strip.z, a = dx * strip.dx + dz * strip.dz, c = dz * strip.dx - dx * strip.dz;
  if (Math.abs(a) > 10 || Math.abs(c) > strip.half + 10) { strip.last = null; return false; }
  const cos = car.fx * strip.dx + car.fz * strip.dz, sin = car.fz * strip.dx - car.fx * strip.dz;
  const last = strip.last;
  strip.last = car.wheels.map(w => ({ u: a + w.a * cos - w.b * sin, v: c + w.a * sin + w.b * cos }));
  return strip.last.some(({ u, v }, i) => {
    if (Math.abs(u) <= STRIP / 2 && Math.abs(v) <= strip.half) return true;
    const p = last?.[i];
    if (!p || u * p.u >= 0 || Math.abs(p.u - u) > 8) return false;
    return Math.abs(v + (p.v - v) * u / (u - p.u)) <= strip.half;
  });
}

/** Joins boxes [w, h, d, x, y, z, colour] into one shape. */
export function boxes(L) {
  const P = [], N = [], C = [], I = [], k = new THREE.Color(); for (const [w, h, d, x, y, z, hex, turn = 0] of L) { const g = new THREE.BoxGeometry(w, h, d); if (turn) g.rotateX(turn); g.translate(x, y, z); const o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); k.set(hex); for (let i = 0; i < g.attributes.position.count; i++) C.push(k.r, k.g, k.b); I.push(...[...g.index.array].map(i => i + o)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
/** A barrier of the kind every street in the city has seen: two metres of plastic, red and white, on two feet. */
const barrier = () => boxes([...[-.8, -.4, 0, .4, .8].map((x, i) => [.4, .2, .05, x, .86, 0, i % 2 ? 0xf2f2ee : 0xd0201c]), ...[-.8, -.4, 0, .4, .8].map((x, i) => [.4, .2, .05, x, .5, 0, i % 2 ? 0xd0201c : 0xf2f2ee]), [.06, 1, .06, -.95, .5, 0, 0xe9e9e4], [.06, 1, .06, .95, .5, 0, 0xe9e9e4], [.1, .06, .6, -.95, .03, 0, 0x2a2b2d], [.1, .06, .6, .95, .03, 0, 0x2a2b2d], [.14, .14, .08, 0, 1.03, 0, 0xffa21a]]);
/** One metre of the strip, as wide as it is stretched. */
function spikes() { const g = new THREE.BoxGeometry(1, .03, STRIP), P = [...g.attributes.position.array], N = [...g.attributes.normal.array], I = [...g.index.array]; for (let i = 0; i < 26; i++) for (const z of [-.1, 0, .1]) { const x = -.5 + (i + .5) / 26, o = P.length / 3; P.push(x - .004, .015, z - .02, x + .004, .015, z - .02, x, .015, z + .025, x, .1, z); for (let k = 0; k < 4; k++) N.push(0, k === 3 ? 1 : .3, k === 2 ? .9 : -.9); I.push(o, o + 3, o + 1, o + 1, o + 3, o + 2, o + 2, o + 3, o); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setIndex(I); return q; }
