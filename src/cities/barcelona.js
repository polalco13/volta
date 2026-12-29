// Barcelona. Read by src/city.js and, line by line, by tools/city.py: keep one plain value per line.
export const NAME = 'Barcelona';
export const LAT0 = 41.3870; // origin of the world: Plaça de Catalunya
export const LON0 = 2.1700;
export const KX = 83641; // metres per degree of longitude here
export const KZ = 111061; // metres per degree of latitude here
export const SOUTH = 41.3140; // the box round the ride area: the whole municipality with its harbour and 300 m of sea. Its real edge is outline.json among the city's data
export const WEST = 2.0515;
export const NORTH = 41.4688;
export const EAST = 2.2325;
export const SIDE = 1; // traffic keeps to the right (1) or to the left (-1) of its direction
/** The part of the horizon that is drawn in detail: x0, z0, x1, z1 in metres. FINE in tools/horizon.py must say the same. */
export const FINE = [-10400, -9700, 7000, 8300];
