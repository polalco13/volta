// The towers one can jump from. Each is given from the middle of its landmark (latitude, longitude) in metres: x east, z south, yaw a compass bearing in degrees.
//   lift   the door in the street, and the way somebody looks who comes out of it
//   top    where the lift ends above: x, z, the way to the edge, the height over the ground of the tower, metres from the doors to the edge
//   mark   the middle of the rings on the ground
import { project } from '../city.js';

const DEG = Math.PI / 180;
function tower(id, name, about, lat, lon, lift, top, mark) {
  const [x, z] = project(lat, lon);
  return { id, name, about, x, z, lift: { x: x + lift[0], z: z + lift[1], yaw: lift[2] * DEG }, top: { x: x + top[0], z: z + top[1], yaw: top[2] * DEG, y: top[3], len: top[4] }, mark: { x: x + mark[0], z: z + mark[1] } };
}
export const PLACES = [
  tower('glories', 'Torre Glòries', 'The rings are on the lawn across the square.', 41.4034, 2.1895, [8, 10, 160], [-1.84, -23.4, -18.7, 129, 5], [-35, -122]),
  tower('mapfre', 'Torre Mapfre', 'The rings are on the quay by the harbour.', 41.38778, 2.19735, [-15, -15, 315], [5.66, 5.66, 135, 155, 7.5], [95, 42]),
  tower('vela', 'Hotel Vela', 'The rings are on the beach of Sant Sebastià.', 41.3685, 2.1901, [0, 27, 180], [-11.6, -4, -14, 98.8, 5.6], [-50, -130]),
  tower('collserola', 'Torre de Collserola', 'The rings are on the car park below the tower.', 41.417256, 2.114264, [10.3, -3.9, 70], [4.7, -3.7, 52, 153, 5.6], [62, -62]),
];
/** Does somebody at p stand before the lift's door? */
export function atLift(q, p) { const L = q.lift, dx = p.x - L.x, dz = p.z - L.z, s = Math.sin(L.yaw), c = Math.cos(L.yaw), out = dx * s - dz * c, side = dx * c + dz * s; return out > -.3 && out < 2.4 && Math.abs(side) < 1.3; }
