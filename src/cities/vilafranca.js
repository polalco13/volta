// Vilafranca del Penedès. Read by src/city.js and, line by line, by tools/city.py: keep one plain value per line. See docs/CITIES.md.
export const NAME = 'Vilafranca del Penedès';
export const LAT0 = 41.3466; // origin of the world: Plaça de la Vila
export const LON0 = 1.6976;
export const KX = 83693; // metres per degree of longitude here
export const KZ = 111061; // metres per degree of latitude here
export const SOUTH = 41.3205; // the box round the ride area: the whole municipality, town and vineyards
export const WEST = 1.6605;
export const NORTH = 41.3750;
export const EAST = 1.7415;
export const SIDE = 1; // traffic keeps to the right (1) or to the left (-1) of its direction
/** The part of the horizon that is drawn in detail: x0, z0, x1, z1 in metres. FINE in tools/horizon.py must say the same. */
export const FINE = [-7200, -7200, 7800, 7200];
