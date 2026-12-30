// The beaches: what is drawn. Their shape comes from sand.js, by way of cells-worker.js.
import * as THREE from 'three';
import { patch } from './shade.js';
import { WAVES } from '../beach/waves.js';
import { scan as sand } from '../art/library.js'; import { BCN } from '../city.js';

/** Shows the beaches of one cell. All blocks share their corners; each is a mesh, so that a beach behind you costs nothing. */
export function beach({ pos, nor, ad, blocks }, mat, put) {
  const at = { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nor, 3), aD: new THREE.BufferAttribute(ad, 1) };
  for (const { index, box } of blocks) { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(index, 1)); g.boundingBox = new THREE.Box3(new THREE.Vector3(...box.slice(0, 3)), new THREE.Vector3(...box.slice(3))); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; put(m); }
}

/** The relief is a scan of trodden sand, laid twice at different angles so that no hollow comes back. High: metres from the deepest hollow to the highest rim. */
const HIGH = .085, HEAD = `${WAVES}
  uniform sampler2D tTrod, tTrodUp, tGrain, tGrainUp; float gLit = 1., gOpen = 1.;
  const mat2 TA = mat2(.891, .454, -.454, .891), TB = mat2(-.588, .809, -.809, -.588);
  float mask(vec2 w) { return smoothstep(.40, .60, textureLod(tN, w / 11., 0.).r); }
  float high(vec2 w, float m, float l) { float a = m < .99 ? textureLod(tTrodUp, TA * w / 3.5, l).b : 0., b = m > .01 ? textureLod(tTrodUp, TB * w / 4.1 + .37, l).b : 0.; return mix(a, b, m); }
  vec2 lean(vec4 t) { vec2 n = t.rg * 2. - 1.; return n / sqrt(max(.12, 1. - dot(n, n))); }
  /** The tractor that sieves the beach at night drives along the water: two tyres with chevrons and a combed band between them. x: how deep, yz: slope. */
  vec3 tracks(float d, vec2 w, float px) { float al = dot(w, vec2(.55, -.835)), out0 = 0., dip = 0., sl = 0.; for (int i = 0; i < 2; i++) { float at = i == 0 ? 15.5 : 31., c = d - at - 2.2 * sin(al * .013 + float(i) * 2.1) - .5 * sin(al * .047), on = smoothstep(.40, .55, texture2D(tN, vec2(al / 160., float(i) * .37 + .1)).r); if (abs(c) > 1.7) continue; float tyre = smoothstep(.26, .20, abs(abs(c) - 1.15)), k = (abs(c) - 1.15), lug = sin((al + abs(k) * .8) * 34.), comb = smoothstep(.95, .85, abs(c)); dip += on * tyre * (.6 + .4 * smoothstep(-.2, .4, lug)); out0 += on * (tyre * cos((al + abs(k) * .8) * 34.) * .55 * smoothstep(.05, .015, px) ); sl += on * comb * cos(c * 62.) * .22 * smoothstep(.03, .008, px); } return vec3(dip, out0, sl); }`;

/** vD: metres to the water's edge. */
const SAND = `
  vec2 w = vP.xz; vec3 eye = landEye - vP; float far = length(eye), px = length(fwidth(w)), lod = max(0., log2(px * 300.)), kd = 9.; vec4 n1 = texture2D(tN, w / 61.), n2 = texture2D(tN, w / 13.), n3 = texture2D(tN, w / 2.3), n4 = texture2D(tN, w / .61);
  float d = vD, wetTo = 4.9 + (n2.r - .5) * 1.5 + (n3.r - .5) * .4, damp = smoothstep(wetTo + .5, wetTo - .25, d), dry = 1. - damp, near = smoothstep(34., 9., far), firm = smoothstep(wetTo + 2.2, wetTo + .2, d), deep = mix(1., .16, firm) * mix(.55, 1., smoothstep(6., 16., d));
  float m = mask(w), H = ${HIGH.toFixed(3)} * deep; vec3 look = eye / far;
  if (uFine > .5 && near > .02 && look.y > .02) { vec2 way = look.xz / max(look.y, .16) * H * near; float layer = 1., step1 = 1. / 9., up = 0.; vec2 p = w - way * .5; for (int i = 0; i < 9; i++) { up = high(p + way * layer, m, lod); if (up >= layer) break; layer -= step1; } float was = high(p + way * (layer + step1), m, lod) - layer - step1, now = up - layer; layer += step1 * clamp(now / max(now - was, 1e-4), 0., 1.); w = p + way * clamp(layer, 0., 1.); }
  vec2 ua = TA * w / 3.5, ub = TB * w / 4.1 + .37; vec4 ra = texture2D(tTrodUp, ua), rb = texture2D(tTrodUp, ub), ga = texture2D(tGrainUp, w / 1.1); float up = mix(ra.b, rb.b, m); vec2 t = mix(lean(ra) * TA, lean(rb) * TB, m) * deep;
  vec3 tr = d > 11. ? tracks(d, w, px) : vec3(0.); t = mix(t, t * .35, clamp(tr.x, 0., 1.)) + (tr.y * vec2(.55, -.835) + tr.z * vec2(.835, .55)) * .55; up -= tr.x * .12; t += lean(ga) * .34 * smoothstep(9., 2., far) * mix(1., .5, damp);
  t += (vec2(texture2D(tN, w / 5.3 + vec2(.02, 0.)).r, texture2D(tN, w / 5.3 + vec2(0., .02)).r) - texture2D(tN, w / 5.3).r) * 2.6 * dry;
  gOpen = mix(1., .52 + .62 * up, dry * near * .9 + .1 * dry);
  #if NUM_DIR_LIGHTS > 0
  if (near > .02 && dry > .02) { vec3 L = (vec4(directionalLights[0].direction, 0.) * viewMatrix).xyz; float lx = length(L.xz); vec2 way = L.xz / max(lx, 1e-3); float rise = L.y / max(lx, 1e-3), shut = 0.; for (int i = 1; i < 7; i++) { float r = .018 * float(i * i) * .55 + .012, over = (high(w + way * r, m, lod) - up) * H - r * rise; shut = max(shut, over / (.004 + r * .06)); } gLit = 1. - clamp(shut, 0., 1.) * near * dry * .92; }
  #endif
  vec3 ca = texture2D(tTrod, ua).rgb, cb = texture2D(tTrod, ub).rgb, cg = texture2D(tGrain, w / 1.1).rgb; vec3 c = mix(ca, cb, m); c = mix(c, c * cg / vec3(.52, .38, .20), mix(.18, .62, smoothstep(24., 3., far)) * (.55 + .7 * n2.g)); c = mix(vec3(dot(c, vec3(.36, .42, .22))), c, .80) * vec3(.84, .80, .80) * mix(vec3(.84, .82, .79), vec3(1.10, 1.09, 1.08), smoothstep(.3, .7, n1.r * .5 + n2.r * .5));
  c = mix(c, vec3(.50, .47, .42), step(.9965, hs(floor(w * 70.))) * smoothstep(.007, .002, px) * .8);
  c *= mix(vec3(1.), vec3(.455, .44, .435), damp); c *= 1. - .10 * smoothstep(1.6, .0, abs(d - wetTo - .3)) * dry;
  { vec2 q = w * mat2(.55, -.835, .835, .55); float strew = smoothstep(1.5, .1, abs(d - 6.6 - (n2.r - .5) * 3.4)) * smoothstep(.40, .62, n1.g * .4 + n2.b * .6), fibre = max(1. - abs(texture2D(tN, q / vec2(.9, .16) + n3.rg * .5).r - .5) * 14., 1. - abs(texture2D(tN, q.yx / vec2(.7, .13) + n3.gb * .6).g - .5) * 15.); float weed = strew * smoothstep(.35, .9, fibre) * smoothstep(.36, .60, n3.r * .6 + n4.g * .4); c = mix(c, vec3(.040, .026, .013) * (.6 + 1.1 * n4.b), weed * .7); }
  float since = d < 5.6 ? dryFor(d + (texture2D(tN, w / 7.).r - .5) * -1.5, w, uTime) : 1., film = d < 5.6 ? smoothstep(.62, .04, since) : 0., rim = 0.; if (d < 5.6 && since > .0) { float ph = wavePhase(0., w, uTime) - .5, k = floor(ph), top = .8 + 3.5 * wavePower(k, w) + (texture2D(tN, w / 7.).r - .5) * 1.5, s = ph - k; rim = smoothstep(.34, .42, s) * smoothstep(1., .62, s) * smoothstep(.16, .0, abs(d - top + (n3.r - .5) * .3)) * smoothstep(.42, .60, n4.r * .5 + texture2D(tN, w / .23).g * .5); }
  c = mix(c, c * vec3(.86, .93, .94), film * .7); c = mix(c, vec3(.62, .62, .58), rim * .75);
  diffuseColor.rgb = c; gRough = mix(mix(.97, .56, damp), .07, film * (1. - rim)); vec3 nw = normalize((vec4(normalize(vNormal), 0.) * viewMatrix).xyz); t *= mix(1., .45, damp) * (1. - .94 * film); gN = normalize(nw + vec3(t.x, 0., t.y) * mix(.85, 1., near)); gGloss = 0.;
  if (uWet > .01) { diffuseColor.rgb *= mix(1., .58, uWet * dry); gRough = mix(gRough, .55, uWet * dry); }`;
/** Hollows lie in their own shade: gLit is what the sun reaches, gOpen how much sky they see. */
const LIGHT = `#include <lights_fragment_maps>
  reflectedLight.directDiffuse *= gLit; irradiance *= gOpen;`;
const blank = () => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); t.needsUpdate = true; return t; };
export function sandMat() {
  const scan = BCN ? sand : blank; /* no beach, no pictures of sand */ const uniforms = { tTrod: { value: scan('sand-trodden', 'colour') }, tTrodUp: { value: scan('sand-trodden', 'relief') }, tGrain: { value: scan('sand-grain', 'colour') }, tGrainUp: { value: scan('sand-grain', 'relief') } };
  return patch(new THREE.MeshStandardMaterial(), 'sand', { level: true, vary: 'varying float vD;', vhead: 'attribute float aD;', vert: 'vD = aD;', uniforms, colour: SAND, head: HEAD, light: LIGHT });
}
