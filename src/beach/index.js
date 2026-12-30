import * as THREE from 'three';
import { hash } from '../data.js';
import { Grid } from '../grid.js';
import { H } from '../land.js';
import { cellOf } from '../pack.js';
import { off, sandHeight, WATER, FALL } from '../road/sand.js';
import { Furniture } from './furniture.js';
import { BeachPeople, person, vendor, hawk, move } from './people.js';
import { Vendors } from './vendors.js';
import { Prints } from './prints.js';
import { SIGHT } from './sight.js';
import { stir } from './surf.js';

const rad = Math.PI / 180;
const colours = [0x077daf, 0xee7255, 0xebe0c7, 0x28a995, 0xf2bc2e, 0xa82d3e, 0x183f69, 0x8bbfdd];
const poses = ['back', 'back', 'front', 'elbows', 'sit', 'sit', 'hug', 'cross'];
const solid = { torre: 1.65, dutxa: 0.15, papereres: 0.54, retol: 0.46, parasol: 0.07, gandula: 0.32 };
const nearest = (a, b) => a.d - b.d;
const keyOf = (x, z) => `${cellOf(x)}_${cellOf(z)}`;
const shift = ({ x, z, yaw }, a, b) => ({ x: x + a * Math.cos(yaw) - b * Math.sin(yaw), z: z + b * Math.cos(yaw) + a * Math.sin(yaw), yaw });

function routes(beaches) {
  const cells = new Map();
  for (const [index, { line, beats }] of beaches.entries()) {
    for (const [i, beat] of beats.entries()) {
      const middle = Math.floor(beat.length / 6) * 3,
        key = keyOf(beat[middle], beat[middle + 1]);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(vendor(beat, 700 * (index + 1) + i, ['beer', 'food', 'masseuse'][i % 3]));
    }
    for (let i = 3; i < line.length / 5 - 3; i++) {
      const [x, z, nx, nz, width] = line.slice(i * 5, i * 5 + 5),
        seed = 1200 * (index + 1) + i;
      if (width < 10) continue;
      const key = keyOf(x, z);
      if (!cells.has(key)) cells.set(key, []);
      const path = cells.get(key),
        place = { x, z, origin: { x, z, nx, nz } };
      if (hash(seed, 1) < 0.7) {
        const water = ['walk', 'wade', 'dip', 'dip'][Math.floor(hash(seed, 9) * 4)];
        path.push(person({ ...place, water, chance: 0.04 + hash(seed, 21) * 0.86 }, seed + 110));
      }
      if (i > 6 && i < line.length / 5 - 6 && hash(seed, 2) < 0.48) {
        const pose = ['crawl', 'breast', 'breast', 'tread'][Math.floor(hash(seed, 8) * 4)];
        path.push(person({ ...place, water: 'swim', depth: 14 + hash(seed, 12) * 21, chance: 0.11 + hash(seed, 24) * 0.84 }, seed + 242, pose));
      }
    }
  }
  return cells;
}

export class Beaches {
  constructor(scene, streets, foot) {
    this.scene = scene;
    this.streets = streets;
    this.vendors = new Vendors(foot);
    this.live = new Map();
    this.shore = new Grid(20);
    this.frustum = new THREE.Frustum();
    this.matrix = new THREE.Matrix4();
    this.ball = new THREE.Sphere();
  }
  async load() {
    const response = await fetch('./data/beach.json');
    if (!response.ok) throw new Error('Beach layout missing: run node tools/beach/layout.mjs');
    this.layout = await response.json();
    this.paths = routes(this.layout.beaches);
    this.streets.beaches = this;
    return this;
  }
  distance(x, z) {
    let distance = FALL;
    for (const segment of this.shore.near(x, z, FALL)) distance = Math.min(distance, off(x, z, segment));
    return distance;
  }
  height(x, z) {
    return sandHeight(this.distance(x, z));
  }
  underfoot(x, z) {
    return this.live.has(keyOf(x, z)) ? this.height(x, z) : null;
  }
  ground(place, slope = true) {
    const { x, z } = place,
      y = this.height(x, z);
    if (!slope || y >= 0.02) return { ...place, y };
    return { ...place, y, dx: this.height(x + 0.5, z) - this.height(x - 0.5, z), dz: this.height(x, z + 0.5) - this.height(x, z - 0.5) };
  }
  camp(group, base, size, seed) {
    const chance = hash(seed, 13) * 0.95,
      place = (a, b) => this.ground(shift(base, a, b));
    const add = (name, a, b, i) => group.push({ ...place(a, b), name, chance, tint: colours[Math.floor(hash(seed, i) * colours.length)] });
    if (hash(seed, 16) < 0.43) add('ombrella', -0.3, 1.19, 17);
    if (hash(seed, 18) < 0.75) add(hash(seed, 19) < 0.55 ? 'coses' : 'motxilla', size * 0.5, 1.05, 20);
    for (let i = 0; i < size; i++) {
      const id = seed * 5 + i,
        a = (i - (size - 1) / 2) * 1.1;
      const p = place(a, (hash(id, 1) - 0.5) * 0.52);
      p.yaw += 0.4 * (hash(id, 2) - 0.5);
      p.chance = chance;
      p.y += 0.014;
      const name = size === 1 && hash(id, 3) < 0.26 ? 'pareo' : hash(id, 4) < 0.5 ? 'tovallola' : 'tovallola_llisa';
      group.push({ ...p, name, tint: colours[Math.floor(hash(id, 5) * colours.length)] });
      if (hash(id, 6) < 0.16) continue;
      group.push(person({ ...p, y: p.y + 0.018 }, id, poses[Math.floor(hash(id, 7) * poses.length)]));
    }
  }
  *add(cell) {
    const layout = this.layout.cells[cell.key],
      path = this.paths.get(cell.key);
    if (!layout && !path) return;
    const items = [...(path ?? [])],
      segments = [],
      shore = cell.pack.get('shore');
    this.live.set(cell.key, { items, segments });
    for (let i = 0; i < shore.length; i += 4) {
      const segment = shore.slice(i, i + 4);
      segments.push(segment);
      this.shore.add(segment, ...segment);
    }
    if (!this.loading) {
      this.loading = Promise.all([new Furniture(this.scene).load(), new BeachPeople().load(this.scene)])
        .then(([furniture, people]) => {
          this.furniture = furniture;
          this.people = people;
        })
        .catch((e) => console.error('Beach assets:', e));
    }
    for (const [id, rows] of Object.entries(layout ?? {})) {
      const name = id.replace('platja_', ''),
        step = name === 'camps' || name === 'retol' ? 5 : name === 'gandula' ? 4 : 3;
      for (let i = 0; i < rows.length; i += step) {
        const x = rows[i],
          z = rows[i + 1],
          yaw = rows[i + 2] * rad,
          a = rows[i + 3],
          b = rows[i + 4];
        if (i % (step * 24) === 0) yield;
        const base = { x, z, yaw },
          seed = Math.round(x * 71 + z * 167);
        if (name === 'camps') {
          this.camp(items, base, a, seed + b);
          continue;
        }
        const p = this.ground(base, ['passera', 'gandula', 'algues', 'volei'].includes(name));
        if (name === 'boia') p.y = WATER;
        if (name === 'algues') p.y += 0.015;
        if (name === 'retol') {
          p.sign = this.layout.beaches[a].sign;
          p.number = b;
        }
        if (name === 'gandula') {
          p.tint = colours[a % colours.length];
          if (hash(seed, 9) < 0.6) items.push(person({ ...p, chance: 0.16 + 0.8 * hash(seed, 10) }, seed, 'lounge'));
        }
        if (name === 'torre') items.push(person({ ...this.ground(shift(base, 2.35, -0.65)), chance: 0.08 }, seed, null, 'guard'));
        if (solid[name]) this.streets.post(x, z, solid[name]);
        if (name === 'guingueta') {
          const box = [
            [2, -1.25],
            [7.4, -1.25],
            [7.4, 1.25],
            [2, 1.25],
          ].map(([u, v]) => shift(base, u, v));
          box.forEach((v, j) => {
            const w = box[(j + 1) % 4];
            this.streets.wall(v.x, v.z, w.x, w.z);
          });
        }
        items.push({ ...p, name });
      }
    }
  }
  *remove(cell) {
    const group = this.live.get(cell.key);
    if (!group) return;
    for (const segment of group.segments) this.shore.take(segment, ...segment);
    this.live.delete(cell.key);
  }
  /** The sea opens to a walker who comes down to the water: src/beach/swim, loaded only then. */
  async bathe() {
    this.bathing = true;
    try {
      const { Swim } = await import('./swim/index.js');
      this.swim = new Swim(this, window.LDN);
    } catch (error) {
      console.error('Swimming', error);
      setTimeout(() => { this.bathing = false; }, 9000);
    }
  }
  update(camera, sky, t) {
    const foot = this.vendors.foot;
    if (!this.bathing && this.live.size && foot.on && !foot.away && this.distance(foot.pos.x, foot.pos.z) < FALL) this.bathe();
    this.swim?.update(camera, t);
    if (!this.people || (!this.live.size && !this.visible)) return;
    const { x, z, y } = camera.position,
      dt = Math.min(0.1, Math.max(0, t - (this.time ?? t)));
    this.time = t;
    const density = sky.wet > 0.1 || sky.key === 'night' || sky.now.night > 0.35 ? 0 : sky.key === 'noon' ? 1 : sky.key === 'morning' ? 0.31 : 0.21;
    const people = [],
      things = [],
      vendors = [],
      f = this.frustum;
    camera.updateMatrixWorld();
    f.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    if (y < SIGHT.high)
      for (const { items } of this.live.values())
        for (const p of items) {
          if (p.chance >= density) continue;
          if (p.origin) move(p, t, dt);
          if (p.beat) {
            hawk(p, dt, this.vendors.customer(p));
            p.y = this.height(p.x, p.z);
            this.vendors.serve(p);
            vendors.push(p);
          }
          const d = (p.d = Math.hypot(p.x - x, p.z - z, y - p.y));
          if (d > (p.id ? SIGHT.people : SIGHT.things)) continue;
          if (d > 7) {
            this.ball.center.set(p.x, p.y + 1 + H(p.x, p.z), p.z);
            this.ball.radius = p.name === 'guingueta' || p.name === 'volei' ? 10 : p.name === 'torre' ? 7 : p.id ? 1.7 : 3;
            if (!f.intersectsSphere(this.ball)) continue;
          }
          (p.id ? people : things).push(p);
        }
    this.vendors.update(vendors, t);
    this.visible = things.length + people.length;
    this.furniture.draw(things.sort(nearest));
    this.people.draw(people.sort(nearest), t);
    stir(this.swim?.stirs(this.people.rows) ?? this.people.rows);
    this.prints ??= new Prints(this, this.vendors.foot);
    this.prints.draw(camera.position, people, t);
  }
}
