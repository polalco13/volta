import fs from 'node:fs'; import path from 'node:path'; import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import os from 'node:os'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import * as THREE from 'three'; import { MeshBVH } from 'three-mesh-bvh'; import { FINISH_NAMES, PANES } from '../../../src/drive/finishes.js';

import { fileURLToPath } from 'node:url';

const [body, mid, cabin, out = 'public/data/m'] = process.argv.slice(2);
const PARTS = /^(body|hub_[fr][lr]|spin_[fr][lr]|door_[fr][lr]|helm|charm|plate_front|plate_rear|cabin_far)$/, WHEELS = ['fl', 'fr', 'rl', 'rr'];
const LAID = { x: 3.4, z: 6.4, nx: 68, nz: 128 };

/** All triangles of a file: { part, name: of the material, P, N, U: corners in the coordinates of the part, I, M: from the part to the car }. */
async function read(file) {
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(file), list = [], home = new Map();
  const walk = (node, up, part, inv) => {
    const M = up.clone().multiply(new THREE.Matrix4().fromArray(node.getMatrix())), name = node.getName().replace(/\.\d+$/, '');
    if (PARTS.test(name)) { part = name; inv = M.clone().invert(); home.set(name, { at: M }); }
    const mesh = node.getMesh(); if (mesh) for (const p of mesh.listPrimitives()) {
      const T = inv.clone().multiply(M), material = p.getMaterial()?.getName().replace(/\.\d+$/, '');
      if (!FINISH_NAMES.includes(material) && material !== 'paint' && !PANES[material]) throw new Error(`${file}: unknown material ${material}`);
      const attribute = k => new THREE.Float32BufferAttribute(p.getAttribute(k).getArray(), 3);
      const P = attribute('POSITION').applyMatrix4(T), N = attribute('NORMAL').applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(T));
      const I = p.getIndices() ? Uint32Array.from(p.getIndices().getArray()) : Uint32Array.from({ length: P.count }, (_, i) => i);
      if (T.determinant() < 0) for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
      let U = p.getAttribute('TEXCOORD_0')?.getArray();
      if (!U && material.startsWith('mirror_glass_')) {
        const box = new THREE.Box3().setFromBufferAttribute(P), size = box.getSize(new THREE.Vector3());
        U = Float32Array.from({ length: P.count * 2 }, (_, i) => i % 2 ? (box.max.y - P.getY(i >> 1)) / size.y : (P.getX(i >> 1) - box.min.x) / size.x);
      }
      const colour = file === cabin && p.getAttribute('COLOR_0'), baked = colour && Float32Array.from({ length: P.count }, (_, i) => colour.getElement(i, [])[0]);
      list.push({ part, name: material, P: P.array, N: N.array, U, I, baked });
    }
    for (const c of node.listChildren()) walk(c, M, part, inv);
  };
  const I4 = new THREE.Matrix4(); for (const s of doc.getRoot().listScenes()) for (const n of s.listChildren()) walk(n, I4, 'body', I4.clone());
  for (const q of list) q.M = home.get(q.part)?.at || I4; return { list, home };
}

const clearOf = name => PANES[name]?.through ?? 0;
/** Triangles in the way of the light, in the coordinates of the car. */
class Blocks {
  constructor(list, clear) {
    if (clear) { this.clear = clear; this.build(list); return; }
    const n = list.reduce((sum, q) => sum + q.I.length, 0), P = new Float32Array(n * 3), v = new THREE.Vector3();
    this.clear = new Float32Array(n / 3); let k = 0;
    for (const q of list) {
      this.clear.fill(clearOf(q.name), k / 3, (k + q.I.length) / 3);
      for (const i of q.I) v.fromArray(q.P, i * 3).applyMatrix4(q.M).toArray(P, k++ * 3);
    }
    this.build(P);
  }
  build(P) { this.geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(P, 3)); this.geo.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: P.length / 3 }, (_, i) => i), 1)); this.bvh = new MeshBVH(this.geo, { indirect: true }); this.ray = new THREE.Ray(); }
  first(o, d, far = 1e3) { this.ray.origin.copy(o); this.ray.direction.copy(d); return this.bvh.raycastFirst(this.ray, THREE.DoubleSide, 0, far); }
  /** The share of the light from direction d that arrives at o. floor(x, z): how bright the road is there. */
  comes(o, d, floor) {
    const p = o.clone(); let through = 1; for (let i = 0; i < 5; i++) { const h = this.first(p, d); if (!h) break; through *= this.clear[h.faceIndex]; if (through < .01) return 0; p.copy(h.point).addScaledVector(d, 2e-4); }
    if (d.y < -.01) through *= floor(o.x - d.x * o.y / d.y, o.z - d.z * o.y / d.y); return through;
  }
}
/** The same directions for every corner, evenly spread: neighbours then differ smoothly and not by chance. */
const DIRS = Array.from({ length: 220 }, (_, i) => { const y = 1 - (i + .5) / 110, r = Math.sqrt(1 - y * y), a = i * 2.399963; return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); });
/** How much daylight reaches each bit of the road under and beside the car, 0..1, rows along z. */
function laid(blocks) {
  const { x, z, nx, nz } = LAID, A = new Float32Array(nx * nz), o = new THREE.Vector3(); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let s = 0, w = 0; o.set((i + .5) / nx * x - x / 2, .002, (j + .5) / nz * z - z / 2); for (const d of DIRS) if (d.y > 0) { s += d.y * (blocks.first(o, d) ? 0 : 1); w += d.y; } A[j * nx + i] = s / w; }
  return Object.assign(floorOf(A), { A });
}
const floorOf = A => { const { x, z, nx, nz } = LAID; return (X, Z) => { const i = Math.floor((X + x / 2) / x * nx), j = Math.floor((Z + z / 2) / z * nz); return i < 0 || j < 0 || i >= nx || j >= nz ? 1 : A[j * nx + i]; }; };
/** Pieces of the car are shared out among the cores; each knows the whole car. list: [{ P, N }] in the coordinates of the car -> one value a corner. */
async function daylight(list, blocks, floor) {
  const L = list.filter(q => !q.baked);
  const P = [], N = [], known = new Map(), at = L.map(q => { const R = new THREE.Matrix3().getNormalMatrix(q.M), A = new Uint32Array(q.P.length / 3), p = new THREE.Vector3(), n = new THREE.Vector3(); for (let i = 0; i < A.length; i++) { p.fromArray(q.P, i * 3).applyMatrix4(q.M); n.fromArray(q.N, i * 3).applyMatrix3(R).normalize(); const k = [p.x * 1e3, p.y * 1e3, p.z * 1e3, n.x * 8, n.y * 8, n.z * 8].map(Math.round).join(); let v = known.get(k); if (v === undefined) { known.set(k, v = known.size); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); } A[i] = v; } return A; });
  const out = new Float32Array(new SharedArrayBuffer(known.size * 4)), next = new Int32Array(new SharedArrayBuffer(4)), data = { P: new Float32Array(P), N: new Float32Array(N), tri: blocks.geo.attributes.position.array, clear: blocks.clear, floor: floor.A, out, next };
  const length = Math.min(6, Math.max(1, os.availableParallelism() - 2));
  await Promise.all(Array.from({ length }, () => new Promise((ok, no) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: data });
    worker.on('error', no).on('exit', code => code ? no(new Error(`Daylight worker exited with ${code}`)) : ok());
  })));
  return new Map(L.map((q, i) => [q, Float32Array.from(at[i], v => out[v])]));
}
function work({ P, N, tri, clear, floor, out, next }) {
  const blocks = new Blocks(tri, clear), way = floorOf(floor), p = new THREE.Vector3(), n = new THREE.Vector3(), LOT = 256;
  for (let i; (i = Atomics.add(next, 0, LOT)) < out.length;) for (let k = i; k < Math.min(out.length, i + LOT); k++) {
    n.fromArray(N, k * 3); p.fromArray(P, k * 3).addScaledVector(n, 6e-4);
    let s = 0, w = 0;
    for (const d of DIRS) { const c = d.dot(n); if (c > .02) { s += c * blocks.comes(p, d, way); w += c; } }
    out[k] = w ? s / w : 0;
  }
}

/** What a rim looks like while it turns: for each radius how much of the circle is metal, how deep it lies and what it is made of. */
function swept(list, part) {
  const L = list.filter(q => q.part === part && q.name !== 'tyre' && q.name !== 'disc'); if (!L.length) return null; const own = L.map(q => ({ ...q, M: new THREE.Matrix4() })), B = new Blocks(own), side = /l$/.test(part) ? -1 : 1, names = own.flatMap(q => Array(q.I.length / 3).fill(q.name)); let top = 0; for (const q of L) for (let i = 0; i < q.P.length; i += 3) top = Math.max(top, Math.hypot(q.P[i + 1], q.P[i + 2]));
  const RINGS = 40, TURN = 720, SEG = 72, o = new THREE.Vector3(), d = new THREE.Vector3(-side, 0, 0), ring = []; let front = -1e9; for (const q of L) for (let i = 0; i < q.P.length; i += 3) front = Math.max(front, q.P[i] * side);
  for (let j = 0; j <= RINGS; j++) { const r = (top - .002) * j / RINGS, by = {}; let n = 0, x = 0; for (let i = 0; i < TURN; i++) { const a = (i + .37) / TURN * Math.PI * 2; o.set(side * (front + .05), Math.cos(a) * r, Math.sin(a) * r); const h = B.first(o, d, .05 + .075); if (!h) continue; n++; x += h.point.x; by[names[h.faceIndex]] = (by[names[h.faceIndex]] || 0) + 1; } ring.push({ r, share: n / TURN, x: n ? x / n : null, name: Object.entries(by).sort((a, b) => b[1] - a[1])[0]?.[0] || 'alloy' }); }
  const first = ring.find(q => q.x !== null); if (!first) throw new Error(`No rim face found on ${part}`);
  for (const [j, q] of ring.entries()) if (q.x === null) q.x = (ring[j - 1] || first).x;
  const xs = ring.map((q, j) => (ring[Math.max(0, j - 1)].x + q.x * 2 + ring[Math.min(RINGS, j + 1)].x) / 4);
  const P = [], N = [], I = [], S = [], F = []; ring.forEach((q, j) => { const a = Math.max(0, j - 1), b = Math.min(RINGS, j + 1), slope = (xs[b] - xs[a]) / (ring[b].r - ring[a].r), l = Math.hypot(1, slope); for (let i = 0; i <= SEG; i++) { const t = i / SEG * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); P.push(xs[j] + side * .0015, c * q.r, s * q.r); N.push(side / l, -slope * side * c / l, -slope * side * s / l); S.push(q.share); F.push(q.name); if (j < RINGS && i < SEG) { const k = j * (SEG + 1) + i, m = k + SEG + 1; side > 0 ? I.push(k, m, k + 1, k + 1, m, m + 1) : I.push(k, k + 1, m, k + 1, m + 1, m); } } });
  return { part, name: 'swept', P: new Float32Array(P), N: new Float32Array(N), U: null, I: new Uint32Array(I), M: L[0].M, share: S, names: F };
}

function shade(list, want = 7000, inward = .018) {
  let P = [], N = [], I = []; const v = new THREE.Vector3(); for (const q of list) { if (clearOf(q.name) > .2) continue; const b = P.length / 3, R = new THREE.Matrix3().getNormalMatrix(q.M); for (let i = 0; i < q.P.length; i += 3) { P.push(...v.fromArray(q.P, i).applyMatrix4(q.M)); N.push(...v.fromArray(q.N, i).applyMatrix3(R)); } for (const i of q.I) I.push(b + i); }
  P = new Float32Array(P); N = new Float32Array(N); for (let i = 0; i < P.length; i++) P[i] -= N[i] * inward; const [J] = MeshoptSimplifier.simplifySloppy(new Uint32Array(I), P, 3, null, Math.min(want * 3, I.length), .05); return { part: 'body', name: 'shade', P, N, U: null, I: J };
}

const align = n => n + 3 & ~3;
class Pack {
  constructor() { this.bin = []; this.size = 0; this.views = []; this.parts = {}; this.meshes = []; }
  add(mode, count, stride, data, filter) { const at = this.size; this.bin.push(data); this.size += data.length; const pad = align(this.size) - this.size; if (pad) { this.bin.push(new Uint8Array(pad)); this.size += pad; } this.views.push([at, data.length, count, stride, mode, filter || 'NONE']); return this.views.length - 1; }
  /** Reorders indices in place. Reflective surfaces get 12-bit normals instead of 8-bit. */
  mesh(q, fine) {
    const { I, part, name } = q, [order, count] = MeshoptEncoder.reorderMesh(I, true, true);
    const pick = (A, s) => {
      const o = new A.constructor(count * s);
      for (let i = 0; i < order.length; i++) if (order[i] !== 0xffffffff) for (let k = 0; k < s; k++) o[order[i] * s + k] = A[i * s + k];
      return o;
    };
    const P = pick(q.P, 3), min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
    for (let i = 0; i < P.length; i++) { min[i % 3] = Math.min(min[i % 3], P[i]); max[i % 3] = Math.max(max[i % 3], P[i]); }
    const step = Math.max(name === 'shade' ? .002 : .0001, ...max.map((m, k) => (m - min[k]) / 65535)), S = new Uint16Array(count * 4);
    for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) S[i * 4 + k] = Math.round((P[i * 3 + k] - min[k]) / step);
    const enc = (A, s, mode = 'ATTRIBUTES') => MeshoptEncoder.encodeGltfBuffer(new Uint8Array(A.buffer, A.byteOffset, A.byteLength), A.byteLength / s, s, mode);
    const m = { part, name, n: count, t: I.length / 3, min, step, P: this.add('ATTRIBUTES', count, 8, enc(S, 8)), I: this.add('TRIANGLES', I.length, 4, enc(I, 4, 'TRIANGLES')) };
    if (name !== 'shade') {
      const N4 = new Float32Array(count * 4), src = pick(q.N, 3), w = fine ? 8 : 4;
      for (let i = 0; i < count; i++) {
        const l = Math.hypot(src[i * 3], src[i * 3 + 1], src[i * 3 + 2]) || 1;
        for (let k = 0; k < 3; k++) N4[i * 4 + k] = src[i * 3 + k] / l;
      }
      m.fine = fine;
      m.N = this.add('ATTRIBUTES', count, w, enc(MeshoptEncoder.encodeFilterOct(N4, count, w, fine ? 12 : 8), w), 'OCTAHEDRAL');
      m.S = this.add('ATTRIBUTES', count, 4, enc(pick(q.S, 4), 4));
    }
    if (q.U) m.U = this.add('ATTRIBUTES', count, 4, enc(Uint16Array.from(pick(q.U, 2), x => Math.round(Math.min(1, Math.max(0, x)) * 65535)), 4));
    this.meshes.push(m);
  }
  raw(A) { return this.add('RAW', A.length, 1, A); }
  /** Writes a GLB container. The mesh table is private to src/drive/car.js, not a glTF scene. */
  write(file, more = {}) {
    const extras = { v: 1, parts: this.parts, views: this.views, meshes: this.meshes, ...more };
    const js = Buffer.from(JSON.stringify({ asset: { version: '2.0', generator: 'tools/cars/own/pack.mjs' }, buffers: [{ byteLength: this.size }], extras }));
    const n = align(js.length), size = 28 + n + this.size, h = Buffer.alloc(20), b = Buffer.alloc(8);
    h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(size, 8); h.writeUInt32LE(n, 12); h.write('JSON', 16);
    b.writeUInt32LE(this.size, 0); b.write('BIN\0', 4);
    fs.writeFileSync(file, Buffer.concat([h, js, Buffer.alloc(n - js.length, 32), b, ...this.bin]));
    return size;
  }
}

/** Which mesh of its part a material goes into: paint and each kind of glass have one of their own, so have pictures; all else shares one. */
const setOf = q => q.name === 'swept' || q.name === 'shade' || q.name === 'paint' || PANES[q.name] || q.U && /^(screen|plate|mirror_glass_\w+)$/.test(q.name) ? q.name : 'solid';
function join(list, light) {
  const by = new Map(); for (const q of list) { const k = q.part + '|' + setOf(q); if (!by.has(k)) by.set(k, []); by.get(k).push(q); }
  return [...by.entries()].map(([k, L]) => {
    const [part, name] = k.split('|'), P = [], N = [], S = [], U = [], I = [], at = new Map(), wheel = /^spin_/.test(part) ? WHEELS.indexOf(part.slice(5)) + 1 : 0, uv = L.every(q => q.U) && name !== 'solid' && name !== 'paint';
    for (const q of L) { const A = q.baked || light.get(q); for (const i of q.I) {
      const f = FINISH_NAMES.indexOf(q.names ? q.names[i] : q.name), s = [Math.round(Math.min(1, A[i]) * 255), f < 0 ? FINISH_NAMES.indexOf('plastic_smooth') : f, Math.round((q.share?.[i] ?? 0) * 255), wheel], u = uv ? [q.U[i * 2], q.U[i * 2 + 1]] : [], key = [q.P[i * 3] * 2e4, q.P[i * 3 + 1] * 2e4, q.P[i * 3 + 2] * 2e4, q.N[i * 3] * 300, q.N[i * 3 + 1] * 300, q.N[i * 3 + 2] * 300, s[1], ...u.map(x => x * 8e3)].map(Math.round).join();
      let v = at.get(key); if (v === undefined) { v = P.length / 3; at.set(key, v); P.push(q.P[i * 3], q.P[i * 3 + 1], q.P[i * 3 + 2]); N.push(q.N[i * 3], q.N[i * 3 + 1], q.N[i * 3 + 2]); S.push(...s); U.push(...u); } I.push(v); } }
    const J = []; for (let i = 0; i < I.length; i += 3) if (I[i] !== I[i + 1] && I[i + 1] !== I[i + 2] && I[i] !== I[i + 2]) J.push(I[i], I[i + 1], I[i + 2]);
    return { part, name, P: new Float32Array(P), N: new Float32Array(N), S: new Uint8Array(S), U: uv ? new Float32Array(U) : null, I: new Uint32Array(J) };
  });
}
/** Where each moving part sits: [parent, x, y, z, and its turn as a quaternion]. */
function seats(home) { const up = n => n.startsWith('spin_') ? 'hub_' + n.slice(5) : /^(door_|helm|charm|plate_|cabin_far)/.test(n) ? 'body' : null, o = {}; for (const [n, { at }] of home) { const p = up(n), M = p && home.has(p) ? home.get(p).at.clone().invert().multiply(at) : at, t = new THREE.Vector3(), r = new THREE.Quaternion(), s = new THREE.Vector3(); M.decompose(t, r, s); o[n] = [p, ...t.toArray(), ...r.toArray()]; } return o; }

function save(out, name, meshes, home, more) { const p = new Pack(); p.parts = seats(home); for (const q of meshes) p.mesh(q, /^(paint|glass_|mirror_glass)/.test(q.name)); const file = path.join(out, name + '.glb'), size = p.write(file, more?.(p)); console.log(`${file}  ${(size / 1e6).toFixed(2)} MB, ${Math.round(meshes.reduce((s, q) => s + q.I.length / 3, 0))} triangles, ${meshes.length} meshes: ${meshes.map(q => `${q.part}/${q.name} ${q.I.length / 3}`).join(', ')}`); }

/** Bakes lighting and writes all three car packs from joint-local meshes and their rest transforms. */
export async function pack(out, A, M, C) {
  await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]); fs.mkdirSync(out, { recursive: true });
  const t0 = performance.now(), say = s => console.log(`${((performance.now() - t0) / 1000).toFixed(1)} s  ${s}`);
  const near = [...A.list, ...C.list.filter(q => q.part !== 'cabin_far')];
  for (const n of ['body', ...WHEELS.flatMap(k => ['hub_' + k, 'spin_' + k])]) if (!A.home.has(n)) throw new Error(`${out}: missing ${n}`);
  if (!C.home.has('helm')) throw new Error(`${out}: missing helm`);
  const rims = WHEELS.map(w => swept(A.list, 'spin_' + w)).filter(Boolean), B = new Blocks(near), floor = laid(B); say(`${near.length} pieces read, shade on the road done`); const light = await daylight(near, B, floor); for (const q of rims) light.set(q, new Float32Array(q.P.length / 3).fill(.8)); say('daylight');
  save(out, 'own_body', [...join([...A.list, ...rims], light), shade(M.list)], A.home, p => ({ laid: { ...LAID, view: p.raw(Uint8Array.from(floor.A, v => Math.round(v * 255))) } }));
  save(out, 'own_cabin', join(C.list.filter(q => q.part !== 'cabin_far'), light), C.home);
  const L = [...M.list, ...C.list.filter(q => q.part === 'cabin_far').map(q => ({ ...q, part: 'body' }))], b = new Blocks(L);
  save(out, 'own_body_mid', join(L, await daylight(L, b, laid(b))), M.home);
  const size = ['body', 'body_mid', 'cabin'].reduce((sum, k) => sum + fs.statSync(path.join(out, `own_${k}.glb`)).size, 0);
  if (size > 4500000) throw new Error(`${size} bytes exceeds the 4.5 MB car budget`);
  say(`done: ${size} bytes`);
}

if (!isMainThread) work(workerData); else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!cabin) throw new Error('Usage: node tools/cars/own/pack.mjs body.glb body_mid.glb cabin.glb [folder]');
  await MeshoptDecoder.ready;
  const A = await read(body), C = await read(cabin), M = await read(mid);
  for (const n of ['plate_front', 'plate_rear']) if (!A.home.has(n)) throw new Error(`${body}: missing ${n}`);
  await pack(out, A, M, C);
}
