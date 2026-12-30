// The way down to a car park under the square, 24 by 3.8 m: two low walls, open for the first 6 m and then covered with a flat steel grating, as on Plaça del Penedès and Plaça de Milà i Fontanals (orthophotos of 2024). The game has no car park: a shutter closes it. Height .95 m estimated. Its mouth is at -x, the length along x.
export const meta = { id: 'rampa_coberta', name: 'Way down to the car park', kind: 'street', about: 'Closed. Come by bicycle.' };
export function build(k, detail) {
  const { box, put } = k, far = !!detail, W = 0xc9c3b5, G = 0xa3a69f, plain = [box(24, .95, .22, W, 0, .475, -1.79), box(24, .95, .22, W, 0, .475, 1.79), box(.22, .95, 3.8, W, 11.89, .475, 0)], metal = [], matte = [box(6, .02, 3.36, 0x1f2022, -9, .012, 0), box(17.7, .02, 3.36, 0x55595a, 2.9, .905, 0)];
  if (!far) for (const z of [-1.79, 1.79]) plain.push(box(24.04, .06, .28, 0xd8d3c6, 0, .97, z)); const n = far ? 24 : 120; for (let i = 0; i < n; i++) metal.push(box(far ? .16 : .035, .04, 3.36, G, -5.85 + i * 17.7 / (n - 1), .95, 0)); for (let i = 0; i < 7; i++) metal.push(box(.09, .1, 3.4, 0x6c7375, -5.9 + i * 2.95, .93, 0));
  metal.push(box(.05, .74, 3.36, 0x767d80, -5.95, .37, 0)); if (!far) { for (let i = 0; i < 6; i++) metal.push(box(.02, .03, 3.36, 0x5b6264, -5.985, .08 + i * .12, 0)); for (const z of [-1.79, 1.79]) { metal.push(box(5.9, .04, .04, 0x9aa1a3, -8.95, 1.28, z)); for (let i = 0; i < 6; i++) metal.push(box(.035, .3, .035, 0x9aa1a3, -11.7 + i * 1.12, 1.13, z)); } }
  return { parts: { plain, metal, matte } };
}
