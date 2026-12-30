// The towers one can try on the day of Sant Fèlix, from the easy to the risky, and what each is worth.
// Points: the table of the XXX Concurs de Castells of Tarragona, 2026, as Catalan Wikipedia gives it ("Llista de taules de puntuacions de concursos de castells"). A diada has no jury and no winner; the table is only the yardstick everybody uses. How hard each is to hold in the game is ESTIMATED.
// The green shirts have done all of them many times over; on 30 August 2026 they went as far as a 3 de 10 and the first pilar de 9 ever brought down (Ara). The game stops at nine storeys.
export const POINTS = { url: 'https://ca.wikipedia.org/wiki/Llista_de_taules_de_puntuacions_de_concursos_de_castells', name: 'Viquipèdia, taules de puntuacions, Concurs 2026' };
/** n to a storey, high storeys; load and all: points loaded, and loaded and brought down; hard: how much it wants to lean; music: the storey at which the gralles begin */
export const CASTELLS = [
  { id: '4de8', name: '4 de 8', n: 4, high: 8, load: 700, all: 845, hard: 1, music: 'terç', text: 'Four to a storey, square and steady. A good first tower.' },
  { id: '3de8', name: '3 de 8', n: 3, high: 8, load: 805, all: 970, hard: 1.12, music: 'terç', text: 'Three to a storey: slimmer, and it moves more. They call it the father of the castells.' },
  { id: '4de9f', name: '4 de 9 amb folre', n: 4, high: 9, folre: true, load: 1510, all: 1820, hard: 1.26, music: 'quart', text: 'Nine storeys. A second pinya, the folre, climbs on the first.' },
  { id: '3de9f', name: '3 de 9 amb folre', n: 3, high: 9, folre: true, load: 1585, all: 1910, hard: 1.4, music: 'quart', text: 'The one the square came for. Eleven metres on three pairs of shoulders.' },
];
export const PILARS = [
  { id: 'pde6', name: 'Pilar de 6', n: 1, high: 6, load: 765, all: 920, hard: 1.18, music: 'terç', text: 'One on top of the other, six times.' },
  { id: 'pde7f', name: 'Pilar de 7 amb folre', n: 1, high: 7, folre: true, load: 1055, all: 1270, hard: 1.38, music: 'terç', text: 'Seven, and a folre to hold the second.' },
];
/** The best a day can bring: three towers and a pilar. */
export const BEST = 1910 + 1820 + 970 + 1270;
/** Who goes into the pinya, from the inside outwards (Catalan Wikipedia, "Pinya (castell)"); that one calls them in just this order is ESTIMATED. */
export const CALLS = [
  { ring: -1, text: 'Baixos and agulla', note: 'the feet of the tower', say: 'The baixos stand, and the agulla between them. Everything else leans on these.' },
  { ring: 0, text: 'First hands and crosses', note: 'right round the baixos', say: 'First hands: up to the segons, under the seat of their trousers. Crosses under the arms of the baixos.' },
  { ring: 9, text: 'Everybody else', note: 'chest to back', say: 'Laterals, vents, second hands, and then the whole square, chest to back.' },
];
export const SAY = {
  hush: ['Silenci', 'Two thousand people stop talking at once. Now they can hear the one who calls the tower.'],
  folre: ['Folre', 'A second pinya climbs on your shoulders and closes round the segons. Hold still.'],
  music: ['The gralla starts', 'From here on it counts. Those below see nothing: they climb by ear. Press together on each bar.'],
  aleta: ['L’aleta!', 'The hand is up, and two thousand people let go of their breath.'],
  carregat: ['Carregat', 'Loaded. Now bring them down as they went up: half the worth of a tower is here.'],
  back: ['Taken down in order', 'It leaned too far, so they come down storey by storey. Nobody is hurt, and nothing is lost but the points.'],
  down: ['Descarregat!', 'The last one is on the ground, and the square explodes.'],
};
