// The one layout behind every pharmacy door, in metres. Origin in the middle of the doorway, x to the right as one walks in, -z into the shop.
export const WIDTH = 8.4, DEPTH = 10.2, HEIGHT = 3.48, ENTRY = 2.2;
export const COUNTER = { z: -7.27, w: 4.94, d: .92, h: 1.04 }, ISLAND = { x: 1.76, z: -3.76, w: .84, d: 2.66, h: 1.27 };
export const SCALES = { x: -1.76, z: -5.62 }, PHARMACIST = { x: -.55, z: -8.18 };
/** Where she stands when she comes in. */
export const INSIDE = [0, -1.25];
/** What stops her feet: [x, z, width, depth, height]. The doorway stays open; whoever walks out through it is in the street. */
export const SOLID = [
  [0, -DEPTH + .3, WIDTH, .6, HEIGHT],
  [0, COUNTER.z, COUNTER.w, COUNTER.d, COUNTER.h],
  [SCALES.x, SCALES.z, .5, .42, 1.9],
  ...[-1, 1].flatMap(s => [
    [s * (WIDTH / 2 - .08), -DEPTH / 2, .16, DEPTH, HEIGHT],
    [s * (WIDTH + ENTRY) / 4, .06, (WIDTH - ENTRY) / 2, .2, 2.52],
    [s * 3.79, -5.07, .52, 7.8, 2.6],
    [s * ISLAND.x, ISLAND.z, ISLAND.w, ISLAND.d, ISLAND.h],
    [s * 2.83, -.45, 2.4, .78, 2.2],
    [s * 3, COUNTER.z, 1.1, .1, 1], // the little gates beside the counter
  ]),
];
/** What E does here: 'talk', 'weigh', 'leave' or nothing. x, z in the shop. */
export function within(x, z) {
  if (z > -1.4 && Math.abs(x) < 1.3) return 'leave';
  if (Math.hypot(x - SCALES.x, z - SCALES.z) < 1.2 && z > SCALES.z - .75) return 'weigh';
  if (z < COUNTER.z + 1.75 && Math.abs(x) < 2.7) return 'talk';
}
