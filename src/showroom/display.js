import * as THREE from 'three';
import { H, rise, whole } from '../land.js';
import { assemble } from '../drive/car.js';
import { loadCar } from '../drive/car-mesh.js';
import { MODELS } from '../drive/models.js';
import { finishes, shared } from '../drive/paint.js';
import { SITE, point } from './site.js';
import { STANDS, TABLE } from './stands.js';

const FLOOR = .127, TURN = .14, SEEN = 95;

/** One car on its stand: the model one drives away in, with the hall mirrored in it instead of the street. */
class Shown {
  constructor(stand, files, light, eye) {
    this.stand = stand; this.car = MODELS[stand.id]; const { spec } = this.car, S = this.S = shared(spec), at = point(stand.u, stand.w); S.dirt.value = .04;
    const mats = this.mats = finishes(S), room = { cNow: { value: light.cube }, cAt: { value: Array.from({ length: 6 }, () => eye) }, cOn: { value: 1 } }; this.list = [mats.solid, mats.wheel, mats.swept, mats.paint, ...Object.values(mats.panes)];
    for (const m of this.list) { Object.assign(m.userData.own, room); m.envMap = light.soft; }
    const { m, floor, lod } = assemble(...files, mats, S.dents); mats.plate.envMap = light.soft; this.lod = lod; this.model = m; floor(0); this.paint(stand.colour); this.strip(m);
    const root = this.root = whole(new THREE.Group()); root.name = 'salo-' + stand.id; root.rotation.order = 'YXZ'; root.add(m); this.x = at.x; this.z = at.z; this.yaw = Math.PI - SITE.yaw + stand.turn; this.turn(0);
  }
  /** Leaves out what only a moving car needs, and the shadow of the sun, which the roof keeps out. */
  strip(o) { for (const q of [...o.children]) { this.strip(q); if (q.isMesh) { q.castShadow = false; if (q.name === 'shade' || q.name === 'swept') q.removeFromParent(); } } }
  dispose() {
    for (const m of [...this.list, this.mats.stain, this.mats.plate]) m.dispose();
    this.mats.solid.userData.own.cFinish.value.dispose();
    this.model.traverse(o => {
      if (!o.isMesh) return;
      o.cellDropped = true;
      if (o.renderOrder === -2) { o.material.map.dispose(); o.material.dispose(); o.geometry.dispose(); }
    });
  }
  paint(i) { this.colour = i; this.mats.wear(i); }
  turn(by) {
    const { root, x, z, S } = this, yaw = this.yaw += by, fx = Math.sin(yaw), fz = -Math.cos(yaw), flat = this.stand.table;
    root.position.set(x, flat ? .12 + TABLE.high : FLOOR, z); root.rotation.set(flat ? 0 : Math.atan(rise(x, z, fx, fz, 1.4)), -yaw, flat ? 0 : Math.atan(rise(x, z, -fz, fx, .85)));
    S.at.value.set(x, root.position.y + H(x, z), z); S.ahead.value.set(fx, fz);
  }
  /** Metres from x, z to the car, or to the edge of the turntable. */
  far(x, z) {
    const dx = x - this.x, dz = z - this.z; if (this.stand.table) return Math.hypot(dx, dz) - TABLE.r;
    const fx = Math.sin(this.yaw), fz = -Math.cos(this.yaw), { hl, hw } = this.car.spec; return Math.hypot(Math.max(0, Math.abs(dx * fx + dz * fz) - hl), Math.max(0, Math.abs(dz * fx - dx * fz) - hw));
  }
}

/** The cars of the hall. Their files are read when somebody is close enough to see them. */
export class Display {
  constructor(light, eye) { this.light = light; this.eye = eye; this.group = new THREE.Group(); this.cars = []; this.files = new Map(); }
  load(prepare) {
    return this.coming ??= (async () => {
      for (const stand of STANDS.slice(this.cars.length)) {
        const files = this.files.get(stand.id) ?? await loadCar(stand.id); if (this.gone) return;
        this.files.set(stand.id, files);
        const shown = this.preparing = new Shown(stand, files, this.light, this.eye);
        await prepare(shown.root); if (this.gone) return;
        this.preparing = null; this.cars.push(shown);
      }
    })().catch(e => {
      if (this.gone) return;
      this.preparing?.dispose(); this.preparing = null;
      console.warn('Saló Motors: a car did not load', e); setTimeout(() => { this.coming = null; }, 15000);
    });
  }
  step(dt, camera, night) {
    for (const c of this.cars) {
      const d = Math.hypot(camera.x - c.x, camera.z - c.z); c.root.visible = d < SEEN;
      if (!c.root.visible) { c.root.removeFromParent(); continue; }
      if (!c.root.parent) this.group.add(c.root);
      c.lod(d); c.S.lit.value[0] = 1; c.S.lit.value[2] = .5 * night; if (c.stand.table) c.turn(dt * TURN); for (const m of c.list) m.envMapIntensity = 1.3 - .5 * night;
    }
  }
  near(x, z, reach) { let best = null, least = reach; for (const c of this.cars) { const d = c.far(x, z); if (d < least) { least = d; best = c; } } return best; }
  dispose() {
    this.gone = true; this.group.removeFromParent();
    this.preparing?.dispose();
    for (const c of this.cars) c.dispose();
    for (const files of this.files.values()) for (const f of files) for (const { geometry } of f.meshes) geometry.dispose();
  }
}
