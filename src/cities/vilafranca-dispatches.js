// The secret missions of the pigeon in Vilafranca del Penedès: the same shape as in src/pigeon/dispatches.js. Everybody in it is invented. No voices have been recorded for these lines: they are read on the card.
import { project } from '../city.js';

const at = (lat, lon) => {
  const [x, z] = project(lat, lon);
  return { x, z };
};

const remei = { name: 'Remei', id: 'old_woman', trade: 'Retired cork sorter', voice: 'Alice', ...at(41.34700, 1.69655), place: 'Plaça de Jaume I' };
export const contacts = [
  { ...remei, why: 'She sits below the stone castellers and tells them to stand up straight.' },
  { name: 'Magí', id: 'waiter', trade: 'Waiter, off duty since 1998', voice: 'Brian', ...at(41.34585, 1.69958), place: 'Rambla de Nostra Senyora',
    why: 'Magí knows what everybody drinks, and what they say they drink.' },
  { name: 'Neus', id: 'office_woman', trade: 'Winemaker', voice: 'Laura', ...at(41.35312, 1.68440), place: 'The vines by Mastinell',
    why: 'Neus talks to her vines. This year they have started to answer.' },
  { name: 'Isidre', id: 'old_man', trade: 'Keeper of the lost luggage', voice: 'Bill', ...at(41.34497, 1.70262), place: 'Railway station',
    why: 'Isidre has 214 umbrellas and one tuba. Nobody has ever come for the tuba.' },
  { ...remei, why: 'Remei is back on her bench. She has saved you a crumb.' },
  { name: 'Joana', id: 'shopper_woman', trade: 'Tuba, first and only', voice: 'Laura', ...at(41.34803, 1.69690), place: 'Casa de la Festa Major',
    why: 'Joana looks after the giants. They are very quiet, and very bad at cards.' },
];

export const dispatches = [
  {
    title: 'The missing catània',
    send: [
      'You’re late. And you’ve been eating. There’s sugar on your beak.',
      'Welcome to the Crumb Society, Penedès branch. We have one bench, one case and no money.',
      'Every box of catànies in town is one short. Always one. An almond, in caramel, in cocoa. Gone.',
      'Take this to Magí on the Rambla. And don’t look at the feathers on the counter like that.',
    ],
    note: 'MAGÍ — Thirty-five to a box. Now thirty-four. Who serves them with the coffee? Burn this. Not on the terrace.',
    receive: [
      'Thirty-four, yes. I thought it was me. My wife thought it was me, too.',
      'The boxes come in whole and go out short. And there’s mud on the lids. Red mud. Vineyard mud.',
    ],
    ambush: ['stone'],
  },
  {
    title: 'Red mud',
    send: [
      'Two farm tracks out of town are that colour. Fly low over both, then show Neus your feet.',
      'She can name a field by its mud. At parties we ask her not to.',
    ],
    samples: [
      { ...at(41.35330, 1.69560), place: 'The road to Sant Pau', name: 'First track', clue: 'Clay, a little chalk. Cocoa powder.' },
      { ...at(41.35640, 1.68700), place: 'Below Sant Pau', name: 'Second track', clue: 'The same clay. The same cocoa. And very small footprints.' },
    ],
    note: 'NEUS — Two tracks, one mud, one smell of almonds. The samples are on the pigeon’s feet. Please wipe the pigeon.',
    receive: [
      'That’s the clay of my xarel·lo. And that is not my cocoa.',
      'I hear them at night. A little cart, squeaking down between the rows. It goes to the station.',
    ],
    ambush: ['stone', 'dart'],
  },
  {
    title: 'Left luggage',
    send: [
      'The cart lost a wheel here, and a label. “To be collected. Do not shake. Do not let the birds see.”',
      'The birds. That’s you. Ask Isidre who has a locker that smells of chocolate.',
    ],
    note: 'ISIDRE — Which locker? And whose handwriting is this? It leans to the left, like somebody carrying a tuba.',
    receive: [
      'Locker nine. Opened every evening by a gentleman in a very long coat. Four feet under it, I counted.',
      'Inside: two hundred catànies and a map of your bench. With a cross on it.',
    ],
    ambush: ['dart', 'stone'],
  },
  {
    title: 'The long coat',
    send: [
      'I looked again. It’s not a map to rob you. It’s a seating plan. Bench, fountain, basilica, two hundred chairs.',
      'Get it to Remei before they come. And act surprised.',
    ],
    note: 'REMEI — They have been saving one from every box since your birthday last year. It was going to be a surprise. Sorry.',
    receive: [
      'For me? Two hundred? I sorted corks for forty-one years and nobody gave me so much as a cork.',
      'Well. We can’t eat all that with half the square looking on. They would want one.',
    ],
    ambush: ['stone', 'dart', 'stone'],
  },
  {
    title: 'A tuba, nearly new',
    send: [
      'Two hundred catànies, minus one. That one is yours. Mind the almond.',
      'One thing still keeps me awake. The tuba. Forty years at the station and nobody asks.',
      'There’s a name inside the bell. Take it to the house where the giants sleep. And look out, the lookouts have heard about the almond.',
    ],
    note: 'JOANA — Is this yours? It is large, brass and disappointed. Isidre says it hums when the R4 goes by.',
    receive: [
      'Oh. OH. I put it down for one minute, in 1986. I was looking for my ticket.',
      'It plays on the 30th of August, then. Under the towers. Come and sit on somebody’s hat.',
    ],
    ambush: ['dart', 'stone', 'dart'],
  },
];
