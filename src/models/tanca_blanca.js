// Three metres of the low white fence between the promenade and the grass of Rambla de Nostra Senyora: hoops of thin bar with a rail, .38 m tall (estimated). From photographs. Along x.
export const meta = { id: 'tanca_blanca', name: 'Low white fence', kind: 'street', about: 'It asks politely. The dogs have their own opinion.' };
export function build(k, detail) {
  const { box, rod, tube } = k, W = 0xe4e4de, p = [box(3, .018, .012, W, 0, .3, 0), box(3, .018, .012, W, 0, .1, 0)]; if (detail) { for (let i = 0; i < 6; i++) p.push(box(.014, .36, .012, W, -1.25 + i * .5, .18, 0)); return { parts: { paint: p } }; }
  for (let i = 0; i < 20; i++) { const x = -1.425 + i * .15; p.push(tube([[x - .05, 0, 0], [x - .05, .2, 0], [x - .046, .33, 0], [x, .38, 0], [x + .046, .33, 0], [x + .05, .2, 0], [x + .05, 0, 0]], .006, W, 14, 4)); } for (const x of [-1.49, 1.49]) p.push(rod([x, 0, 0], [x, .42, 0], .012, W, .012, 6)); return { parts: { paint: p } };
}
