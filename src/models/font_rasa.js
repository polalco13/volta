// The round water at the lower end of Rambla de Sant Francesc, level with the paving: a ring of stone, turquoise water. Place and size from the orthophotos of 2012 and 2025; that it bubbles in the middle is estimated.
export const meta = { id: 'font_rasa', name: 'Water in the paving', kind: 'street', about: 'A round of water in the middle of the paving. Every dog in town knows it.' };
export function build(k, detail) {
  const n = detail ? 16 : 56, plain = [k.lathe([[1.62, -.05], [1.62, .035], [1.58, .05], [1.24, .05], [1.2, .035], [1.2, -.05]], 0xaeb0aa, n)], matte = [k.cyl(1.21, 1.21, .01, 0x3f8f86, n, 0, -.02, 0)], water = [k.lathe([[1.2, .012], [.32, .014], [.2, .05], [.09, .12], [0, .13]], 0x6fc2b4, n)];
  if (!detail) k.shade(plain[0], (x, y, z, c) => { const a = (Math.atan2(x, z) / 6.2832 + .5) * 14, f = a - Math.floor(a); c.multiplyScalar((.94 + .12 * k.hash(Math.floor(a), 4)) * (f < .03 ? .6 : 1)); }); return { parts: { plain, matte, water } };
}
