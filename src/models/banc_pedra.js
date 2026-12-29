// The stone bench of the promenade of Plaça de Jaume I: one slab on two shaped blocks. No back, one sits on either side.
export const meta = { id: 'banc_pedra', name: 'Stone bench', kind: 'street', about: 'Cool in August, colder in January, and nobody has ever managed to move one.' };
const STONE = 0xa79d8b, DARK = 0x8b8272;
export function build(k, detail) {
  const { put, plate, rbox, box } = k, far = !!detail, Q = Math.PI / 2, stone = [];
  stone.push(far ? box(1.75, .11, .5, STONE, 0, .415, 0) : put(rbox(1.75, .11, .5, .025, STONE), { at: [0, .415, 0] }));
  // each foot is cut in like a vase seen from the end
  const half = [[.21, 0], [.21, .06], [.15, .1], [.12, .17], [.13, .24], [.18, .3], [.2, .36]], foot = [...half, ...half.map(([z, y]) => [-z, y]).reverse()];
  for (const s of [-1, 1]) stone.push(far ? box(.2, .36, .34, DARK, s * .58, .18, 0) : put(plate(foot, .2, DARK, [], .012), { rot: [0, Q, 0], at: [s * .58, 0, 0] }));
  if (!far) for (const g of stone) k.shade(g, (x, y, z, c) => { c.multiplyScalar((y > .46 ? 1.06 : .82 + .2 * Math.min(1, y / .3)) * (.94 + .12 * k.hash(Math.round(x * 9), Math.round(z * 9 + y * 31)))); });
  return { parts: { plain: stone } };
}
