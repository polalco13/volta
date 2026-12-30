// How the player holds herself aboard, and where the camera looks from. Poses are those of src/hero/acts.js, in the frame of the boat: bow to -z, y = 0 on the waterline.
import * as THREE from 'three';
import { carry, sitting } from '../hero/acts.js';
import { gait } from '../play/gait.js';
import { sit, sole } from '../play/moves.js';
import { SADDLE } from './jetski.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), E = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
/** The wheel of src/models/boat_rib.js: middle, radius, how far it leans; and where the helmsman stands on its floor. */
const WHEEL = { at: V(-.12, 1.3, .06), r: .18, lean: .5 }, FEET = V(-.12, .44, .5);
const sides = [['L', -1], ['R', 1]], UP = V(0, 1, 0), STEM = V(0, 0, -.55);

/** Standing at the wheel of the motorboat, knees soft, body into the turn. */
function standing(t, h) {
  const P = gait({ t }), grips = sitting({ t }), run = Math.min(1, Math.abs(h.speed) / 10);
  P.hip.y -= .05 + .05 * run + .012 * Math.sin(t * 7) * run; P.hip.z += .05 + .05 * run; P.hips = E(-.1 - .1 * run, 0, -h.roll * .3); P.chest = E(-.12 - .06 * run - h.surge * .008, -h.helm * .12, -h.roll * .45); P.head = E(.02 - h.pitch * .5, -h.helm * .35, -h.roll * .3);
  for (const [s, m] of sides) {
    const a = Math.PI / 2 - m * 1.12 - h.helm * .9, x = Math.cos(a) * WHEEL.r, y = Math.sin(a) * WHEEL.r;
    P['foot' + s] = { ...sole(s, m * .17, 0, m * .05), pole: V(m * .25, 0, -1) };
    P['hand' + s] = { ...grips['hand' + s], q: null, p: V(WHEEL.at.x + x, WHEEL.at.y + y * Math.cos(WHEEL.lean) + .035, WHEEL.at.z - y * Math.sin(WHEEL.lean) + .07).sub(FEET), pole: V(m * .8, -.7, .35) };
  }
  return carry(P, new THREE.Matrix4().makeTranslation(FEET.x, FEET.y, FEET.z));
}
/** Astride the jet ski, hands on its bars. */
function astride(t, h) {
  const { hip, hand, foot } = SADDLE, P = sit(t, 1, .4), grips = sitting({ t }), run = Math.min(1, Math.abs(h.speed) / 14), bump = .02 * run * Math.sin(t * 9) * Math.sin(t * 5.3);
  P.hip = V(hip[0] - h.roll * .08, hip[1] + bump, hip[2]); P.hips = E(-.18 - .08 * run, 0, -h.roll * .1); P.chest = E(-.3 - .14 * run - h.surge * .007, -h.helm * .16, h.roll * .25); P.head = E(.24 + .1 * run, -h.helm * .3, -h.roll * .6);
  for (const [s, m] of sides) {
    P['foot' + s] = { ...sole(s, m * foot[0], foot[1], foot[2]), pole: V(m * .38, .4, -1) };
    P['hand' + s] = { ...grips['hand' + s], p: V(m * hand[0], hand[1] + .045, hand[2] + .06).sub(STEM).applyAxisAngle(UP, -h.helm * .32).add(STEM), pole: V(m * .9, -.45, .3) };
  }
  return P;
}
const tilt = new THREE.Matrix4(), angle = new THREE.Euler(0, 0, 0, 'YXZ');
/** The pose in the frame of the carrier she is on, which turns with the boat but does not lean. */
export const pose = (t, h) => carry((h.kind === 'jet' ? astride : standing)(t, h), tilt.makeRotationFromEuler(angle.set(h.pitch, 0, h.roll)));

/** The camera: behind the boat and a little late in its turns, or at the player's eyes. */
export class Chase {
  reset(h) { this.yaw = h.yaw; this.arm = null; }
  /** shot: { from, at, fov }, filled in here. water: height of the sea. look, up: where the mouse has turned the eyes. clear(x, z): no other boat stands there. */
  aim(dt, h, shot, { look, up, water, eyes, clear }) {
    const jet = h.kind === 'jet', d = h.yaw - this.yaw; this.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 2.9)); const v = Math.hypot(h.vx, h.vz);
    if (eyes) {
      const p = V(jet ? 0 : FEET.x, jet ? 1.5 : FEET.y + 1.6, jet ? -.2 : FEET.z - .2).applyMatrix4(tilt.makeRotationFromEuler(angle.set(h.pitch * .7, -h.yaw, h.roll * .7))), a = h.yaw + look, y = water + h.lift + p.y, x = h.x + p.x, z = h.z + p.z;
      shot.from = [x, y, z]; shot.at = [x + Math.sin(a) * 10, y - .9 + up * 9 + h.pitch * 4, z - Math.cos(a) * 10]; shot.fov = 68; return;
    }
    const a = this.yaw + look, s = Math.sin(a), c = -Math.cos(a), want = (jet ? 5.2 : 8.8) + v * .05; let arm = want;
    for (let r = h.length * .5 + 1; r <= want; r += .8) if (!clear(h.x - s * r, h.z - c * r)) { arm = Math.max(jet ? 2.6 : 4.4, r - 1.2); break; }
    this.arm = this.arm === null ? arm : this.arm + (arm - this.arm) * (1 - Math.exp(-dt * (arm < this.arm ? 7 : 1.6)));
    const high = (jet ? 2.05 : 2.95) + (1 - this.arm / want) * 1.5 - up * this.arm * .5;
    shot.from = [h.x - s * this.arm, water + Math.max(.5, high), h.z - c * this.arm]; shot.at = [h.x + s * 2, water + (jet ? .95 : 1.25) + h.lift + Math.max(0, up) * 2, h.z + c * 2]; shot.fov = 56 + Math.min(13, v * .5);
  }
}
