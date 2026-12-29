// The same lamp with one lantern, in two rows under the lime trees of Plaça de Jaume I. 3.4 m: estimated.
import { lantern } from './_fanal_vila.js';
export const meta = { id: 'fanal_vila_u', name: 'Lantern under the trees', kind: 'street', about: 'It lights the bench below, the tree above and nobody who would rather not be seen.' };
export const build = (k, detail) => lantern(k, detail, { arms: 0, top: 2.78 });
