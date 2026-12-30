// The board on two steel posts beside the promenade of Rambla de Nostra Senyora. Seen on a photograph of 2013; what hung on it is not copied, the sheets are blank shapes.
export const meta = { id: 'panell_info', name: 'Notice board', kind: 'street', about: 'What is on this month. Half of it is about wine and the other half about human towers.' };
export function build(k, detail) {
  const { box } = k, H = k.hash, metal = [-.52, .52].map(x => box(.07, 2.35, .07, 0x9b9d97, x, 1.175, 0)), matte = [box(1, 1.3, .06, 0x3f5b4a, 0, 1.62, 0)]; if (!detail) for (const s of [-1, 1]) { matte.push(box(.92, .12, .066, 0x2f4638, 0, 2.18, 0)); for (let i = 0; i < 12; i++) matte.push(box(.19, .26, .004, [0xd9cda8, 0xc86a3c, 0xe5dcc6, 0xb7442f][Math.floor(H(i, s + 3) * 4)], -.33 + (i % 4) * .22, 1.22 + Math.floor(i / 4) * .31, s * .033)); }
  return { parts: { metal, matte } };
}
