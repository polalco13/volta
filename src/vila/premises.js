// The shops of Vilafranca that the photographs of the Cadastre show and nobody could name. The kind of business is INVENTED, and none of them carries a name; what matters is that a street is not one window over and over.
// Kinds follow one another along the street in a fixed order with a long stride, so that neighbours differ and the same ones stand there every day. src/facade/chains.js asks; what a known shop sells comes from the map and never from here.
/** kind of src/facade/names.js; colours of its board and joinery; wood: an old carved front; aw: canvas, and how often; out: what stands before the door (parts out_*); stall: how high its foot is. */
const L = [
  ['clothes', [0x2b2d2f, 0xe9e4da, 0x7b6a58]], ['flowers', [0x2c4a3a, 0x51624e], { out: 'plants', aw: [0x2c4a3a, .5], stall: 0 }], ['bookshop', [0x24407a, 0x3b2a22, 0x2f5a41], { stall: .4 }], ['hairdresser', [0x232425, 0x6d5a78, 0x8d9295], { stall: .1 }],
  ['wool', [0x5b4030, 0x2f4a4a], { wood: .6, stall: .6 }], ['shoes', [0x54453a, 0xc9b48a, 0x3a2620]], ['greens', [0x2f6b3a, 0x3a7d44], { out: 'crates', aw: [0x2f6b3a, .8], stall: 0 }], ['office', [0x1d3f6b, 0xb9bbb9, 0x2f5a41], { stall: .35 }],
  ['gifts', [0x8a2a20, 0xb08a3e, 0x2f4a4a], { aw: [0x9a2a24, .35] }], ['hairdresser', [0x1c1d1f, 0x24303c], { out: 'pole', stall: .3 }], ['clothes', [0xa4a7a8, 0x9a5a50, 0x26405a], { aw: [0xd8cba8, .3] }], ['tools', [0xd9a514, 0x2f4a6b, 0x5d6163], { stall: .45 }],
  ['wine', [0x3b1f18, 0x24352b, 0x5a1f1a], { wood: .5, out: 'barrel', stall: .7 }], ['phone', [0x1f6fa8, 0x2a2b2d], { stall: .1 }], ['meat', [0x8c1f1c, 0x6e1a18], { aw: [0x8c1f1c, .5], stall: .8 }], ['laundry', [0x2f79a8, 0xdfe5e7], { stall: .1 }], ['gifts', [0x4a3324, 0x6b6257], { wood: .35, stall: .6 }],
];
const P = {};
/** What stands behind opening o of front f; r: a number from 0 to 1 for each question. */
export function premises(f, o, r) {
  f.at(o.x, P); const k = Math.round((-P.nz * P.x + P.nx * P.z) / 2.7), [kind, paint, q = {}] = L[((k * 7 + (f.seed % 3)) % 17 + 17) % 17], old = !!q.wood && o.head !== 'arch' && r(20) < q.wood; // a stride of 7 through 17 kinds: the next of the same kind stands some 45 m on
  return { kind, paint: paint[Math.floor(r(21) * paint.length)], wood: old, aw: !old && q.aw && r(22) < q.aw[1] ? q.aw[0] : 0, out: q.out && r(23) < .7 ? q.out : null, stall: q.stall ?? (r(12) < .4 ? .35 : 0) };
}
