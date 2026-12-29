// Treasure: a black cock of the Penedès, sitting in a basket and holding opinions.
import { basket, straw, bird } from './_basket.js';
export const meta = {
  id: 'gall_penedes', name: 'Black cock of the Penedès',
  about: 'Vilafranca holds its poultry fair, the Fira del Gall, just before Christmas. The edition of 2025 was the 361st. The black Penedès cock has been a protected name since 2016.',
  kind: 'treasure',
};
export function build(k, detail) {
  const far = detail > 0, b = bird(k, { hex: (x, y, z) => y > .15 ? 0x3a2418 : z > .09 ? 0x10201d : 0x17181a, wing: 0x14262a, comb: true, tail: far ? 5 : 13, s: 1.15 }, far), up = g => k.put(g, { at: [0, .055, .01] });
  return { parts: { timber: basket(k, .17, .13, far), matte: straw(k, far ? 14 : 80, .13, .075, 0xd2b36a), cloth: up(b.body), leather: up(b.bare), paint: up(b.horn) } };
}
