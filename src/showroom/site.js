import { project } from '../city.js';

/** Saló Motors stands on a plot that is empty in the real city, on Passeig de la Zona Franca beside Carrer dels Motors. The building is invented. No three.js here. */
const [X, Z] = project(41.350371, 2.146282), YAW = Math.atan2(-.8619, .507), c = Math.cos(YAW), s = Math.sin(YAW);
export const SITE = { x: X, z: Z, yaw: YAW };
/** u runs along the avenue, w from the kerb into the plot. Half the width, glass front, back wall and ceiling. */
export const HALL = { half: 15, front: 13, back: 35, high: 6.2 };
/** Half the width of the way in, which is also the way out for the cars. */
export const DOOR = 2.35;
export const DESK = { u: 6.2, w: 32.2 };
export const TOTEM = { u: 14.4, w: 4.6 };
export const COLUMNS = [[-7.6, 20.7], [-7.6, 28.4], [7.6, 20.7], [7.6, 28.4]];

export const point = (u, w) => ({ x: X + c * u - s * w, z: Z - s * u - c * w });
export const local = (x, z) => ({ u: c * (x - X) - s * (z - Z), w: -s * (x - X) - c * (z - Z) });
export const inHall = (x, z, more = 0) => { const p = local(x, z); return Math.abs(p.u) < HALL.half + more && p.w > HALL.front - more && p.w < HALL.back + more; };
