import { BCN, project } from '../city.js';
import * as town from '../cities/vilafranca-dispatches.js';

const at = (lat, lon) => {
  const [x, z] = project(lat, lon);
  return { x, z };
};

const merce = { name: 'Mercè', id: 'old_woman', trade: 'Retired postmistress', voice: 'Alice' };
export const contacts = !BCN ? town.contacts : [
  { ...merce, x: -24, z: -10, place: 'Plaça de Catalunya',
    why: 'Look for the woman counting pigeons. She always stops at seven.' },
  { name: 'Quim', id: 'waiter', trade: 'Fishmonger', voice: 'Brian', ...at(41.38014, 2.18928), place: 'Mercat de la Barceloneta',
    why: 'Quim can tell a sardine’s age by smell. Today he closed his stall early.' },
  { name: 'Lola', id: 'office_woman', trade: 'President of the tenants’ club', voice: 'Laura', ...at(41.39705, 2.2031), place: 'Rambla del Poblenou',
    why: 'Lola has the keys to every cellar on the Rambla. And a very large fan.' },
  { name: 'Biel', id: 'old_man', trade: 'Second-hand bookseller', voice: 'Bill', ...at(41.40067, 2.18588), place: 'Els Encants',
    why: 'At the flea market, Biel sells old maps by weight. Ask for the lightest one.' },
  { ...merce, x: 424, z: -1882, place: 'Sagrada Família',
    why: 'Mercè is counting visitors at the Nativity gate. She’s going to need a bigger notebook.' },
];

export const dispatches = !BCN ? town.dispatches : [
  {
    title: 'The seventh bird',
    send: [
      'Six pigeons on the payroll. And here comes number seven. Let me scratch that little head.',
      'Welcome to the Crumb Society. We investigate the secrets of Barcelona. No phones. No computers. Paper, and birds.',
      'We tried an AI secretary. I asked it to keep our meeting a secret. It made a lovely poster.',
      'First case. Why do Barceloneta and Poblenou both stink at exactly noon? Take this to Quim. Mind the suits. They work for the tour buses.',
    ],
    note: 'QUIM — The smell reached my laundry at twelve sharp. Is it the fish? Please say no. I’ve just put the sheets back out.',
    receive: [
      'The fish? Madam, these prawns were alive this morning. That smell has been dead since Tuesday.',
      'Here. Smell my apron. Now smell the sea. See? The stink’s coming from inland.',
    ],
    ambush: ['stone'],
  },
  {
    title: 'Follow your beak',
    send: [
      'Two great whiffs along the coast. Fly through both. Then let Lola in Poblenou have a sniff of your feathers.',
      'Oh, stop looking at me like that. You eat off the pavement.',
    ],
    samples: [
      { ...at(41.38661, 2.19639), place: 'Port Olímpic', name: 'First whiff', clue: 'Hot sardines. A hint of rubber.' },
      { ...at(41.39313, 2.20262), place: 'Bogatell', name: 'Second whiff', clue: 'Same sardines. Same rubber. Two identical smells?' },
    ],
    note: 'LOLA — Two neighbourhoods, one smell. Compare the samples. They’re on the pigeon. Sorry about the pigeon.',
    receive: [
      'Oh, that’s ours. Sardine oil on a fan belt. One fan here, one in Barceloneta. Keeps the holiday flats empty.',
      'It worked for a week. Then somebody gave us five stars. “Finally, a neighbourhood that smells like the real Barcelona.”',
    ],
    ambush: ['stone', 'dart'],
  },
  {
    title: 'Sold by the kilo',
    send: [
      'We bought the fans at Els Encants. One came wrapped in this drawing of a church. See the tiny signature?',
      'Take it back to Biel. If he offers you a receipt, take that too. I’ve never seen one.',
    ],
    note: 'BIEL — Is that really Gaudí’s signature? And why is there a dotted line across the towers?',
    receive: [
      'I sold you a Gaudí for six euros? Sit down, bird. No, I need to sit down.',
      'Hold it up to the sun. There’s writing on the back. “Leave the church just as it is.”',
    ],
    ambush: ['dart', 'stone'],
  },
  {
    title: 'The dotted line',
    send: [
      'That dotted line isn’t a cut. It’s a flight path. Look at those little feet. He left the whole top floor to the pigeons.',
      'Get the plans to Mercè at the Sagrada Família before the next tour goes in.',
    ],
    note: 'MERCÈ — The towers were to stay unfinished. The tenants have wings. Enclosed: the original lease, slightly oily.',
    receive: [
      'Well, I’ll be. You own the place. And here they are charging you thirty euros to visit your own nest.',
      'Your six colleagues have been circling for an hour. Two more have joined. Apparently there’s a pension.',
    ],
    ambush: ['stone', 'dart', 'stone'],
  },
  {
    title: 'The flying picket',
    send: [
      'See that queue? We’re closing the church for a very small, very local shower.',
      'Aim at a clean hat and let one go. The flock will take the others. Nobody gets through spotless.',
    ],
    queue: 8,
    receive: [
      'Not a clean hat in sight. The guide’s folded her umbrella. We’ve done it, darling.',
      'Oh, no. They’re queuing again. The sign says, “Get blessed by an original tenant.”',
      'Well, come here. You’ve earned a scratch. Tomorrow we investigate who keeps putting little trousers on the parrots.',
    ],
  },
];

export const clipId = (index, side, line) => `post-${index + 1}-${side}-${line + 1}`;
