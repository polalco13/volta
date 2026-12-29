// What there is to do and to find in Vilafranca del Penedès: the same lists that Barcelona has in src/places.js, src/jobs.js, src/modernista.js, src/play/spawn-places.js and src/drive/. Those files hand out these ones when CITY=vilafranca.
// Positions come from OpenStreetMap, December 2026. What a line claims was read in the heritage map of the Diputació de Barcelona, the Gran Enciclopèdia Catalana or the Catalan Wikipedia; see docs/CITIES.md.
export const STARTS = [ // name, lat, lon, heading as a compass bearing
  ['Plaça de Jaume I', 41.34705, 1.69640, 88], ['Plaça de la Vila', 41.34624, 1.69836, 325], ['Rambla de Nostra Senyora', 41.34555, 1.70065, 233], ['Rambla de Sant Francesc', 41.34520, 1.69850, 318], ['Railway station', 41.34481, 1.70285, 110],
  ['Miravinya Sant Pau', 41.35890, 1.68250, 150], ['Mercat de Sant Salvador', 41.34200, 1.69300, 20], ['La Girada', 41.33759, 1.70163, 0], ['L’Espirall', 41.35348, 1.70287, 200], ['Among the vines, below Sant Pau', 41.35669, 1.68617, 134],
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
  { id: 'castell', item: 'castell_sash', scale: .85, name: 'The sash of the green shirts', a: ['Railway station', 41.34481, 1.70285], b: ['Plaça de la Vila', 41.34624, 1.69836], go: 'It is the 30th of August and the square is full. The one at the bottom cannot find a sash.', end: 'Wound ten times round. The tower went up, and came down again in the right order.' },
  { id: 'cava', item: 'cava_bucket', scale: .72, name: 'Do not shake', a: ['Mastinell', 41.35300, 1.68400], b: ['Rambla de Nostra Senyora', 41.34555, 1.70065], go: 'Six bottles, on ice, down a track between the vines. Good luck.', end: 'Five corks stayed in. The sixth is now somewhere over Moja.' },
  { id: 'giant', item: 'giant_hand', scale: .8, name: 'A hand for the giant', a: ['La Girada', 41.33759, 1.70163], b: ['Casa de la Festa Major', 41.34805, 1.69679], go: 'The parade giant has come apart at the wrist, and the Tronada is about to go off.', end: 'Glued, waved, danced. Four metres tall and not a word of thanks.' },
  { id: 'vermut', item: 'vermouth_tray', scale: .72, name: 'The hour of the vermouth', a: ['Mercat de Sant Salvador', 41.34200, 1.69300], b: ['Plaça de Jaume I', 41.34705, 1.69640], go: 'It is ten to one. Vermouth is at one. In a town of wine they are strict about it.', end: 'One olive each. Nobody mentioned the siphon.' },
  { id: 'santjordi', item: 'rose_and_book', scale: .8, name: 'A book and a rose', a: ['L’Espirall', 41.35348, 1.70287], b: ['Rambla de Sant Francesc', 41.34520, 1.69850], go: 'It is Sant Jordi, every rose costs double, and somebody has forgotten somebody.', end: 'Rose delivered. The book turned out to be about cycling.' },
  { id: 'coca', item: 'coca_sant_joan', scale: .75, name: 'Midsummer cake', a: ['Plaça de Jaume I', 41.34705, 1.69640], b: ['Miravinya Sant Pau', 41.35890, 1.68250], go: 'It is the night of Sant Joan, the fire is on the hill, and the cake is not.', end: 'Uphill, and with candied fruit. Eaten in four minutes.' },
  { id: 'gall', item: 'gall_penedes', scale: .74, name: 'He does not like cobbles', a: ['Below Sant Pau', 41.35669, 1.68617], b: ['Rambla de Sant Francesc', 41.34520, 1.69850], go: 'The poultry fair opens in a few minutes and its best cock is still among the vines. He bites.', end: 'First prize. He looked at you as if he had done the pedalling.' },
  { id: 'colom', item: 'colom_aliga', scale: .8, name: 'The eagle has dropped something', a: ['Casa de la Festa Major', 41.34805, 1.69679], b: ['Mercat de Sant Salvador', 41.34200, 1.69300], go: 'The eagle has to dance in five minutes, and there is nothing in its beak.', end: 'Back in the beak. Do not tell the dove it is stuffed.' },
  { id: 'catanies', item: 'catanies_box', scale: .85, name: 'Thirty-four of them', a: ['Plaça de la Vila', 41.34624, 1.69836], b: ['L’Espirall', 41.35348, 1.70287], go: 'A box of catànies for a grandmother. She will count them, and one is already gone.', end: 'She counted. She looked at your fingers. She said nothing, which was worse.' },
  { id: 'gralla', item: 'gralla_case', scale: .68, name: 'Nobody goes up without it', a: ['La Girada', 41.33759, 1.70163], b: ['Plaça de la Vila', 41.34624, 1.69836], go: 'The tower climbs by ear: the gralla tells the people underneath how high it is. The player has left it at home.', end: 'Three notes, and four hundred people held their breath.' },
  { id: 'porro', item: 'porro_tray', scale: .72, name: 'No glasses', a: ['Rambla de Nostra Senyora', 41.34555, 1.70065], b: ['Mastinell', 41.35300, 1.68400], go: 'Somebody up at the cellar says they can drink from a porró. Everybody wants to see that.', end: 'They could not. A white shirt, too.' },
  { id: 'diables', item: 'carretilles_box', scale: .74, name: 'Powder for the devils', a: ['La Girada', 41.33759, 1.70163], b: ['Plaça de Jaume I', 41.34705, 1.69640], go: 'Thirty devils are waiting before the basilica with nothing to light. Keep away from anybody who smokes.', end: 'Lit. You may want to stand a little further back. Further.' },
  { id: 'xato', item: 'xato_morter', scale: .74, name: 'Three Maria biscuits', a: ['Teatre Cal Bolet', 41.34440, 1.69992], b: ['L’Espirall', 41.35348, 1.70287], go: 'Five towns quarrel over the sauce for a xató. This one is Vilafranca’s, and the secret is in the biscuit.', end: 'Not a word about the biscuits. The gentleman from Sitges asked twice.' },
  { id: 'raim', item: 'grape_basket', scale: .72, name: 'The first grapes', a: ['Below Sant Pau', 41.35669, 1.68617], b: ['Basílica de Santa Maria', 41.34705, 1.69640], go: 'The first grapes go to church before they go to the cellar. Wasps are included.', end: 'Blessed, all but the handful you had at the lights.' },
  { id: 'caganer', item: 'caganer', scale: .9, name: 'Somebody is missing from the crib', a: ['Railway station', 41.34481, 1.70285], b: ['Plaça de Jaume I', 41.34705, 1.69640], go: 'The nativity scene is complete but for the shepherd who squats behind a bush. He came by train.', end: 'Put back behind the bush, trousers down. The year may begin.' },
];
export const PLACES = [ // id of the picture in data/spawn/, name, what one sees there, lat, lon, heading
  ['vf_jaume', 'Plaça de Jaume I', 'The basilica and the tower of stone people', 41.34705, 1.69640, 88], ['vf_vila', 'Plaça de la Vila', 'Where the human towers go up', 41.34624, 1.69836, 314], ['vf_rambla', 'Rambla de Nostra Senyora', 'Plane trees where the wall used to be', 41.34555, 1.70065, 233],
  ['vf_vinyes', 'Among the vines', 'Rows of xarel·lo down to the first houses', 41.35669, 1.68617, 134], ['vf_santpau', 'Miravinya Sant Pau', 'The whole Penedès at your feet', 41.35890, 1.68250, 150], ['vf_estacio', 'Railway station', 'Off the train and into the old town', 41.34481, 1.70285, 110],
];
export const ROOMS = {};
export const RACES = [ // night: the clock goes to night for this race and back afterwards
  { id: 'vf_ronda', name: 'Round the town', text: 'Down the Avinguda de Tarragona, round la Girada and home past the station.', rivals: 5, at: [[41.3472, 1.7030], [41.3416, 1.6945], [41.3370, 1.7000], [41.3425, 1.7045]] },
  { id: 'vf_vinyes', name: 'The vineyard run', text: 'Out of l’Espirall and in among the vines.', rivals: 4, at: [[41.3535, 1.7030], [41.3573, 1.7006], [41.35085, 1.69897], [41.34984, 1.68840], [41.3533, 1.6850]] },
  { id: 'vf_santpau', name: 'Up to Sant Pau', text: 'A hundred metres of climb, rows of vines on both sides, and the whole Penedès at the finish.', rivals: 5, at: [[41.35138, 1.70126], [41.34954, 1.69314], [41.35082, 1.68625], [41.35560, 1.68036], [41.3590, 1.6825]] },
  { id: 'vf_estacio', name: 'The train will not wait', text: 'From the station down the Avinguda de Barcelona and home along the Avinguda de la Pelegrina.', rivals: 4, at: [[41.34479, 1.70291], [41.34693, 1.70638], [41.34795, 1.71074], [41.35245, 1.70847], [41.35407, 1.70637]] },
  { id: 'vf_poligon', name: 'The trading estate', text: 'Wide roads, square corners, and streets called Wine, Cava and Macabeu.', rivals: 6, at: [[41.33043, 1.68051], [41.33381, 1.6749], [41.33255, 1.67012]] },
  { id: 'vf_nit', name: 'Night of Sant Fèlix', text: 'After the fireworks: la Girada and the ring road, by headlight.', rivals: 6, night: true, at: [[41.337, 1.7], [41.33594, 1.70478], [41.33855, 1.70698], [41.34733, 1.70815]] },
];
export const TRAPS = [ // all INVENTED
  { id: 'vf_barcelona', kind: 'barrels', name: 'Barrels on the Avinguda de Barcelona', at: [41.34762, 1.7094], side: 1 },
  { id: 'vf_mar', kind: 'barrels', name: 'Barrels on the Ronda de Mar', at: [41.33594, 1.70478], side: 1 },
  { id: 'vf_moja', kind: 'barrels', name: 'Barrels on the road to Moja', at: [41.33756, 1.69639], side: -1 },
  { id: 'vf_igualada', kind: 'scaffold', name: 'Scaffold on Carrer d’Igualada', at: [41.35187, 1.70586], side: 1 },
  { id: 'vf_europa', kind: 'pipes', name: 'Sewer pipes on the Avinguda d’Europa', at: [41.33783, 1.69901], side: 1 },
  { id: 'vf_ors', kind: 'scaffold', name: 'Scaffold on Carrer d’Eugeni d’Ors', at: [41.34486, 1.69307], side: -1 },
  { id: 'vf_vilanova', kind: 'barrels', name: 'Barrels on the Avinguda de Vilanova', at: [41.34186, 1.70211], side: 1 },
];
export const HIDEOUTS = [
  { id: 'vf_escudellers', name: 'Carrer dels Escudellers', at: [41.34735, 1.69721] }, { id: 'vf_nou', name: 'Behind Sant Francesc', at: [41.34457, 1.69664] }, { id: 'vf_poblenou', name: 'Poble Nou', at: [41.34125, 1.69774] }, { id: 'vf_espirall', name: 'L’Espirall', at: [41.35400, 1.70400] },
  { id: 'vf_gall', name: 'Carrer de Pati del Gall', at: [41.34927, 1.70242] }, { id: 'vf_sol', name: 'Carrer del Sol', at: [41.34594, 1.70351] }, { id: 'vf_mig', name: 'Passatge del Mig', at: [41.33749, 1.69399] }, { id: 'vf_ferran', name: 'Carrer de Ferran', at: [41.34824, 1.69414] },
];
/** What the police say differently here (src/drive/chase/radio.js), and where the roads lead: towards the east, south, west and north. */
export const RADIO = {
  heat: ['This is getting serious. Heat level {n}.', 'Level {n}. Wake up the others. Both of them.', 'Level {n}. Tell the mayor the balcony has to wait.'],
  down: ['We are out. The car is finished. We are fine.', 'Unit down. We will take the R4.', 'Our car is wrecked. The siren still works.'],
};
export const ROADS = ['towards Barcelona', 'towards the sea', 'towards Tarragona', 'towards the vines'];
/** Missions of src/play/missions.js that need something only Barcelona has. */
export const ELSEWHERE = new Set(['thief', 'macba', 'transit', 'interview', 'basilica', 'row', 'zoo', 'boost']);
/** Where pigeons gather: lat, lon, how many. */
export const FLOCKS = [[41.34708, 1.69675, 30], [41.34648, 1.69800, 18], [41.34626, 1.69850, 10], [41.34532, 1.69996, 14], [41.34515, 1.69842, 16], [41.34806, 1.70558, 12], [41.34490, 1.70290, 10]];
export const CATS = [[41.34734, 1.69723], [41.34611, 1.69777], [41.34660, 1.69600], [41.34835, 1.69760], [41.34452, 1.69661], [41.35310, 1.68487]];
