// The slim square post with a strip of light down its upper half: it stands along the promenade of Rambla de Nostra Senyora and, taller, on Plaça del Penedès. Seen on photographs; 3.6 m estimated.
export const meta = { id: 'columna_llum', name: 'Column of light', kind: 'street', about: 'By day a post. By night the line that keeps the promenade straight.' };
export function build(k, detail) {
  const { box } = k, far = !!detail, metal = [box(.13, 3.6, .13, 0x9aa1a2, 0, 1.8, 0)], glow = [box(.07, 1.75, .012, 0xf4f3ff, 0, 2.62, -.07), box(.07, 1.75, .012, 0xf4f3ff, 0, 2.62, .07)], matte = [];
  if (!far) { metal.push(box(.24, .02, .24, 0x7d8486, 0, .01, 0), box(.15, .03, .15, 0x7d8486, 0, 3.61, 0)); matte.push(box(.09, .28, .006, 0x565d5f, 0, .75, -.067)); }
  return { parts: { metal, glow, matte } };
}
