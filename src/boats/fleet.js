// The boats themselves, made when the player comes near a mooring: models, getting aboard, the trip, and stepping ashore. src/boats/index.js loads this file.
import * as THREE from 'three';
import { cellOf } from '../pack.js';
import { WATER } from '../road/sand.js';
import { L } from '../light/chunks.js';
import { hour } from '../transit/clock.js';
import { passage } from '../harbour/passage.js';
import { compile, single } from '../kit.js';
import * as RIB from '../models/boat_rib.js';
import { board, model, sign } from '../ciutadella/scenery.js';
import { cyl, rod, torus } from '../shapes.js';
import { Hull } from './dynamics.js';
import { Sea, WHY } from './sea.js';
import { Wake } from './wake.js';
import { Engine } from './sound.js';
import { Chase, pose } from './helm.js';
import { jetski } from './jetski.js';

/** ABOARD: metres from the hull within which she can get in. ASHORE: how far she steps. CLIMB: how high. IDLE: metres after which a boat left somewhere is back at its mooring. */
const ABOARD = 2.6, ASHORE = 3.6, CLIMB = 2.1, IDLE = 260;
const USE = { rib: 'Drive the motorboat', jet: 'Ride the jet ski' }, BOARD = 'Llanxes i motos d’aigua', HIRE = 'LLOGUER · BOAT HIRE';
/** Sizes of the boats of src/life.js, which sail about. */
const LIFE = { boats: { length: 15, beam: 4.6 }, yachts: { length: 11.5, beam: 3.7 } };
const kbd = k => `<kbd class="tap">${k}</kbd>`;
const json = file => fetch(`./data/${file}.json`).then(r => { if (!r.ok) throw Error(`${file}: HTTP ${r.status}`); return r.json(); });

export async function makeFleet(world, moorings) {
  const [{ ring }, beach, rib, jet] = await Promise.all([json('outline'), json('beach'), motorboat(), jetski()]);
  const buoys = Object.values(beach.cells).flatMap(({ platja_boia: a = [] }) => Array.from({ length: a.length / 3 }, (_, i) => [a[i * 3], a[i * 3 + 1]]));
  return new Fleet(world, moorings, { ring, buoys, rib, jet });
}

/** What of the odds and ends of src/port/boats/club_open.js the hire boat carries: one of three motors, no cover, a flag, a life ring. */
const CARRIES = { 2: 0, 3: 1, 4: 0, 5: 2 }, ORANGE = new THREE.Color(0xe0522d);
/** The RIB of the port as one group. Moored ones are instances whose gear and number follow from the place where they lie: on a boat that moves these would change all the time. */
async function motorboat() {
  const made = await compile(RIB, -1, () => new Promise(requestAnimationFrame));
  for (const { slot, geo } of made.list) {
    const { aOnly: only, color, position } = geo.attributes;
    if (only) { const a = new Uint8Array(position.count * 4); for (let i = 0; i < position.count; i++) a.set([0, only.getY(i) === CARRIES[only.getX(i)] ? 0 : 9, 0, 0], i * 4); geo.setAttribute('aOnly', new THREE.BufferAttribute(a, 4)); }
    if (slot === 'hull') { const a = new Float32Array(position.count * 3), c = new THREE.Color(); for (let i = 0; i < position.count; i++) c.fromBufferAttribute(color, i).multiply(ORANGE).toArray(a, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
  }
  const g = single(made); g.rotation.order = 'YXZ'; g.name = 'hire-rib'; return g;
}

class Fleet {
  constructor(world, moorings, { ring, buoys, rib, jet }) {
    Object.assign(this, world); const { scene, streets, foot } = world, models = { rib, jet };
    this.near = []; this.look = 0; this.ships = (scene.userData.berths ?? []).filter(b => b.berth !== 'wtc-sud').map(b => ({ ...b, yaw: b.bearing * Math.PI / 180 }));
    this.cruise = (scene.userData.berths ?? []).find(b => b.berth === 'wtc-sud'); this.voyage = this.cruise && passage(this.cruise);
    this.sea = new Sea({ river: world.river, ring, buoys, surface: (x, z) => streets.surface(x, z), afloat: () => this.near });
    this.group = new THREE.Group(); this.group.name = 'hire-boats'; scene.add(this.group);
    this.boats = moorings.flatMap(m => ['rib', 'jet'].map(kind => {
      const at = m[kind], hull = new Hull(kind, this.sea, at.size), mesh = models[kind].clone(true); hull.place(at.x, at.z, at.yaw); this.group.add(mesh);
      return { kind, at, hull, mesh, bars: kind === 'jet' && mesh.children.find(c => !c.isMesh) };
    }));
    for (const m of moorings) this.dress(m);
    this.wake = new Wake(scene); this.engine = new Engine(foot.sound); this.chase = new Chase(); this.shot = { from: [0, 0, 0], at: [0, 0, 0], fov: 57 };
    this.car = { matrix: new THREE.Matrix4(), flat: true, outside: true, keys: 'boat', leave: ['Go ashore first', 'Press E beside a quay, or R to go back to the mooring.'], doors: [], floor: { height: () => 0 }, recover: () => this.home() };
    this.on = null; this.told = -99; this.draw();
  }
  /** What marks a mooring: a board, bollards with ropes to both boats, and where the quay is high a ladder and tyres on its side. */
  dress({ sign: [x, z, turn], deck, rib, jet }) {
    const g = new THREE.Group(); g.position.y = deck; board(g, BOARD, HIRE, x, z, turn, 2.1);
    g.children[0].add(sign(BOARD, HIRE, 2.1, 0, 1.36, -.065, Math.PI)); this.group.add(g); // it can be read from the water and from the land
    for (const b of [rib, jet]) {
      // laid out along the quay: u along the boat, w from its middle towards the land, y above the water
      const s = Math.sin(b.yaw), c = -Math.cos(b.yaw), [fx, fz] = b.foot, side = Math.sign((fx - b.x) * -c + (fz - b.z) * s), nx = -c * side, nz = s * side, away = (fx - b.x) * nx + (fz - b.z) * nz;
      const at = (u, w, y) => [s * u + nx * w, y, c * u + nz * w], big = b.size.beam > 2, edge = b.size.beam / 2 + (big ? .36 : .5), top = deck - WATER, parts = [], half = b.size.length / 2;
      for (const u of [-half * .72, half * .72]) {
        const post = at(u, away - .12, 0); parts.push(cyl(.075, .1, .34, 0x2a2d30, 10, post[0], top + .17, post[2]), cyl(.115, .115, .05, 0x2a2d30, 10, post[0], top + .36, post[2]));
        const from = at(u, away - .12, top + .24), to = at(u * .8, b.size.beam * .42, big ? .75 : .32), low = from.map((v, i) => (v + to[i]) / 2); low[1] -= .12; parts.push(rod(from, low, .013, 0xe8e2cf), rod(low, to, .013, 0xe8e2cf));
        if (top > 1.2) { const t = at(u * .62, edge - .1, top * .42); parts.push(torus(.27, .095, 0x17191b, 0, 0, 0, 0, Math.atan2(nx, nz)).translate(...t), rod([t[0], t[1] + .27, t[2]], at(u * .62, edge + .1, top), .012, 0xe8e2cf)); }
      }
      if (top > 1.2) { for (const w of [-.2, .2]) parts.push(rod(at(w, edge - .06, -.5), at(w, edge - .06, top + .75), .022, 0xb9bec1)); for (let y = -.3; y < top; y += .3) parts.push(rod(at(-.2, edge - .06, y), at(.2, edge - .06, y), .016, 0xb9bec1)); }
      this.group.add(model(parts, b.x, WATER, b.z));
    }
  }
  /** What floats round about, looked at a few times a second. */
  survey(x, z) {
    const close = b => Math.hypot(b.x - x, b.z - z) < 90 + b.length / 2, port = [], sail = [], cx = cellOf(x), cz = cellOf(z);
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const b of this.port.cells.get(`${cx + i}_${cz + j}`) ?? []) if (close(b)) port.push(b);
    for (const [k, size] of Object.entries(LIFE)) for (const { x, z, yaw } of this.life?.[k] ?? []) { const b = { x, z, yaw, ...size }; if (close(b)) sail.push(b); }
    const ships = this.ships.filter(close), q = this.voyage?.(hour() * 3600); if (q && !q.away) { const b = { ...this.cruise, x: q.x, z: q.z, yaw: q.bearing * Math.PI / 180 }; if (close(b)) ships.push(b); }
    this.near = [port, ships, this.boats.map(b => b.hull).filter(close), sail];
  }

  /** Metres from a place to the hull of a boat. */
  gap({ hull: h }, { x, z }) { const dx = x - h.x, dz = z - h.z, s = Math.sin(h.yaw), c = Math.cos(h.yaw); return Math.hypot(Math.max(0, Math.abs(dx * s - dz * c) - h.length / 2), Math.max(0, Math.abs(dx * c + dz * s) - h.beam / 2)); }
  reach(p) { let best = null, most = ABOARD; for (const b of this.boats) { const d = this.gap(b, p); if (d < most) { most = d; best = b; } } return best; }

  enter(b) {
    const f = this.foot, h = b.hull; f.glide(); this.on = b; h.vx = h.vz = 0; this.carry(); f.board(this.car); f.sat = this.car; Object.assign(f.at, { x: 0, y: 0, z: 0, yaw: 0 }); f.carry();
    this.chase.reset(h); this.survey(h.x, h.z); this.shore = null; this.said = ''; f.shot = this.shot; f.view = 1; this.aim(0);
    f.start('boat', Infinity, { pose: () => pose(f.t, h) }); f.h = ''; this.engine.start(b.kind); this.wake.cut(); f.sound.one('splash', .12, { rate: .8 });
    f.ui.toast(b.kind === 'jet' ? 'Moto d’aigua' : 'Llanxa', 'W throttle · S brake, astern · A D steer', 'Slow down beside any quay and press E to step ashore', 5600);
  }
  /** She steps from the boat to a place on land. */
  ashore([x, z]) {
    const f = this.foot, h = this.on.hull; f.glide(); f.shot = null; f.alight(); f.land(null, x, z, 0, Math.atan2(x - h.x, h.z - z)); this.release();
  }
  /** Nobody is aboard any more, however that came about: also by the map, or as a pigeon. */
  release() { if (!this.on) return; const { hull } = this.on; hull.vx *= .2; hull.vz *= .2; this.on = null; this.engine.stop(); this.foot.ui.hint(''); if (this.foot.shot === this.shot) this.foot.shot = null; }
  /** Back to the mooring at once, with her aboard. */
  home() { const b = this.on; if (!b) return; this.foot.glide(); this.moor(b); this.chase.reset(b.hull); this.wake.cut(); this.survey(b.at.x, b.at.z); this.shore = null; }
  moor(b) { b.hull.place(b.at.x, b.at.z, b.at.yaw); }
  /** The nearest place where she can step from the boat to a quay, a pontoon or a mole: [x, z], or null. */
  quay({ hull: h }) {
    const S = this.streets, s = Math.sin(h.yaw), c = -Math.cos(h.yaw); let best = null, most = ASHORE;
    for (let i = 0; i < 10; i++) for (const side of [-1, 1]) {
      const u = (i / 9 - .5) * h.length * .84, x0 = h.x + s * u - c * side * h.beam / 2, z0 = h.z + c * u + s * side * h.beam / 2;
      for (let r = .35; r < most; r += .3) {
        const x = x0 - c * side * r, z = z0 + s * side * r, on = S.surface(x, z); if (on < 0 || on > 3) continue;
        const y = S.height(x, z); if (y - WATER > CLIMB || this.sea.wet(x, z) && y < WATER + .4) continue;
        const p = { x, z }; S.resolve(p, .34); S.bumpPosts(p, .34); if (Math.hypot(p.x - x, p.z - z) > .45 || S.surface(p.x, p.z) < 0 || S.height(p.x, p.z) - WATER > CLIMB) continue;
        most = r; best = [p.x, p.z]; break;
      }
    }
    return best;
  }

  key(k) {
    if (k !== 'use') return false;
    if (this.on) {
      const q = this.quay(this.on);
      if (Math.abs(this.on.hull.speed) > 3) this.say('Slow down', 'Then press E to step ashore.'); else if (q) this.ashore(q); else this.say('Too far from the quay', 'Come alongside slowly, then press E.');
      return true;
    }
    const b = this.free() && this.reach(this.foot.pos); if (!b) return false; this.enter(b); return true;
  }
  free() { const f = this.foot; return f.on && !f.away && !f.sat && !f.air && !f.shot && !f.act; }
  hint() { const b = this.free() && this.reach(this.foot.pos); return b ? `${kbd('E')} ${USE[b.kind]}` : ''; }
  landing(p) { const b = this.reach(p); return b ? USE[b.kind] : ''; }
  say(a, b) { this.foot.ui.toast(a, b, '', 2600); }

  /** With every step of the world, before she is carried along. */
  step(dt) {
    if (!this.on) return; const { foot: f } = this; if (f.car !== this.car) return this.release();
    const h = this.on.hull, I = f.I; if ((this.look -= dt) < 0) { this.look = .2; this.survey(h.x, h.z); this.shore = Math.abs(h.speed) < 3 ? this.quay(this.on) : null; }
    h.step(dt, { gas: I.brake ? -1 : I.go ? 1 : 0, helm: I.steer, rush: I.sprint }); this.carry(); this.aim(dt);
    if (h.blow > .7) { const k = Math.min(1, h.blow / 7); f.sound.thud(.12 + .3 * k); if (h.blow > 2) f.sound.one('splash', .1 + .22 * k, { rate: .75 }); this.wake.burst(h, h.blow); } h.blow = 0;
    if (h.over && f.t - this.told > 9) { this.told = f.t; this.say(...WHY[h.over]); } h.over = null;
  }
  carry() { const h = this.on.hull; this.car.matrix.makeRotationY(-h.yaw).setPosition(h.x, WATER + h.lift, h.z); }
  aim(dt) {
    const f = this.foot, h = this.on.hull, clear = (x, z) => !this.near.some(list => list.some(b => b !== h && b.length > 5 && this.sea.aboard(b, x, z)));
    this.chase.aim(dt, h, this.shot, { look: f.bike.look || 0, up: f.bike.camPitch || 0, water: WATER, eyes: !f.view, clear });
  }

  /** With every picture. */
  update(eye, dt) {
    const f = this.foot; if (this.on && f.car !== this.car) this.release(); const b = this.on;
    for (const q of this.boats) if (q !== b) {
      const h = q.hull; if (Math.hypot(h.vx, h.vz) > .02) h.step(dt); else if (dt > 0) { h.t += dt; h.lie(dt, h.speed); }
      if ((h.x !== q.at.x || h.z !== q.at.z) && Math.hypot(h.x - eye.x, h.z - eye.z) > IDLE) this.moor(q);
    }
    if (b) {
      this.engine.step(dt, b.hull); const say = `<b class="jetty">${Math.round(Math.abs(b.hull.speed) * 1.944)} kn</b>` + (this.shore ? ` · ${kbd('E')} Step ashore` : '');
      if (f.mode() === 'ride' && say !== this.said) f.ui.hint(this.said = say);
    }
    this.wake.step(dt, b?.hull, L.lQ.value.z < .5); this.draw();
  }
  draw() {
    const p = this.foot.pos;
    for (const { hull: h, mesh, bars } of this.boats) { mesh.visible = Math.hypot(h.x - p.x, h.z - p.z) < 700; mesh.position.set(h.x, WATER + h.lift, h.z); mesh.rotation.set(h.pitch, -h.yaw, h.roll); if (bars) bars.rotation.y = -h.helm * .32; }
  }
  /** Is anything of it still near enough to a place to be kept? */
  wanted({ x, z }, far) { return !!this.on || this.boats.some(({ hull: h, at }) => Math.hypot(h.x - x, h.z - z) < far || Math.hypot(at.x - x, at.z - z) < far); }
  dispose() {
    this.engine.stop(); this.wake.dispose(); this.scene.remove(this.group);
    this.group.traverse(m => { m.geometry?.dispose(); if (m.geometry?.type === 'PlaneGeometry') { m.material.map?.dispose(); m.material.dispose(); } }); // the boards; all other materials are shared
  }
}
