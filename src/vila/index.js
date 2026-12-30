// What only Vilafranca has and its missions need: the market, the basilica from inside, the cellar, the harvest and the beasts of the Festa Major. src/main.js starts it once the railway stands.
import { Purse } from './purse.js'; import { Pulse } from './pulse.js'; import { Work } from './work.js'; import { Stall } from './stall.js'; import { Market } from './market.js'; import { Basilica } from './basilica.js'; import { Beasts } from './beasts.js'; import { Cellar } from './cellar.js'; import { Casino } from './casino.js'; import { Cinema } from './cinema.js'; import { Grill } from './grill.js'; import { Figarot } from './figarot.js'; import { Harvest } from './harvest.js'; import { Festa } from './festa.js'; import { Platforms } from './platforms.js'; import { Shops } from './shops.js'; import { Hours } from './hours.js'; import { diada } from './diada.js';
export async function start(G) {
  const V = G.vila = { G, parts: [] }, use = p => { V.parts.push(p); return p; };
  V.purse = new Purse(G); V.hours = new Hours(G);
  V.platforms = new Platforms(G);
  await G.props?.squares?.lay(G.scene ?? G.world.scene, (m, s) => G.firsts.ready(m, s));
  V.market = use(await new Market(G).start()); window.MARK?.('town market');
  V.beasts = await new Beasts(G).start(); window.MARK?.('town beasts');
  V.harvest = await new Harvest(G).start(); window.MARK?.('town harvest');
  V.cellar = await new Cellar(G).start(); window.MARK?.('town cellar');
  V.basilica = new Basilica(G);
  V.casino = new Casino(G).start();
  V.figarot = new Figarot(G).start();
  V.shops = new Shops(G).start(); window.MARK?.('town shops');
  V.cinema = new Cinema(G).start();
  V.grill = new Grill(G).start(); window.MARK?.('town grill');
  V.stall = new Stall(G, V.market); const W = V.work = new Work(G, V);
  W.hang('dj', () => V.casino.near(-1.9, -40.6, 1.5, 4.6)); W.hang('cellar', () => V.cellar.near(1.1, -34.8, 1.3));
  for (const id of ['grill', 'cinema']) { const R = V[id], b = R.boss; W.hang(id, () => R.near(b.x, b.z, 1.5, b.y)); }
  V.hours.start();
  V.pulse = new Pulse(G);
  V.festa = new Festa(G); window.MARK?.('town festa'); // its acts and its dress are hung on it here
  import('./festa-acts.js').then(m => m.hang(V.festa, G)).catch(e => console.error('festa', e));
  V.festa.use(diada(G));
  import('../story/index.js').then(m => new m.Story(G).start()).then(s => { V.story = s; window.MARK?.('town story'); }).catch(e => console.error('story', e));
  return V;
}
