// What there is to do and to find in Vilafranca del Penedès: the same lists that Barcelona has in src/places.js, src/jobs.js, src/modernista.js, src/play/spawn-places.js and src/drive/. Those files hand out these ones when CITY=vilafranca.
// Positions come from OpenStreetMap, December 2026. What a line claims was read in the heritage map of the Diputació de Barcelona, the Gran Enciclopèdia Catalana or the Catalan Wikipedia; see docs/CITIES.md.
export const STARTS = [ // name, lat, lon, heading as a compass bearing
  ['Plaça de Jaume I', 41.34705, 1.69640, 88], ['Plaça de la Vila', 41.34640, 1.69805, 330], ['Rambla de Nostra Senyora', 41.34585, 1.69960, 30], ['Rambla de Sant Francesc', 41.34480, 1.69850, 45], ['Railway station', 41.34500, 1.70270, 270],
  ['Miravinya Sant Pau', 41.35890, 1.68250, 150], ['Mercat de Sant Salvador', 41.34200, 1.69300, 20], ['La Girada', 41.33760, 1.70160, 0], ['L’Espirall', 41.35340, 1.70290, 200], ['Among the vines, by Mastinell', 41.35300, 1.68400, 120],
];
export const SIGHTS = [ // name, lat, lon, metres, line
  ['Basílica de Santa Maria', 41.34705, 1.69734, 55, 'The first stone went down in 1285 and the bishop came to bless it in 1484. The front with the great portal is from 1903.'],
  ['Monument als Castellers', 41.34702, 1.69653, 28, 'Josep Cañas, 1963. Five people standing on each other’s shoulders, in limestone, so that for once nobody has to hold on.'],
  ['Vinseum', 41.34672, 1.69684, 30, 'The museum of wine, in the old Palau Reial. It keeps a whole cellar from Poblet and more porrons than anybody could lift.'],
  ['Palau Baltà', 41.34723, 1.69706, 25, 'A Gothic town palace of the 14th century, made over in 1522. Two towers, and a door that is not in the middle.'],
  ['Casa de la Vila', 41.34656, 1.69782, 28, 'The town hall. On the 30th of August its balconies are the best seats in the world for human towers.'],
  ['Capella de Sant Pelegrí', 41.34685, 1.69640, 20, 'The smallest neighbour on the square of the big church.'],
  ['Sant Joan', 41.34626, 1.69861, 25, 'One Gothic nave, a rose window, an eight-sided bell tower and a garden behind iron bars.'],
  ['Sant Francesc', 41.34491, 1.69739, 35, 'The church of the Franciscans, outside the old wall. Medieval lords sleep along the walls in stone.'],
  ['Santíssima Trinitat', 41.34810, 1.69990, 30, 'The church of the Trinitarians, whose trade was to buy captives free.'],
  ['Casa de la Festa Major', 41.34805, 1.69679, 25, 'Here the giants, the dragon and the eagle wait for the 29th of August.'],
  ['Milà i Fontanals', 41.34464, 1.69875, 30, 'Unveiled in 1912. An angel holds a palm in one hand and the Venus de Milo in the other.'],
  ['Teatre Cal Bolet', 41.34440, 1.69992, 30, 'The theatre of the town. Curtain up in the evening, vermouth across the road before it.'],
  ['Railway station', 41.34475, 1.70319, 45, 'The railway arrived in 1865. The R4 still starts and ends some of its trains here.'],
  ['Mercat de Sant Salvador', 41.34197, 1.69267, 35, 'The market on the road to Tarragona.'],
  ['Creu de Sant Salvador', 41.34157, 1.69448, 25, 'A Gothic cross that has moved house: it has stood at this corner since 1859.'],
  ['Creu de la Pelegrina', 41.35732, 1.70064, 25, 'It once stood by the gate to la Granada. Now it sees the road to les Cabanyes off.'],
  ['Mastinell', 41.35328, 1.68496, 55, 'A cellar and hotel among its own vines.'],
  ['Miravinya Sant Pau', 41.35896, 1.68240, 60, 'The hill above the town: vines as far as the eye goes, and the saw of Montserrat behind them.'],
];
/** Houses with a plate in the pavement: name, lat, lon, address, line. */
export const HOUSES = [
  ['Casa Josep Cerdà', 41.34643, 1.69832, 'Plaça de la Vila, 2', 'Santiago Güell i Grau, 1893. He was the town’s architect, and half the good balconies are his fault.'],
  ['Casa Carles Parés', 41.34662, 1.69919, 'Listed in the inventory of Catalan architecture', 'Four bays, two floors and an attic, with ornament borrowed from the classics.'],
  ['Antic Hospital Comarcal', 41.34472, 1.69692, 'Carrer de Sant Pere', 'A convent, then a hospital. The works of 1890 already smell of modernisme: brick, and stone laid like crazy paving.'],
];
export const JOBS = [ // item: a model from the workshop, carried in the front basket
  { id: 'castell', item: 'castell_sash', scale: .85, name: 'The sash of the green shirts', a: ['Railway station', 41.34500, 1.70270], b: ['Plaça de la Vila', 41.34640, 1.69805], go: 'It is the 30th of August and the square is full. The one at the bottom cannot find a sash.', end: 'Wound ten times round. The tower went up, and came down again in the right order.' },
  { id: 'cava', item: 'cava_bucket', scale: .72, name: 'Do not shake', a: ['Mastinell', 41.35300, 1.68400], b: ['Rambla de Nostra Senyora', 41.34585, 1.69960], go: 'Six bottles, on ice, down a track between the vines. Good luck.', end: 'Five corks stayed in. The sixth is now somewhere over Moja.' },
  { id: 'giant', item: 'giant_hand', scale: .8, name: 'A hand for the giant', a: ['La Girada', 41.33760, 1.70160], b: ['Casa de la Festa Major', 41.34805, 1.69679], go: 'The parade giant has come apart at the wrist, and the Tronada is about to go off.', end: 'Glued, waved, danced. Four metres tall and not a word of thanks.' },
  { id: 'vermut', item: 'vermouth_tray', scale: .72, name: 'The hour of the vermouth', a: ['Mercat de Sant Salvador', 41.34200, 1.69300], b: ['Plaça de Jaume I', 41.34705, 1.69640], go: 'It is ten to one. Vermouth is at one. In a town of wine they are strict about it.', end: 'One olive each. Nobody mentioned the siphon.' },
  { id: 'santjordi', item: 'rose_and_book', scale: .8, name: 'A book and a rose', a: ['L’Espirall', 41.35340, 1.70290], b: ['Rambla de Sant Francesc', 41.34480, 1.69850], go: 'It is Sant Jordi, every rose costs double, and somebody has forgotten somebody.', end: 'Rose delivered. The book turned out to be about cycling.' },
  { id: 'coca', item: 'coca_sant_joan', scale: .75, name: 'Midsummer cake', a: ['Plaça de Jaume I', 41.34705, 1.69640], b: ['Miravinya Sant Pau', 41.35890, 1.68250], go: 'It is the night of Sant Joan, the fire is on the hill, and the cake is not.', end: 'Uphill, and with candied fruit. Eaten in four minutes.' },
];
export const PLACES = [ // id of the picture in data/spawn/, name, what one sees there, lat, lon, heading
  ['vf_jaume', 'Plaça de Jaume I', 'The basilica and the tower of stone people', 41.34705, 1.69640, 88], ['vf_vila', 'Plaça de la Vila', 'Where the human towers go up', 41.34640, 1.69805, 330], ['vf_rambla', 'Rambla de Nostra Senyora', 'Plane trees where the wall used to be', 41.34585, 1.69960, 30],
  ['vf_vinyes', 'Among the vines', 'Rows of xarel·lo up to the first houses', 41.35300, 1.68400, 120], ['vf_santpau', 'Miravinya Sant Pau', 'The whole Penedès at your feet', 41.35890, 1.68250, 150], ['vf_estacio', 'Railway station', 'Off the train and into the old town', 41.34500, 1.70270, 270],
];
export const ROOMS = {};
export const RACES = [
  { id: 'vf_ronda', name: 'Round the town', text: 'Down the Avinguda de Tarragona, round la Girada and home past the station.', rivals: 5, at: [[41.3472, 1.7030], [41.3416, 1.6945], [41.3370, 1.7000], [41.3425, 1.7045]] },
  { id: 'vf_vinyes', name: 'The vineyard run', text: 'Out of l’Espirall and in among the vines.', rivals: 4, at: [[41.3535, 1.7030], [41.3573, 1.7006], [41.3533, 1.6850]] },
];
export const TRAPS = [];
export const HIDEOUTS = [
  { id: 'vf_escudellers', name: 'Carrer dels Escudellers', at: [41.34745, 1.69725] }, { id: 'vf_nou', name: 'Behind Sant Francesc', at: [41.34460, 1.69650] }, { id: 'vf_poblenou', name: 'Poble Nou', at: [41.34125, 1.69774] }, { id: 'vf_espirall', name: 'L’Espirall', at: [41.35400, 1.70400] },
];
/** Missions of src/play/missions.js that need something only Barcelona has. */
export const ELSEWHERE = new Set(['thief', 'macba', 'sprint', 'transit', 'interview', 'basilica', 'row', 'zoo', 'dispatch', 'claws', 'drop', 'boost']);
/** Where pigeons gather: lat, lon, how many. */
export const FLOCKS = [[41.34708, 1.69675, 30], [41.34648, 1.69800, 18], [41.34626, 1.69850, 10], [41.34590, 1.69955, 14], [41.34480, 1.69860, 16], [41.34806, 1.70558, 12], [41.34490, 1.70290, 10]];
export const CATS = [[41.34735, 1.69720], [41.34612, 1.69780], [41.34660, 1.69600], [41.34835, 1.69760], [41.34455, 1.69660], [41.35310, 1.68480]];
