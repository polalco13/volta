// Treasure: the white dove the eagle of Vilafranca carries in its beak, on a cushion.
import { basket, bird } from './_basket.js';
export const meta = {
  id: 'colom_aliga', name: 'The eagle’s dove',
  about: 'The eagle of the Festa Major dances with a dove in its beak. The one it carries now is stuffed; the old eagle is said to have worn a live one in its crown.',
  kind: 'treasure',
};
export function build(k, detail) {
  const far = detail > 0, { put, rbox, tube, ball } = k, b = bird(k, { hex: () => 0xf4f2ec, wing: 0xe6e5e0, fan: true, neck: .075, beak: 0xd9a08c, eye: 0xc98a3a, s: .95 }, far), up = g => put(g, { at: [0, .1, .01] }), cloth = [];
  cloth.push(put(k.ball(.15, 0x9b1c2a), { at: [0, .085, 0], scale: [1, .33, 1] })); for (let i = 0; i < (far ? 6 : 18); i++) { const a = i / (far ? 6 : 18) * Math.PI * 2; cloth.push(ball(.008, 0xd9b24a, Math.cos(a) * .152, .087, Math.sin(a) * .152)); }
  for (const s of [-1, 1]) cloth.push(tube([[0, .19, -.085], [s * .03, .175, -.1], [s * .05, .13, -.105], [s * .045, .115, -.12]], .0045, 0xc8102e, far ? 5 : 14, 5));
  return { parts: { timber: basket(k, .17, .09, far, 0xc9a468), cloth: [...cloth, ...up(b.body)], leather: up(b.bare), paint: up(b.horn) } };
}
