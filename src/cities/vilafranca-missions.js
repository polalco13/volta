// The missions of Vilafranca that stand in for those Barcelona alone can offer (src/play/missions.js), and the places they need.
// What was read, what is estimated and what is made up: docs/CITIES.md. Places are [lat, lon] unless a line says otherwise.
/** Where the foreman of the harvest waits, among the vines below Sant Pau. */
export const HARVEST = { at: [41.35669, 1.68617] };
/** The door of the cellar. */
export const CELLAR = { at: [41.352804, 1.683967], yaw: 285 }; // yaw: the way one goes in
/** The door of the Casino on the Rambla, on the right of its front (src/models/casino_vilafranca.js). */
export const CLUB = { at: [41.345193, 1.698530], yaw: 49.45 };
/** The foot of the steps of the Cinema Kubrick (src/models/cinema_kubrick.js). */
export const CINEMA = { at: [41.345631, 1.697051], yaw: 244.73 };
/** The front of El Grill Vilafranca, Rambla de Nostra Senyora 49 (src/models/el_grill_vilafranca.js). */
export const GRILL = { at: [41.344767, 1.699612], yaw: 143.53, keep: [-5, 5, 0, 5] /* its terrace, where no tree may grow: tools/town_scan.py */ };
/** The door on the right of Cal Figarot, Carrer del General Prim 11: src/vila/figarot.js */
export const FIGAROT = { at: [41.345857, 1.696576], yaw: 205.47 };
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
    ['thief', 'Catch the pickpocket at the market', 'Ride up and down Rambla de Sant Francesc, stalls or no stalls, until somebody takes your phone. Then ride the marked thief down; E shoves the others aside.', { name: 'The market', at: [41.34533, 1.69832] }],
    ['square', 'Land a trick before the basilica', 'Steps, a ramp and a ledge stand on Plaça de Jaume I. Ride up the steps and hop off the far side.', { name: 'Plaça de Jaume I', at: [41.34699, 1.69688] }],
  ],
  foot: [
    ['train', 'Take the R4', 'Go down the station stairs on Plaça de l’Estació, wait on either platform (T brings the next train) and walk in through an open door.', { name: 'Station', at: [41.34436, 1.70306] }],
    ['harvest', 'Work a day of the grape harvest', 'The foreman waits at the end of a row below Sant Pau. Cut ripe bunches, leave the green ones, and hear whether you are hired.', { name: 'The harvest', at: HARVEST.at }],
    ['crypt', 'Go down to the crypt of the basilica', 'In through the front door of Santa Maria, up the nave, and down the stairs on the right before the altar.', { name: 'Basilica of Santa Maria', at: [41.34690, 1.69728] }],
    ['cellar', 'Riddle and serve in a cava cellar', 'Go down into the cellar at Mastinell. Give every bottle on the rack an eighth of a turn, then open one for the guests.', { name: 'Cava cellar', at: CELLAR.at }],
    ['club', 'Dance at the Casino', 'The door on the right of the Casino, on Rambla de Sant Francesc, leads up to the old theatre. Step on the lit floor and press E on the beat.', { name: 'Casino', at: CLUB.at }],
    ['cinema', 'See a film at the Kubrick', 'Up the steps of the cinema on Carrer del General Prim. Buy a ticket at the box office, find your row, sit down with E and stay until the lights come up.', { name: 'Cinema Kubrick', at: CINEMA.at }],
    ['grill', 'Have something at El Grill', 'The red front on Rambla de Nostra Senyora, by the wooden pergola. Order at the bar or sit down outside, and finish what they bring you.', { name: 'El Grill Vilafranca', at: GRILL.at }],
    ['work', 'Earn your first wage', 'Ask for a shift with E: at the last market stall (Saturdays, and one can wait for them), in the booth of the Casino, in the cellar at Mastinell, among the vines, at El Grill or at the Kubrick. Menu, Work shows them all.', { name: 'Market stall', at: [41.34493, 1.69867] }],
    ['shop', 'Spend your first wages', 'Seven shops of the town let you in. Try Cudié, on the corner of the Rambla: walk up to the counter and press E.', { name: 'Cudié', at: [41.345683, 1.697545] }],
    ['colla', 'Hold a tower at Cal Figarot', 'It is rehearsal night at Carrer del General Prim 11. Go through the house to the courtyard, have your sash wound, and take a place in the pinya.', { name: 'Cal Figarot', at: FIGAROT.at }],
    ['festa', 'Live the Festa Major', 'Menu, Festa: every act of the feast of Sant Fèlix, one after another. The dragon will not wait.', { name: 'Plaça de la Vila', at: [41.34637, 1.69772] }],
    ['beasts', 'Find the beasts of the Festa Major', 'The dragon, the eagle, the giants and the big-heads stand about the old town. Look at each of them closely.', { name: 'The dragon', at: BEASTS[0].at }],
  ],
  drive: [
    ['straight', 'Boost between the vines', 'Hold Shift with W on the long straight to Sant Jaume dels Domenys, west of town.', { name: 'The straight between the vines', at: [41.33878, 1.68028] }],
  ],
};
/** The straight of 1.4 km on the road to Sant Jaume dels Domenys, vines on both sides for most of it: from, to, in game metres. */
export const STRAIGHT = [[-1382, 842], [-2777, 929]];

// ---- tricks. Every thing has 14 m to ride up and 12 m to land, on paving that falls less than 1.5 in 100: measured in the running game. That ramps, ledges and steps stand there is INVENTED.
export const SETS = [
  { id: 'jaume-steps', kind: 'steps', finish: 'grey-granite', x: -74, z: -48, yaw: 1.047 }, { id: 'jaume-ramp', kind: 'ramp', x: -66, z: -32, yaw: 3.142 }, { id: 'jaume-ledge', kind: 'ledge', finish: 'grey-granite', x: -128, z: -10, yaw: 0 },
  { id: 'senyora-ramp', kind: 'ramp', x: 139, z: 190, yaw: 1.047 }, { id: 'senyora-ledge', kind: 'ledge', finish: 'grey-granite', x: 187, z: 154, yaw: 1.047 }, { id: 'senyora-steps', kind: 'steps', finish: 'grey-granite', x: 223, z: 127, yaw: 1.047 },
  { id: 'mila-ramp', kind: 'ramp', x: 283, z: -240, yaw: 3.665 }, { id: 'mila-ledge', kind: 'ledge', finish: 'grey-granite', x: 313, z: -236, yaw: .524 }, { id: 'mila-steps', kind: 'steps', finish: 'grey-granite', x: 309, z: -222, yaw: 1.047 },
  { id: 'arts-ramp', kind: 'ramp', x: 710, z: 780, yaw: 0 }, { id: 'arts-ledge', kind: 'ledge', finish: 'cast-concrete', x: 714, z: 798, yaw: 5.236 }, { id: 'arts-steps', kind: 'steps', finish: 'cast-concrete', x: 682, z: 784, yaw: .524 },
  { id: 'girada-ramp', kind: 'ramp', x: 305, z: 948, yaw: 4.189 }, { id: 'girada-ledge', kind: 'ledge', finish: 'cast-concrete', x: 313, z: 986, yaw: .524 }, { id: 'girada-steps', kind: 'steps', finish: 'cast-concrete', x: 313, z: 1006, yaw: 2.618 },
  { id: 'espirall-ramp', kind: 'ramp', x: 612, z: -585, yaw: 3.665 }, { id: 'espirall-ledge', kind: 'ledge', finish: 'cast-concrete', x: 628, z: -585, yaw: .524 }, { id: 'espirall-steps', kind: 'steps', finish: 'cast-concrete', x: 535, z: -603, yaw: 5.236 },
];
export const GAPS = [
  { id: 'jaume-steps', name: 'Over the Castellers’ Steps', pts: 650, how: 'over', x: -72.6, z: -48.8, r: 3.2 }, { id: 'jaume', name: 'All Eyes on the Basilica', pts: 500, how: 'air', trick: 'hands', x: -72, z: -44, r: 24 },
  { id: 'cort', name: 'Carrer de la Cort on One Wheel', pts: 700, how: 'wheel', street: /^Carrer de la Cort$/, n: 20 }, { id: 'senyora-ramp', name: 'Over the Old Wall', pts: 550, how: 'over', x: 141.7, z: 188.4, r: 3 },
  { id: 'mila', name: 'Ballad Without Hands', pts: 500, how: 'air', trick: 'hands', x: 296, z: -234, r: 30 }, { id: 'arts', name: 'Movement in the Arts', pts: 700, how: 'air', trick: 'spin', x: 700, z: 787, r: 30 },
  { id: 'girada', name: 'The Long Turn on One Wheel', pts: 600, how: 'wheel', street: /^Rambla de la Girada$/, n: 30 }, { id: 'espirall-steps', name: 'Last Step Before the Vines', pts: 650, how: 'over', x: 533.3, z: -604, r: 3.2 },
];
const goals = (high, pro, sick, more) => [['score', high, `High score: ${high.toLocaleString('en-US')}`], ['score', pro, `Pro score: ${pro.toLocaleString('en-US')}`], ['score', sick, `Sick score: ${sick.toLocaleString('en-US')}`], ['letters', 6, 'Collect V I N Y E S'], ['caganer', 1, 'Find the hidden caganer'], ...more].map(([k, n, t]) => ({ k, n, t }));
export const RUNS = [
  { id: 'jaume', name: 'Plaça de Jaume I', text: 'Under the eyes of the basilica and five stone castellers', at: [-85, -41.6, 1.047], letters: [[-74, -48, 1.5], [-66, -32, 1.7], [-128, -10, 1.2], [-70, -40, 0], [-64, -44, 0], [-124, -18, 0]], caganer: [-62, -26],
    goals: goals(3000, 9000, 24000, [['gap:jaume-steps', 1, 'Fly over the steps'], ['ledge', 1, 'Grind the ledge'], ['spin2', 1, 'Land a 360'], ['hands', 2, 'Twice no hands'], ['combo', 2500, 'One combo of 2,500']]) },
  { id: 'senyora', name: 'Rambla de Nostra Senyora', text: 'Down the promenade where the town wall used to be', at: [128, 196.5, 1.047], letters: [[139, 190, 1.7], [187, 154, 1.2], [223, 127, 1.5], [157, 178, 0], [172, 166, 0], [205, 140, 0]], caganer: [236, 119],
    goals: goals(3000, 9000, 24000, [['gap:senyora-ramp', 1, 'Fly over the old wall'], ['wheelie', 60, 'A wheelie of 60 m'], ['bells', 3, 'Ring at three people'], ['drop', 1, 'Drop off the steps'], ['tricks', 5, 'Five tricks in one combo']]) },
  { id: 'mila', name: 'Plaça de Milà i Fontanals', text: 'Named after a man who wrote down songs. Give him something to write', at: [290, -252, 3.665], letters: [[283, -240, 1.7], [313, -236, 1.2], [309, -222, 1.5], [289, -244, 0], [276, -237, 0], [294, -237, 0]], caganer: [276, -246],
    goals: goals(3000, 9000, 24000, [['gap:mila', 1, 'No hands in the air'], ['ledge', 1, 'Grind the ledge'], ['spin1', 3, 'Three 180s'], ['ramp', 2, 'Fly off the ramp twice'], ['combo', 2500, 'One combo of 2,500']]) },
  { id: 'arts', name: 'Plaça de les Arts', text: 'A great oval with nothing on it. Until now', at: [698, 796, .524], letters: [[710, 780, 1.7], [714, 798, 1.2], [682, 784, 1.5], [704, 773, 0], [702, 785, 0], [690, 800, 0]], caganer: [690, 772],
    goals: goals(4000, 12000, 30000, [['gap:arts', 1, 'Spin in the air'], ['spin2', 2, 'Land two 360s'], ['bars', 2, 'Two bar spins'], ['ledge', 1, 'Grind the ledge'], ['combo', 3500, 'One combo of 3,500']]) },
  { id: 'girada', name: 'Rambla de la Girada', text: 'New streets, wide pavements, and nobody has scratched them yet', at: [306, 972, .524], letters: [[305, 948, 1.7], [313, 986, 1.2], [313, 1006, 1.5], [309, 960, 0], [303, 955, 0], [306, 996, 0]], caganer: [300, 942],
    goals: goals(3000, 9000, 24000, [['wheelie', 80, 'A wheelie of 80 m'], ['ledge', 1, 'Grind the ledge'], ['drop', 1, 'Drop off the steps'], ['feet', 2, 'Twice no feet'], ['tricks', 5, 'Five tricks in one combo']]) },
  { id: 'espirall', name: 'L’Espirall', text: 'The last square before the vines', at: [619, -597, 3.665], letters: [[612, -585, 1.7], [628, -585, 1.2], [535, -603, 1.5], [606, -586, 0], [610, -578, 0], [541, -607, 0]], caganer: [601, -580],
    goals: goals(3000, 9000, 24000, [['gap:espirall-steps', 1, 'Over the last step before the vines'], ['spin2', 1, 'Land a 360'], ['ledge', 1, 'Grind the ledge'], ['hands', 2, 'Twice no hands'], ['combo', 2500, 'One combo of 2,500']]) },
];
/** The six letters of a run. */
export const WORD = 'VINYES';

// ---- the market, up on Saturday mornings (src/vila/market.js sets `shut` on the other days): the promenade of Rambla de Sant Francesc in game metres, rows as [metres to its right, which way the customers' side looks], a stall each `step` metres, every `gap`th place left open
export const MARKET = { from: [23.5, 102], to: [97.4, 182], rows: [[4.6, 1], [7.7, -1]], step: 4.3, gap: 6 };

/** Dares for the bike that belong to a place here (src/play/dares.js says what the fields mean). near: [lat, lon, metres] or a street: where they come up. */
export const DARES = [
  { id: 'vf_down', name: 'From Sant Pau to the castellers', text: 'Down to Plaça de Jaume I without a foot on the ground', near: [41.3589, 1.6825, 160], k: 'sea', n: 1, foot: true, pts: 3000, gift: 'helmet' },
  { id: 'vf_cava', name: 'Do not shake', text: 'Deliver the cava without shaking it: no hops, no hard brakes', job: 'cava', k: 'delivered', n: 1, spill: true, wet: 'Cava everywhere', left: 'Still in the bottles', pts: 1200 },
  { id: 'vf_row', name: 'One row, one wheel', text: 'A wheelie of 80 m among the vines', near: [41.3562, 1.6860, 520], k: 'wheelie', n: 80, max: true, pts: 1000, unit: 'm' },
  { id: 'vf_brakes', name: 'Gravity is free', text: '500 m of the road down from Sant Pau without braking', near: [41.3560, 1.6825, 480], k: 'nobrake', n: 500, brake: true, pts: 800, unit: 'm' },
  { id: 'vf_cort', name: 'Shopping on one wheel', text: 'Carrer de la Cort on the back wheel, 20 m', street: /^Carrer de la Cort$/, k: 'gap:cort', n: 1, pts: 900 },
  { id: 'vf_kerb', name: 'Polishing the granite', text: 'Grind 25 m of kerb on Rambla de Nostra Senyora', street: /^Rambla de Nostra Senyora$/, k: 'grind', n: 25, pts: 800, unit: 'm' },
  { id: 'vf_market', market: true, name: 'Mind the lettuces', text: 'Four near misses in 90 seconds at the market', street: /^Rambla de Sant Francesc$/, k: 'nearmiss', n: 4, secs: 90, pts: 700 },
  { id: 'vf_square', name: 'Make way, a tower is coming down', text: 'Ring at eight people on Plaça de la Vila', near: [41.34624, 1.69836, 70], k: 'bells', n: 8, pts: 600 },
  { id: 'vf_tarragona', name: 'The road to Tarragona', text: 'A wheelie of 60 m on the Avinguda de Tarragona', street: /^Avinguda de Tarragona$/, k: 'wheelie', n: 60, max: true, pts: 900, unit: 'm' },
  { id: 'vf_arts', name: 'Performance art', text: 'Fly off the ramp of Plaça de les Arts three times', near: [41.33950, 1.70585, 60], k: 'ramp', n: 3, pts: 700 },
  { id: 'vf_girada', name: 'Nobody has scratched it yet', text: 'One combo of 2,500 in la Girada', near: [41.33793, 1.70130, 220], k: 'combo', n: 2500, max: true, pts: 900 },
];
