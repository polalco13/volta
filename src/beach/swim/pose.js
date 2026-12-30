// How she lies in the water: front crawl, treading water, and a breaststroke under the surface. Aims for src/hero/acts.js, like everything else she does.
// Each stroke is thought out in the frame of her own body (the hip at nought, y to the head, -z out of the chest) and then laid down in the water, where nought is the surface.
import * as THREE from 'three';
import { blink, carry, mix } from '../../hero/acts.js';
import { FLAT } from '../../hero/body.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  E = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')),
  { sin, cos, PI, max } = Math,
  TAU = PI * 2,
  ease = (a, b, v) => THREE.MathUtils.smoothstep(v, a, b),
  SIDES = [
    ['L', -1],
    ['R', 1],
  ];
/** The place at u on a way through [time, x, y, z], smooth between its points. */
function along(way, u) {
  let i = 0;
  while (i < way.length - 2 && u > way[i + 1][0]) i++;
  const [a, b] = [way[i], way[i + 1]],
    k = ease(a[0], b[0], u);
  return [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * k);
}
const body = (t, o = {}) => ({ hip: V(), hips: E(0), chest: E(0), head: E(0), face: { blink: blink(t), smile: 0.18, brow: 0.05, squint: 0.2, look: [0, 0], ...o } });
const hand = (m, x, y, z, pole) => ({ p: V(m * x, y, z), q: null, pole: V(m * pole[0], pole[1], pole[2]), grip: FLAT });
/** Toes pointed; bent: how far the foot is drawn up again. */
const foot = (m, x, y, z, bent = 0, out = 0) => ({ p: V(m * x, y, z), q: E(-1.2 + 1.2 * bent, -m * out, 0), toe: 0, pole: V(m * (0.12 + out), 0, -1) });

function crawl(t, p) {
  const P = body(t),
    roll = 0.42 * cos(p * TAU),
    air = max(0, sin((p - 0.5) * TAU)) ** 2; // to the side of the arm that is out of the water
  P.hips = E(0, roll * 0.45, 0);
  P.chest = E(0.06, roll, 0);
  P.head = E(0.42 - 0.12 * air, -1.05 * air + roll * 0.15, 0);
  for (const [s, m] of SIDES) {
    // nought when this hand goes in; pulled through under her by .6, then back over the water
    const u = (p + (m > 0 ? 0 : 0.5)) % 1,
      over = ease(0.6, 1, u),
      a = PI * (ease(0.06, 0.6, u) + over),
      lift = sin(over * PI),
      pull = sin(ease(0.06, 0.6, u) * PI),
      r = 0.53 - 0.13 * pull - 0.12 * lift,
      shoulder = V(m * 0.17, 0.45, 0).applyQuaternion(E(0, roll, 0));
    P['hand' + s] = {
      p: shoulder.add(V(m * (0.01 + 0.17 * lift - 0.1 * pull), r * cos(a), -r * sin(a))),
      q: null,
      pole: V(m * (0.9 - 0.2 * lift), 0.25 * pull, 0.35 + 0.9 * lift),
      grip: FLAT,
    };
    P['foot' + s] = foot(m, 0.085, -0.835, 0.02 + 0.115 * sin(p * TAU * 3 + (m > 0 ? 0 : PI)));
  }
  return P;
}
const ARMS = [
    [0, 0.05, 0.96, -0.06],
    [0.3, 0.05, 0.96, -0.06],
    [0.5, 0.53, 0.66, -0.05],
    [0.62, 0.42, 0.36, -0.16],
    [0.72, 0.1, 0.4, -0.24],
    [0.88, 0.05, 0.92, -0.08],
    [1, 0.05, 0.96, -0.06],
  ],
  LEGS = [
    [0, 0.07, -0.85, 0.02],
    [0.55, 0.08, -0.85, 0.02],
    [0.74, 0.2, -0.46, 0.3],
    [0.86, 0.4, -0.66, 0.14],
    [1, 0.07, -0.85, 0.02],
  ];
function dive(t, p) {
  const P = body(t, { squint: 0.3 }),
    drawn = ease(0.55, 0.74, p) * (1 - ease(0.86, 1, p));
  P.chest = E(0.1 * drawn, 0, 0);
  P.head = E(0.3 + 0.15 * drawn, 0, 0);
  for (const [s, m] of SIDES) {
    P['hand' + s] = hand(m, ...along(ARMS, p), [1, -0.2, 0.35]);
    P['foot' + s] = foot(m, ...along(LEGS, p), 0.7 * drawn, 0.6 * drawn);
  }
  return P;
}
function tread(t, p) {
  const P = body(t, { smile: 0.3 });
  P.hips = E(-0.12, 0, 0);
  P.chest = E(-0.05, 0.05 * sin(t * 0.6), 0);
  P.head = E(0.06, 0.22 * sin(t * 0.37), 0);
  for (const [s, m] of SIDES) {
    const a = p * TAU + (m > 0 ? 0 : PI);
    P['hand' + s] = hand(m, 0.42 + 0.09 * sin(p * TAU * 2), 0.27 + 0.02 * cos(p * TAU * 2), -0.24 + 0.07 * cos(p * TAU * 2), [0.7, -0.8, 0.4]);
    P['foot' + s] = foot(m, 0.17 + 0.05 * sin(a), -0.68 + 0.06 * cos(a), 0.02 + 0.16 * sin(a), 0.4);
  }
  return P;
}
/** Lays a pose down: turned so far over, its hip so high, leaning into a turn. */
const lay = (P, over, high, bank) => carry(P, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-over, 0, -bank, 'ZXY')).setPosition(0, high, 0));

/** t: seconds. phase: 0 to 1, one stroke with either arm. crawl, dive, tread: how much of each, one in all. pitch: how steeply she goes down. bank: how far she leans into a turn. */
export function swimPose({ t, phase, crawl: c, dive: d, tread: w, pitch = 0, bank = 0 }) {
  const bob = 0.02 * sin(t * 1.7);
  let P = null;
  if (c > 0) P = lay(crawl(t, phase), 1.48 + pitch, -0.1, bank + 0.1 * cos(phase * TAU));
  if (d > 0) {
    const D = lay(dive(t, phase), 1.5 + pitch, -0.06, bank);
    P = P ? mix(P, D, d / (c + d)) : D;
  }
  if (w > 0) {
    const T = lay(tread(t, phase), 0.1, -0.62 + bob, 0);
    P = P ? mix(P, T, w) : T;
  }
  return P;
}
