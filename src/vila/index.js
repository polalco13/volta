// What only Vilafranca has and its missions need: the market, the basilica from inside, the cellar, the harvest and the beasts of the Festa Major. Starts once the first ride has begun; src/main.js calls it in place of the railway of Barcelona.
import { Market } from './market.js';
export async function start(G) {
  const V = G.vila = { G, parts: [] }, use = p => { V.parts.push(p); return p; };
  V.market = use(await new Market(G).start());
  return V;
}
