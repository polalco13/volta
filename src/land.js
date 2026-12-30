// The lie of the land. The game itself is flat (road y = 0, pavement .12 everywhere); this file adds the height of the ground when things are drawn. Read docs/LAND.md first.
// Import it before anything that builds a shader: src/light/chunks.js does.
import * as THREE from 'three';
import { unpack, heightOf, cutOn, BEND } from './land-grid.js';
export { compact } from './land-grid.js';

/** ?flat in the address: the town as flat as a table, to compare. */
export const FLAT = typeof location !== 'undefined' && /[?&]flat\b/.test(location.search);
const TILT = 200, none = () => ({ x0: -16, z0: -16, step: 16, nx: 3, nz: 3, h: new Float32Array(9) });
let G = none();

const picture = (nx, nz, a) => { const t = new THREE.DataTexture(a, nx, nz, THREE.RGIntegerFormat, THREE.UnsignedShortType); t.internalFormat = 'RG16UI'; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.unpackAlignment = 4; t.needsUpdate = true; return t; };
/** For a ShaderMaterial of one's own that uses LAND: put these among its uniforms. Everything built into three.js has them already. */
export const landUniforms = { lLand: { value: picture(3, 3, new Uint16Array(18).map((_, i) => i & 1 ? 0x8080 : 1280)) }, lLandG: { value: new THREE.Vector4(-16, -16, 1 / 16, 0) } };

/** Reads public/data/land.json. Until then, and with ?flat, the land is flat at nought. */
export async function loadLand(url = './data/land.json') {
  if (FLAT) return; const r = await fetch(url); if (!r.ok) throw new Error('land ' + r.status); set(await unpack(await r.json()));
}
export function set(g) {
  G = g; const { nx, nz, h, step: STEP } = g, a = new Uint16Array(nx * nz * 2), at = (i, j) => h[Math.min(nz - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))], byte = v => Math.min(255, Math.max(0, Math.round(v * TILT) + 128));
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 2; a[k] = Math.round((h[j * nx + i] + 20) * 64); a[k + 1] = byte((at(i + 1, j) - at(i - 1, j)) / (2 * STEP)) << 8 | byte((at(i, j + 1) - at(i, j - 1)) / (2 * STEP)); }
  landUniforms.lLand.value.dispose(); landUniforms.lLand.value = picture(nx, nz, a); landUniforms.lLandG.value.set(g.x0, g.z0, 1 / STEP, 0);
}
/** A stage of its own (an interview, a studio) has no hills: while the city sleeps, the land is flat at nought for everything. asleep(false) brings it back as it was. */
let kept = null; const bare = picture(3, 3, new Uint16Array(18).map((_, i) => i & 1 ? 0x8080 : 1280));
export function asleep(on) { const U = landUniforms; if (on && !kept) { kept = [G, U.lLand.value, U.lLandG.value.clone()]; G = none(); U.lLand.value = bare; U.lLandG.value.set(-16, -16, 1 / 16, 0); } else if (!on && kept) { [G, U.lLand.value] = kept; U.lLandG.value.copy(kept[2]); kept = null; } }
/** The grid of heights itself, for a worker. */
export const grid = () => G;
/** Height of the ground in metres at world x, z. */
export const H = (x, z) => heightOf(G, x, z);
/** How steeply the ground rises along a unit direction, measured over `reach` metres to either side: .1 is ten in a hundred. */
export const rise = (x, z, dx, dz, reach = 3) => (H(x + dx * reach, z + dz * reach) - H(x - dx * reach, z - dz * reach)) / (2 * reach);
/** Lowest and highest ground within r metres. */
export function span(x, z, r) {
  let lo = H(x, z), hi = lo; const { nx, nz, h, step: STEP } = G, s = Math.max(1, Math.floor(r / STEP / 10)), i0 = Math.max(0, Math.floor((x - r - G.x0) / STEP)), i1 = Math.min(nx - 1, Math.ceil((x + r - G.x0) / STEP)), j0 = Math.max(0, Math.floor((z - r - G.z0) / STEP)), j1 = Math.min(nz - 1, Math.ceil((z + r - G.z0) / STEP));
  for (let j = j0; j <= j1; j += s) for (let i = i0; i <= i1; i += s) { const v = h[j * nx + i]; if (v < lo) lo = v; if (v > hi) hi = v; } return [lo, hi];
}
/** Where a ray from o along d meets the ground: [x, z], or null. */
export function strike(o, d) {
  if (d.y >= 0) return null; let a = 0, b = (o.y + 1) / -d.y; for (let t = 0, s = Math.max(2, b / 400); t < b; t += s) { if (o.y + d.y * t < H(o.x + d.x * t, o.z + d.z * t)) { b = t; break; } a = t; }
  for (let i = 0; i < 20; i++) { const t = (a + b) / 2; if (o.y + d.y * t < H(o.x + d.x * t, o.z + d.z * t)) b = t; else a = t; } return [o.x + d.x * b, o.z + d.z * b];
}

// ---------- in the shaders
/** landAt(xz): the height; landSlope(xz): how it rises to the east and to the south, without the edges of the triangles, for light. */
export const LAND = /* glsl */`
#ifndef LAND_PARS
#define LAND_PARS
uniform highp usampler2D lLand; uniform highp vec4 lLandG;
float landAt(highp vec2 p) { highp vec2 q = clamp((p - lLandG.xy) * lLandG.z, vec2(0.), vec2(textureSize(lLand, 0)) - 1.001); ivec2 c = ivec2(q); highp vec2 f = q - vec2(c); highp float a = float(texelFetch(lLand, c, 0).r), m = float(texelFetch(lLand, c + (f.x > f.y ? ivec2(1, 0) : ivec2(0, 1)), 0).r), e = float(texelFetch(lLand, c + 1, 0).r); return (a + (m - a) * max(f.x, f.y) + (e - m) * min(f.x, f.y)) / 64. - 20.; }
vec2 landTilt(ivec2 c) { uint v = texelFetch(lLand, c, 0).g; return (vec2(float(v >> 8u), float(v & 255u)) - 128.) / ${TILT}.; }
vec2 landSlope(highp vec2 p) { highp vec2 q = clamp((p - lLandG.xy) * lLandG.z, vec2(0.), vec2(textureSize(lLand, 0)) - 1.001); ivec2 c = ivec2(q); vec2 f = q - vec2(c); return mix(mix(landTilt(c), landTilt(c + ivec2(1, 0)), f.x), mix(landTilt(c + ivec2(0, 1)), landTilt(c + 1), f.x), f.y); }
#endif
`;
// Which height a vertex takes is a matter of its material:
//   nothing said    the ground at the origin of the object or of its copy: things stand upright and whole
//   LAND_EACH       the ground at the vertex itself: whatever lies on the ground
//   LAND_OWN        what the shader says in `landOwn` (a float), worked out before <project_vertex>
//   LAND_BASE       its matrix is lifted already (on the processor); for heavy things that never move, because it asks the graphics card for nothing
//   LAND_NONE       no height: sky, sea, things that know their true height
const C = THREE.ShaderChunk, swap = (k, a, b) => { if (!C[k].includes(a)) throw new Error('land: three.js changed ' + k); C[k] = C[k].replace(a, b); };
C.common += LAND + 'varying highp float vLand;\n#define landEye (cameraPosition - vec3(0., vLand, 0.))\n'; // vLand: how far this point was lifted. True height less vLand is the height above the street, by which all the rules of light and dirt go
C.cube_vert = '#define LAND_NONE\n' + C.cube_vert; // the cube on which three.js filters the sky stands nowhere: lifted, or taken for out of the picture (kind), it left the whole city without the light of the sky
swap('project_vertex', 'mvPosition = modelViewMatrix * mvPosition;', /* glsl */`
#if defined(LAND_NONE)
  vLand = 0.;
#elif defined(LAND_BASE)
  vLand = modelMatrix[3].y;
#elif defined(LAND_EACH)
  vLand = landAt((modelMatrix * mvPosition).xz);
#elif defined(LAND_OWN)
  vLand = landOwn;
#else
  { vec4 lO = vec4(0., 0., 0., 1.);
  #ifdef USE_BATCHING
    lO = batchingMatrix * lO;
  #endif
  #ifdef USE_INSTANCING
    lO = instanceMatrix * lO;
  #endif
    vLand = landAt((modelMatrix * lO).xz); }
#endif
mvPosition = modelViewMatrix * mvPosition;
#ifndef LAND_BASE
mvPosition.xyz += viewMatrix[1].xyz * vLand;
#endif`); // the model and the eye are multiplied on the processor, in double precision, so that hands near the eye do not tremble
swap('worldpos_vertex', 'worldPosition = modelMatrix * worldPosition;', 'worldPosition = modelMatrix * worldPosition;\n#ifndef LAND_BASE\nworldPosition.y += vLand;\n#endif\n');
C.defaultnormal_vertex += /* glsl */`
#ifdef LAND_EACH
{ vec4 lP = vec4(position, 1.);
  #ifdef USE_INSTANCING
    lP = instanceMatrix * lP;
  #endif
  vec2 lT = landSlope((modelMatrix * lP).xz); transformedNormal -= (viewMatrix * vec4(lT.x, 0., lT.y, 0.)).xyz * dot(transformedNormal, viewMatrix[1].xyz); }
#endif
`;
{ const clone = THREE.UniformsUtils.clone; THREE.UniformsUtils.clone = s => Object.assign(clone(s), landUniforms); } // uniforms are copied when a material is first compiled: every copy gets the same shared objects

export const HEIGHT_KIND = { origin: 0, each: 1, own: 2, absolute: 3 };
const say = (m, k) => { const d = m.defines ??= {}; for (const q of ['LAND_EACH', 'LAND_OWN', 'LAND_BASE', 'LAND_NONE']) delete d[q]; if (k) d[k] = ''; m.landKind = { LAND_EACH: HEIGHT_KIND.each, LAND_OWN: HEIGHT_KIND.own, LAND_BASE: HEIGHT_KIND.absolute, LAND_NONE: HEIGHT_KIND.absolute }[k] || HEIGHT_KIND.origin; m.needsUpdate = true; return m; };
/** This material lies on the ground: every vertex takes the height under it. Cut its triangles with cut() first if they are larger than a metre or two. */
export const lies = m => say(m, 'LAND_EACH');
/** This material's shader sets `landOwn` itself. */
export const owns = m => say(m, 'LAND_OWN');
/** Its mesh stands on H(x, z) by its own matrix. Give the mesh baseDepth() as customDepthMaterial if it throws a shadow. */
export const based = m => say(m, 'LAND_BASE');
let dark; export const baseDepth = () => dark ??= based(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
/** This material knows true heights already. */
export const aloof = m => say(m, 'LAND_NONE');
export const kind = m => { const q = Array.isArray(m) ? m[0] : m; return q?.landKind || (q?.vertexShader === C.cube_vert ? HEIGHT_KIND.absolute : HEIGHT_KIND.origin); };
/** Its shadow must follow the ground too: the depth material for a mesh whose own material lies on it. */
let depth; export const lyingDepth = () => depth ??= lies(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));

// ---------- what the processor must know: which things are in the picture
export const screen = { ask: null };
{ const F = THREE.Frustum.prototype, S = new THREE.Sphere();
  F.intersectsObject = function (o) {
    const visible = screen.ask?.(o, this); if (visible !== undefined) return visible; if (o.crowd || o.isBatchedMesh && o.userData.fixed) return true;
    let b = o.boundingSphere; if (b === null) { o.computeBoundingSphere(); b = o.boundingSphere; } if (b === undefined) { const g = o.geometry; if (g.boundingSphere === null) g.computeBoundingSphere(); b = g.boundingSphere; }
    S.copy(b).applyMatrix4(o.matrixWorld); const k = kind(o.material), e = o.matrixWorld.elements; if (k === 3 || FLAT) return this.intersectsSphere(S);
    if (!k && !o.isInstancedMesh && !o.isBatchedMesh) { S.center.y += H(e[12], e[14]); return this.intersectsSphere(S); }
    const c = S.center, q = o.userData.land; if (q && q[0] === c.x && q[1] === c.z && q[2] === S.radius && q[5] === G) { c.y += q[3]; S.radius += q[4]; return this.intersectsSphere(S); }
    if (!(S.radius < 1e5)) return true; const [lo, hi] = span(c.x, c.z, S.radius); o.userData.land = [c.x, c.z, S.radius, (lo + hi) / 2, (hi - lo) / 2, G]; c.y += (lo + hi) / 2; S.radius += (hi - lo) / 2; return this.intersectsSphere(S);
  };
  const B = THREE.BatchedMesh.prototype, get = B.getMatrixAt, before = B.onBeforeRender; let drawing = false; // three.js asks each copy for its place when it sorts and culls them
  B.getMatrixAt = function (i, m) { get.call(this, i, m); if (drawing) { const e = m.elements; e[13] += H(e[12], e[14]); } return m; };
  B.onBeforeRender = function (...a) { drawing = !FLAT && !kind(this.material); try { return before.apply(this, a); } finally { drawing = false; } }; }

/** Something in several pieces that turn on their own (a bike, a landmark with a wheel) stands on one height, that of its root, and its lamps rise with it. Without this each piece would take the ground under its own middle. */
export function whole(root) {
  if (FLAT || root.userData.whole) return root; root.userData.whole = true;
  root.updateMatrixWorld = function () { THREE.Object3D.prototype.updateMatrixWorld.call(this, true); const e = this.matrixWorld.elements, h = H(e[12], e[14]); if (kind(this.material) !== 3) this.traverse(o => { const m = o.matrixWorld.elements; if (o.isLight) { m[13] += h; const t = o.target; if (t?.parent) lifted(t, h); } else if (o !== this && (o.isMesh || o.isPoints || o.isLine || o.isSprite)) { const d = h - H(m[12], m[14]); m[13] += d; } }); };
  return root;
}
const lifted = (t, h) => { t.updateWorldMatrix(true, false); t.matrixWorld.elements[13] += h; };
/** How something on wheels stands at x, z, heading for the compass bearing yaw: its axles `reach` metres before and behind, its wheels `half` metres to either side (0: it leans by itself). Moves a matrix of the flat town to the true place; take the ground under the result off again with sink(). */
export function stance(x, z, yaw, reach, half, out = new THREE.Matrix4()) {
  const fx = Math.sin(yaw), fz = -Math.cos(yaw), a = H(x + fx * reach, z + fz * reach), b = H(x - fx * reach, z - fz * reach), f = (a - b) / (2 * reach), r = half ? rise(x, z, -fz, fx, half) : 0;
  let nx = -(f * fx - r * fz), ny = 1, nz = -(f * fz + r * fx); const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; const k = 1 / (1 + ny), m00 = 1 - nx * nx * k, m02 = -nx * nz * k, m22 = 1 - nz * nz * k; // the shortest turn that brings the upright onto the slope
  return out.set(m00, nx, m02, x - m00 * x - m02 * z, -nx, ny, -nz, (a + b) / 2 + nx * x + nz * z, m02, nz, m22, z - m02 * x - m22 * z, 0, 0, 0, 1);
}
/** Takes the height that the shader will add off a matrix (sixteen numbers) that is in its true place. */
export const sink = e => { e[13] -= H(e[12], e[14]); return e; };

// ---------- the eye
const soft = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The height the eye is lifted by. The game keeps its camera over the flat town; only while something is drawn does it go up. From the saddle it is the height of the bike, on foot that of the ground below, from the air that of the country round about. */
export function under(cam) {
  if (FLAT) return 0; if (cam.userData.seat !== undefined) return cam.userData.seat; /* a seat high over a slope: src/tibidabo/rides.js */ if (cam.userData.hold !== undefined) return cam.userData.hold; /* the pigeon says itself how high the land under it is */ const { x, y, z } = cam.position, r = cam.userData.rider; let h = H(x, z); const up = soft(y, 25, 140); if (up > 0) { let s = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) s += H(x + i * 150, z + j * 150); h += (s / 25 - h) * up; }
  if (r) h += (r.h - h) * (1 - soft(Math.hypot(x - r.x, y - 1.6, z - r.z), 7, 30)); return h;
}
/** Lifts the camera; returns what to give to lower() afterwards. */
export function lift(cam) { if (!FLAT) refine(cam.position.x, cam.position.z, cam.position.y > 60); const h = under(cam); cam.position.y += h; cam.updateMatrixWorld(); return h; }
export function lower(cam, h) { cam.position.y -= h; cam.updateMatrixWorld(); }

// ---------- cutting (the sums are in land-grid.js)
/** cutOn() with the land of the game. */
export const cut = (P, I, more = {}, ...r) => FLAT ? { P, I, more } : cutOn(G, P, I, more, ...r);

// Two workers cut the ground, so that no frame waits for it. What the rider needs now goes before what a far cell needs.
let hands = null; const jobs = [];
const next = w => { const j = jobs.shift(); w.job = j; if (j) w.postMessage(j.ask); };
function crew() {
  if (hands && hands.land === G) return hands; hands ??= [0, 1].map(() => { const w = new Worker(new URL('./land-worker.js', import.meta.url), { type: 'module' }); w.job = null; w.onmessage = e => { const j = w.job; next(w); j.done(e.data); }; w.onerror = e => console.error('land: ' + e.message); return w; });
  hands.land = G; for (const w of hands) w.postMessage({ land: G }); return hands;
}
/** compact() if `tidy`, then cut(), beside the game. P, N: corners and normals. -> a promise of { P, N, I, T }, T the corners' list before the cut. */
export function cutBeside(P, N, I, ox, oz, tol, rim, tidy, now) {
  if (FLAT) return Promise.resolve({ P, N, I, T: I }); const W = crew(); return new Promise(done => { const j = { ask: { P, N, I, ox, oz, tol, rim, tidy }, done }; if (now) jobs.unshift(j); else jobs.push(j); const w = W.find(w => !w.job); if (w) next(w); });
}
/** More points on a flat line [x, z, x, z, ...] wherever the ground bends away from it. */
export function follow(l, tol = BEND) {
  if (FLAT) return l; const out = [l[0], l[1]], add = (x, z, X, Z, n) => { const dx = X - x, dz = Z - z, h = H(x, z), dh = H(X, Z) - h, S = G.step; let best = tol, at = -1; for (let f = 0; f < 3; f++) { const u = (f === 0 ? x : f === 1 ? z : x - z) / S, d = (f === 0 ? dx : f === 1 ? dz : dx - dz) / S; if (Math.abs(d) < 1e-6) continue; for (let k = Math.ceil(Math.min(u, u + d)), e = Math.max(u, u + d); k <= e; k++) { const t = (k - u) / d; if (t < 1e-3 || t > .999) continue; const b = Math.abs(H(x + dx * t, z + dz * t) - h - dh * t); if (b > best) { best = b; at = t; } } } if (at >= 0 && n < 24) { const mx = x + dx * at, mz = z + dz * at; add(x, z, mx, mz, n + 1); add(mx, mz, X, Z, n + 1); } else out.push(X, Z); };
  for (let i = 2; i < l.length; i += 2) add(l[i - 2], l[i - 1], l[i], l[i + 1], 0); return out;
}

// ---------- far off the ground is cut coarsely; round the rider each tile gets a fine shape, made when it comes near and thrown away again
const NEAR = 80, COARSE = .05, tiles = new Map(), ripe = []; let at = [1e9, 1e9];
/** A tile of ground whose corner is at x, z, `size` metres wide. shape(tol) promises its geometry; the mesh starts with the coarse one. Call it when the mesh is in the picture, not before. */
export function tile(mesh, x, z, size, shape) { if (FLAT) return; tiles.set(mesh, { mesh, x, z, size, shape, coarse: mesh.geometry, fine: null, asked: false }); at[0] = 1e9; }
/** To be called when a tile's mesh is taken out for good. */
export function untile(mesh) { const q = tiles.get(mesh); if (!q) return; mesh.geometry = q.coarse; q.fine?.dispose(); q.fine = null; tiles.delete(mesh); }
export const coarse = COARSE;
const away = (q, x, z) => Math.hypot(Math.max(q.x - x, 0, x - q.x - q.size), Math.max(q.z - z, 0, z - q.z - q.size));
function refine(x, z, high) {
  if (ripe.length) { const [q, g] = ripe.shift(); q.asked = false; if (tiles.get(q.mesh) !== q || away(q, at[0], at[1]) > NEAR * 2) g.dispose(); else { q.fine = g; g.boundingSphere ??= q.coarse.boundingSphere; q.mesh.geometry = g; } } // one a frame: it goes to the graphics card at once
  if (high || Math.abs(x - at[0]) + Math.abs(z - at[1]) < 6) return; at = [x, z]; const L = [];
  for (const q of tiles.values()) { const d = away(q, x, z); if (d < NEAR) { if (!q.fine && !q.asked) L.push([d, q]); } else if (q.fine && d > NEAR * 2) { q.mesh.geometry = q.coarse; q.fine.dispose(); q.fine = null; } }
  L.sort((a, b) => b[0] - a[0]); for (const [, q] of L) { q.asked = true; q.shape(BEND).then(g => ripe.push([q, g])); } // the nearest is asked last and so goes first
}

/** Is a finer shape for some tile still on its way? The film waits for all of them, or the ground would move under the first pictures of a shot. */
export const unripe = () => ripe.length > 0 || [...tiles.values()].some(q => q.asked);

/** The same for a finished geometry of plain float attributes; changes it and gives it back. */
export function cutGeometry(g, ox = 0, oz = 0) {
  if (FLAT) return g; const a = g.attributes, I = g.index ? g.index.array : Uint32Array.from({ length: a.position.count }, (_, i) => i), more = {}; for (const k in a) if (k !== 'position') more[k] = [a[k].array, a[k].itemSize]; const r = cut(a.position.array, I, more, ox, oz); if (r.P.length === a.position.array.length && r.I.length === I.length) return g;
  for (const k in a) { const [q, s] = k === 'position' ? [r.P, 3] : r.more[k], T = a[k].array.constructor; g.setAttribute(k, new THREE.BufferAttribute(T === Float32Array ? q : T.from(q, v => Math.round(v)), s, a[k].normalized)); } g.setIndex(new THREE.BufferAttribute(r.P.length / 3 > 65535 ? new Uint32Array(r.I) : new Uint16Array(r.I), 1)); g.boundingSphere = g.boundingBox = null; return g;
}
