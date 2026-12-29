// The places the chooser of src/play/spawn.js offers with a picture. After a change: node tools/play/robot.mjs tools/play/spawn-shots.mjs <id>
import * as town from '../cities/vilafranca-places.js'; import { BCN } from '../city.js';
/** Inside a building: which door of src/inside/plan.js one comes in by, for the ids of places below. */
export const ROOMS = !BCN ? town.ROOMS : { sagrada_dins: 'nativity' };
/** id of the picture, name, what one sees there, latitude and longitude of the spot, and where to look: degrees from north; perhaps how far up the picture looks, and metres higher it is taken. */
export const PLACES = !BCN ? town.PLACES : [
  ['sagrada', 'Sagrada Família', 'The Nativity front, from the park', 41.40408, 2.17528, 250], ['sagrada_dins', 'Inside the Sagrada Família', 'Through the Nativity door, among the columns', 41.4040, 2.1748, 225], ['gracia', 'Passeig de Gràcia', 'Gaudí and his rivals, side by side', 41.39153, 2.16569, 317], ['catedral', 'Cathedral', 'The old town begins here', 41.38478, 2.17562, 150],
  ['rambla', 'La Rambla', 'Miró underfoot, the Liceu to the right', 41.38074, 2.17349, 147], ['born', 'Passeig del Born', 'Santa Maria del Mar at its end', 41.38464, 2.18270, -154], ['platja', 'Barceloneta', 'Sand, sea and the old quarter', 41.3793, 2.1927, 235],
  ['arc', 'Arc de Triomf', 'Down the promenade to the park', 41.39221, 2.17902, 133], ['guell', 'Park Güell', 'Gaudí’s garden above the city', 41.41358, 2.15305, 345], ['espanya', 'Plaça d’Espanya', 'The towers and the palace on the hill', 41.37455, 2.14915, 150],
  ['vila', 'Plaça de la Vila de Gràcia', 'A village until 1897, and still one', 41.40035, 2.15762, 290], ['turo', 'Turó de la Rovira', 'The whole city at your feet', 41.4193, 2.1612, 200], ['sarria', 'Sarrià', 'Low houses round the Carrer Major', 41.40254, 2.11887, 133],
];
