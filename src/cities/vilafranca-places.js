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
  ['Palau Baltà', 41.34723, 1.69706, 25, 'A Gothic town palace of the 14th century, made over in the 16th. Two towers, and a door that is not in the middle.'],
  ['Plaça de la Vila', 41.34624, 1.69836, 28, 'On the 30th of August nobody can fall over here: there is no room. The human towers go up from the middle of the crowd.'],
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
  ['Mastinell', 41.35328, 1.68496, 55, 'GCA Arquitectes, 2012. A cellar and hotel of bottles lying on their rack, under a roof of broken tiles that rolls like the sea.'],
  ['Bodegues Torres', 41.344869, 1.704104, 34, 'Two halls of 1874 and 1884 across from the platforms. Wine likes to live near a railway.'],
  ['Bodegues Pinord', 41.343196, 1.702705, 26, 'A cellar on a street of cellars. The whole quarter grew between the vats and the trains.'],
  ['Cinema Kubrick', 41.345631, 1.697051, 22, 'One hall since 1994. It went dark in December 2021, and half a year later the film club and the town hall switched it on again.'],
  ['El Grill Vilafranca', 41.344767, 1.699612, 14, 'A bar, a terrace and a floor in a house of 1889. The vermouth comes first, the band after.'],
  ['Miravinya Sant Pau', 41.35896, 1.68240, 60, 'The hill above the town: vines as far as the eye goes, and the saw of Montserrat behind them.'],
  ['Mercat de la Carn', 41.34771, 1.69631, 22, 'The old meat market, 1878. Before that the site was a theatre, and before that a press for the last drops of the grapes.'],
  ['Bishop Torras i Bages', 41.34747, 1.69592, 14, 'A slab of Montserrat with a bishop on it. The stone had been waiting in the square for years before anybody told it what for.'],
  ['Sant Ramon de Penyafort', 41.34611, 1.69874, 14, 'The patron saint of lawyers, in white marble, by Joan Rebull. He holds his book with both hands, as one should with a contract.'],
  ['Font de Sant Joan', 41.34609, 1.6985, 19, 'Four basins, 1866. It was opened on the 30th of August with the mayor, the priest and everybody’s uncle.'],
  ['Font dels alls', 41.34562, 1.69735, 14, 'The garlic fountain, 1866. It moved here in 1890, and they gave it a trough at the back for the horses.'],
  ['Font del Carme', 41.34747, 1.69935, 14, 'Tiles from 1944, to remember the convent of the Carmelites, which was pulled down in July 1936.'],
  ['Font dels jueus', 41.34662, 1.6952, 12, 'The fountain of the Jews: one brass tap, one stone bowl and several hundred years of people waiting their turn.'],
  ['Padró de Santa Magdalena', 41.35052, 1.70073, 16, 'A wayside pillar already on record in the 16th century. It has moved several times since. It is slow, but it moves.'],
  ['Casa de la Pia Almoina', 41.34694, 1.69905, 14, 'A Gothic house. It belonged to the chapter of Barcelona cathedral, and later to whoever won the auction.'],
  ['Palau del Marquès d’Alfarràs', 41.34726, 1.69561, 20, 'King Ferdinand VII slept here in 1802. After him came a school, which was noisier.'],
  ['Monument als Falcons', 41.34408, 1.69916, 22, 'Ten storeys of steel people over a pond, 1998. None of them has a sore shoulder.'],
  ['The wall of hands', 41.35168, 1.70455, 18, 'A monument to the wine region: two bronze walls full of hands, and between them a floor of bottles.'],
  ['Lluís Companys', 41.34021, 1.7019, 20, 'Black stone for the president of Catalonia whom Franco had shot in 1940.'],
  ['Columna d’Hèrcules', 41.34796, 1.71093, 24, 'Vertebrae that one can sit on, by Guido Dettoni. Its sisters sailed to Sydney in 2003, and this one missed the boat.'],
  ['La Fassina Just', 41.34924, 1.68896, 40, 'A distillery of 1941: three long halls under vaults of thin brick. It used to turn wine into something stronger.'],
  ['Centre Agrícola', 41.34483, 1.69995, 32, 'August Font, 1892. The club of the landowners, until in the civil war a revolutionary committee borrowed the armchairs.'],
  ['Casino Unió Comercial', 41.34528, 1.69856, 16, 'A café in front, a theatre behind. The society was founded in 1853, and the coffee has been discussed ever since.'],
  ['La Principal', 41.34479, 1.70064, 29, 'The society was named after a theatre that it only rented. In 1920 it began to build its own.'],
  ['Old savings bank', 41.34588, 1.70087, 18, 'Drawings scratched into the plaster in 1952. It opened during the wine fair of 1953, so nobody remembers the speeches.'],
  ['Hermitage of Sant Pau', 41.35902, 1.68265, 28, 'Hermits lived in these rocks. In 1392 King John I gave them the synagogue of the Jews of Vilafranca, who were not asked.'],
  ['Cemetery', 41.35236, 1.7004, 45, 'The law of 1787 sent the dead out of town. The town took its time and opened this one in 1839.'],
  ['Carrer del Comerç', 41.34368, 1.70298, 25, 'The street the railway made: warehouses shoulder to shoulder, so that a barrel never had far to roll to its train.'],
  ['Casa Carbonell', 41.347, 1.69819, 14, 'Josep Domènech i Estapà, 1892. He could not stand modernisme. The rest of the street did not listen.'],
  ['Casa Amàlia Soler', 41.34666, 1.69804, 14, '1879. On the corner across from the town hall, with balconies on both streets and a view of everybody’s business.'],
  ['The oil mill at the petrol station', 41.35066, 1.70547, 20, 'The Vives family put it together again in 2004, and twice a year it runs. Olive oil only. The pumps are over there.'],
  ['The wine press', 41.34983, 1.69785, 18, 'One great screw and one round stone. The animal that walked in circles has retired.'],
  ['Room to live in', 41.35006, 1.6974, 18, 'Luis Colomo, 2002: a pebble the size of a door, with a slit to look through. It won the first sculpture prize of the town.'],
  ['Against intolerance', 41.33924, 1.7032, 20, 'A sheet of rusty iron and a piece of wire, for the people of the Penedès who were sent to the Nazi camps.'],
  ['Auditori', 41.34881, 1.68845, 30, '2007. The architects put a concert hall next to an old distillery. The spirits do not seem to mind.'],
  ['La Creueta', 41.34915, 1.68764, 22, 'A cross on a crossroads since the 15th century. Pulled down in 1934, up again in 1947.'],
  ['Creu dels Cirerers', 41.34812, 1.71078, 24, 'The cross of the cherry trees. Down in 1934, up in 1949, and down again in 1951, that time by the wind.'],
  ['Hospital of Sant Pere', 41.34471, 1.69697, 22, 'Friars, then the sick, then poor children, then the sick again. The cloister has heard it all.'],
];
/** The official modernista route of the town, edition of 2025: all 33 stops, with the architect and the year it gives, in the order of the shortest ride (2.8 km), each with a plate in the pavement: name, lat, lon, address, line. */
export const HOUSES = [
  ['Casa de la Vila', 41.346491, 1.69799, 'Carrer de la Cort, 14 · no. 5 of the official route', 'Eugeni Campllonch, 1909. A Gothic house with a new face: garlands, lamps and two balconies that do not match.'],
  ['The lamps of Santa Maria', 41.346742, 1.697696, 'Carrer de Santa Maria · no. 1 of the official route', 'Out of the forge of Melcior Baltà. The name of whoever drew them got lost. Come back at dusk, when they give the street its colours.'],
  ['Crypt of Santa Maria', 41.34705, 1.697337, 'Plaça de Jaume I, under the basilica · no. 2 of the official route', 'Josep Llimona, 1916. Down at the end of the crypt seven marble figures bury a man, and not one of them makes a sound.'],
  ['Casa Josepa Florit', 41.347393, 1.69778, 'Plaça de la Constitució, 26 · no. 22 of the official route', 'Santiago Güell, 1907. He was the town’s architect. You will be hearing that name again. And again.'],
  ['Mercat de gallines', 41.348029, 1.696914, 'Plaça del Vall del Castell, 13 · no. 16 of the official route', 'Santiago Güell, 1911. A market for hens and offal, drawn with as much love as a palace. The present tenants are giants.'],
  ['Casa Josep Bertran', 41.347325, 1.696252, 'Plaça de Jaume I, 18 · no. 25 of the official route', '1914. Flowers in relief along the top, tied together with stone balusters, for whoever looks down from the bell tower.'],
  ['Casa Claramunt', 41.347396, 1.6961, 'Plaça de Jaume I, 24 · no. 26 of the official route', '1905, for Maria Claramunt. A wave for a cornice, and under it three oval eyes that follow you round the square.'],
  ['Casa Vicenç Mestre', 41.346482, 1.695222, 'Carrer d’Hermenegild Clascar, 21 · no. 17 of the official route', 'Santiago Güell, 1903. Built for work, not for show. Then somebody handed the bricklayer a drawing of a cloud.'],
  ['Asil Inglada Via', 41.346369, 1.695456, 'Carrer d’Hermenegild Clascar, 15 · no. 18 of the official route', 'Santiago Güell, 1914. Brick, pebbles and tiles for people who had nothing. He did not draw it any cheaper for that.'],
  ['Casa Gaietà Font-rodona', 41.346004, 1.696227, 'Carrer d’Hermenegild Clascar, 1 · no. 20 of the official route', 'Antoni Serrallach, 1903. The only house he has on this route. Look over the balconies: the plaster is in bloom.'],
  ['Casa Rigual Artigues', 41.346293, 1.696647, 'Carrer de Sant Bernat, 17 · no. 3 of the official route', 'A quiet one, in a side street. The route sends you here on purpose, so take off your helmet and look.'],
  ['Cal Figarot', 41.345845, 1.696611, 'Carrer del General Prim, 11 · no. 19 of the official route', 'August Font, 1888, for Maria Via. Neo-Gothic outside, green shirts inside: the Castellers de Vilafranca live here.'],
  ['Magatzem Magí Figueres', 41.345896, 1.696888, 'Carrer del General Prim, 12 · no. 21 of the official route', 'Santiago Güell, 1904. A warehouse at the bottom of a garden, with stone flowers on the cornice. The wine must have been flattered.'],
  ['Casa Josep Jané i Alegret', 41.346045, 1.697677, 'Carrer de la Cort, 28 · no. 7 of the official route', 'Eugeni Campllonch, 1909. Medieval bones, and a glass bay round the corner so that nobody in the street goes unseen.'],
  ['Casa Ramon Quer i Via', 41.34607, 1.69808, 'Carrer dels Consellers, 6 · no. 6 of the official route', 'Santiago Güell, 1906. The street is so narrow that he put everything into the railings, where you cannot miss it.'],
  ['Casa Josep Serdà', 41.345588, 1.698048, 'Rambla de Sant Francesc, 15 · no. 4 of the official route', 'Santiago Güell, 1897. The oldest Güell on the route, still with one foot in the Middle Ages.'],
  ['Casa Maria Raurell', 41.344978, 1.69695, 'Carrer de Sant Pere, 16 · no. 27 of the official route', 'Santiago Güell, 1914. The top of the front rolls like the hills behind the town, with leaves on.'],
  ['Casa Batlle', 41.344564, 1.696616, 'Carrer de Sant Pere, 34 · no. 28 of the official route', 'Santiago Güell, 1908. Two houses that married: one with a great wooden eave, the other with a glass bay and round shoulders.'],
  ['Casa Manel Pecero', 41.344828, 1.698064, 'Rambla de Sant Francesc, 20 · no. 8 of the official route', 'Santiago Güell, 1912. Under the eaves there are two landscapes in broken tiles. Stop the bicycle first, then look up.'],
  ['Casa Josep Cañas', 41.344993, 1.69933, 'Rambla de Nostra Senyora, 20 · no. 10 of the official route', 'Antoni Pons, 1911 to 1916. Five years for one front. Looking at that bay, one understands.'],
  ['Casa Miró', 41.344816, 1.6997, 'Rambla de Nostra Senyora, 47 · no. 9 of the official route', 'Santiago Güell, 1905. A stone tree grows up between the windows. No relation to the painter.'],
  ['Casa Antoni Galtés', 41.344098, 1.700861, 'Carrer del Casal, 5 · no. 11 of the official route', 'Santiago Güell, 1912. Mascaró makes brandy and cava behind these garlands. Breathe in as you go past.'],
  ['Railway station', 41.344804, 1.703083, 'Plaça de l’Estació · no. 32 of the official route', '1911. The one modernista house where you may wait for hours and nobody asks what you are doing.'],
  ['Casa Torres', 41.345293, 1.703118, 'Carrer de Misser Rufet, 7 · no. 31 of the official route', '1873, with a balcony of glass from 1901. Three little towers on top, as if the house had been given a crown for its birthday.'],
  ['Magatzems Mory', 41.34594, 1.703584, 'Carrer del Sol, 26 · no. 29 of the official route', 'Santiago Güell, 1917. A gable that climbs down in steps, and brick everywhere it matters. Wine slept well in here.'],
  ['Casa Solé', 41.345841, 1.702063, 'Avinguda de Barcelona, 8 · no. 30 of the official route', 'Eugeni Campllonch, 1904. On the road in from Barcelona, to let visitors know that the town was doing well.'],
  ['Casa Maria Torres', 41.345669, 1.701302, 'Rambla de Nostra Senyora, 11 · no. 12 of the official route', 'Santiago Güell, 1909. Pebbles, blue tiles and a bay window. He had a good year, and so had the grapes.'],
  ['Casa Berger', 41.345557, 1.70033, 'Rambla de Nostra Senyora, 6 · no. 13 of the official route', 'Santiago Güell and Marcel·lià Coquillat, 1910. The big one. Four fifths palace, one fifth look-out tower.'],
  ['Casa Josep Guasch', 41.346333, 1.700066, 'Carrer de la Parellada, 39 · no. 14 of the official route', 'Santiago Güell, 1905. Flowers over every door and three oval eyes under the roof.'],
  ['Casa Mercè Torres', 41.346622, 1.699553, 'Carrer de Puigmoltó, 3 · no. 15 of the official route', 'Eugeni Campllonch, 1908. Iron marigolds at nose height. They need no water.'],
  ['Casa Germanes Estadella', 41.348354, 1.699532, 'Carrer dels Ferrers, 60 · no. 23 of the official route', 'Santiago Güell, 1905. Three and a half metres wide. The Estadella sisters did not waste one of them.'],
  ['Casa Albert Moliner', 41.348557, 1.700666, 'Carrer de la Font, 59 · no. 24 of the official route', 'Eugeni Campllonch, 1899. A round tower with battlements, against nobody in particular.'],
  ['Magatzems Berger', 41.349261, 1.705235, 'Carrer de Pere Alagret, 90 · no. 33 of the official route', 'Antoni Pons, 1920. The last one, out by the edge: oval eyes, steps and pinnacles on a shed for barrels.'],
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
  { id: 'vf_nit', name: 'Night of Sant Fèlix', text: 'After the fireworks: from la Girada up the Avinguda de Tarragona and across the whole town, by headlight.', rivals: 6, night: true, at: [[41.337, 1.7], [41.34122, 1.69414], [41.34555, 1.70074], [41.34733, 1.70815]] },
];
/** The season: where each rival is at home, what they say of it, and the race one has to win besides. All INVENTED. */
export const SEASON = {
  nit: { name: 'Quim, taxi 14', home: 'vf_nit', second: 'vf_estacio', trick: 'I have driven people home from the Festa Major for thirty years. I know that road asleep.' },
  corall: { name: 'Marta de la Girada', home: 'vf_ronda', second: 'vf_nit', trick: 'La Girada means the bend. I grew up in it.' },
  brasa: { home: 'vf_poligon', second: 'vf_vinyes', trick: 'I learnt to drive on Carrer del Cava. On a Sunday. It was empty.' },
  pols: { home: 'vf_estacio', second: 'vf_poligon', trick: 'I have never missed the R4. It has often missed me.' },
  seda: { home: 'vf_santpau', second: 'vf_ronda', trick: 'We carried the lunch up to Sant Pau on foot, sweetheart. This is easier.' },
  ona: { home: 'vf_vinyes', second: 'vf_santpau', trick: 'My car makes no noise. The vines like that.' },
  fletxa: { home: 'vf_poligon', second: 'vf_estacio', trick: 'Half of my parcels are corks.' },
};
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
  down: { mute: true, en: 'Our car’s wrecked. We’re taking the R4.' },
  barrels: { mute: true, en: 'Barrels! Full ones. It was a good year, too.' },
  barcelona: { mute: true, en: 'Heading for Barcelona. · {street}' }, coast: { mute: true, en: 'Heading for the sea. · {street}' },
  tarragona: { mute: true, en: 'Heading for Tarragona. · {street}' }, vines: { mute: true, en: 'Heading for the vines. · {street}' },
};
export const ROADS = { barcelona: 'Barcelona', coast: 'the sea', tarragona: 'Tarragona', vines: 'the vines' };
/** Missions of src/play/missions.js that need something only Barcelona has. */
export const ELSEWHERE = new Set(['thief', 'macba', 'transit', 'interview', 'basilica', 'row', 'zoo', 'boost']);
/** Where pigeons gather: lat, lon, how many. */
export const FLOCKS = [[41.34708, 1.69675, 30], [41.34648, 1.69800, 18], [41.34626, 1.69850, 10], [41.34532, 1.69996, 14], [41.34515, 1.69842, 16], [41.34806, 1.70558, 12], [41.34490, 1.70290, 10]];
export const CATS = [[41.34734, 1.69723], [41.34611, 1.69777], [41.34660, 1.69600], [41.34835, 1.69760], [41.34452, 1.69661], [41.35310, 1.68487]];
