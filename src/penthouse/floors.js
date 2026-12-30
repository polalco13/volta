// What she walks on in the penthouse, and into. All furniture is a box here: [x, z, wide, deep, high]. Places agree with rooms.js and garden.js.
import { Floors } from '../transit/floor.js';
import { FLAT, FRAME, GATE, LIFT, POOL, ROOF, STAIR } from './place.js';

const { x: X, z: Z, upper: UP, top: TOP } = FLAT;
const BELOW = [
  [1.8, 3.4, 1, 3, 0.9], [-1.25, 1.3, 3.4, 1, 0.9], [-3.55, 2.75, 0.8, 0.8, 0.9], [-3.55, 4.35, 0.8, 0.8, 0.9], [-3.6, 3.55, 0.4, 0.4, 1], [-1.25, 3.55, 1.3, 0.85, 0.4], [-0.35, 3.05, 0.6, 0.6, 0.9], [-5.45, 7.45, 0.62, 0.62, 3],
  [-1.35, -3.96, 3.7, 1.3, 1], [-1.35, -3.1, 3, 0.36, 0.9], [-1.35, -4.82, 3, 0.36, 0.9],
  [5.8, -2.56, 1.1, 4.4, 3], [3.48, -7.7, 5.76, 0.6, 3], [3.326, -5.25, 3.3, 1.16, 1], [2.326, -4.38, 0.4, 0.38, 1], [3.326, -4.38, 0.4, 0.38, 1], [4.326, -4.38, 0.4, 0.38, 1],
];
const ABOVE = [
  [0.3, -4.7, 2.15, 2.1, 0.7], [1.17, -6.1, 0.45, 0.5, 1], [1.17, -3.3, 0.45, 0.5, 1], [-1.1, -4.7, 0.44, 1.5, 0.5], [-4.9, -7.1, 0.85, 0.85, 0.9], [-4.2, -7.5, 0.4, 0.4, 0.9], [-5.5, -0.75, 0.62, 0.62, 3],
  [6.05, -3.9, 0.6, 2.5, 1], [2.75, -6.9, 0.85, 1.72, 0.6], [1.95, -3.3, 0.6, 0.4, 0.5], [1.82, -5.1, 0.36, 1, 1.2], [5.55, -6.1, 1.6, 0.04, 2.1],
];
const OUTSIDE = [
  [6.1, -10.85, 1, 3.9, 0.9], [4.25, -10.85, 0.8, 1.35, 0.4], [0.8, -13.15, 0.85, 0.9, 0.9], [0.8, -11.25, 0.85, 0.9, 0.9], [0.8, -12.2, 0.5, 0.5, 0.5],
  [-3.75, -12.3, 2.5, 1.1, 1], [-3.75, -11.45, 2.1, 0.36, 0.9], [-3.75, -13.15, 2.1, 0.36, 0.9],
  [-6.25, -9.4, 0.62, 0.62, 3], [-1.75, -9.4, 0.62, 0.62, 3], [2, -9.35, 0.62, 0.62, 3], [-6.4, -11.7, 0.5, 4.6, 1.2], [6.38, -14.05, 0.5, 1.3, 1.2], [-1.3, -14.7, 0.08, 0.08, 3], [-6.2, -14.7, 0.08, 0.08, 3],
  ...[-1, 1].flatMap(s => [
    [s * 6.25, -16.9, 0.6, 0.6, 2], [s * 6.15, ROOF.z0 + 0.95, 0.6, 0.6, 2], [s * 3.3, ROOF.z0 + 1.75, 0.3, 0.3, 3], [s * 2.2, ROOF.z0 + 2.3, 0.7, 1.95, 0.6], [s * 4.4, ROOF.z0 + 2.3, 0.7, 1.95, 0.6],
    [s * 5.3, POOL.z1 + 0.75, 0.2, 0.2, 0.5], [GATE.x + s * 1.35, -Z - 0.75, 0.2, 0.2, 0.5], [s * 0.9, ROOF.z0 + 1.2, 0.2, 0.2, 0.4],
  ]),
  [2.8, -8.95, 0.12, 0.12, 3], [6.6, -8.95, 0.12, 0.12, 3], [2.8, -13.05, 0.12, 0.12, 3], [6.6, -13.05, 0.12, 0.12, 3],
];

/** y: the true height of the living room's floor. The door of the lift is floors.door. */
export function floors(y) {
  const f = new Floors({ ...FRAME, y }),
    wood = { sound: 'wood' },
    { x: S, w, foot, head } = STAIR,
    l = S - w / 2,
    r = S + w / 2,
    { x0, x1, z: L, half, door } = LIFT;
  // living room; under the upper floor there is less room above her head
  f.flat(-X, head, X, Z, 0, { ...wood, top: TOP });
  f.flat(-X, -Z, X, head, 0, { ...wood, top: UP - 0.3 });
  f.flat(x0, L - half, x1, L + half, 0, { top: LIFT.high });
  f.stair([S, foot], [S, head], w, 0, UP, { ...wood, steps: 21, top: 3 });
  f.flat(-X, -Z, X, head, UP, { ...wood, top: TOP - UP });
  // the terrace, round the pool
  const { x, z0 } = ROOF,
    { x: P, z0: p0, z1: p1 } = POOL,
    open = { top: 9 };
  f.flat(-x, p1, x, -Z, 0, open);
  f.flat(-x, z0, x, p0, 0, { ...open, sound: 'wood' });
  for (const s of [-1, 1]) f.flat(Math.min(s * P, s * x), p0, Math.max(s * P, s * x), p1, 0, open);

  // the fronts, as high as the house
  f.wall([-X, -Z], [-X, Z], 0, TOP);
  f.wall([-X, Z], [X, Z], 0, TOP);
  f.wall([X, -Z], [X, L - half], 0, TOP);
  f.wall([X, L + half], [X, Z], 0, TOP);
  f.wall([X, L - half], [X, L + half], UP - 0.5, TOP);
  f.wall([-X, -Z], [GATE.x - GATE.half, -Z], 0, TOP);
  f.wall([GATE.x + GATE.half, -Z], [X, -Z], 0, TOP);
  f.wall([GATE.x - GATE.half, -Z], [GATE.x + GATE.half, -Z], GATE.high, TOP);
  // the lift
  for (const s of [-1, 1]) {
    f.wall([x0, L + s * half], [x1, L + s * half], 0, LIFT.high);
    f.wall([x0, L + s * (half + 0.12)], [X, L + s * (half + 0.12)], 0, LIFT.high);
    f.wall([x0, L + s * door], [x0, L + s * (half + 0.12)], 0, LIFT.high);
  }
  f.wall([x1, L - half], [x1, L + half], 0, LIFT.high);
  f.door = f.gate([x0, L - door], [x0, L + door], 0, LIFT.high);
  // the stairs keep her between their rails, and from walking under them
  for (const at of [l, r]) f.wall([at, foot], [at, head], 0, UP + 1.1);
  f.wall([l, head], [r, head], 0, UP - 0.3);
  // the rail of the upper floor, the walls of the bathroom
  f.wall([-X, head], [l, head], UP, UP + 1.1);
  f.wall([r, head], [X, head], UP, UP + 1.1);
  f.wall([1.56, -Z], [1.56, -1.86], UP, TOP);
  f.wall([1.56, -1.86], [2.35, -1.86], UP, TOP);
  f.wall([3.35, -1.86], [X, -1.86], UP, TOP);
  // rail and pool
  f.wall([-x + 0.2, z0], [-x + 0.2, -Z], 0, 1.1);
  f.wall([x - 0.2, z0], [x - 0.2, -Z], 0, 1.1);
  f.wall([-x, z0 + 0.2], [x, z0 + 0.2], 0, 1.1);
  for (const s of [-1, 1]) f.wall([s * X, -Z - 0.1], [s * x, -Z - 0.1], 0, 1.1);
  f.block(-P, p0, P, p1, 0, 0.3);
  for (const [list, at] of [[BELOW, 0], [ABOVE, UP], [OUTSIDE, 0]]) for (const [cx, cz, wide, deep, high] of list) f.block(cx - wide / 2, cz - deep / 2, cx + wide / 2, cz + deep / 2, at, at + high);
  return f;
}
