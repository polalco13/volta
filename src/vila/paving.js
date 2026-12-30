// The floors of the squares of Vilafranca, laid over the paving that Barcelona's squares have. Every floor is a polygon with a way its courses run and one of the KINDS below;
// where and which: squares-data.js. The flat ones lie on the ground as paint does (road/paint.js), so that covers and drains of the street still show; what stands higher has an edge of its own.
import * as THREE from 'three';
import { KERB } from '../ground.js'; import { H, cutGeometry } from '../land.js'; import { patch, WETTEN } from '../road/shade.js'; import { LAYER, TILE } from '../road/stone.js';

// width of a course, length of a stone, how it is shifted from course to course (-1: anyhow), how much lengths differ | half the width of a joint, how much the shade of the stones differs, height of a stone's grain, how deep the joint | colour | second colour
export const KINDS = {
  slabs: [.42, .56, -1, .62, .0075, .22, .9, .62, [.47, .42, .35], [.42, .41, .385]], //  Plaça de Jaume I: slabs of sandstone and grey stone in courses of one width, each cut to its own length
  crazy: [.55, .55, 0, 0, .011, .26, .9, .55, [.42, .37, .29], [.38, .355, .30]], //       its promenade: flags of any shape
  tiles: [.4, .4, 0, 0, .0032, .10, .45, .5, [.44, .355, .315], [.40, .335, .30]], //      Rambla de Sant Francesc: red-brown squares, joint over joint
  boards: [.118, .8, -1, .1, .0036, .12, .45, .6, [.38, .285, .245], [.34, .26, .23]], //    the long narrow ones down the middle of it
  granite: [.4, .7, .5, 0, .0034, .12, .6, .5, [.44, .425, .40], [.40, .39, .37]], //       its two ends, grey, half a stone over
  ribs: [.1, .42, -1, .3, .008, .14, .6, .75, [.40, .385, .36], [.36, .35, .33]], //     the round piece at its upper end
  pavers: [.2, .4, .5, 0, .0032, .16, .5, .5, [.42, .34, .295], [.37, .31, .275]], //      Plaça de la Vila
  grey: [.4, .6, -1, .1, .0045, .16, .7, .55, [.33, .315, .285], [.29, .28, .26]], //          Plaça de la Constitució and the terrace of Plaça de Sant Joan
  ochre: [.32, .95, 0, .1, .004, .16, .8, .5, [.46, .30, .045], [.40, .28, .07]], //         a kerb that was painted yellow
  kerb: [.32, .95, 0, .1, .004, .12, .8, .5, [.47, .45, .41], [.42, .405, .38]], //          an edge of long stones
  slot: [.06, .5, 0, 0, .006, .05, .3, .9, [.022, .022, .022], [.03, .03, .03]], //          a drain: a dark slot
  brown: [.2, .4, .5, 0, .0034, .16, .5, .5, [.335, .272, .235], [.30, .25, .222]], //      the promenade of Rambla de Nostra Senyora
  pink: [.2, .2, .5, 0, .003, .12, .5, .5, [.40, .295, .255], [.37, .285, .25]], //          Plaça del Penedès
  pale: [.2, .4, .5, 0, .003, .1, .5, .5, [.47, .44, .40], [.44, .42, .385]], //             the lines across it, and Plaça de Milà i Fontanals
  dark: [.3, .3, 0, 0, .004, .12, .5, .5, [.105, .10, .097], [.12, .115, .11]], //           a dark band along the promenade, over its drain
  plate: [.6, .6, 0, 0, .012, .1, .3, -1, [.05, .048, .046], [.06, .056, .052]], //          the dark plates in the middle of Plaça de la Vila, in a pale frame
  // no stones from here on: [how far apart the patches lie, …], the shade spread and the grain as above
  sand: [7, 7, 0, 0, 0, .05, 0, 0, [.46, .355, .225], [.41, .32, .21]], //                    trodden sauló
  lawn: [5, 5, 0, 0, 0, .10, 0, 0, [.095, .118, .042], [.135, .140, .058]], //                a mown strip
  asphalt: [6, 6, 0, 0, 0, .08, 0, 0, [.115, .115, .118], [.10, .10, .104]],
  rubber: [1, 1, 0, 0, 0, .08, 0, 0, [.030, .030, .033], [.036, .036, .038]], //              the black mats under the swings
  white: [3, 3, 0, 0, 0, .05, 0, 0, [.60, .59, .56], [.56, .55, .52]], //                      road paint
};
const NAMES = Object.keys(KINDS), f = v => (+v).toFixed(4), row = (a, b) => NAMES.map(k => `vec4(${KINDS[k].slice(a, b).map(f).join(', ')})`).join(', '), hue = i => NAMES.map(k => `vec3(${KINDS[k][i].map(f).join(', ')})`).join(', '), N = NAMES.length;

const FIRST = NAMES.indexOf('sand'), SOFT = `if (k >= ${FIRST}) { vec4 g1 = texture2D(tN, w / 1.7), g2 = texture2D(tN, w / .19), g3 = texture2D(tN, w / 5.9); float fine = smoothstep(26., 6., far); c = mix(KC[k], KD[k], smoothstep(.35, .65, g3.r)) * (.74 + .3 * g1.r + .22 * g3.g + (k == ${NAMES.indexOf('white')} ? .02 : .34) * (g2.r - .5) * fine); if (k == ${NAMES.indexOf('lawn')}) { float blade = texture2D(tN, w.yx * vec2(9., 23.)).r + texture2D(tN, w * vec2(21., 8.)).g; c *= mix(1., .45 + .55 * blade, fine); c = mix(c, vec3(.19, .15, .075) * (.6 + .4 * blade), smoothstep(.42, .66, g3.r * .5 + g1.g * .5) * .75); } if (k == ${NAMES.indexOf('sand')}) c = mix(c, vec3(.25, .20, .14), smoothstep(.52, .72, g3.b * .6 + g1.b * .4) * .5); nn = (g2.xy - .5) * .5 * fine; gRough = .93; }`;
const HEAD = `const vec4 KA[${N}] = vec4[${N}](${row(0, 4)}); const vec4 KB[${N}] = vec4[${N}](${row(4, 8)}); const vec3 KC[${N}] = vec3[${N}](${hue(8)}); const vec3 KD[${N}] = vec3[${N}](${hue(9)});
  struct Lay { float e; vec2 id, o; };
  Lay course(vec2 p, vec4 a) { float r = floor(p.y / a.x), y = p.y - r * a.x, bl = a.y * (1. + a.w * .7 * (hs1(r, 5.) - .5)), x = p.x / bl + (a.z < 0. ? hs1(r, 7.) * 7. : a.z * mod(r, 2.)), i = floor(x), u = x - i, j = a.w, j0 = (hs1(i, r + 40.) - .5) * j, j1 = (hs1(i + 1., r + 40.) - .5) * j;
    if (u < j0) { i -= 1.; u += 1.; j1 = j0; j0 = (hs1(i, r + 40.) - .5) * j; } else if (u > 1. + j1) { i += 1.; u -= 1.; j0 = j1; j1 = (hs1(i + 1., r + 40.) - .5) * j; }
    Lay l; l.id = vec2(i, r); l.o = vec2((u - j0) * bl, y); float len = (1. + j1 - j0) * bl; l.e = min(min(l.o.x, len - l.o.x), min(y, a.x - y)); return l; }
  Lay crazy(vec2 p, float s) { vec2 q = p / s, c = floor(q), A = vec2(0.), B = vec2(9.), I = vec2(0.); float da = 1e3, db = 1e3; for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) { vec2 g = c + vec2(i, j), w = g + vec2(.08) + .84 * vec2(hs(g + 13.), hs(g + 57.)), v = w - q; float d = dot(v, v); if (d < da) { db = da; B = A; da = d; A = v; I = g; } else if (d < db) { db = d; B = v; } }
    Lay l; l.id = I; l.o = -A * s + s; l.e = dot(.5 * (A + B), normalize(B - A)) * s; return l; }
  vec3 stoneTint(vec2 id, int k) { float a = hs(id + 300.), b = hs(id + 411.), c = hs(id + 523.), v = 1. + KB[k].y * 2. * (a - .5); if (c > .95) v *= 1. + KB[k].y * .7; else if (c < .07) v *= 1. - KB[k].y; return mix(KC[k], KD[k], smoothstep(.3, .75, b)) * v; }`;

const COLOUR = `
  int k = int(vLay.z + .5); vec4 A = KA[k], B = KB[k]; vec2 w = vP.xz, q = vLay.xy, gx = dFdx(q), gy = dFdy(q); float px = length(gx) + length(gy), far = length(vP - landEye); vec4 wr = wear(w); float kd = 2.5; vec4 n1 = texture2D(tN, w / 61.), n2 = texture2D(tN, w / 13.), n3 = texture2D(tN, w / 2.3), n4 = texture2D(tN, w / .71);
  Lay l; if (k == ${NAMES.indexOf('crazy')}) l = crazy(q, A.x); else l = course(q, A);
  float h = hs(l.id + 91.), h2 = hs(l.id + 177.), h3 = hs(l.id + 263.), h4 = hs(l.id + 349.); vec3 tint = stoneTint(l.id, k); { float s = A.x; if (px > s * .22) { vec2 g = dot(gx, gx) > dot(gy, gy) ? gx : gy; vec3 t = vec3(0.); for (int i = 0; i < 3; i++) { vec2 p = q + g * (float(i) / 3. - .3333); t += stoneTint((k == ${NAMES.indexOf('crazy')} ? floor(p / s) : course(p, A).id), k); } tint = mix(tint, t / 3., smoothstep(s * .22, s * .5, px)); tint = mix(tint, mix(KC[k], KD[k], .5), smoothstep(s * .6, s * 3., px)); } }
  const float T = ${f(TILE[LAYER.stone])}; vec2 fl = vec2(h < .5 ? 1. : -1., h2 < .5 ? 1. : -1.), u = (l.o * fl + vec2(h3, h4) * 7.) / T, ux = gx * fl / T, uy = gy * fl / T; bool turned = fract(h * 8.) < .4; if (turned) { u = u.yx; ux = ux.yx; uy = uy.yx; }
  float L = B.z > .7 ? ${f(LAYER.stone)} : ${f(LAYER.slab)}; vec4 a = textureGrad(tStone, vec3(u, L), ux, uy), b = textureGrad(tStoneN, vec3(u, L), ux, uy), mean = textureLod(tStone, vec3(.5, .5, L), 10.); vec3 c = tint * mix(vec3(1.), a.rgb / max(mean.rgb, vec3(.02)), B.z); vec2 nn = b.xy * 2. - 1.; if (turned) nn = nn.yx; nn *= fl * B.z; gRough = b.z;
  ${SOFT}
  float chip = smoothstep(.60, .74, n4.g * .55 + n4.a * .45) * B.x * 2., wob = (n4.r - .5) * B.x, jw = B.x * (.8 + .5 * h4), e = l.e + wob - chip, vis = min(1., jw * 2.4 / max(px, 1e-4)), joint = B.x > 0. ? 1. - smoothstep(jw + px * .55, jw - px * .35, e) * vis : 1.;
  float edge = smoothstep(.05, .0, l.e) * (.4 + .9 * n3.g) * step(.0001, B.x); c *= 1. - .16 * edge * smoothstep(.12, .02, px); if (B.z > .7 && h2 > .965) { vec2 dv = normalize(vec2(h3 - .5, h4 - .5) + .01); float cr = abs(dot(l.o - vec2(A.y * .5, A.x * .5), vec2(-dv.y, dv.x)) + (n3.r - .5) * .16 + (n4.r - .5) * .03); joint *= 1. - smoothstep(.004 + px * .5, .002, cr) * min(1., .006 / px); }
  vec3 mortar = B.w < 0. ? vec3(.30, .28, .25) : c * (1. - B.w) * (.7 + .6 * n4.b); c = mix(mortar, c, joint); gRough = mix(.95, gRough, joint); nn = nn * (.3 + .7 * joint) + (vec2(h, h2) - .5) * .02 * B.z;
  c *= 1. + .34 * (n1.r - .5) + .30 * (n2.r - .5); // the whole floor is darker here and paler there
  float nearby = smoothstep(34., 8., far), g0 = hs(floor(w * 1.9)); vec4 dt = textureGrad(tStone, vec3(w / ${f(TILE[LAYER.dirt])}, ${LAYER.dirt}.), dFdx(w) / ${f(TILE[LAYER.dirt])}, dFdy(w) / ${f(TILE[LAYER.dirt])}); float busy = clamp(.30 + .5 * (n2.r - .4), 0., .9), on = smoothstep(1. - busy, 1.04 - busy, g0) * nearby * dt.g; if (k != ${NAMES.indexOf('kerb')} && k < ${FIRST}) c = mix(c, hs(floor(w * 1.9) + 9.) > .72 ? vec3(.36, .345, .31) : c * .38, on * .7); // chewing gum
  c *= 1. - smoothstep(.42, .75, n2.r * .6 + n3.r * .4) * .24; if (uFine > .5) { vec4 n5 = texture2D(tN, w / 5.3 + .31); float sq = n5.g * .72 + n3.a * .20 + n4.r * .08; c *= 1. - .20 * smoothstep(.565, .64, sq) * smoothstep(60., 20., far); }
  c = mix(c, vec3(.060, .070, .032) * (.6 + n3.r), (1. - joint) * step(0., B.w) * smoothstep(.45, .62, n2.b * .25 + n1.g * .5 + n2.g * .25 + wr.y * .25) * .65); c *= 1. - .22 * wr.y * smoothstep(.38, .66, n2.r * .5 + n3.r * .5); c = mix(c, vec3(.17, .12, .06) * (.5 + n2.b), dt.a * wr.y * .7 * nearby);
  diffuseColor.rgb = c; vec3 up = normalize((vec4(normalize(vNormal), 0.) * viewMatrix).xyz); vec2 ax = vWay, ay = vec2(-vWay.y, vWay.x); vec2 t2 = ax * nn.x + ay * nn.y; gN = up.y > .5 ? normalize(vec3(t2.x, 1., t2.y)) : up; gShut = .7; float damp = uPavingWet; ${WETTEN('.46', '.27', '-.045 - .03 * joint', 'damp')}`;

let flat, solid;
const mat = lying => patch(new THREE.MeshStandardMaterial(lying ? { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 } : {}), 'vila-floor' + (lying ? '' : '-up'), { head: HEAD, vary: 'varying vec3 vLay; varying vec2 vWay;', vhead: 'attribute vec3 aLay; attribute vec2 aWay;', vert: 'vLay = aLay; vWay = aWay;', colour: COLOUR, level: false });

/** Floors as meshes. list: [{ kind, at: [x, z], yaw: which way the courses run (radians, 0 east, turning south), poly: [[x, z], ...] | round: [x, z, r], hole, up: metres above the paving or a function of the place, wall: with sides down to the paving, low: true on the road and not on the pavement, soil: what is there underfoot (squares.js), over a lawn of the map }]. */
export function floors(list) {
  const out = []; for (const lying of [true, false]) {
    const P = [], N = [], A = [], W = [], I = [];
    for (const o of list) {
      const up = o.up ?? 0; if (!up === !lying) continue; const h = typeof up === 'function' ? up : () => up, kind = NAMES.indexOf(o.kind), c = Math.cos(o.yaw || 0), s = Math.sin(o.yaw || 0), [ox, oz] = o.at || [0, 0], ring = (x, z, r, n = 48) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.28319) * r, z + Math.sin(i / n * 6.28319) * r]);
      const poly = (o.round ? ring(...o.round) : o.poly).map(p => new THREE.Vector2(...p)), hole = o.hole ? [(typeof o.hole[0] === 'number' ? ring(...o.hole) : o.hole).map(p => new THREE.Vector2(...p))] : []; if (THREE.ShapeUtils.isClockWise(poly)) poly.reverse(); for (const q of hole) if (!THREE.ShapeUtils.isClockWise(q)) q.reverse();
      const put = (x, y, z, n, u, v, w = [c, s]) => { P.push(x, y, z); N.push(...n); A.push(u, v, kind); W.push(...w); return P.length / 3 - 1; }, b = P.length / 3, all = [...poly, ...hole.flat()];
      for (const p of all) put(p.x, o.low ? .006 : KERB + (lying ? o.soil ? .021 : .003 : h(p.x, p.y)), p.y, [0, 1, 0], (p.x - ox) * c + (p.y - oz) * s, (p.y - oz) * c - (p.x - ox) * s);
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(poly, hole)) I.push(b + i, b + k, b + j);
      if (o.wall) for (const R of [poly, ...hole]) for (let i = 0, t = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], l = p.distanceTo(q), n = [(q.y - p.y) / l, 0, -(q.x - p.x) / l], w = [(q.x - p.x) / l, (q.y - p.y) / l], ya = h(p.x, p.y), yb = h(q.x, q.y); if (ya < .01 && yb < .01) continue; const e = [put(p.x, KERB - .02, p.y, n, t, -ya, w), put(q.x, KERB - .02, q.y, n, t + l, -yb, w), put(q.x, KERB + yb, q.y, n, t + l, 0, w), put(p.x, KERB + ya, p.y, n, t, 0, w)]; I.push(e[0], e[2], e[1], e[0], e[3], e[2]); t += l; }
    }
    if (!I.length) continue; const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['aLay', A, 3], ['aWay', W, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(I);
    const m = new THREE.Mesh(cutGeometry(g), lying ? flat ??= mat(true) : solid ??= mat(false)); m.receiveShadow = true; if (lying) m.renderOrder = 1; m.matrixAutoUpdate = false; m.name = 'squares'; out.push(m);
  } return out;
}
