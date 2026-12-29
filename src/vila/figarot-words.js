// What the words of the castellers mean, one short line each, with the page it was taken from (read in December 2026). Told at the moment they matter (src/vila/figarot.js), and all together at the slate.
const WP = 'https://ca.wikipedia.org/wiki/', GLO = ['Viquipèdia, Glossari de termes castellers', WP + 'Glossari_de_termes_castellers'], PIN = ['Viquipèdia, Pinya', WP + 'Pinya_(castell)'], POM = ['Viquipèdia, Pom de dalt', WP + 'Pom_de_dalt'], MUS = ['Viquipèdia, Música de castells', WP + 'M%C3%BAsica_de_castells'], TYP = ['Concurs de Castells, types of castells', 'https://eng.concursdecastells.cat/types-of-castells-and-technique-cdc'], T36 = ['Viquipèdia, 3 de 6', WP + '3_de_6'], T47 = ['Viquipèdia, 4 de 7', WP + '4_de_7'];
export const WORDS = {
  pinya: ['Pinya', 'Everybody round the foot of the tower. They hold the baixos upright and would break a fall.', PIN],
  agulla: ['Agulla', 'Stands inside the pinya, face to face with a baix, arms up, and holds the segon under the knees.', PIN],
  baix: ['Baix', 'The first storey: feet on the ground, all the others on the shoulders.', GLO],
  segon: ['Segon', 'The second storey, on the shoulders of the baixos, held from behind by the hands of the pinya.', GLO],
  terç: ['Terç', 'The third storey. When the terços climb the gralles begin, so that those below know how far it is.', MUS],
  quart: ['Quart', 'The fourth storey. It belongs to the trunk in towers of seven and more.', GLO],
  tronc: ['Tronc', 'The trunk: every storey from the baixos up to the feet of the dosos.', GLO],
  folre: ['Folre', 'A second pinya on top of the first, for the great towers. Tonight’s towers do without.', GLO],
  dosos: ['Dosos', 'Two who face each other with their arms linked: the first storey of the pom de dalt.', ['Viquipèdia, Dosos', WP + 'Dosos']],
  aixecador: ['Aixecador', 'Also acotxador. Crouches with a foot on a shoulder of each of the dosos: over that back goes the last one.', ['Viquipèdia, Aixecador', WP + 'Aixecador']],
  enxaneta: ['Enxaneta', 'The lightest and the last. Goes up one side, over the top, and down the other.', ['Viquipèdia, Enxaneta', WP + 'Enxaneta']],
  aleta: ['Fer l’aleta', 'The raised hand of the enxaneta. From this moment the tower counts as loaded.', GLO],
  carregat: ['Carregat', 'Loaded: the hand went up. Now all of them have to come down as they went up.', GLO],
  descarregat: ['Descarregat', 'Loaded and brought down in order. That is what everybody works for.', GLO],
  intent: ['Intent desmuntat', 'Taken down in order before the hand went up. Nobody is hurt, and it can be tried again.', GLO],
  casc: ['Casc', 'The children of the pom de dalt climb with a helmet, always.', POM],
  faixa: ['Faixa', 'The black sash. It holds the back, and whoever climbs puts a hand or a foot on it.', GLO],
  '3 de 6': ['3 de 6', 'Three in each storey, six storeys high: thirteen in the tower, and the pinya.', T36],
  '4 de 7': ['4 de 7', 'Four in each storey, seven storeys high: twenty in the tower, and the pinya.', T47],
  names: ['The names of towers', 'First how many stand in each storey, then how many storeys there are. A column of one is a pilar.', TYP],
};
