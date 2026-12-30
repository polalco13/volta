// The three cars that only Saló Motors has. Turns a prepared model (body, wheel, brake and reverse as nodes, nose to +x, metres) into what pack.mjs reads: its joints, and materials with the names of src/drive/finishes.js.
// node tools/cars/own/salo.mjs <id> <source.glb> <folder>; then node tools/cars/own/pack.mjs <folder>/body.glb <folder>/mid.glb <folder>/cabin.glb public/data/m/sport/<id>
import path from 'node:path'; import fs from 'node:fs'; import sharp from 'sharp'; import { Document, NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'; import * as THREE from 'three';
import { SALO } from '../../../src/drive/salo-cars.js';

/** What each material of a model becomes. A name: that finish. A list: by the colour its picture has under each triangle, first match. plate: [height, ahead of the middle between the axles]. tyre: a plain one instead of the model's own, [where the rim ends, half its width]. */
const DARK = [['caliper_red', c => c.r > 90 && c.g < 60], ['amber', c => c.r > 90 && c.r > c.b * 1.9], ['satin', c => c.l > 150], ['steel', c => c.l > 62], ['plastic_grain', () => true]];
const LAMPS = [['light_tail', c => c.r > c.g * 1.8 && c.b > c.g * .55], ['amber', c => c.r > c.b * 1.6], ['light_head', c => c.l > 45], ['frit', () => true]];
const TYRE = [['caliper_red', c => c.r > 80 && c.g < 50], ['disc', (c, r) => c.l > 95 && r < .46], ['alloy', c => c.l > 70], ['alloy_dark', (c, r) => r < .66], ['tyre', () => true]];
const CARS = {
  follet: {
    plate: { rear: [.5, -2.18] },
    body: { clearcoat: 'paint', car_glass: 'glass_tinted', car_body: [['light_tail', c => c.r > 110 && c.g < 50], ['amber', c => c.r > 120 && c.b < 90], ['light_head', c => c.l > 170], ['alloy_dark', c => c.l > 60], ['plastic_grain', () => true]] },
    wheel: { car_tire: 'tyre', car_body: [['caliper_red', c => c.r > 110 && c.g < 60], ['disc', c => c.l > 150], ['alloy_dark', () => true]] },
  },
  llampec: {
    plate: { front: [.42, 2.25], rear: [.5, -2.32] },
    body: { 'Material.002': 'paint', 'Material.003': 'frit', 'Material.005': 'plastic_grain', 'Material.006': 'satin', Material: 'light_day' },
    wheel: { MA_tire_003: 'tyre', 'Material.001': 'alloy_dark', 'Material.007': 'chrome' }, tyre: [.335, .176],
  },
  garbi: {
    plate: { front: [.4, 2.37], rear: [.42, -2] },
    body: { APX70_Bodymat: 'paint', UCB_BOTTOM_LT: DARK, UCB_Lights_and_Glass: LAMPS, UCB_Lights_and_Glass_Transperent: 'glass_tinted', UCB_Interiors_2: [['satin', c => c.l > 120], ['dash_soft', () => true]] },
    wheel: { RB1c_Tire_1k: TYRE },
  },
};
const TURN = new THREE.Matrix4().makeRotationY(Math.PI / 2); // nose from +x to -z

const [id, source, out] = process.argv.slice(2), car = CARS[id], spec = SALO[id]?.spec;
if (!car || !source || !out) throw new Error(`Usage: node tools/cars/own/salo.mjs ${Object.keys(CARS).join('|')} source.glb folder`);
await Promise.all([MeshoptDecoder.ready, MeshoptSimplifier.ready]);

/** The colour of a picture at u, v, as { r, g, b, l }. */
async function picture(material) {
  const t = material.getBaseColorTexture(); if (!t) return () => ({ r: 0, g: 0, b: 0, l: 0 });
  const { data, info } = await sharp(t.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), q = material.getBaseColorTextureInfo().getExtension('KHR_texture_transform'), o = q?.getOffset() || [0, 0], k = q?.getScale() || [1, 1], wrap = (v, n) => Math.min(n - 1, Math.floor((v - Math.floor(v)) * n));
  return (u, v) => { const i = (wrap(v * k[1] + o[1], info.height) * info.width + wrap(u * k[0] + o[0], info.width)) * info.channels, [r, g, b] = data.subarray(i, i + 3); return { r, g, b, l: (r + g + b) / 3 }; };
}

/** All triangles of the source, by part and finish: { part, finish, P, N } without an index, nose to -z; the middle between the axles is the origin. */
async function read() {
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(source), by = new Map(), pictures = new Map();
  for (const m of doc.getRoot().listMaterials()) pictures.set(m, await picture(m));
  const walk = (node, up, part) => {
    const M = up.clone().multiply(new THREE.Matrix4().fromArray(node.getMatrix())), R = new THREE.Matrix3().getNormalMatrix(M); part = /^(body|wheel|brake|reverse)$/.test(node.getName()) ? node.getName() : part;
    for (const p of node.getMesh()?.listPrimitives() || []) {
      const material = p.getMaterial(), name = material.getName(), rule = part === 'brake' ? 'brake' : part === 'reverse' ? 'light_reverse' : (car[part] || {})[name]; if (!rule) throw new Error(`${part}: no finish for ${name}`);
      const A = p.getAttribute('POSITION'), B = p.getAttribute('NORMAL'), C = p.getAttribute('TEXCOORD_0'), see = pictures.get(material), I = p.getIndices(), n = I ? I.getCount() : A.getCount();
      for (let t = 0; t < n; t += 3) {
        const v = [0, 1, 2].map(k => { const i = I ? I.getScalar(t + k) : t + k; return { p: new THREE.Vector3(...A.getElement(i, [])).applyMatrix4(M), n: new THREE.Vector3(...B.getElement(i, [])).applyMatrix3(R).normalize(), t: C?.getElement(i, []) }; });
        let finish = rule;
        if (rule === 'brake') finish = Math.abs(v[0].p.x + v[1].p.x + v[2].p.x) / 3 > spec.hw * .62 ? 'light_brake' : 'light_tail';
        if (Array.isArray(rule)) { // four looks at the picture, so that one dark dot does not decide
          const c = { r: 0, g: 0, b: 0, l: 0 }; for (const [a, b, d] of [[.34, .33, .33], [.7, .15, .15], [.15, .7, .15], [.15, .15, .7]]) { const q = see(v[0].t[0] * a + v[1].t[0] * b + v[2].t[0] * d, v[0].t[1] * a + v[1].t[1] * b + v[2].t[1] * d); for (const k in c) c[k] += q[k] / 4; }
          const mid = v[0].p.clone().add(v[1].p).add(v[2].p).divideScalar(3); finish = rule.find(([, is]) => is(c, Math.hypot(mid.y, mid.z) / spec.radius))[0];
        }
        const key = (part === 'wheel' ? 'wheel' : 'body') + '|' + finish; if (!by.has(key)) by.set(key, { P: [], N: [] }); const q = by.get(key); for (const w of v) { q.P.push(...w.p.toArray()); q.N.push(...w.n.toArray()); }
      }
    }
    for (const c of node.listChildren()) walk(c, M, part);
  };
  for (const n of doc.getRoot().listScenes()[0].listChildren()) walk(n, TURN.clone(), 'body');
  return [...by].map(([k, q]) => ({ part: k.split('|')[0], finish: k.split('|')[1], P: new Float32Array(q.P), N: new Float32Array(q.N) }));
}

/** A plain tyre for a wheel whose own has more tread than all the rest of the car. inner: where the rim ends; half its width. */
function tyre(inner, half, R) {
  const g = new THREE.LatheGeometry([[inner, -half + .012], [inner + .02, -half], [R - .035, -half], [R - .012, -half + .011], [R, -half + .034], [R, half - .034], [R - .012, half - .011], [R - .035, half], [inner + .02, half], [inner, half - .012]].map(([r, x]) => new THREE.Vector2(r, x)), 56).rotateZ(-Math.PI / 2).toNonIndexed();
  return { part: 'wheel', finish: 'tyre', P: g.attributes.position.array, N: g.attributes.normal.array };
}
/** Joins equal corners; share: how many of the triangles may stay, error: how far they may move. */
function thin(q, share, error = .01) {
  const at = new Map(), P = [], N = [], I = new Uint32Array(q.P.length / 3);
  for (let i = 0; i < I.length; i++) { const p = q.P.subarray(i * 3, i * 3 + 3), n = q.N.subarray(i * 3, i * 3 + 3), k = [...p].map(x => Math.round(x * 2e4)).concat([...n].map(x => Math.round(x * 100))).join(); let j = at.get(k); if (j === undefined) { at.set(k, j = P.length / 3); P.push(...p); N.push(...n); } I[i] = j; }
  const o = { ...q, P: new Float32Array(P), N: new Float32Array(N), I }; if (share < 1) o.I = MeshoptSimplifier.simplify(I, o.P, 3, Math.floor(I.length * share / 3) * 3, error)[0]; return o;
}

let parts = await read(); if (car.tyre) parts = [...parts.filter(q => q.finish !== 'tyre'), tyre(...car.tyre, spec.radius)];
const box = new THREE.Box3(), wheelBox = new THREE.Box3(), V = new THREE.Vector3(); for (const q of parts) for (let i = 0; i < q.P.length; i += 3) (q.part === 'wheel' ? wheelBox : box).expandByPoint(V.fromArray(q.P, i));
const MIDDLE = (box.min.z + box.max.z) / 2, base = spec.front + spec.back; // from the middle between the axles to that of the body
console.log(`${id}: hl ${((box.max.z - box.min.z) / 2).toFixed(3)} hw ${box.max.x.toFixed(3)} high ${box.max.y.toFixed(3)} low ${box.min.y.toFixed(3)}, front and back axle ${(base / 2 + MIDDLE).toFixed(3)} ${(base / 2 - MIDDLE).toFixed(3)}, wheel ${wheelBox.max.y.toFixed(3)} m`);
console.log(parts.map(q => `${q.part}/${q.finish} ${q.P.length / 9}`).join(', '));

/** Writes a GLB with the joints that pack.mjs asks for. */
function write(file, list, plates) {
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(), nodes = {}, mats = {};
  const node = (name, up, at = [0, 0, 0]) => { const n = nodes[name] = doc.createNode(name).setTranslation(at); (up ? nodes[up] : scene).addChild(n); return n; };
  const add = (name, L, back = false) => { // back: the wheel of the other side, turned half round
    if (!L.length) return; const mesh = doc.createMesh(name), s = back ? -1 : 1, half = a => back ? a.map((v, i) => i % 3 === 1 ? v : v * s) : a;
    for (const q of L) {
      const p = doc.createPrimitive().setMaterial(mats[q.finish] ??= doc.createMaterial(q.finish)).setIndices(doc.createAccessor().setType('SCALAR').setArray(q.I).setBuffer(buffer));
      p.setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(half(q.P)).setBuffer(buffer)); p.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(half(q.N)).setBuffer(buffer));
      if (q.U) p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(q.U).setBuffer(buffer)); mesh.addPrimitive(p);
    }
    nodes[name].addChild(doc.createNode(name + '_mesh').setMesh(mesh));
  };
  if (!list) node('helm', null, [-.34, .8, -.3]); // no cabin, but the packer wants to know where the wheel would be
  else {
    const wheel = list.filter(q => q.part === 'wheel');
    node('body'); add('body', list.filter(q => q.part === 'body').map(q => ({ ...q, P: q.P.map((v, i) => i % 3 === 2 ? v - MIDDLE : v) })));
    for (const w of ['fl', 'fr', 'rl', 'rr']) {
      const front = w[0] === 'f', side = w[1] === 'l' ? -1 : 1; node('hub_' + w, null, [side * (front ? spec.track : spec.rearTrack ?? spec.track) / 2, spec.radius, front ? -spec.front : spec.back]); node('spin_' + w, 'hub_' + w);
      add('hub_' + w, wheel.filter(q => q.finish.startsWith('caliper')), side < 0); add('spin_' + w, wheel.filter(q => !q.finish.startsWith('caliper')), side < 0);
    }
    for (const [name, sign] of [['front', -1], ['rear', 1]]) {
      node('plate_' + name, 'body'); const at = plates[name]; if (!at) continue; const [y, x] = at, z = -x + sign * .012 - MIDDLE, back = sign > 0, W = .26, H = .0555;
      const quad = (w, h, d) => ({ P: new Float32Array([-w, -h, 0, w, -h, 0, w, h, 0, -w, h, 0].map((v, i) => i % 3 === 0 ? v * sign : i % 3 === 1 ? v + y : z + d * sign)), N: new Float32Array([0, 0, sign, 0, 0, sign, 0, 0, sign, 0, 0, sign]), I: new Uint32Array([0, 1, 2, 0, 2, 3]) });
      const q = quad(W, H, .001), U = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1].map((v, i) => i & 1 ? v : (v * .9985 + back) / 2)); // the front on the left half of the picture, the back on the right
      add('plate_' + name, [{ ...q, U, finish: 'plate' }]); add('body', [{ ...quad(W + .012, H + .01, 0), finish: 'plastic_smooth' }]);
    }
  }
  return new NodeIO().write(file, doc);
}
fs.mkdirSync(out, { recursive: true });
await write(path.join(out, 'body.glb'), parts.map(q => thin(q, 1)), car.plate);
await write(path.join(out, 'mid.glb'), parts.map(q => thin(q, .3, .02)), car.plate);
await write(path.join(out, 'cabin.glb'));
