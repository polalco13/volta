// The land to the horizon in two shapes that hold all its pieces. Each piece comes in a full cut and in coarser ones (hill-mesh.js), and is drawn in the coarsest that nobody can tell from the full one at its distance.
import * as THREE from 'three';
import { SPAN, PATCH, COVER } from './outline.js';
import { CELL } from './pack.js';

const EDGE = CELL / PATCH, WIDE = SPAN * PATCH, ALOFT = [.6, 1, 4]; // metres: from the air, looking down, one would see trees and low houses sink into a coarser land
/** The numbers are on the graphics card: the game's own copy goes, but not its type, which three.js still asks for. */
const empty = function () { this.array = new this.array.constructor(0); };

function direct3D11(renderer) {
  const gl = renderer?.getContext(), info = gl?.getExtension('WEBGL_debug_renderer_info');
  return !!info && /Direct3D11|D3D11/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
}

const front = (a, b) => a.z - b.z;

function packIndices(mesh, cuts, list, { index, order }) {
  let at = 0, oldAt = 0, start = -1;
  for (let j = 0; j < list.length; j++) {
    const cut = cuts[mesh.getGeometryIdAt(list[j].index)], previous = order[j];
    if (previous !== cut || at !== oldAt) {
      if (start < 0) start = at;
      const { base, indices } = cut;
      for (let k = 0; k < indices.length; k++) index.array[at + k] = base + indices[k];
      order[j] = cut;
    } else if (start >= 0) {
      index.addUpdateRange(start, at - start); start = -1;
    }
    oldAt += previous?.indices.length || 0; at += cut.indices.length;
  }
  order.length = list.length;
  if (start >= 0) index.addUpdateRange(start, at - start);
  if (index.updateRanges.length) index.needsUpdate = true;
}

function oneDraw(mesh, cuts, wide) {
  const views = new WeakMap();
  mesh.geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(0), 1));
  mesh.sortObjects = true;
  mesh.setCustomSort((list, camera) => {
    if (!list.length) return;
    if (!wide) list.sort(front);
    let count = 0; for (const item of list) count += item.count;
    let view = views.get(camera);
    if (!view || view.index.count < count) {
      const index = new THREE.BufferAttribute(new Uint32Array(THREE.MathUtils.ceilPowerOfTwo(count)), 1);
      index.onUpload(index.clearUpdateRanges);
      view = { index, order: [] };
      views.set(camera, view);
    }
    packIndices(mesh, cuts, list, view);
    mesh.geometry.setIndex(view.index);
    list.length = 1; list[0].start = 0; list[0].count = count;
  });
}

export class Hills {
  /** tiles: from horizon-worker.js. The pieces close by take shadow, the wide ones do not. */
  constructor(tiles, material, parent, renderer) {
    const pack = direct3D11(renderer);
    this.tiles = tiles; this.meshes = [0, 1].map(wide => {
      const L = tiles.filter(t => (t.level > 0) == wide), sum = k => L.reduce((n, t) => n + t.cuts.reduce((m, c) => m + c[k].length, 0), 0), m = new THREE.BatchedMesh(L.length, sum('p') / 3, sum('i'), material); m.name = wide ? 'hz-land far' : 'hz-land'; m.renderOrder = 1; m.receiveShadow = !wide; m.matrixAutoUpdate = false; m.frustumCulled = false; m.sortObjects = !wide;
      const cuts = [];
      for (const t of L) {
        const ball = new THREE.Sphere(new THREE.Vector3(t.x, t.top / 2, t.z), Math.hypot(t.r, t.top) + 70); t.mesh = m;
        t.ids = t.cuts.map(c => {
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(c.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(c.n, 4, true)); g.setIndex(new THREE.BufferAttribute(c.i, 1)); g.boundingSphere = ball; g.boundingBox = new THREE.Box3().setFromCenterAndSize(ball.center, new THREE.Vector3(1, 1, 1).multiplyScalar(ball.radius * 2));
          const id = m.addGeometry(g);
          if (pack) cuts[id] = { base: m.getGeometryRangeAt(id).vertexStart, indices: c.i };
          return id;
        });
        t.sizes = t.cuts.map(c => c.i.length / 3); t.cuts = null; t.id = m.addInstance(t.ids[0]); t.cut = 0;
      }
      m.userData.keep = true; for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) a.onUpload(empty);
      if (pack) oneDraw(m, cuts, wide);
      parent.add(m); return m; });
  }
  /** Is every bit of this piece under ground of the game's own? */
  covered(t) { if (t.level) return false; const a = v => Math.floor((v - t.half) / EDGE) + WIDE / 2, b = v => Math.ceil((v + t.half) / EDGE) + WIDE / 2; for (let j = a(t.z); j < b(t.z); j++) for (let i = a(t.x); i < b(t.x); i++) if (!COVER[j * WIDE + i]) return false; return true; }
  /** Which pieces are drawn, and how finely. px: dots a metre covers at a distance of one metre. low: the eye is on the street. */
  choose(x, y, z, px, low) {
    for (const t of this.tiles) {
      const d = Math.max(0, Math.hypot(t.x - x, t.z - z) - t.r), D = Math.hypot(d, Math.max(0, y - t.top)); let k = t.most.length - 1; while (k && (t.most[k] * px > D * (t.level ? 1 : .5) || !low && t.most[k] > ALOFT[t.level])) k--;
      if (k !== t.cut) t.mesh.setGeometryIdAt(t.id, t.ids[t.cut = k]); t.mesh.setVisibleAt(t.id, !low || (t.top > 14 || d < 2400) && !this.covered(t));
    }
  }
}
