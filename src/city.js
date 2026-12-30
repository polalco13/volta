// Everything that says which city this is. Read by the game and by the node tools; tools/city.py reads the same numbers from src/cities/.
import * as barcelona from './cities/barcelona.js';
import * as vilafranca from './cities/vilafranca.js';
/** `CITY=vilafranca` in front of npm run dev, npm run build or a tool chooses another city. For the browser, vite.config.js and tools/serve.mjs write the name in here. See docs/CITIES.md. */
export const CITY = globalThis.process?.env?.CITY || 'barcelona';
/** Barcelona has a harbour, beaches, a metro and jobs that no other city has: what is made for its streets alone asks this. */
export const BCN = CITY === 'barcelona';
export const { NAME, LAT0, LON0, KX, KZ, SOUTH, WEST, NORTH, EAST, SIDE, FINE } = { barcelona, vilafranca }[CITY];
/** The paint of the hire bikes and their docks. Red is Barcelona's own; a town without public bikes gets a plain grey-green, and no scheme's name on it. */
export const HIRE = BCN ? 0xc2140a : 0x35595f;
/** World metres (x east, z south) of a place on the map, and back. */
export const project = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
export const unproject = (x, z) => [LAT0 - z / KZ, LON0 + x / KX];
