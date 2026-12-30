/** What stands where in the hall. u, w as in site.js; turn: how far the car is turned from facing the street, radians. colour: index in src/drive/colours.js. */
export const TABLE = { u: 0, w: 24.4, r: 3.4, high: .2 };
export const STANDS = [
  { id: 'follet', colour: 3, u: TABLE.u, w: TABLE.w, turn: 0, table: true, kind: 'Hypercar', board: { u: -2.5, w: 20.4, turn: 0 }, text: 'Twelve cylinders behind the seats, and not much else. It is happiest on a straight.' },
  { id: 'llampec', colour: 0, u: -11, w: 18.3, turn: -.42, kind: 'Electric crossover', board: { u: -7.7, w: 16.6, turn: .5 }, text: 'Quiet, tall and quick off the lights. The calm choice for a city with kerbs.' },
  { id: 'garbi', colour: 6, u: 11, w: 18.3, turn: .42, kind: 'Classic coupé', board: { u: 7.7, w: 16.6, turn: -.5 }, text: 'Light, low and driven by the back wheels alone. It slides if you ask it to.' },
  { id: 'ferrari_f40', colour: 4, u: -11, w: 28.6, turn: -.42, kind: 'Collector’s car', board: { u: -7.9, w: 26.6, turn: .5 }, text: 'From a private garage in Pedralbes. Two turbos, no carpets, and a lot of patience from the owner.' },
];
