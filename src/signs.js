// The traffic signs of the town. Which stands where comes from public/data/signs.json (tools/signs.mjs says how it is made and how to read it), what they look like from src/models/senyal.js.
// They come and go with the cells of the window (docs/WINDOW.md): main.js registers this crowd as a part of them.
import * as THREE from 'three';
import { hash } from './data.js';
import { Grid } from './streets.js';
import { KERB } from './ground.js';
import { model } from './world.js';
import { FONT } from './kit.js';
import { Still, melt, matrix } from './still.js';
import { faceMaterial, faceOf } from './models/senyal.js';
const FAR = 170, MAX = 900, CLEAR = 2.2, GAP = .012, BEFORE = .047, LAMP = .105; // metres: free height under the lowest sign, between two signs, and from the middle of the post to the face

export class Signs extends Still {
  constructor(scene, streets) { super(scene, 'senyal', [], { near: 20, far: FAR, maxNear: 60, maxFar: 420, farShadow: true, make: d => model('senyal', d).then(c => c && c !== 'later' ? melt(c, p => p.mat.name !== 'senyal-face') : null) }); this.s = streets; this.grid = new Grid(48); this.cells = null; }
  async load() {
    const J = await fetch('./data/signs.json').then(r => r.ok ? r.json() : null).catch(() => null); if (!J || !await super.load()) return null; this.cell = J.cell; this.cells = new Map(Object.entries(J.cells)); this.face = J.kinds.map(faceOf);
    const g = new THREE.PlaneGeometry(.64, .64).translate(0, -.32, 0).rotateY(Math.PI); this.pick = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1); g.setAttribute('aFace', this.pick); const m = this.faces = new THREE.InstancedMesh(g, faceMaterial({ THREE, FONT, hash }, true), MAX); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; this.scene.add(m); return this;
  }
  /** Signs with one place and one direction share a post, from the top down. */
  *add(c) {
    const k = c.key, a = this.cells.get(k); if (!a) return; const [cx, cz] = k.split('_').map(Number), C = this.cell, at = new Map(); let o = null; for (let i = 0; i < a.length; i += 4) { const f = this.face[a[i + 3]], x = cx * C + a[i] / 10, z = cz * C + a[i + 1] / 10, id = a[i] + ',' + a[i + 1]; if (!f) continue; if (!at.has(id)) { at.set(id, o = { x, y: KERB, z, yaw: a[i + 2] % 360 * Math.PI / 180, lamp: a[i + 2] >= 360, looks: new Map(), id: k + '.' + at.size, state: {} }); } o = at.get(id); if (!o.looks.has(a[i + 2])) o.looks.set(a[i + 2], []); o.looks.get(a[i + 2]).push(f); }
    for (const o of at.values()) { let top = 0; o.faces = []; for (const [w, L] of o.looks) { const h = L.reduce((t, f) => t + f.h + GAP, 0), yaw = w % 360 * Math.PI / 180, d = w >= 360 ? LAMP : BEFORE; let y = KERB + CLEAR + h; top = Math.max(top, h); for (const f of L) { o.faces.push([f.i, matrix({ x: o.x + Math.sin(yaw) * d, y, z: o.z - Math.cos(yaw) * d, yaw })]); y -= f.h + GAP; } } o.looks = null; o.scale = [1, o.lamp ? .001 : (CLEAR + top + .03) / 2.95, 1];
      const prop = { item: o, fleet: this };
      if (!o.lamp) this.s.post(o.x, o.z, .07, prop);
      else {
        const lamp = c.K.lamp.find(p => Math.abs(p.x - o.x) <= .051 && Math.abs(p.z - o.z) <= .051);
        if (lamp) lamp.sign = prop;
      }
    }
    c.signs = [...at.values()]; this.join(c.signs); yield;
  }
  *remove(c) { if (c.signs) this.leave(c.signs); c.signs = null; }
  place(x, z, high) {
    super.place(x, z, high); const m = this.faces; let n = 0; for (const c of [this.a, this.b]) for (const o of c.items) for (const [f, M] of o.faces) { if (n === MAX) break; m.instanceMatrix.array.set(M, n * 16); this.pick.array[n++] = f; } m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = this.pick.needsUpdate = true;
  }
}
