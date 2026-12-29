// The lamp with three lanterns that stands along the walls of Plaça de Jaume I and before the basilica. 3.75 m: estimated from people beside it.
import { lantern } from './_fanal_vila.js';
export const meta = { id: 'fanal_vila', name: 'Lamp with three lanterns', kind: 'street', about: 'Three lanterns, three crowns. The ones round the basilica are the best dressed lamps in town.' };
export const build = (k, detail) => lantern(k, detail, { arms: 2, top: 3.12 });
