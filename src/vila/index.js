// What only Vilafranca has and its missions need: the market, the basilica from inside, the cellar, the harvest and the beasts of the Festa Major. src/main.js starts it once the railway stands.
import { Market } from './market.js'; import { Beasts } from './beasts.js'; import { Harvest } from './harvest.js'; import { Platforms } from './platforms.js';
export async function start(G) {
  const V = G.vila = { G, parts: [] }, use = p => { V.parts.push(p); return p; };
  V.platforms = new Platforms(G);
  V.market = use(await new Market(G).start());
  V.beasts = await new Beasts(G).start();
  V.harvest = await new Harvest(G).start();
  return V;
}
