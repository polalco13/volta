// Where the penthouse stands. Everything else here is in its own metres: x across the tower from the sea (minus) to the blind wall, z along it from the terrace (minus) to the Jardinets, y above the floor of the living room.
import { H } from '../land.js';

/** The tower at Passeig de Gràcia 111 as the city's map has it: the middle of its two short ends, its height, and the machine room on its roof, a building of its own there. */
const TOWER = { end: [-980.425, -1073.95], front: [-954.64, -1096.775], ground: [-968.2, -1085.8], high: 58.7 };
export const CORE = 121187;
/** The flat stands on a plinth, so that the pool clears the walls that were left standing on the old roof. */
export const PLINTH = 2;
export const ROOF = { x: 7, z0: -25.44, z1: 9 };
/** Half of the flat each way; the height of the upper floor, of the ceiling and of the top. */
export const FLAT = { x: 6.35, z: 8.35, upper: 3.45, top: 6.9, roof: 8.06 };
/** The floating stairs: from z = foot down to z = head. */
export const STAIR = { x: 4.35, w: 1.86, foot: 6.15, head: 0.15 };
export const LIFT = { x0: 5.5, x1: 6.82, z: 6.75, half: 0.7, high: 2.4, door: 0.5 };
/** The way out to the terrace. */
export const GATE = { x: -4, half: 1.02, high: 2.5 };
export const POOL = { x: 4.6, z0: -18.8, z1: -15, water: -0.12, deep: 0.85 };
/** The street door, in the end wall that looks at the Jardinets. */
export const DOOR = { z: ROOF.z1, wide: 3.2, high: 2.75 };

const dx = TOWER.front[0] - TOWER.end[0],
  dz = TOWER.front[1] - TOWER.end[1],
  long = Math.hypot(dx, dz),
  axis = [dx / long, dz / long];
/** Compass bearing in the world of someone who looks along -z of the flat, from the street door into the tower. */
export const inward = Math.atan2(-axis[0], axis[1]);
export const FRAME = { x: TOWER.front[0] - axis[0] * ROOF.z1, z: TOWER.front[1] - axis[1] * ROOF.z1, yaw: inward };

const c = Math.cos(FRAME.yaw),
  s = Math.sin(FRAME.yaw);
export const toWorld = (x, z) => [FRAME.x + x * c - z * s, FRAME.z + x * s + z * c];
export function toOwn(x, z) {
  const a = x - FRAME.x,
    b = z - FRAME.z;
  return [a * c + b * s, b * c - a * s];
}
/** True height of the living room's floor. */
export const level = () => H(...TOWER.ground) + TOWER.high + PLINTH;
/** On the pavement, a step before the door. */
export const step = toWorld(0, DOOR.z + 2);
