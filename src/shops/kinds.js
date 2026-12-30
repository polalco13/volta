// Which shops of the census have a room to walk into. The street asks too: at night it leaves these open and pulls down the shutters of others.
import { chain } from '../facade/brands.js';

const FOOD = /super|mercat|market|aliment|queviur|colmado|grocer|food|express|24 ?h/i;

/** 'super' for the chains, 'corner' for a neighbour's shop, null for all else. The survey files bazaars, florists and butchers under supermarkets too: those stay shut. */
export function roomFor(unit) {
  const c = chain(unit.slot);
  if (c) return c.kind === 'supermarket' ? 'super' : null;
  if (unit.kind !== 'supermarket') return null;
  const trade = unit.trade?.id;
  return trade === 'night' || trade === 'fruit' || (!trade && FOOD.test(unit.name)) ? 'corner' : null;
}
