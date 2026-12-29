// The missions of Vilafranca that stand in for those Barcelona alone can offer (src/play/missions.js), and the places they need.
// What was read, what is estimated and what is made up: docs/CITIES.md. Places are [lat, lon] unless a line says otherwise.
/** Where the foreman of the harvest waits, among the vines below Sant Pau. */
export const HARVEST = { at: [41.35669, 1.68617] };
/** The door of the cellar. */
export const CELLAR = { at: [41.352804, 1.683967], yaw: 285 }; // yaw: the way one goes in
/** Where the beasts of the Festa Major stand: [lat, lon] and the way they look, in degrees. That they stand there, and on every day of the year, is INVENTED; what is said of them is not (ca.wikipedia.org). */
export const BEASTS = [
  { id: 'drac_vilafranca', name: "El Drac", at: [41.346717, 1.697259], yaw: 0, text: "Written about since 1600. 3.95 metres, 107 kilos, and six places for fire: three in the mouth, one on each wing, one on the tail." },
  { id: 'aliga_vilafranca', name: "L'Àliga", at: [41.347451, 1.69766], yaw: 280, text: "Written about since 1601. It wears the arms on its chest, holds a dove in its beak, and dances with 106 kilos on somebody’s shoulders." },
  { id: 'gegants_vilafranca', name: "Ferragut i Elisenda", at: [41.346132, 1.698604], yaw: 120, text: "Written about since 1600. Since 1929 they are dressed after the Catholic Monarchs." },
  { id: 'nans_vilafranca', name: "Els Nans", at: [41.347942, 1.696991], yaw: 180, text: "They dance ahead of the giants. Whoever is inside looks out through the mouth." },
];
/** By what one moves in: [id, title, hint, place on the map or nothing]. */
export const MISSIONS = {
  ride: [
    ['thief', 'Catch the pickpocket at the market', 'Ride along the stalls on Rambla de Sant Francesc until somebody takes your phone. Then ride the marked thief down; E shoves the others aside.', { name: 'The market', at: [41.34533, 1.69832] }],
    ['square', 'Land a trick before the basilica', 'Steps, a ramp and a ledge stand on Plaça de Jaume I. Ride up the steps and hop off the far side.', { name: 'Plaça de Jaume I', at: [41.34699, 1.69688] }],
  ],
  foot: [
    ['train', 'Take the R4', 'Go down the station stairs on Plaça de l’Estació, wait on either platform (T brings the next train) and walk in through an open door.', { name: 'Station', at: [41.34436, 1.70306] }],
    ['harvest', 'Work a day of the grape harvest', 'The foreman waits at the end of a row below Sant Pau. Cut ripe bunches, leave the green ones, and hear whether you are hired.', { name: 'The harvest', at: HARVEST.at }],
    ['crypt', 'Go down to the crypt of the basilica', 'In through the front door of Santa Maria, up the nave, and down the stairs on the right before the altar.', { name: 'Basilica of Santa Maria', at: [41.34690, 1.69728] }],
    ['cellar', 'Riddle and serve in a cava cellar', 'Go down into the cellar at Mastinell. Give every bottle on the rack an eighth of a turn, then open one for the guests.', { name: 'Cava cellar', at: CELLAR.at }],
    ['beasts', 'Find the beasts of the Festa Major', 'The dragon, the eagle, the giants and the big-heads stand about the old town. Look at each of them closely.', { name: 'The dragon', at: BEASTS[0].at }],
  ],
  drive: [
    ['straight', 'Boost between the vines', 'Hold Shift with W on the long straight to Sant Jaume dels Domenys, west of town.', { name: 'The straight between the vines', at: [41.33878, 1.68028] }],
  ],
};
/** The straight of 1.4 km on the road to Sant Jaume dels Domenys, vines on both sides for most of it: from, to, in game metres. */
export const STRAIGHT = [[-1382, 842], [-2777, 929]];

// ---- tricks on Plaça de Jaume I. Every thing has 14 m to ride up and 12 m to land, measured in the running game.
export const SETS = [
  { id: 'jaume-steps', kind: 'steps', finish: 'grey-granite', x: -74, z: -48, yaw: 1.047 }, { id: 'jaume-ramp', kind: 'ramp', x: -66, z: -32, yaw: 3.142 }, { id: 'jaume-ledge', kind: 'ledge', finish: 'grey-granite', x: -128, z: -10, yaw: 0 },
];
export const GAPS = [{ id: 'jaume-steps', name: 'Over the Castellers’ Steps', pts: 650, how: 'over', x: -72.6, z: -48.8, r: 3.2 }, { id: 'jaume', name: 'All Eyes on the Basilica', pts: 500, how: 'air', trick: 'hands', x: -72, z: -44, r: 24 }, { id: 'cort', name: 'Carrer de la Cort on One Wheel', pts: 700, how: 'wheel', street: /^Carrer de la Cort$/, n: 20 }];
export const RUNS = [
  { id: 'jaume', name: 'Plaça de Jaume I', text: 'Under the eyes of the basilica and five stone castellers', at: [-85, -41.6, 1.047], letters: [[-74, -48, 1.5], [-66, -32, 1.7], [-128, -10, 1.2], [-70, -40, 0], [-64, -44, 0], [-124, -18, 0]], caganer: [-62, -26],
    goals: [['score', 3000, 'High score: 3,000'], ['score', 9000, 'Pro score: 9,000'], ['score', 24000, 'Sick score: 24,000'], ['letters', 6, 'Collect V I N Y E S'], ['caganer', 1, 'Find the hidden caganer'], ['gap:jaume-steps', 1, 'Fly over the steps'], ['ledge', 1, 'Grind the ledge'], ['spin2', 1, 'Land a 360'], ['hands', 2, 'Twice no hands'], ['combo', 2500, 'One combo of 2,500']].map(([k, n, t]) => ({ k, n, t })) },
];
/** The six letters of a run. */
export const WORD = 'VINYES';

// ---- the market: the promenade of Rambla de Sant Francesc in game metres, rows as [metres to its right, which way the customers' side looks], a stall each `step` metres, every `gap`th place left open
export const MARKET = { from: [23.5, 102], to: [97.4, 182], rows: [[4.6, 1], [7.7, -1]], step: 4.3, gap: 6 };
