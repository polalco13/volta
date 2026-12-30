// Which shopfronts near her can be entered. The street has decided already who trades where (src/facade/names.js, chains.js); this only reads it.
import { callers } from '../facade/names.js';
import { finish, H as heights } from '../facade/layout.js';
import { roomFor } from './kinds.js';

const known = new WeakMap(), at = {};

/** The doors of one house front: { name, kind, x, z, nx, nz }, n pointing into the street. */
function doors(front) {
  const units = callers(front).taken;
  if (!units) return [];
  let list = known.get(front);
  if (list) return list;
  known.set(front, list = []);
  if (!units.some(roomFor)) return list;
  for (const o of finish(front.plot.style.layout(front, heights), front).floors[0].openings ?? []) {
    const kind = o.unit && roomFor(o.unit), side = o.fit?.door;
    if (!kind || !side || o.fit.down > .9) continue; // no door in this pane, or its shutter is down
    const leaf = Math.min(1.02, o.w * .85);
    const p = front.at(o.x + (side - 2) * (o.w - leaf) / 2, {});
    list.push({ name: o.unit.name, kind, x: p.x, z: p.z, nx: p.nx, nz: p.nz });
  }
  return list;
}

export function doorNear(relief, { x, z }, reach) {
  let best = null, least = reach;
  for (const square of relief?.near ?? []) {
    if (x < square.x0 - least || x > square.x1 + least || z < square.z0 - least || z > square.z1 + least) continue;
    for (const front of square.L) {
      front.at(front.W / 2, at);
      if (Math.hypot(at.x - x, at.z - z) > front.W / 2 + 9) continue;
      for (const d of doors(front)) {
        const far = Math.hypot(d.x - x, d.z - z);
        if (far < least && (x - d.x) * d.nx + (z - d.z) * d.nz > -.2) { least = far; best = d; }
      }
    }
  }
  return best;
}
