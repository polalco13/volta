// The steel and glass box over the stairs of the car park on Plaça del Penedès, 5.4 by 2.4 m: place and size from the orthophotos, height (2.6 m) and glazing estimated. The door is at +x.
export const meta = { id: 'caixa_aparcament', name: 'Stairs of the car park', kind: 'street', about: 'Forty steps down, and then to remember where the car was.' };
export function build(k, detail) {
  const { box } = k, far = !!detail, metal = [box(5.6, .14, 2.6, 0x7e8688, 0, 2.58, 0), box(5.4, .3, 2.4, 0x9aa09d, 0, .15, 0)], glass = [], matte = [box(4.4, .02, 1.8, 0x101112, -.3, .32, 0)], paint = [box(.62, .62, .05, 0x1f55a5, 2.2, 2.98, 0)];
  for (const x of [-2.65, -.88, .88, 2.65]) for (const z of [-1.15, 1.15]) metal.push(box(.08, 2.3, .08, 0x6d7577, x, 1.4, z)); for (const z of [-1.17, 1.17]) for (const x of [-1.77, 0, 1.77]) glass.push(box(1.68, 2.1, .02, 0x39484a, x, 1.4, z)); glass.push(box(.02, 2.1, 2.2, 0x39484a, -2.67, 1.4, 0)); metal.push(box(.05, .1, .05, 0x6d7577, 2.2, 2.68, 0));
  if (!far) { for (const s of [-1, 1]) paint.push(box(.07, .4, .012, 0xf4f4f0, 2.2 - s * .1, 2.98, s * .03), box(.2, .06, .012, 0xf4f4f0, 2.2 + s * .0, 3.15, s * .03), box(.2, .06, .012, 0xf4f4f0, 2.2, 2.98, s * .03), box(.06, .2, .012, 0xf4f4f0, 2.2 + s * .1, 3.07, s * .03)); for (const z of [-.85, .85]) metal.push(box(4.6, .04, .04, 0xb8bebe, -.3, 1.2, z)); }
  return { parts: { metal, glass, matte, paint } };
}
