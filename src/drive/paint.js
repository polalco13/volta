import * as THREE from 'three';
import { U } from '../data.js';
import { grains, reflective } from '../kit.js';
import { layerOf, sizeOf } from '../surfaces.js';
import { v } from '../light/pass.js';
import { COLOURS, FINISHES, FINISH_NAMES, KIND, LAMPS, PANES } from './finishes.js';
import { AROUND, SEE_AROUND } from './reflect.js';
import { dentUniforms, writeDents } from './dents.js';

/** What all parts of one car share: `lit`, how strongly each lamp burns; `dirt`, 0 to 1; `at`, where the car is (x, height of the road, z) and `ahead`, the way it faces (x, z). */
export const shared = ({ hl, hw }) => ({ lit: v(new Float32Array(LAMPS.length)), spin: v(new Float32Array(4)), dirt: v(.35), at: v(new THREE.Vector3(0, -1e3, 0)), ahead: v(new THREE.Vector2(0, -1)), run: v(0), dents: dentUniforms(hl, hw) });
const ROWS = 4;
const VERTEX = ['#include <common>', '#include <common>\nattribute vec4 aSh; varying vec2 kWheel; varying vec3 kP, kN; varying float kA; flat varying float kI;'], BEGIN = ['#include <begin_vertex>', '#include <begin_vertex>\nkP = position; kN = normal; kWheel = aSh.zw; kA = aSh.x; kI = floor(aSh.y * 255. + .5);'];
const HEAD = `varying vec2 kWheel; varying vec3 kP, kN; varying float kA; flat varying float kI; uniform sampler2D tNz; uniform mediump sampler2DArray tGr; uniform float cDirt, cRun; vec2 kG; float kRo, kFilm;
mat2x3 kFrame(vec3 n, vec2 q) { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), A = cross(b, n), B = cross(n, a); vec2 u = dFdx(q), v = dFdy(q); vec3 T = A * u.x + B * v.x, S = A * u.y + B * v.y; float m = max(dot(T, T), dot(S, S)); m = m == 0. ? 0. : inversesqrt(m); return mat2x3(T * m, S * m); }
vec3 bent(vec3 n, vec2 q, vec2 g) { if (dot(g, g) == 0.) return n; mat2x3 f = kFrame(n, q); return normalize(n - f[0] * g.x - f[1] * g.y); }
vec2 beads(vec2 q, float top, float px) { float k = uWet * smoothstep(.0045, .0012, px); vec2 z = top > .5 ? q : q * vec2(1., .55); z.y -= cRun * (1. - top) * .3; vec4 d = texture(tGr, vec3(z * 3.6, 0.)), e = texture(tGr, vec3(q * 8., 0.)); vec2 u = (d.ba - .5) * .9 + (e.ba - .5) * .4, s = (texture(tGr, vec3(q.x * 7., (kP.y + cRun) * .45, 0.)).ba - .5) * (1. - top); return (u * smoothstep(.012, .05, dot(u, u)) + s * vec2(.22, .05)) * k; }
`;
const PLACE = 'vec3 kz = abs(kN); vec2 kQ = kz.y > kz.x && kz.y > kz.z ? kP.xz : kz.x > kz.z ? kP.zy : kP.xy; float kPx = max(length(dFdx(kP)), length(dFdy(kP))), kNr = 1. - smoothstep(.0025, .009, kPx); kG = vec2(0.); kFilm = 0.;\n';
/** What the car stands in front of, for the mirrored light: the live cube, and under the car the dark road, which the cube cannot know because the car itself is left out of it. */
const MIRROR = `${SEE_AROUND}
uniform vec3 cCar; uniform vec2 cAhead;
float beneath(vec3 p, vec3 R) { float down = -R.y; if (down < .004) return 1.; float t = max(p.y - cCar.y, 0.) / down; if (t > 9.) return 1.; vec2 g = (p + R * t).xz - cCar.xz, o = vec2(dot(g, vec2(-cAhead.y, cAhead.x)), dot(g, cAhead)), e = abs(o) - vec2(.80, 2.12); float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.); return mix(1., .07 + .93 * smoothstep(-.35, .75, d), smoothstep(9., 5., t)); }
vec3 seen(vec3 was, vec3 p, vec3 n, float rough) { vec3 R = reflect(-normalize(cameraPosition - p), n); vec4 s = carSee(p, R, max(0., 1.2 + log2(max(rough, .02) * 2.2) * 1.35 + 5.2 * rough)); if (s.a < .0006) s.rgb = min(s.rgb, vec3(5.)); return mix(was, s.rgb * beneath(p, R), cOn); }`;
const LOOK_ROUND = `#if defined(RE_IndirectSpecular)
{ vec3 cP = lW + vec3(0., vLand, 0.); mat3 cV = mat3(viewMatrix); if (cOn > 0.) {
  if (material.roughness < .62) radiance = mix(seen(radiance, cP, normalize(geometryNormal * cV), material.roughness), radiance, smoothstep(.36, .62, material.roughness));
  #ifdef USE_CLEARCOAT
    clearcoatRadiance = seen(clearcoatRadiance, cP, normalize(geometryClearcoatNormal * cV), material.clearcoatRoughness);
  #endif
} }
#endif
#include <lights_fragment_end>`;
/** Corners get less light from all round. Light that is thrown back and forth between pale faces comes out again, so a white shut line is less dark than a black one. */
const SHADE = `{ float a = kA, nv = saturate(dot(geometryNormal, geometryViewDir)); vec3 back = clamp(diffuseColor.rgb, 0., .9); reflectedLight.indirectDiffuse *= a / (1. - back * (1. - a)); float so = computeSpecularOcclusion(nv, a, material.roughness); reflectedLight.indirectSpecular *= so;
  #ifdef USE_CLEARCOAT
    clearcoatSpecularIndirect *= computeSpecularOcclusion(saturate(dot(geometryClearcoatNormal, geometryViewDir)), a, material.clearcoatRoughness);
  #endif
}`;
/** Road dust: what the wheels throw up low on the body and behind them, a little on whatever lies flat. */
const FILM = `{ vec4 a = texture2D(tNz, kQ * .8), b = texture2D(tNz, kQ * 3.1); float low = exp(-max(kP.y - .17, 0.) * 5.2), top = smoothstep(.6, .97, kN.y); kFilm = clamp((low * (.25 + .95 * a.g) + top * (.05 + .16 * b.a * a.r) + (.04 + .12 * a.g) * b.r) * cDirt, 0., .8) * (1. - .5 * uWet); }`;

function dress(m, s, S, { look, normal = '', coat = '', rough = '', metal = '', glow = '', spec = '', last = '', extra = '', glass = null, rigid = false }) {
  if (!rigid) {
    writeDents(s, { own: true, glass, share: m.isMeshPhysicalMaterial ? 1 : .35 });
    Object.assign(s.uniforms, S.dents.u);
  }
  Object.assign(s.uniforms, { ...grains, uWet: U.uWet, uNight: U.uNight, cDirt: S.dirt, cRun: S.run, cCar: S.at, cAhead: S.ahead, ...AROUND, ...m.userData.own });
  s.vertexShader = s.vertexShader.replace(...VERTEX).replace(...BEGIN);
  const put = (a, b) => { if (!s.fragmentShader.includes(a)) throw new Error('paint: three.js changed ' + a); s.fragmentShader = s.fragmentShader.replace(a, () => b); }, after = (n, b) => b && put(`#include <${n}>`, `#include <${n}>\n${b}`);
  put('#include <common>', `#include <common>\nuniform float uWet, uNight;\n${HEAD}\n${extra}`); after('lights_physical_pars_fragment', MIRROR); after('color_fragment', PLACE + look); after('roughnessmap_fragment', rough); after('metalnessmap_fragment', metal); after('normal_fragment_maps', normal); after('clearcoat_normal_fragment_maps', coat); after('emissivemap_fragment', glow); after('lights_physical_fragment', spec);
  put('#include <lights_fragment_end>', LOOK_ROUND); put('#include <aomap_fragment>', SHADE); if (last) put('#include <opaque_fragment>', last);
}
/** kit.reflective() brings the drawn street, which is what one sees while the live cube is off. */
function make(m, S, key, parts) { m.onBeforeCompile = s => dress(m, s, S, parts); m.customProgramCacheKey = () => key; reflective(m); return m; }

const PAINT = {
  extra: 'uniform vec3 cBase; uniform vec4 cHow;\nvec3 flake(vec3 p) { vec3 i = floor(p); return fract(sin(vec3(dot(i, vec3(127.1, 311.7, 74.7)), dot(i, vec3(269.5, 183.3, 246.1)), dot(i, vec3(113.5, 271.9, 124.6)))) * 43758.5453); }',
  look: `${FILM} { float face = abs(dot(normalize(vNormal), normalize(vViewPosition))), n = texture2D(tNz, kQ * .8).g; diffuseColor.rgb = cBase * (.985 + n * .03) * mix(1., mix(1. - cHow.z, 1. + cHow.z * .55, face * face), step(.001, cHow.z)); kRo = .42; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.155, .14, .118), kFilm); }`,
  rough: 'roughnessFactor = mix(kRo, .85, kFilm);', metal: 'metalnessFactor = cHow.x * (1. - kFilm);',
  normal: 'vec3 kLacquer = normal; if (cHow.y > 0.) { float near = smoothstep(.0011, .00025, kPx) * cHow.y * (1. - kFilm); if (near > 0.) { vec3 f = flake(kP * 2100.) - .5; normal = normalize(normal + (f * step(.28, abs(f.x + f.y)) * .55) * near); } }',
  coat: '{ vec2 w = (texture2D(tNz, kQ * 1.9).rg - .5) * .0055 + (texture(tGr, vec3(kQ * 2.2, 0.)).rg - .5) * .012 * kNr; if (uWet > .05) w += beads(kQ, smoothstep(.55, .95, kN.y), kPx); clearcoatNormal = bent(kLacquer, kQ, w); }',
  spec: 'material.clearcoat *= 1. - kFilm * .9; material.clearcoatRoughness = min(1., material.clearcoatRoughness + kFilm * .4);',
};
const SOLID = {
  extra: 'uniform highp sampler2D cFinish; uniform vec3 cBase; uniform float cLit[7], cSpin[4]; vec4 kF1, kF2, kF3; float tooth(float x) { return 1. - smoothstep(.3, 1.2, fwidth(x)); }',
  look: `int kRow = int(kI); { vec4 a = texelFetch(cFinish, ivec2(0, kRow), 0); kF1 = texelFetch(cFinish, ivec2(1, kRow), 0); kF2 = texelFetch(cFinish, ivec2(2, kRow), 0); kF3 = texelFetch(cFinish, ivec2(3, kRow), 0); diffuseColor.rgb = kRow == ${FINISH_NAMES.indexOf('paint_inner')} ? cBase * .58 : a.rgb; kRo = a.a; float kind = kF2.w;
    if (kF1.z > .5) { vec4 t = texture(tGr, vec3(kQ * kF2.z, kF1.z)) - .5; kG += t.rg * kF1.w; kRo += t.b * .35 * (kF1.x > .5 ? .6 : 1.); diffuseColor.rgb *= 1. + t.a * min(kF1.w, 1.) * .9; }
    if (kF2.x > 0.) kG += (texture(tGr, vec3(kQ * 11., 0.)).rg - .5) * kF2.x * kNr;
    ${FILM} float dust = kFilm * kF2.y; float R = length(kP.yz);
    if (abs(kind - 1.) < .5) { float g = sin(R * 5200.) * tooth(R * 5200. / 6.283); kRo += .06 * g; diffuseColor.rgb *= .93 + .07 * g; dust = 0.; }
    if (abs(kind - 2.) < .5) { float n = texture2D(tNz, kQ * vec2(1.3, .9)).a, side = smoothstep(.35, .8, abs(kN.x)), run = smoothstep(.318, .338, R); dust = (.10 + .5 * run * n + .22 * side * n * smoothstep(.225, .30, R)) * cDirt * 1.5; diffuseColor.rgb *= mix(1., 1.25, run);
      float band = smoothstep(.265, .27, R) * (1. - smoothstep(.296, .305, R)) * side;
      float lines = cos(R * 3600.) * tooth(R * 573.); kRo += .09 * lines * band; diffuseColor.rgb *= 1. + lines * .14 * band;
      kG += kP.yz * (.42 * lines * band); }
    if (abs(kind - 3.) < .5) { vec2 z = kQ * 2300.; float o = sin(z.x) * sin(z.y), k = tooth(z.x) * tooth(z.y); diffuseColor.rgb *= 1. + o * .22 * k; kG += vec2(cos(z.x) * sin(z.y), sin(z.x) * cos(z.y)) * .14 * k; }
    float motion = cSpin[clamp(int(kWheel.y * 255. + .5) - 1, 0, 3)];
    #ifdef SWEPT
      diffuseColor.a = motion * kWheel.x;
    #else
      if (kWheel.y > 0. && abs(kind - 4.) < .5 && motion > fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))))) discard;
    #endif
    if (abs(kind - 4.) < .5) dust = (.05 + .4 * smoothstep(.12, .05, R) + .3 * smoothstep(.20, .245, R)) * cDirt * (.5 + texture2D(tNz, kQ * 3.).g);
    if (abs(kind - 5.) < .5) kG.x += sin(kQ.x * 2100.) * .25 * tooth(kQ.x * 2100.);
    dust = clamp(dust, 0., .8); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.15, .135, .115) * (abs(kind - 2.) < .5 || diffuseColor.r < .02 ? .45 : 1.), dust); kRo = mix(kRo, .88, dust); kF1.x *= 1. - dust;
    if (abs(kind - 3.) < .5 || abs(kind - 6.) < .5) { float e = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.rgb *= 1. + e * e * e * 1.1; }
    if (uWet > .05 && kP.y > .1) { kRo *= mix(1., .7, uWet * step(.02, kF2.y)); } }`,
  rough: 'roughnessFactor = clamp(kRo, .03, 1.);', metal: 'metalnessFactor = kF1.x;', normal: 'normal = bent(normal, kQ, kG);',
  glow: 'if (kF3.w > .5) { float on = cLit[int(kF3.w + .5) - 1], in_ = pow(saturate(dot(normalize(vNormal), normalize(vViewPosition))), 2.); totalEmissiveRadiance += kF3.rgb * on * (.35 + .65 * in_); }',
  spec: 'material.specularColor *= kF1.y; material.specularColorBlended *= kF1.y;',
};
/** Glass is laid over the picture: what lies behind is dimmed by the alpha, and what it mirrors is added. The notes to the finishing pass (src/light/motion.js) stay those of what lies behind. */
const PANE = {
  glass: 'film', extra: 'uniform vec4 cPane; uniform vec3 cTint;',
  look: `${FILM} diffuseColor.rgb = vec3(.155, .14, .118); kFilm = clamp(kFilm * .55 + .01 + .035 * texture2D(tNz, kQ * vec2(1.1, .35)).a * cDirt, 0., .5) * cPane.y; { float k = dentGlass(kN); kFilm = max(kFilm, k * .8); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6), k); }`,
  rough: 'roughnessFactor = clamp(.03 + kFilm * .2, .03, 1.);', metal: 'metalnessFactor = 0.;', normal: '{ vec2 w = (texture2D(tNz, kQ * 1.3).rg - .5) * .004; if (uWet > .05) w += beads(kQ, smoothstep(.55, .95, kN.y), kPx) * 1.3; normal = bent(normal, kQ, w); }',
  last: `{ float nv = saturate(dot(geometryNormal, geometryViewDir)), f = pow(1. - nv, 5.), out_ = gl_FrontFacing ? 1. : .12;
    float prism = cPane.w * cos(kP.y * 1440.) * (1. - smoothstep(.001, .004, kPx));
    outgoingLight = totalSpecular * mix(cPane.z, 1., f) * out_ + totalDiffuse * kFilm + cTint * (reflectedLight.indirectDiffuse + reflectedLight.directDiffuse) / .15 * (3. + .8 * prism);
    diffuseColor.a = pow(cPane.x, 1. / max(sqrt(1. - (1. - nv * nv) / 2.31), .3)) * (1. - .06 * cPane.z * (1. - f) - f) * (1. - kFilm) * (1. + .13 * prism); }
#ifdef MANY_OUT
pc_face = pc_go = vec4(0., 0., 0., 1.);
#endif
#include <opaque_fragment>`,
};

/** All materials of one car: { solid, paint, panes: { glass_clear, ... }, stain (dyes what is seen through a red lens), wear(colour number) }. S: shared(). */
export function finishes(S) {
  const table = new THREE.DataTexture(new Float32Array(ROWS * FINISH_NAMES.length * 4), ROWS, FINISH_NAMES.length, THREE.RGBAFormat, THREE.FloatType); table.needsUpdate = true;
  FINISH_NAMES.forEach((n, i) => { const f = FINISHES[n], scan = f.scan ? layerOf(f.scan) : 0; table.image.data.set([...f.c, f.r, f.m || 0, f.s ?? 1, scan, f.bump || 0, f.fine || 0, f.dust || 0, scan ? 1 / sizeOf(f.scan) : 0, KIND[f.kind || 'plain'], ...(f.glow || [0, 0, 0]), f.lamp ? LAMPS.indexOf(f.lamp) + 1 : 0], i * ROWS * 4); });
  const base = v(new THREE.Vector3()), how = v(new THREE.Vector4());
  const solid = new THREE.MeshStandardMaterial(); solid.name = 'car-solid'; solid.userData.own = { cFinish: v(table), cLit: S.lit, cSpin: S.spin, cBase: base }; make(solid, S, 'car-solid', SOLID);
  const wheel = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }); wheel.userData.own = solid.userData.own; wheel.name = 'car-wheel'; make(wheel, S, 'car-wheel', { ...SOLID, rigid: true });
  const swept = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false }); swept.defines.SWEPT = 1; swept.userData.own = solid.userData.own; swept.name = 'car-swept'; make(swept, S, 'car-swept', { ...SOLID, rigid: true });
  const paint = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .02 }); paint.name = 'car-paint'; paint.userData.own = { cBase: base, cHow: how }; make(paint, S, 'car-paint', PAINT);
  const over = { transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, panes = {};
  for (const [n, g] of Object.entries(PANES)) { const m = panes[n] = new THREE.MeshStandardMaterial({ ...over, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor }); m.name = 'car-' + n; m.userData.noShadow = true; m.userData.own = { cPane: v(new THREE.Vector4(g.through, g.film, g.mirror, g.red ? 1 : 0)), cTint: v(new THREE.Vector3(...g.tint)) }; make(m, S, 'car-pane', PANE); }
  const stain = new THREE.MeshBasicMaterial({ ...over, color: new THREE.Color(.9, .012, .008), blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, fog: false }); stain.name = 'car-stain'; stain.userData.noShadow = true; stain.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n#ifdef MANY_OUT\npc_face = pc_go = vec4(1.);\n#endif'); }; stain.customProgramCacheKey = () => 'car-stain'; const lens = stain.onBeforeCompile; stain.onBeforeCompile = s => { writeDents(s, { own: true, flat: true }); Object.assign(s.uniforms, S.dents.u); lens(s); };
  return { solid, wheel, swept, paint, panes, stain, wear(i, racePaint) {
    if (racePaint) { base.value.set(...new THREE.Color(racePaint)); how.value.set(.55, 1, .52, 0); return; }
    const c = COLOURS[i] || COLOURS[0]; base.value.set(...c.base); how.value.set(c.metal, c.flake, c.flop, 0);
  } };
}
