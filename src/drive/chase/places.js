import * as town from '../../cities/vilafranca-places.js'; import { BCN } from '../../city.js';
/** Things that can be brought down on the police, as [lat, lon] on a street; each is put on the kerb of the street nearest to it. side: 1 or -1, which kerb. kind: see traps.js. */
export const TRAPS = !BCN ? town.TRAPS : [
  { id: 'valencia', kind: 'scaffold', name: 'Scaffold on València', at: [41.39343, 2.16429], side: 1 },
  { id: 'granvia', kind: 'ensaimada', name: 'Forn l’Espiral, Gran Via', at: [41.39214, 2.17189], side: 1 },
  { id: 'rossello', kind: 'pipes', name: 'Sewer pipes on Rosselló', at: [41.40036, 2.1667], side: -1 },
  { id: 'urgell', kind: 'ensaimada', name: 'Forn l’Espiral, Urgell', at: [41.38146, 2.15949], side: 1 },
  { id: 'muntaner', kind: 'pipes', name: 'Sewer pipes on Muntaner', at: [41.39557, 2.14757], side: 1 },
  { id: 'parallel', kind: 'scaffold', name: 'Scaffold on the Paral·lel', at: [41.37493, 2.15814], side: 1 },
  { id: 'llull', kind: 'pipes', name: 'Sewer pipes on Llull', at: [41.39549, 2.19468], side: 1 },
  { id: 'sants', kind: 'ensaimada', name: 'Forn l’Espiral, Sants', at: [41.37548, 2.13183], side: 1 },
  { id: 'balmes', kind: 'scaffold', name: 'Scaffold on upper Balmes', at: [41.40892, 2.13753], side: 1 },
  { id: 'meridiana', kind: 'scaffold', name: 'Scaffold on the Meridiana', at: [41.41277, 2.187], side: 1 },
  { id: 'picasso', kind: 'ensaimada', name: 'Forn l’Espiral, Picasso', at: [41.38727, 2.18362], side: 1 },
];
/** Side streets where nobody asks questions. */
export const HIDEOUTS = !BCN ? town.HIDEOUTS : [
  { id: 'torres', name: 'Carrer de Torres i Amat', at: [41.38426, 2.16441] }, { id: 'batllo', name: 'Passatge de Batlló', at: [41.38814, 2.1517] }, { id: 'maiol', name: 'Passatge de Maiol', at: [41.40184, 2.17444] }, { id: 'prunera', name: 'Passatge de Prunera', at: [41.37414, 2.1564] },
  { id: 'malta', name: 'Passatge de Sant Joan de Malta', at: [41.40825, 2.19471] }, { id: 'zamora', name: 'Passatge de Ricard Zamora', at: [41.39289, 2.13385] }, { id: 'poblenou', name: 'Carrer de Zamora', at: [41.39316, 2.19357] },
  { id: 'sagues', name: 'Carrer de Sagués', at: [41.39516, 2.14377] }, { id: 'raval', name: 'Carrer Nou de la Rambla', at: [41.37759, 2.1727] }, { id: 'santpere', name: 'Passatge de Sant Pere', at: [41.41103, 2.16652] }, { id: 'gracia', name: 'Carrer de Ros de Olano', at: [41.40164, 2.15579] },
];
