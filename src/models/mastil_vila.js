// The steel mast that lights Rambla de Sant Francesc and Plaça de la Vila: a square-looking tube 11.5 m tall with spotlights at different heights, all turned to the middle (-z). Height estimated from people and houses.
export const meta = { id: 'mastil_vila', name: 'Mast with spotlights', kind: 'street', about: 'Three spotlights each, aimed at the middle. On a night of concert the whole Rambla is a stage.' };
const STEEL = 0x9ea4a6, DARK = 0x4a5053;
export function build(k, detail) {
  const { lathe, rod, put, cyl, box } = k, far = !!detail, metal = [], glow = [], matte = [], n = far ? 6 : 16;
  metal.push(lathe([[.085, 0], [.085, 5.6], [.068, 5.62], [.068, 11.5], [0, 11.5]], STEEL, n)); if (!far) { metal.push(cyl(.17, .17, .02, STEEL, 20, 0, .01, 0)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; metal.push(cyl(.014, .014, .03, 0xb9bdbe, 6, Math.sin(a) * .135, .03, Math.cos(a) * .135)); } matte.push(box(.1, .34, .012, DARK, 0, .75, .083)); }
  for (const [y, side, tip] of [[10.6, 1, .85], [9.6, -1, .95], [8.7, 1, .7]]) { // an arm, a bowl, and the glass in it
    const x = side * .34, to = { rot: [-Math.PI / 2 + tip - Math.PI / 2, side * -.35, 0], at: [x, y, -.12] };
    metal.push(rod([0, y + .02, 0], [x, y + .02, -.06], .02, STEEL, .02, far ? 3 : 8), put(lathe([[.03, -.2], [.07, -.18], [.1, -.06], [.17, .02], [.175, .04]], DARK, far ? 6 : 16), to)); glow.push(put(lathe([[.16, .035], [.08, .05], [0, .055]], 0xfff0d8, far ? 6 : 16), to));
  }
  return { parts: { metal, glow, matte } };
}
