// The two leaves of the lift door: they slide into the wall on either side.
import { Build } from './build.js';
import { LIFT } from './place.js';
import { INK } from './shell.js';

export function leaves(finishes) {
  const w = LIFT.door + 0.01;
  return [-1, 1].map(side => {
    const b = new Build();
    b.box('metal', 0x8b8175, 0, 1.08, 0, 0.035, 2.15, w);
    for (const [y, h] of [[0.52, 0.86], [1.55, 1.06]]) b.box('wood', INK.walnut, 0, y, 0, 0.041, h, w - 0.14); // panels of the same wood as the cabin
    b.box('metal', INK.bronze, 0, 1.08, -side * (w / 2 - 0.004), 0.037, 2.15, 0.008);
    const leaf = b.finish(finishes, 'lift door');
    leaf.position.x = LIFT.x0 + 0.07;
    leaf.userData.side = side;
    return leaf;
  });
}
/** open: 0 shut, 1 open. */
export function slide(doors, open) {
  for (const leaf of doors) leaf.position.z = LIFT.z + leaf.userData.side * (LIFT.door / 2 + LIFT.door * 0.94 * open);
}
