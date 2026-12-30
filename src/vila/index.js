// What only Vilafranca has and its missions need: the market, the basilica from inside, the cellar, the harvest and the beasts of the Festa Major. src/main.js starts it once the railway stands.
import { Purse } from './purse.js'; import { Work } from './work.js'; import { Stall } from './stall.js'; import { Market } from './market.js'; import { Basilica } from './basilica.js'; import { Beasts } from './beasts.js'; import { Cellar } from './cellar.js'; import { Casino } from './casino.js'; import { Harvest } from './harvest.js'; import { Platforms } from './platforms.js'; import { Shops } from './shops.js';
export async function start(G) {
  const V = G.vila = { G, parts: [] }, use = p => { V.parts.push(p); return p; };
  V.purse = new Purse(G);
  V.platforms = new Platforms(G);
  await G.props?.squares?.lay(G.scene ?? G.world.scene, (m, s) => G.firsts.ready(m, s));
  V.market = use(await new Market(G).start());
  V.beasts = await new Beasts(G).start();
  V.harvest = await new Harvest(G).start();
  V.cellar = await new Cellar(G).start();
  V.basilica = new Basilica(G);
  V.casino = new Casino(G).start();
  V.shops = new Shops(G).start();
  V.stall = new Stall(G, V.market); const W = V.work = new Work(G, V);
  W.hang('dj', () => V.casino.near(-1.9, -40.6, 1.5, 4.6)); W.hang('cellar', () => V.cellar.near(1.1, -34.8, 1.3));
  return V;
}
