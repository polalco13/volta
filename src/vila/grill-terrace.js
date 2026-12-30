// Where El Grill stands: the middle of its front, the door, and the terrace, all of it within the width of the house. The model (src/models/el_grill_vilafranca.js) builds it and the room (src/vila/grill.js) seats people there.
export const FRONT = { at: [168.384, 203.582], out: [-.5944, -.80417] }, DOOR = { x: -.16, w: 2.3 };
/** In the frame of the front, metres: the pergola, its tables [x, z] and the chairs [x, z, the way one looks (0: to the street), whose table]. Tables and their number are INVENTED. */
export const TERRACE = { x0: -3.95, x1: 1.5, z0: 2.45, z1: 5.05, y: 2.75, tables: [[-3.0, 3.78], [-1.2, 3.78], [.62, 3.78]], chairs: [-3.0, -1.2, .62].flatMap((x, t) => [[x - .62, 3.78, 90, t], [x + .62, 3.78, -90, t]]) };
