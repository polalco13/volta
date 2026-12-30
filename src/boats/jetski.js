// A sit-on jet ski, made up for this game: no maker's name on it. Its bow points to -z and y = 0 is the waterline.
import { compile, single, skin, mirror, put, rod, cyl, box, tube, rbox } from '../kit.js';

const WHITE = 0xe9ebe8, BLUE = 0x0f3350, DARK = 0x1d2124, SUN = 0xf4a024, STEEL = 0xc4c8ca;
/** Where the rider sits, holds on and puts her feet, for the pose in helm.js. */
export const SADDLE = { hip: [0, .84, .16], hand: [.33, .985, -.46], foot: [.385, .255, -.12] };

/** Half breadths and heights of the hull, bow to stern: z, then x, y at the keel, the chine and the rubbing strake. */
const HULL = [
  [-1.71, [0, .44], [.012, .445], [.02, .465]], [-1.66, [0, .37], [.05, .40], [.10, .47]], [-1.58, [0, .24], [.13, .31], [.2, .465]], [-1.36, [0, .06], [.26, .21], [.345, .45]], [-1.0, [0, -.12], [.41, .11], [.5, .42]],
  [-.5, [0, -.21], [.51, .03], [.585, .385]], [.2, [0, -.24], [.55, 0], [.615, .36]], [.9, [0, -.24], [.555, 0], [.615, .35]], [1.62, [0, -.22], [.53, .01], [.585, .345]],
];
/** The same from the strake up and in to the middle: gunwale, edge and floor of the footwell, foot of the saddle, saddle, crown. */
const DECK = [
  [-1.71, [.02, .465], [.018, .47], [.015, .475], [.012, .48], [.01, .482], [.007, .484], [.004, .485], [0, .485]],
  [-1.66, [.10, .47], [.09, .485], [.08, .495], [.07, .50], [.055, .51], [.04, .515], [.02, .52], [0, .52]],
  [-1.58, [.2, .465], [.185, .495], [.165, .515], [.14, .53], [.11, .55], [.08, .565], [.04, .575], [0, .58]],
  [-1.36, [.345, .45], [.325, .485], [.29, .51], [.25, .54], [.21, .58], [.16, .615], [.08, .645], [0, .655]],
  [-1.0, [.5, .42], [.48, .455], [.44, .485], [.39, .52], [.325, .60], [.25, .70], [.13, .765], [0, .785]],
  [-.68, [.56, .395], [.54, .43], [.5, .455], [.455, .47], [.355, .60], [.265, .77], [.145, .87], [0, .895]],
  [-.46, [.588, .38], [.567, .417], [.525, .43], [.49, .345], [.325, .42], [.25, .70], [.145, .88], [0, .91]],
  [-.3, [.598, .375], [.577, .412], [.532, .42], [.5, .245], [.29, .245], [.225, .52], [.135, .76], [0, .79]],
  [0, [.61, .365], [.588, .402], [.54, .41], [.505, .24], [.275, .24], [.215, .42], [.17, .62], [0, .64]],
  [.7, [.615, .355], [.593, .392], [.545, .40], [.51, .24], [.285, .24], [.235, .42], [.19, .63], [0, .65]],
  [1.05, [.612, .35], [.59, .387], [.545, .395], [.51, .25], [.31, .25], [.26, .43], [.21, .64], [0, .66]],
  [1.2, [.605, .348], [.583, .385], [.535, .39], [.49, .385], [.4, .385], [.32, .42], [.24, .52], [0, .54]],
  [1.34, [.6, .346], [.578, .383], [.53, .388], [.47, .386], [.4, .386], [.3, .388], [.2, .39], [0, .39]],
  [1.62, [.585, .345], [.56, .38], [.51, .385], [.45, .384], [.38, .384], [.28, .384], [.18, .385], [0, .385]],
];
const at = ([z, ...ring]) => ring.map(([x, y]) => [x, y, z]), part = (rows, from, to) => rows.map(at).map(r => r.slice(from, to));
/** The same surface with rows put in between, so that the light runs evenly over it. */
const finer = rows => rows.flatMap((r, i) => i ? [r.map((p, j) => p.map((v, k) => (v + rows[i - 1][j][k]) / 2)), r] : [r]);

function build() {
  const hull = finer(HULL.map(at)), seat = [];
  // the saddle: two steps of soft cushion
  for (const [z, w, y, h] of [[-.27, .10, .76, .02], [-.22, .13, .74, .07], [-.05, .165, .66, .11], [.3, .185, .64, .125], [.44, .19, .645, .135], [.5, .19, .65, .19], [.62, .195, .65, .205], [1.0, .19, .65, .2], [1.08, .16, .64, .16], [1.11, .10, .62, .06]])
    seat.push(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI / 2; return [w * 1.16 * Math.cos(a) ** .55, y - .05 + (h + .05) * Math.sin(a) ** .6, z]; }));
  const strake = HULL.map(([z, , , [x, y]]) => [x + .008, y, z]), flash = [[-1.3, .30, .345], [-1.0, .425, .3], [-.4, .56, .24], [.3, .592, .225], [1.1, .594, .24], [1.55, .572, .26]];
  return {
    parts: {
      gel: [
        mirror(skin(hull.map(r => r.slice(0, 2)), WHITE)), mirror(skin(hull.map(r => r.slice(1, 3)), WHITE)),
        mirror(skin(finer(part(DECK, 0, 4)), WHITE)), mirror(skin(finer(part(DECK.slice(0, 8), 3, 8)), BLUE)), mirror(skin(finer(part(DECK.slice(7), 4, 8)), BLUE)),
        mirror(skin(flash.map(([z, x, y]) => [[x + .004, y - .035, z], [x + .012, y + .035, z]]), SUN)),
        mirror(skin([[[0, -.22, 1.62], [.53, .01, 1.62], [.585, .345, 1.62]], [[0, .385, 1.62], [.45, .384, 1.62], [.585, .345, 1.62]]], WHITE)),
      ],
      rubber: [mirror(tube(strake, .021, DARK, 40, 6)), mirror(skin(finer(part(DECK.slice(7, 12), 3, 5)).map(r => r.map(([x, y, z]) => [x, y + .006, z])), 0x2c3134)), box(.8, .012, .34, 0x2c3134, 0, .392, 1.45), box(.5, .05, .07, DARK, 0, .33, 1.65)],
      leather: [mirror(skin(seat, 0x23272a))],
      metal: [cyl(.095, .11, .2, 0x7d8286, 14, 0, -.02, 1.68, Math.PI / 2), cyl(.075, .075, .16, 0x191b1d, 14, 0, -.02, 1.73, Math.PI / 2), mirror(rod([.2, .385, 1.5], [.2, .5, 1.5], .012, STEEL)), rod([-.2, .5, 1.5], [.2, .5, 1.5], .012, STEEL)],
      pane: [skin([[1.0, -.57, .17], [.885, -.66, .235]].map(([y, z, w]) => Array.from({ length: 9 }, (_, j) => { const u = j / 4 - 1; return [u * w, y - u * u * .045, z + u * u * .13]; })), 0x11202a), box(.17, .012, .1, 0x0a1318, 0, .925, -.5, .5)],
    },
    joints: { bars: { at: [0, .87, -.55], parts: {
      metal: [mirror(tube([[0, .03, .02], [.08, .1, .045], [.2, .118, .06], [.4, .115, .1]], .0145, DARK, 14, 7))],
      gel: [put(rbox(.2, .075, .11, .03, DARK), { at: [0, .085, .035], rot: [-.35, 0, 0] }), mirror(put(rbox(.125, .066, .032, .018, DARK), { at: [.375, .165, -.03], rot: [0, -.2, 0] })), mirror(rod([.3, .118, .07], [.35, .15, -.02], .009, DARK))],
      rubber: [mirror(rod([.27, .117, .073], [.41, .115, .103], .021, 0x0c0d0e))],
      chrome: [mirror(put(box(.1, .046, .004, 0xffffff), { at: [.372, .165, -.0115], rot: [0, -.2, 0] }))],
    } } },
  };
}

/** One jet ski as a group; its one child that is no mesh are the bars. */
export async function jetski() {
  const g = single(await compile({ meta: { id: 'jetski', kind: 'boat' }, build }));
  g.rotation.order = 'YXZ'; g.name = 'hire-jetski'; return g;
}
