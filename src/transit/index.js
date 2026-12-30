// Everything on foot, underground and on board starts here, once the first ride has begun and the shaders of the street are made. Each part adds one line.
import { BCN } from '../city.js';
import { Below } from './below.js'; import { Card } from './card.js'; import { Lifts } from './lifts.js'; import { Riders } from './riders.js';
import { Trains } from './trains.js'; import { Echo } from './echo.js';
import { TunnelWalk } from './tunnel-walk.js';
import { buses } from './buses.js';
import { Norrsken } from '../norrsken/index.js';
import { Poblenou } from '../poblenou/index.js';
import { Air } from './live-air.js'; import { Inside } from '../inside/index.js';

export async function start(G) {
  const below = G.below = new Below(G);
  below.card = below.use(new Card(below)); below.lifts = below.use(new Lifts(below)); below.trains = below.use(new Trains(below)); below.trains.start().catch(e => console.error('trains', e)); // the trains first: their doors are where people go
  if (!BCN) { below.riders = below.use(new Riders(below)); below.echo = below.use(new Echo(below)); await import('../vila/bus.js').then(m => m.townBus(G)).catch(e => console.error('town bus', e)); return below; } // the R4 of Vilafranca and its two bus lines need no more: the map of lines and the rest are Barcelona's
  below.tunnelWalk = below.use(new TunnelWalk(below));
  below.riders = below.use(new Riders(below)); below.echo = below.use(new Echo(below));
  import('./special/urquinaona/street.js').then(m => m.stand(below.street, G)).catch(e => console.error('street of Urquinaona', e));
  below.norrsken = below.use(new Norrsken(below));
  below.poblenou = below.use(new Poblenou(below));
  await buses(G);
  below.temple = below.use(new Inside(below)); // the inside of the Sagrada Família: docs/INSIDE.md
  below.use(below.air = await new Air(G).start());
  return below;
}
