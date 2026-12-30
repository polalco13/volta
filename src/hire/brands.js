// The four hire schemes one can ride with, and which one it is. Bicing has docks of its own; the other three stand at the city's bike stands, and only there. The cover loads this file, too: keep it small, and its names unlike those of the files beside it.
import { BCN } from '../city.js';
const BIKE_KEY = 'volta-bike';
/** fleet: licences for bikes in Barcelona (Gaseta Municipal, 23 December 2024). tariff: [to unlock, a minute, where it was read]; Bicing's own is in src/play/fare.js. said, hue and rest: what the police hear. */
export const BRANDS = {
  bicing: { name: 'Bicing', bike: 'bicing_bike', colour: '#d4001a', said: 'A Bicing. A red one.', hue: 'Red', rest: 'some seven thousand' },
  cooltra: { name: 'Cooltra', bike: 'cooltra_bike', colour: '#0782dc', fleet: 497, tariff: [0, .28, 'Cooltra’s own feed, 26 Dec 2026'], said: 'A Cooltra. A blue one.', hue: 'Blue', rest: 'four hundred and ninety-six' },
  lime: { name: 'Lime', bike: 'lime_bike', colour: '#46b914', fleet: 497, tariff: [.5, .25, 'Sibaria Luxe Living, 30 May 2025'], said: 'A Lime. White, with a green bucket.', hue: 'White and green', rest: 'four hundred and ninety-six' },
  bolt: { name: 'Bolt', bike: 'bolt_bike', colour: '#24905a', fleet: 497, tariff: [1, .25, 'bcn-bikes.com, 26 Dec 2026'], said: 'A Bolt. Green and black.', hue: 'Green and black', rest: 'four hundred and ninety-six' },
};
if (!BCN) Object.assign(BRANDS.bicing, { name: 'Hire bike', colour: '#35595f', said: 'A hire bike. A grey-green one.', hue: 'Grey-green', rest: 'not many' }); // the town has no public bikes: no scheme's name
export const SHARED = ['cooltra', 'lime', 'bolt'];
const firstBrand = () => { const asked = new URLSearchParams(globalThis.location?.search), was = asked.has('film') ? null : asked.get('bike'); try { return BRANDS[was] ? was : asked.has('film') ? 'bicing' : JSON.parse(localStorage.getItem(BIKE_KEY)) || 'bicing'; } catch { return 'bicing'; } };
/** The scheme of the rider: one object for the cover and the game. */
export const hire = globalThis.HIRE ??= { brand: BRANDS[firstBrand()] ? firstBrand() : 'bicing' };
export const mine = () => BRANDS[hire.brand];
/** Takes another scheme, keeps the choice, and tells everybody who listens for `brand`. */
export function rideWith(id) { if (!BRANDS[id] || id === hire.brand) return; hire.brand = id; try { localStorage.setItem(BIKE_KEY, JSON.stringify(id)); } catch { /* private window */ } dispatchEvent(new Event('brand')); }
