import * as THREE from 'three';
import { TESLAS } from './teslas.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/** Decodes the meshopt streams in a car pack. Positions are metres relative to each joint. */
async function open(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${r.url}: ${r.status}`);
  const b = await r.arrayBuffer(), head = new DataView(b), end = 20 + head.getUint32(12, true);
  if (head.getUint32(0, true) !== 0x46546c67 || head.getUint32(8, true) !== b.byteLength) throw new Error(`Not a complete GLB: ${r.url}`);
  const { extras: { v, parts, meshes, views, laid } } = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, end - 20)));
  if (v !== 1) throw new Error(`Unknown car format: ${r.url}`);
  await MeshoptDecoder.ready;
  function read(i, Type) {
    const [at, size, count, stride, mode, filter] = views[i], bytes = new Uint8Array(b, end + 8 + at, size);
    if (mode === 'RAW') return bytes.slice();
    const out = new Uint8Array(count * stride); MeshoptDecoder.decodeGltfBuffer(out, count, stride, bytes, mode, filter); return new Type(out.buffer);
  }
  if (laid) laid.data = read(laid.view);
  let start = performance.now();
  for (const q of meshes) {
    const g = q.geometry = new THREE.BufferGeometry(), p = read(q.P, Uint16Array), a = new Float32Array(3 * q.n);
    for (let i = 0; i < q.n; i++) for (let k = 0; k < 3; k++) a[i * 3 + k] = q.min[k] + p[i * 4 + k] * q.step;
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setIndex(new THREE.BufferAttribute(read(q.I, Uint32Array), 1));
    if (q.N != null) {
      const n = new THREE.InterleavedBuffer(read(q.N, q.fine ? Int16Array : Int8Array), 4);
      g.setAttribute('normal', new THREE.InterleavedBufferAttribute(n, 3, 0, true)); g.setAttribute('aSh', new THREE.BufferAttribute(read(q.S, Uint8Array), 4, true));
    }
    if (q.U != null) g.setAttribute('uv', new THREE.BufferAttribute(read(q.U, Uint16Array), 2, true));
    g.computeBoundingSphere(); if (performance.now() - start > 3) { await new Promise(resolve => requestAnimationFrame(resolve)); start = performance.now(); }
  }
  return { parts, meshes, laid };
}

/** Loads only the selected vehicle. The stationary preview does not use the distant shell. */
export function loadCar(id, preview = false) {
  const folder = id === '3' ? './data/m' : `./data/m/${Object.hasOwn(TESLAS, id) ? 'tesla' : 'sport'}/${id}`;
  return Promise.all((preview ? ['body', 'cabin'] : ['body', 'body_mid', 'cabin']).map(name => open(`${folder}/own_${name}.glb`)));
}

export function joints(root, parts) {
  const J = root.J = {};
  for (const n of Object.keys(parts)) { J[n] = new THREE.Group(); J[n].name = n; }
  for (const [n, [parent, x, y, z, ...q]] of Object.entries(parts)) {
    const joint = J[n], mount = n === 'helm' ? new THREE.Group().add(joint) : joint;
    mount.position.set(x, y, z); mount.quaternion.fromArray(q); (J[parent] || root).add(mount);
  }
  return J;
}
