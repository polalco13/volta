import * as THREE from 'three';
import { compile, uber } from '../../kit.js';
import { cellOf } from '../../pack.js';
import { PLANTS } from '../../green/place.js';
import { Still } from '../../still.js';
import { pack } from '../../world.js';
import { Batch, ORIGIN } from './batch.js';
import { buildBenches, buildCabins, buildDeck, buildGangway, buildLanding, buildParapets, buildShipside } from './build.js';
import { along, edges } from './edges.js';
import { doorways, Floor, gangways, highPosts, highWalls, outside, pontoons } from './floor.js';
import { Flat, flatMat, layGround } from './ground.js';
import { Mounds } from './mounds.js';
import { PARTS } from './parts.js';
import { FENCES, FLOODLIGHTS, GROUND, LIGHTS, MOUNDS, QUAY } from './plan.js';

/** Low lights that only brighten the boards round them: how far in metres, and how brightly beside a street lamp of 4 to 5. */
const LOW = { pedestal: { reach: 11, power: 1.5 }, cabinet: { reach: 8, power: 1 } };
const BOX = [600, 620, 2000, 3400],
  RAD = Math.PI / 180,
  inBox = c => c.x > BOX[0] - 256 && c.x < BOX[2] + 256 && c.z > BOX[1] - 256 && c.z < BOX[3] + 256;

/**
 * The physical ground of the recreational port: pontoons, gangways, breakwaters, coloured paving and everything that stands on the quays.
 * A part of the moving window (docs/WINDOW.md): cells.use('port', await new Quay({ ... }).load()). It changes streets.surface, streets.height and streets.wall, so make it before the first cell is built.
 */
export class Quay {
  constructor({ scene, streets, world, props }) {
    Object.assign(this, { scene, streets, world, props });
    this.floor = new Floor(streets);
    this.crowds = new Map();
    this.flat = flatMat(false);
    this.laid = flatMat(true);
    this.mounds = new Mounds(cellOf);
  }
  async load(base = './data/') {
    const [fingers] = await Promise.all([
      fetch(base + 'port/quay-fingers.json').then(r => (r.ok ? r.json() : [])),
      ...Object.entries(PARTS).map(async ([id, { crowd, build }]) => {
        const make = async far => pack(await compile({ meta: { id }, build }, far)),
          f = await new Still(this.scene, 'port_' + id, [], { ...crowd, make: far => (far && !crowd.maxFar ? null : make(far)) }).load();
        this.world.fleets.push(f);
        (this.props.stills ??= []).push(f);
        this.crowds.set(id, f);
      }),
    ]);
    this.things = this.setOut(fingers);
    this.seed();
    return this;
  }
  /** One speck of every material stays in the scene, hidden, so that its shader is made while loading. */
  seed() {
    const speck = new Flat();
    speck.face([[0, 0, 0, 0, 0], [0.01, 0, 0, 0, 0], [0, 0, 0.01, 0, 0]], 0xffffff, [0, 0]);
    const first = [...this.mounds.cells.values()].find(c => c.cube.length).cube.slice(0, 1);
    for (const m of [new THREE.Mesh(speck.geometry(), this.flat), new THREE.Mesh(speck.geometry(), this.laid), this.mounds.mesh('cube', first)]) {
      m.visible = false;
      m.name = 'seed';
      m.receiveShadow = true;
      this.scene.add(m);
    }
  }
  /** Everything that does not hang on a cell's own lines, by cell and kind. */
  setOut(fingers) {
    const cells = new Map(),
      put = (kind, x, z, y, bearing, scale) => {
        const key = cellOf(x) + '_' + cellOf(z);
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push([kind, { x, z, y, yaw: bearing, scale }]);
      };
    for (const q of pontoons) this.dress(q, put);
    for (const [x, z, bearing, length] of fingers) put('finger', x, z, -1.17, bearing * RAD, [1, 1, length]);
    for (const [x, z, bearing] of FLOODLIGHTS) put('floodlight', x, z, QUAY, bearing * RAD);
    for (const l of LIGHTS) put('beacon_' + l.colour, l.at[0], l.at[1], l.y, 0, l.height / 5);
    for (const f of FENCES)
      for (const [x, z, bearing] of along(f.line, 2)) {
        if (f.gaps.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + 0.6)) continue;
        put('fence', x, z, QUAY, bearing + Math.PI / 2);
        if (f.hedge) put('hedge', x + Math.cos(bearing) * f.hedge * 0.7, z + Math.sin(bearing) * f.hedge * 0.7, QUAY + 0.01, bearing + Math.PI / 2);
      }
    return cells;
  }
  /** Cleats, pedestals, piles and fenders of one pontoon. */
  dress(q, put) {
    const heading = Math.atan2(q.ux, -q.uz),
      y = q.y0,
      free = (u, v) => {
        const [x, z] = q.at(u, v);
        return ![...gangways, ...pontoons].some(o => o !== q && Math.abs((x - o.a[0]) * o.ux + (z - o.a[1]) * o.uz - o.length / 2) < o.length / 2 + 0.5 && Math.abs(-(x - o.a[0]) * o.uz + (z - o.a[1]) * o.ux) < o.w + 0.5);
      },
      row = (kind, step, inset, scale, first = step / 2, sides = [-1, 1]) => {
        for (const s of sides)
          for (let u = first; u < q.length - 0.4; u += step) {
            const v = s * (q.w - inset);
            if (free(u, v)) put(kind, ...q.at(u, v), y, kind === 'cleat' ? heading + Math.PI / 2 : heading + (s > 0 ? Math.PI / 2 : -Math.PI / 2), scale);
          }
      };
    if (q.kind === 'float') {
      row('cleat', 2.1, 0.12);
      row('pedestal', 14, 0.3, 0.92, 5, [1]);
      row('pedestal', 14, 0.3, 0.92, 12, [-1]);
    } else if (q.kind === 'concrete') {
      row('horn', 4.6, 0.42, 0.85);
      row('cabinet', 12, 0.75, 0.9, 6);
    } else {
      row('bollard', 9, 0.5, 0.8, 4);
      row('tyre', 3.2, 0, 1, 1.6);
    }
    if (q.kind === 'pier') return;
    if (q.length > 12) put('lifering', ...q.at(q.length - 1.6, q.w - 0.35), y, heading - Math.PI / 2);
    for (const u of q.length > 30 ? [-0.3, q.length + 0.3] : [q.length + 0.3]) if (free(u, 0)) put('pile', ...q.at(u, 0), -1.7, 0);
  }
  *add(c) {
    if (!inBox(c)) return;
    const lists = new Map(),
      keep = (kind, item) => {
        if (!lists.has(kind)) lists.set(kind, []);
        const copy = { ...item, id: lists.get(kind).length };
        lists.get(kind).push(copy);
        const solid = PARTS[kind].solid;
        if (!solid) return;
        const prop = ['column', 'floodlight', 'bollard', 'horn', 'lifering', 'cabinet', 'pedestal'].includes(kind) ? { item: copy, fleet: this.crowds.get(kind) } : null;
        if (kind === 'column' || kind === 'floodlight' || LOW[kind]) prop.onBreak = () => this.props.extinguish(c, copy);
        this.streets.post(copy.x, copy.z, solid * (typeof copy.scale === 'number' ? copy.scale : 1), prop);
      },
      mine = (x, z) => cellOf(x) === c.cx && cellOf(z) === c.cz,
      show = (g, material, name, casts = true) => {
        const m = new THREE.Mesh(g, material);
        if (name === 'port') m.position.set(...ORIGIN);
        m.castShadow = casts;
        m.receiveShadow = true;
        m.name = name;
        c.put(m);
      };
    const hedges = [];
    for (const [kind, item] of this.things.get(c.key) || []) kind === 'hedge' ? hedges.push(item) : keep(kind, item);
    this.plant(c, hedges);
    yield;
    for (const [kind, item] of edges(c)) keep(kind, item);
    yield;
    const solid = new Batch(),
      flat = new Flat(),
      wall = this.floor.wall,
      sides = (q, others) => {
        const p = q.corners;
        for (let i = 0; i < 4; i++) for (const s of outside(...p[i], ...p[(i + 1) % 4], others.filter(o => o !== q))) wall(...s);
      };
    for (const q of pontoons) {
      if (!mine((q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2)) continue;
      buildDeck(q, solid, flat);
      if (q.id !== 'lift') sides(q, [...pontoons, ...doorways]);
      yield;
    }
    for (const q of gangways) {
      if (!mine(...q.a)) continue;
      buildGangway(q, solid, flat);
      for (const v of [-q.w, q.w]) wall(...q.at(0, v), ...q.at(q.length, v));
    }
    yield;
    buildLanding(mine, solid, flat);
    for (const w of highWalls) if (mine((w[0] + w[2]) / 2, (w[1] + w[3]) / 2)) wall(...w);
    for (const [x, z] of highPosts) if (mine(x, z)) this.streets.post(x, z, 0.2);
    yield;
    buildCabins(mine, solid, wall);
    buildParapets(mine, solid, wall);
    buildBenches(mine, solid, wall);
    buildShipside(mine, solid, wall);
    for (const f of FENCES)
      for (let i = 1; i < f.line.length; i++) {
        const [a, b] = [f.line[i - 1], f.line[i]];
        for (const [x, z, bearing] of along([a, b], 2)) if (mine(x, z) && !f.gaps.some(([u, w, r]) => Math.hypot(u - x, w - z) < r + 0.6)) wall(x - Math.sin(bearing), z + Math.cos(bearing), x + Math.sin(bearing), z - Math.cos(bearing));
      }
    for (const m of MOUNDS) for (let i = 1; i < m.crest.length; i++) if (mine(...m.crest[i])) wall(...m.crest[i - 1], ...m.crest[i]);
    yield;
    if (!solid.empty) show(solid.geometry(), uber(), 'port');
    if (!flat.empty) show(flat.geometry(), this.flat, 'port deck');
    yield;
    const paving = new Flat();
    yield* layGround(c, GROUND, QUAY + 0.012, paving);
    if (!paving.empty) show(paving.geometry(), this.laid, 'port ground', false);
    yield;
    yield* this.mounds.add(c);
    c.port = lists;
    for (const [kind, L] of lists) this.crowds.get(kind).join(L);
    this.shine(c, lists);
  }
  /** Lamps light the ground at night. The columns join the street lamps of the cell, which also gives them a halo at head height; props.js takes them away with the others. */
  shine(c, lists) {
    const grid = this.props.lampGrid,
      columns = lists.get('column') || [];
    const low = Object.entries(LOW).flatMap(([kind, lamp]) => (lists.get(kind) || []).map(o => Object.assign(o, { lamp })));
    c.portLamps = [...(lists.get('floodlight') || []), ...low];
    c.K.lamp.push(...columns);
    for (const o of [...columns, ...c.portLamps]) grid.add(o, o.x, o.z, o.x, o.z);
  }
  /** Hedges go to the greenery that this cell has already; it takes them away with its own plants. */
  plant(c, hedges) {
    const green = this.props.green,
      kind = green?.more?.[PLANTS.indexOf('hedge/1')];
    if (!kind || !c.green) return;
    for (const h of hedges) {
      const o = { ...h, sx: 1, sy: 0.94, tint: 0.5, phase: 0, kind };
      green.forest.grid.add(o, o.x, o.z, o.x, o.z);
      c.green.push(o);
    }
  }
  *remove(c) {
    for (const [kind, L] of c.port || []) {
      this.crowds.get(kind).leave(L);
      yield;
    }
    for (const o of c.portLamps || []) this.props.lampGrid.take(o, o.x, o.z, o.x, o.z);
    c.port = c.portLamps = null;
  }
}
