// Her body in the air, as aims for src/hero/acts.js: metres in her own frame, feet at the origin, facing -z.
import * as THREE from 'three';
import { carry, mix } from '../hero/acts.js';
import { FIST, FLAT, REST, RELAX, SIDE, mixGrip, turn } from '../hero/body.js';
import { INDEX } from '../hero/rig.js';
import { clamp, lerp } from '../data.js';

export { mix };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), E = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), SIDES = [['L', -1], ['R', 1]], M = new THREE.Matrix4(), T = new THREE.Matrix4();
/** An ankle, the toes hanging by pitch. */
const ankle = (s, m, x, y, z, pitch) => ({ p: V(m * x, y, z), q: E(-pitch, -m * .12), toe: .1, pole: V(m * .25, .1, -1) });
/** Turns a pose about a point of it. */
function tip(P, at, q) { M.makeRotationFromQuaternion(q).setPosition(at).multiply(T.makeTranslation(-at.x, -at.y, -at.z)); return carry(P, M); }

/** Falling. lean: how far she lies forward (radians). turn, dive, flat: 0..1 what the keys ask. flail: 0..1 arms that look for hold, just after the jump. */
export function falling(t, { lean = 0, turn: side = 0, dive = 0, flat = 0, flail = 0 }) {
  const w = i => .02 * Math.sin(t * 9.1 + i * 2.1) + .014 * Math.sin(t * 15.7 + i), lie = clamp(lean / 1.38, 0, 1);
  const P = { hip: V(0, .98, 0), hips: E(.1 * lie, 0, side * .12), chest: E(.24 * lie * (1 - dive), 0, side * .22), head: E(.52 * lie * (1 - dive * .6), -side * .35, side * .1), face: { blink: .05, smile: .5 + .3 * lie, squint: .5 * lie, brow: .35 * flail, open: .25 * flail, look: [side * .2, -.1] } };
  for (const [s, m] of SIDES) {
    const inner = side * m, hand = V(m * lerp(.6 + .1 * flat, .3, dive), lerp(1.66 - .1 * inner, .98, dive) + w(m), lerp(.02 + .16 * lie, .2, dive) + w(m + 3)), a = t * 7.5 + (m > 0 ? 2.4 : 0);
    hand.lerp(V(m * (.52 + .1 * Math.cos(a)), 1.5 + .2 * Math.sin(a), -.12 + .2 * Math.cos(a)), flail * .85);
    P['hand' + s] = { p: hand, q: null, pole: V(m * .8, lerp(-.55, .1, dive), .45), grip: mixGrip(FLAT, RELAX, dive * .6), lift: .05 };
    const run = flail * .16 * Math.sin(t * 6 + (m > 0 ? Math.PI : 0)); P['foot' + s] = ankle(s, m, lerp(.2 + .08 * flat, .1, dive), lerp(.2 + .22 * lie, .12, dive) + w(m + 5), lerp(.06 + .36 * lie, .06, dive) + run, .35 + .5 * lie);
  }
  return tip(P, V(0, 1.05, 0), E(-lean - .32 * dive, 0, side * .3));
}

/** Where the palms are with the handles drawn down by k, 0..1. */
const palm = (m, k) => V(m * lerp(.235, .3, k), lerp(1.95, 1.2, k), lerp(-.07, -.16, k));
/** Hanging in the harness. lean, roll: how the lines pull her out of the upright. swing: her legs, forwards. L, R: how far each handle is drawn down. ready: 0..1, legs before a landing. */
export function hanging(t, { lean = 0, roll = 0, swing = 0, L = 0, R = 0, ready = 0 }) {
  const w = i => .012 * Math.sin(t * 2.3 + i * 1.7), pull = { L, R }, P = { hip: V(0, .97, 0), hips: E(.05 + swing * .25, 0, 0), chest: E(-.03 - .05 * ready, (L - R) * .16, (L - R) * .05), head: E(-.16 - .22 * ready, (L - R) * .4, 0), face: { blink: Math.max(0, Math.sin(t * 1.3) * 30 - 29), smile: .72, brow: .25, squint: .2, look: [(R - L) * .15, -.12 - .15 * ready] } };
  for (const [s, m] of SIDES) {
    const k = pull[s], at = palm(m, k), d = V(-m * .1, lerp(1, .35, k), -.12 - .55 * k).normalize(), q = turn(SIDE[s].d, SIDE[s].n, d, V(-m * .25, -.2, -1)), off = SIDE[s].pt(6.3, .1, -3.02).sub(REST[INDEX['hand' + s]]).applyQuaternion(q);
    P['hand' + s] = { p: at.sub(off), q, pole: V(m * .9, -.6, .15 + .4 * k), grip: FIST, lift: .16 * (1 - k) };
    P['foot' + s] = ankle(s, m, .1 + .02 * (1 - ready), lerp(.13, .2, ready) + w(m) + (m > 0 ? .035 : 0) * (1 - ready), lerp(.07, -.2, ready) - swing * .5 + w(m + 2) * 2, lerp(.6, -.05, ready));
  }
  return tip(P, V(0, 1.45, 0), E(-lean, 0, -roll));
}
