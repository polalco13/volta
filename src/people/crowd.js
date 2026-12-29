// Draws every person in one go: all characters share one set of points, one stack of pictures and one shader. Bones live in a texture, one row a person.
import * as THREE from 'three'; import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'; import { U, hash } from '../data.js'; import { NB } from './pose.js'; import { H, lies, owns } from '../land.js';
import { Wardrobe } from './wardrobe.js';
const OUTFIT_VERTICES = 20000, OUTFIT_INDICES = 110000;
const T = 1024, W = NB * 3 + 14, PAL = NB * 3 + 2, LAST = NB * 3 + 13, b64 = s => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s); const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
let painter = null, asked = 0; const answers = new Map();
/** Unpacks a picture beside the game, in pixels-worker.js: a new outfit would hold up a frame here. */
function pixels(s, side, layers = 1) {
  if (!painter) {
    painter = new Worker(new URL('./pixels-worker.js', import.meta.url), { type: 'module' });
    painter.onmessage = ({ data: { id, data, error } }) => { const [done, failed] = answers.get(id); answers.delete(id); error ? failed(new Error(error)) : done(data); };
    painter.onerror = e => { for (const [, failed] of answers.values()) failed(new Error(e.message || 'pixels-worker.js did not start')); answers.clear(); };
  }
  return new Promise((done, failed) => { const id = asked++, file = b64(s); answers.set(id, [done, failed]); painter.postMessage({ id, file, side, layers }, [file.buffer]); });
}
const portraits = new Map();
function loadPortrait(id, size, fine) {
  const key = `${id}:${size}:${fine}`;
  if (!portraits.has(key)) {
    const request = fetch(`./data/people/faces/${id}.json`).then(async response => {
      if (!response.ok) throw new Error(`Missing portrait ${id}`);
      const page = await response.json();
      const [a, x] = await Promise.all([pixels(page.a, size), pixels(page.x, fine, 4)]);
      return { id, a, x, lids: page.lids, part: page.part, gather: page.gather, fringe: page.fringe };
    });
    portraits.set(key, request);
    request.catch(() => portraits.delete(key));
  }
  return portraits.get(key);
}
/** size: dots along the edge of the person's colours; fine: the same for the relief. All bodies of one crowd must have the same. */
export async function loadBody(id, { size = T, fine = size } = {}) {
  const r = await fetch(`./data/people/${id}.json`); if (!r.ok) throw new Error('person ' + id); const j = await r.json(); await MeshoptDecoder.ready; const v = new Uint8Array(j.n * 24), n = j.idx[0] + j.idx[1] + j.idx[2], i = new Uint8Array(n * 4); MeshoptDecoder.decodeGltfBuffer(v, j.n, 24, b64(j.v), 'ATTRIBUTES'); MeshoptDecoder.decodeGltfBuffer(i, n, 4, b64(j.i), 'TRIANGLES'); const [a, x, portrait] = await Promise.all([pixels(j.a, size), pixels(j.x, fine, 4), j.portrait && loadPortrait(j.portrait, size, fine)]); return { id, size, fine, portrait, as: j.as, J: j.J, fing: j.fing, eyes: j.eyes, H: j.H, lo: j.lo, span: j.span, n: j.n, idx: j.idx, v, i: new Uint32Array(i.buffer), a, x };
}
function acrossLocks(body, positions, i) {
  const { gather, part, fringe } = body.portrait;
  const eye = body.eyes[0];
  const x = positions[i], y = positions[i + 1] - eye[1], z = positions[i + 2] - eye[2] - .086;
  if (gather) return .085 * Math.atan2(x, y - gather * .34 + .018);
  if (y < -.02 && z < -.044 && part === undefined) return x + Math.sign(x) * .19 * y;
  if (fringe) return x - .26 * y + .06 * z;
  const dx = x - (part ?? .012);
  const height = Math.max(.031, y + .043);
  return .109 * Math.atan2(z + .19 * Math.abs(dx), height) + .11 * dx;
}

/** A crowd keeps portrait pages in array layers. Still meshes stack the same pages vertically. */
export function unpack(b, G, at, portraitLayer = 0) { const d = new DataView(b.v.buffer), k = b.span / 65535; for (let i = 0; i < b.n; i++) { const o = i * 24, q = at + i; for (let j = 0; j < 3; j++) { G.p[q * 3 + j] = b.lo[j] + d.getUint16(o + j * 2, true) * k; G.n[q * 4 + j] = d.getInt8(o + 12 + j); } G.n[q * 4 + 3] = b.v[o + 6]; G.uv[q * 2] = d.getUint16(o + 8, true); G.uv[q * 2 + 1] = d.getUint16(o + 10, true);
    const detail = b.v[o + 7], slot = b.v[o + 6];
    const face = b.portrait && ((slot === 1 && detail > 0) || (slot === 2 && detail >= 128));
    if (G.detail) {
      G.detail[q * 4] = detail;
      G.detail[q * 4 + 1] = b.v[o + 15];
      G.detail[q * 4 + 2] = face ? portraitLayer : 0;
      if (slot === 1 && detail === 2) {
        const center = b.eyes[b.v[o + 20] - 28];
        G.detail[q * 4 + 1] = Math.round((G.p[q * 3] - center[0]) * 1e6) + 32768;
        G.detail[q * 4 + 3] = Math.round((G.p[q * 3 + 1] - center[1]) * 1e6) + 32768;
      } else G.detail[q * 4 + 3] = slot === 2 && b.portrait ? (acrossLocks(b, G.p, q * 3) + .5) * 65535 : 0;
    } else if (b.portrait) G.uv[q * 2 + 1] = (G.uv[q * 2 + 1] + (face ? 65535 : 0)) / 2;
    for (let j = 0; j < 4; j++) { G.w[q * 4 + j] = b.v[o + 16 + j]; G.b[q * 4 + j] = b.v[o + 20 + j]; } } }
const HEAD = `
  #define MOVE_OWN
  uniform sampler2D pBones, pLids; uniform highp usampler2D pList; uniform int pRow; uniform float pTop; attribute vec4 aB, aW, aN; attribute vec2 aUv; attribute vec4 aDetail; varying vec2 vComb; varying vec3 vFiber; flat varying float vDetail; varying vec2 vP; flat varying vec4 vTint; flat varying float vLayer; varying float vFace;
  vec4 bt(int x, int y) { return texelFetch(pBones, ivec2(x, y), 0); }
  mat3 boneRotation(int bone, int row) {
    int k = bone * 3;
    return transpose(mat3(bt(k, row).xyz, bt(k+1, row).xyz, bt(k+2, row).xyz));
  }`;
const SKIN = `
  int pI = int(texelFetch(pList, ivec2(gl_DrawID, pRow), 0).r); vec4 pA = bt(${NB * 3}, pI), pB = bt(${NB * 3 + 1}, pI); vec4 r0 = vec4(0.), r1 = vec4(0.), r2 = vec4(0.);
  for (int i = 0; i < 4; i++) { float w = aW[i]; if (w > 0.) { int k = int(aB[i] + .5) * 3; r0 += bt(k, pI) * w; r1 += bt(k + 1, pI) * w; r2 += bt(k + 2, pI) * w; } }
  float pC = pB.x, pS = pB.y; mat4 pM = mat4(pC, 0., pS, 0., 0., 1., 0., 0., -pS, 0., pC, 0., pA.x, pA.y, pA.z, 1.) * mat4(pA.w * pB.z, 0., 0., 0., 0., pA.w, 0., 0., 0., 0., pA.w * pB.z, 0., 0., 0., 0., 1.);
  mat4 batchingMatrix = pM * transpose(mat4(r0, r1, r2, vec4(0., 0., 0., 1.)));
  vec3 moveOwn = pA.xyz - bt(${LAST}, pI).xyz;
  float landOwn = landAt(pA.xz); vP = aUv; float pSl = floor(aN.w * 127. + .5); vTint = bt(${PAL} + int(pSl), pI); vLayer = pSl > 8.5 ? pTop : pB.w; vFace = pSl;
  if (aDetail.z > 0.) vLayer = aDetail.z;
  vDetail = aDetail.x;
  vComb = vec2(aDetail.w / 65535. - .5, position.y - position.z * .37 + position.x * .34);
  vFiber = vec3(0.);
  if (pSl == 1. && (vDetail == 2. || aDetail.y > 0.)) {
    mat3 head = boneRotation(5, pI);
    bool right = position.x > 0.;
    mat3 turn = transpose(head) * boneRotation(right ? 29 : 28, pI);
    float follow = clamp(-turn[2].y, -.3, .25) * 10.;
    if (vDetail == 1.) {
      batchingMatrix[3].xyz += mat3(pM) * head[1] * (follow * .001 * aDetail.y / 255.);
    } else {
      vec2 xy = (aDetail.yw - 32768.) * .001;
      vec3 local = turn * vec3(xy, -16.35 * sqrt(max(0., 1. - dot(xy, xy) / (15.25 * 15.25))));
      float row = (vLayer + .5) / float(textureSize(pLids, 0).y);
      vec4 edges = textureLod(pLids, vec2(.5 + local.x / 33., row), 0.) * 25.5 - 12.8;
      vec4 center = textureLod(pLids, vec2(.5, row), 0.) * 25.5 - 12.8;
      vec2 rim = (right ? edges.zw : edges.xy) + vec2(1., .35) * follow * (1. - smoothstep(7., 14., abs(local.x)));
      vComb = vec2(rim.x - local.y, local.y - rim.y);
      float iris = dot(right ? center.zw : center.xy, vec2(.42)) + .16;
      vFiber = normalize(normalMatrix * mat3(batchingMatrix) * vec3(0., iris, -16.35));
    }
  }
  if (pSl == 2. && aDetail.x > 0.) {
    vec2 h = vec2((aDetail.x - (aDetail.x >= 128. ? 128. : 1.)) / 63. - 1., aDetail.y / 127.5 - 1.);
    vec3 t = vec3(h, 1. - abs(h.x) - abs(h.y));
    if (t.z < 0.) t.xy = (1. - abs(h.yx)) * sign(h);
    vFiber = normalize(normalMatrix * mat3(batchingMatrix) * t);
  }`;
const CUTOUT = `
  uniform mediump sampler2DArray pAux;
  varying vec2 vP; flat varying vec4 vTint; flat varying float vLayer, vDetail; varying float vFace;
  vec4 surface() {
    vec4 x = texture(pAux, vec3(vP, vLayer));
    float footprint = max(length(dFdx(vP)), length(dFdy(vP))) * float(textureSize(pAux, 0).x);
    float cutoff = vFace == 2. && vDetail >= 128. ? mix(.5, .41, smoothstep(1., 5., footprint)) : .5;
    if (x.b < cutoff || vTint.a < 0.) discard;
    return x;
  }`;
let sharedWeave;
/** What cloth and skin look like close up, one small picture for everybody. r: threads, twill over yarn of uneven thickness; g: fine grain; b: soft blotches. It is laid over the picture of the person many times, and fades with distance by itself. */
function weave() { const n = 128, d = new Uint8Array(n * n * 4), R = (x, y, s) => hash(((x % n) + n) % n * 131 + s, ((y % n) + n) % n), soft = (x, y, c, s) => { const m = n / c, u = x / c, v = y / c, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b), h = (p, q) => hash((p % m) * 57 + s, q % m); return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4, t = ((x + y) & 3) < 2 ? 1 : 0, yarn = soft(x, y * 1, 4, 3) * .5 + R(x >> 1, y, 5) * .5; d[o] = 255 * (.3 * t + .5 * yarn + .2 * R(x, y, 9)); d[o + 1] = 255 * (.55 * soft(x, y, 2, 11) + .45 * R(x, y, 13)); d[o + 2] = 255 * (.6 * soft(x, y, 32, 17) + .4 * soft(x, y, 8, 19)); d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
/** Light goes a little way into skin and hair, so their shade begins softly, and reddish; and people see a face by a warm lamp as skin, not as orange. */
const FIBERS = `
  if (gSoft > 1.5 && vDetail > 0.) {
    float nearHair = 1. - smoothstep(3., 12., length(geometryPosition));
    vec3 t = normalize(vFiber), n = geometryNormal, l = directLight.direction;
    vec3 h = normalize(l + geometryViewDir);
    float primary = dot(normalize(t + (.06 + fiberNoise * .37) * n), h);
    float secondary = dot(normalize(t - (.17 - fiberNoise * .26) * n), h);
    vec3 tint = sqrt(material.diffuseColor);
    vec3 shine = vec3(.018) * pow(max(0., 1. - primary * primary), 62.)
      + .057 * tint * pow(max(0., 1. - secondary * secondary), 21.);
    float through = pow(max(0., dot(-l, geometryViewDir)), 6.) * pow(1. - abs(dot(n, geometryViewDir)), 2.);
    reflectedLight.directSpecular += nearHair * directLight.color * (shine * (1. + fiberNoise) * smoothstep(-.15, .55, dot(n,l)) + .18 * tint * through);
  }`;
const SOFT = THREE.ShaderChunk.lights_physical_pars_fragment.replace('RE_Direct_Physical( const in IncidentLight directLight', 'RE_Direct_Physical( in IncidentLight directLight').replace('vec3 irradiance = dotNL * directLight.color;', `if (gSoft > 0.) directLight.color = mix(directLight.color, vec3(dot(directLight.color, vec3(.33, .52, .15))) * vec3(1.07, .99, .92), .45); vec3 irradiance = dotNL * directLight.color; if (gSoft > 0.) { float wl = dot(geometryNormal, directLight.direction); vec3 wr = gSoft > 1.5 ? vec3(.4) : vec3(.32, .19, .15); reflectedLight.directDiffuse += directLight.color * max(vec3(0.), (wl + wr) / (1. + wr) - dotNL) * vec3(.72, .68, .64) * BRDF_Lambert(material.diffuseColor); } \n${FIBERS}`);
/** The dark that sits under a shoe and between two feet, which the shadow map is too coarse for and which is all the shadow there is in a shaded street: soft ovals on the ground, one drawing for everybody. */
class Under extends THREE.InstancedMesh {
  constructor(max) { const m = new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); m.name = 'people-under'; lies(m); m.customProgramCacheKey = () => 'people-under'; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <opaque_fragment>', 'float uD = max(0., 1. - length(vQ)); diffuseColor.a = vColor.r * uD * uD * (3. - 2. * uD); outgoingLight = vec3(0.);\n#include <opaque_fragment>'); }; super(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m, max); this.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.name = 'people-under'; this.max = max; this.count = 0; this.frustumCulled = false; this.castShadow = this.receiveShadow = false; this.renderOrder = -1; }
  /** An oval at x, y, z: half width a across and half length b along the compass angle yaw; k is how dark it is in the middle. */
  put(x, y, z, yaw, a, b, k) { const n = this.count; if (n >= this.max || k < .02) return; const M = this.instanceMatrix.array, o = n * 16, c = Math.cos(yaw), s = Math.sin(yaw); M[o] = c * a; M[o + 1] = 0; M[o + 2] = s * a; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = 1; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = -s * b; M[o + 9] = 0; M[o + 10] = c * b; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1; const C = this.instanceColor.array; C[n * 3] = C[n * 3 + 1] = C[n * 3 + 2] = k; this.count = n + 1; }
  raycast() {}
}
const AT = new THREE.Vector3();
/** Gives one layer of a stack on the graphics card a new picture. three.js would make the smaller sizes of every layer again, which holds up a frame. */
function relayer(renderer, stack, layer, data) {
  const { width, height } = stack.image, sheet = new THREE.DataTexture(data, width, height);
  sheet.colorSpace = stack.colorSpace; sheet.minFilter = stack.minFilter; sheet.generateMipmaps = sheet.needsUpdate = true;
  renderer.initTexture(sheet); stack.mipmapsAutoUpdate = false; AT.z = layer;
  for (let level = 0; width >> level; level++) renderer.copyTextureToTexture(sheet, stack, null, AT, level, level);
  sheet.dispose();
}
export class Crowd extends THREE.BatchedMesh {
  #lids;
  #ownGeometry;
  #poseRows;
  #slots;
  #staging;
  #posesPending = false;
  /** Takes ownership of a nonempty list of decoded bodies and packs the prop meshes.
   * Pass a Crowd and prop IDs instead to borrow its geometry and textures. The owner must outlive this crowd. */
  constructor(bodies, props = [], max = 240, outfits = 0) {
    super(1, 3, 3, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .85 }));
    this.name = 'people';
    this.max = max;
    if (bodies instanceof Crowd) {
      const source = bodies;
      this.#ownGeometry = this.geometry;
      this.geometry = source.geometry;
      this.tex = source.tex;
      this.#lids = source.#lids;
      this.bodies = source.bodies;
      this.items = Object.fromEntries(props.map(id => [id, { ...source.items[id] }]));
    } else this.#pack(bodies, props, outfits);
    this.#rows(max);
  }
  #pack(bodies, props, outfits) {
    const { size: T, fine: F } = bodies[0]; this.bodies = bodies; const nv = bodies.reduce((s, b) => s + b.n, 0) + props.reduce((s, p) => s + p.geo.attributes.position.count, 0) + outfits * OUTFIT_VERTICES, ni = bodies.reduce((s, b) => s + b.i.length, 0) + props.reduce((s, p) => s + p.geo.index.count, 0) + outfits * OUTFIT_INDICES;
    const pages = new Map();
    for (const body of bodies) if (body.portrait) pages.set(body.portrait.id, body.portrait);
    const layers = new Map();
    let G = { detail: new Uint16Array(nv * 4), p: new Float32Array(nv * 3), n: new Int8Array(nv * 4), uv: new Uint16Array(nv * 2), b: new Uint8Array(nv * 4), w: new Uint8Array(nv * 4) }, I = new Uint32Array(ni); let v = 0, q = 0; const L = bodies.length + outfits + pages.size + 1; let A = new Uint8Array(T * T * 4 * L), X = new Uint8Array(F * F * 4 * L); this.parts = []; const cut = (n, at) => { const o = { start: at * 4, count: n }; return o; };
    const lids = this.#lids = new THREE.DataTexture(new Uint8Array(33 * L * 4), 33, L);
    lids.magFilter = lids.minFilter = THREE.LinearFilter;
    lids.needsUpdate = true;
    this.material.addEventListener('dispose', () => lids.dispose());
    for (const [id, page] of pages) {
      const layer = bodies.length + outfits + layers.size;
      lids.image.data.set(page.lids, layer * 33 * 4);
      A.set(page.a, layer * T * T * 4);
      X.set(page.x, layer * F * F * 4);
      layers.set(id, layer);
    }
    function store(b, layer, vertex, start) {
      if (b.portrait && !layers.has(b.portrait.id)) throw new Error(`No portrait layer for ${b.id}`);
      unpack(b, G, vertex, layers.get(b.portrait?.id));
      for (let i = 0; i < b.i.length; i++) I[start + i] = b.i[i] + vertex;
      const [a, c, d] = b.idx;
      b.lods = [cut(a, start), cut(c, start + a), cut(d, start + a + c)];
      b.layer = layer;
      b.a = b.x = b.v = b.i = null;
    }
    bodies.forEach((b, k) => {
      const count = b.i.length;
      A.set(b.a, k * T * T * 4);
      X.set(b.x, k * F * F * 4);
      store(b, k, v, q);
      v += b.n;
      q += count;
    });
    // held things: colour comes from a sheet of flat patches, 16 by 16
    const o = (L - 1) * T * T * 4, u = (L - 1) * F * F * 4; for (let i = 0; i < F * F; i++) { X[u + i * 4] = X[u + i * 4 + 1] = 128; X[u + i * 4 + 2] = 255; X[u + i * 4 + 3] = 0; } for (let i = 0; i < T * T; i++) A[o + i * 4 + 3] = 255; this.items = {}; const cells = new Map(); for (const p of props) { const g = p.geo, n = g.attributes.position.count, C = g.attributes.color, N = g.attributes.normal; for (let i = 0; i < n; i++) { const tint = p.tint?.(i) ? 1 : 0, key = [0, 1, 2].map(j => Math.round(C.array[i * 3 + j] * 255)).join() + ',' + tint; if (!cells.has(key)) cells.set(key, cells.size); const c = cells.get(key), cx = c % 16, cy = c >> 4; for (let j = 0; j < 3; j++) { G.p[(v + i) * 3 + j] = g.attributes.position.array[i * 3 + j]; G.n[(v + i) * 4 + j] = N.array[i * 3 + j] * 127; } G.n[(v + i) * 4 + 3] = 9 + (p.slot || 0); G.uv[(v + i) * 2] = (cx + .5) / 16 * 65535; G.uv[(v + i) * 2 + 1] = (cy + .5) / 16 * 65535; G.b[(v + i) * 4] = p.bone; G.w[(v + i) * 4] = 255; } for (let i = 0; i < g.index.count; i++) I[q + i] = g.index.array[i] + v; this.items[p.id] = { start: q * 4, count: g.index.count, r: p.r || .5 }; v += n; q += g.index.count; }
    const s = new THREE.Color(), tile = T / 16; for (const [key, c] of cells) { const [r, g, b, t] = key.split(',').map(Number); s.setRGB(r / 255, g / 255, b / 255).convertLinearToSRGB(); for (let y = 0; y < tile; y++) for (let x = 0; x < tile; x++) { const i = o + (((c >> 4) * tile + y) * T + (c % 16) * tile + x) * 4; A[i] = s.r * 255; A[i + 1] = s.g * 255; A[i + 2] = s.b * 255; } const m = F / 16; for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) X[u + (((c >> 4) * m + y) * F + (c % 16) * m + x) * 4 + 3] = t * 255; }
    const g = new THREE.BufferGeometry(); g.setAttribute('aDetail', new THREE.BufferAttribute(G.detail, 4)); g.setAttribute('position', new THREE.BufferAttribute(G.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(G.n, 4, true)); g.setAttribute('aN', g.attributes.normal); g.setAttribute('aUv', new THREE.BufferAttribute(G.uv, 2, true)); g.setAttribute('aB', new THREE.BufferAttribute(G.b, 4)); g.setAttribute('aW', new THREE.BufferAttribute(G.w, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1e6, 0, -1e6), new THREE.Vector3(1e6, 3, 1e6)); this.geometry.dispose(); this.geometry = g;
    const arr = (d, srgb) => { const n = srgb ? T : F, t = new THREE.DataArrayTexture(d, n, n, L); t.format = THREE.RGBAFormat; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; }; this.tex = [arr(A, 1), arr(X)]; A = X = null;
    if (!outfits) G = null;
    else {
      const streamed = ['position', 'normal', 'aUv', 'aB', 'aW', 'aDetail'].map(name => g.attributes[name]);
      g.userData.keep = true; // not DynamicDrawUsage: Chrome on Windows would copy the points of everybody again for every drawing
      this.wardrobe = new Wardrobe(outfits, file => loadBody(file, { size: T, fine: F }), (body, index) => {
        const vertex = v + index * OUTFIT_VERTICES, start = q + index * OUTFIT_INDICES, count = body.i.length;
        if (body.n > OUTFIT_VERTICES || count > OUTFIT_INDICES) throw new RangeError(`Oversized outfit ${body.id}`);
        const pictures = [body.a, body.x];
        store(body, bodies.length + index, vertex, start);
        for (const attribute of streamed) {
          attribute.addUpdateRange(vertex * attribute.itemSize, body.n * attribute.itemSize);
          attribute.needsUpdate = true;
        }
        g.index.addUpdateRange(start, count);
        g.index.needsUpdate = true;
        this.tex.forEach((tex, k) => {
          if (tex.image.data) tex.image.data.set(pictures[k], body.layer * pictures[k].length);
          else relayer(this.renderer, tex, body.layer, pictures[k]);
        });
      });
    }
  }
  #rows(max) {
    const g = this.geometry, lids = this.#lids, L = this.tex[0].image.depth;
    this.data = new Float32Array(W * max * 4); this.placed = new Int32Array(max).fill(-9); this.turn = 0;
    this.#poseRows = Array.from({ length: max }, (_, i) => this.data.subarray(i * W * 4, (i + 1) * W * 4));
    this.#slots = new Int32Array(max);
    this.#staging = new THREE.DataTexture(new Float32Array(this.data.length), W, max, THREE.RGBAFormat, THREE.FloatType);
    this.bones = new THREE.DataTexture(null, W, max, THREE.RGBAFormat, THREE.FloatType);
    this.bones.source.dataReady = false;
    this.bones.needsUpdate = true;
    const M = this.maxDraw = max * 3;
    this.ids = new Uint32Array(M * 2);
    this.list = new THREE.DataTexture(new Uint32Array(M * 2), M, 2, THREE.RedIntegerFormat, THREE.UnsignedIntType);
    this.list.internalFormat = 'R32UI';
    this.main = { s: new Int32Array(M), c: new Int32Array(M), n: 0 }; this.dark = { s: new Int32Array(M), c: new Int32Array(M), n: 0 }; this.use(this.main); this.boundingSphere = g.boundingSphere; this.boundingBox = g.boundingBox; this.frustumCulled = false; this.castShadow = this.receiveShadow = true; this.tris = 0;
    this.weave = sharedWeave ??= weave(); const uni = row => ({ pBones: { value: this.bones }, pLids: { value: lids }, pList: { value: this.list }, pRow: { value: row }, pTop: { value: L - 1 }, pCol: { value: this.tex[0] }, pAux: { value: this.tex[1] }, pWeave: { value: this.weave }, uWet: U.uWet }); const vert = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <batching_vertex>', SKIN); if (!s.vertexShader.includes('batchingMatrix = pM')) throw new Error('people shader'); };
    const m = this.material; m.userData.noStandIn = true;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, uni(0)); vert(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${CUTOUT}
      uniform mediump sampler2DArray pCol; uniform sampler2D pWeave; uniform float uWet; float gSoft = 0., gCloth = 0., fiberNoise = 0.; varying vec2 vComb; varying vec3 vFiber; vec4 pX;`).replace('#include <map_fragment>', `pX = surface(); vec3 pT = texture(pCol, vec3(vP, vLayer)).rgb; bool portrait = vFace == 1. && vDetail == 1., eye = vFace == 1. && vDetail == 2.;
      diffuseColor.rgb = pT * mix(vec3(1.), vTint.rgb, portrait ? 1. : pX.a);
      { float skin = step(.5, vFace) * step(vFace, 1.5), hair = step(1.5, vFace) * step(vFace, 2.5); gCloth = step(1.5, vTint.a) * pX.a; gSoft = skin + 2. * hair; vec3 w = texture2D(pWeave, vP * (skin > .5 ? 11. : 23.)).rgb - .5;
        if (eye) { skin = 0.; gSoft = 0.; }
        if (hair > .5 && vDetail > 0.) {
          vec2 uv = vComb * vec2(11., .34);
          uv.x += .011 * texture(pWeave, uv * vec2(.15, .6)).b;
          fiberNoise = texture(pWeave, uv).g + .54 * texture(pWeave, uv * vec2(.33, .77)).g - .77;
          diffuseColor.rgb *= 1. + 1.08 * fiberNoise;
        }
        diffuseColor.rgb *= 1. + gCloth * (w.r * .24 + w.g * .1 + w.b * .15) + skin * (w.g * .09 + w.b * .1); diffuseColor.gb *= 1. - skin * w.b * vec2(.1, .13); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.35, .5, .15))), skin * .14); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.62, vTint.a - 2. * step(1.5, vTint.a), pX.a) + gSoft * .04; if (portrait) roughnessFactor = mix(clamp(pX.a, .27, .73), .62, smoothstep(3., 10., length(vViewPosition))); if (eye) roughnessFactor = .26;').replace('#include <normal_fragment_maps>', `{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vP), s1 = dFdy(vP); vec3 q1p = cross(q1, normal), q0p = cross(normal, q0), Tn = q1p * s0.x + q0p * s1.x, Bn = q1p * s0.y + q0p * s1.y; float d2 = max(dot(Tn, Tn), dot(Bn, Bn)), sc = d2 == 0. ? 0. : inversesqrt(d2); vec2 nxy = pX.rg * 2. - 1.004; float nz = sqrt(max(.05, 1. - dot(nxy, nxy))); normal = normalize(Tn * sc * nxy.x + Bn * sc * nxy.y + normal * nz); }
      if (eye) {
        vec3 axis = normalize(vFiber);
        float cornea = smoothstep(.902, .957, dot(normal, axis));
        normal = normalize(normal + .84 * cornea * (normal - axis));
      }`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float rim = 1. - abs(dot(normal, normalize(vViewPosition))); rim *= rim * rim; reflectedLight.indirectDiffuse *= 1. + rim * gCloth * .5; reflectedLight.directDiffuse *= 1. + rim * gCloth * .3; /* the nap of cloth catches light at the edges */ reflectedLight.directSpecular *= 1. - .5 * gCloth; reflectedLight.indirectSpecular *= 1. - .6 * gCloth; if (eye) {
          float shade = (.42 + .58 * smoothstep(-.4, 3.8, vComb.x)) * (.68 + .32 * smoothstep(-.25, 1.65, vComb.y));
          float wet = exp(-12. * pow(abs(vComb.y - .26), 2.)) * smoothstep(1., 3., vComb.x);
          vec3 refl = reflect(-geometryViewDir, normal);
          vec3 sky = normalize(mat3(viewMatrix) * vec3(.48, .72, -.45));
          float light = pow(max(0., dot(refl, sky)), 37.);
          float gleam = pow(max(0., dot(refl, normalize(vec3(-.29, .16, .9)))), 80.);
          vec3 ambient = clamp(irradiance, vec3(0.), vec3(2.));
          reflectedLight.directDiffuse *= shade;
          reflectedLight.indirectDiffuse *= shade;
          reflectedLight.directSpecular *= shade * .56;
          reflectedLight.indirectSpecular = shade * (reflectedLight.indirectSpecular + ambient * (.23 * light + .73 * gleam + .13 * wet));
        }
        if (gSoft > 1.5) { reflectedLight.directSpecular *= .45; reflectedLight.indirectSpecular *= .35; } }`).replace('#include <lights_physical_pars_fragment>', SOFT); };
    THREE.Object3D.prototype.add.call(this, this.under = new Under(max * 3)); /* add() below is another thing */ m.customProgramCacheKey = () => 'people'; owns(m); /* the bones move the origin of the matrix about: she stands on the ground under her own place */ const d = this.customDepthMaterial = owns(new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking, side: THREE.DoubleSide })); d.onBeforeCompile = s => {
      Object.assign(s.uniforms, uni(1));
      vert(s);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${CUTOUT}`).replace('#include <map_fragment>', 'surface();');
    }; d.customProgramCacheKey = () => 'people-depth';
  }
  dispose() {
    if (this.#ownGeometry) this.geometry = this.#ownGeometry;
    this.#staging.dispose();
    this.bones.dispose();
    this.list.dispose();
    super.dispose();
  }
  use(l) { this._multiDrawStarts = l.s; this._multiDrawCounts = l.c; this._multiDrawCount = l.n; }
  #packList(list, offset) {
    const poses = this.#staging.image, ids = this.list.image.data;
    for (let i = offset; i < offset + list.n; i++) {
      const row = this.ids[i];
      let slot = this.#slots[row];
      if (slot < 0) {
        this.#slots[row] = slot = poses.height++;
        poses.data.set(this.#poseRows[row], slot * W * 4);
      }
      ids[i] = slot;
    }
  }
  #prepare(renderer, list) {
    this.renderer = renderer;
    this.use(list);
    if (!this.#posesPending || !list.n) return;
    this.#slots.fill(-1);
    this.#staging.image.height = 0;
    this.#packList(this.main, 0);
    this.#packList(this.dark, this.maxDraw);
    renderer.copyTextureToTexture(this.#staging, this.bones);
    this.list.needsUpdate = true;
    this.#posesPending = false;
  }
  onBeforeRender(renderer) { this.#prepare(renderer, this.main); }
  onBeforeShadow(renderer) { this.#prepare(renderer, this.dark); }
  begin() { this.turn++; this.main.n = this.dark.n = this.under.count = 0; this.tris = 0; this.wardrobe?.begin(); }
  /** Puts one drawing on the list. row: which person; part: {start, count}. */
  add(l, part, row) { if (!part.count || l.n >= this.maxDraw) return; l.s[l.n] = part.start; l.c[l.n] = part.count; this.ids[(l === this.dark ? this.maxDraw : 0) + l.n] = row; l.n++; if (l === this.main) this.tris += part.count / 3; }
  bonesOf(row) { return this.data.subarray(row * W * 4, row * W * 4 + NB * 12); }
  place(row, x, y, z, yaw, scale, wide, layer) { const o = (row * W + NB * 3) * 4, d = this.data, l = (row * W + LAST) * 4, known = this.placed[row] === this.turn - 1 && Math.abs(d[o] - x) + Math.abs(d[o + 2] - z) < 1; d[l] = known ? d[o] : x; d[l + 1] = known ? d[o + 1] + H(d[o], d[o + 2]) - H(x, z) : y; d[l + 2] = known ? d[o + 2] : z; this.placed[row] = this.turn; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = scale; d[o + 4] = Math.cos(yaw); d[o + 5] = Math.sin(yaw); d[o + 6] = wide; d[o + 7] = layer; }
  /** The dark under both feet of the person in this row, and a wide faint one below the body. k: 0..1, how much of it is left at this distance. */
  stand(row, b, k, sit, push) { const o = (row * W + NB * 3) * 4, d = this.data, B = row * W * 4, X = d[o], Y = d[o + 1] + .036, Z = d[o + 2], s = d[o + 3], c = d[o + 4], q = d[o + 5], w = s * d[o + 6], J = b.J; let mx = 0, mz = 0; const at = (i, r) => { const e = B + i * 12 + r * 4, j = J[i]; return d[e] * j[0] + d[e + 1] * j[1] + d[e + 2] * j[2] + d[e + 3]; };
    for (const i of [16, 20]) { const ax = at(i, 0), az = at(i, 2), tx = at(i + 1, 0), tz = at(i + 1, 2), up = Math.max(0, Math.min(at(i, 1) - J[i][1], at(i + 1, 1) - J[i + 1][1])), l = 1 / (1 + up * 14), x = (ax * .35 + tx * .65) * w, z = (az * .35 + tz * .65) * w; mx += x / 2; mz += z / 2; this.under.put(X + c * x - q * z, Y, Z + q * x + c * z, Math.atan2(d[o + 5], d[o + 4]) + Math.atan2(tx - ax, az - tz), .085 + up * .3, .185 + up * .3, .78 * k * l * l); }
    this.under.put(X + c * mx - q * mz, Y - .002, Z + q * mx + c * mz, Math.atan2(q, c), .36, sit ? .3 : .42, .34 * k); if (push) { const z = -.78; this.under.put(X - q * z, Y - .002, Z + c * z, Math.atan2(q, c), .42, .62, .6 * k); } }
  /** pal: 11 times [r, g, b, roughness] in linear light: slots, then two colours for held things. */
  colours(row, pal) { this.data.set(pal, (row * W + PAL) * 4); }
  end() { this.wardrobe?.update(); const u = this.under; u.visible = u.count > 0; if (u.count) { u.instanceMatrix.clearUpdateRanges(); u.instanceMatrix.addUpdateRange(0, u.count * 16); u.instanceMatrix.needsUpdate = true; u.instanceColor.clearUpdateRanges(); u.instanceColor.addUpdateRange(0, u.count * 3); u.instanceColor.needsUpdate = true; } this.#posesPending = true; this.use(this.main); this.visible = this.main.n > 0 && this.material.visible; }
  copy() { return this; } raycast() {} computeBoundingSphere() {} computeBoundingBox() {}
}
