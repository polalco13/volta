import * as T from 'three';
import { BANK, COUNTER, ROPE, WALL } from './plan.js';
import { brass, bronze, bulb, cream, green, hallFloor, ink, oak, print, spaced, steel } from './finishes.js';

const pi = Math.PI, H = BANK.height, DEEP = 12.2;

function chandelier(k, x, y, z, size) {
  k.put(brass, x, (y + H) / 2, z, .03, H - y, .03, 'rod', 'metal');
  for (let j = 0; j < 3; j++) {
    const r = size * (1 - j * .31), h = y - size * .24 * j, n = 28 - 7 * j; k.put(brass, x, h, z, r, .12 * size, r, 'tube', 'metal');
    for (let i = 0; i < n; i++) { const a = i * 2 * pi / n, drop = size * (.26 + .09 * (i % 2)); k.put(i % 2 ? 0xfff4d8 : 0xffdd9a, x + .95 * r * Math.cos(a), h - drop / 2, z + .95 * r * Math.sin(a), size * .05, drop, size * .05, 'rod', 'glow'); }
  }
}

function palm(k, x, z) {
  k.put(ink, x, .41, z, .39, .82, .39, 'tube', 'metal'); for (const y of [.08, .72, .8]) k.put(brass, x, y, z, .41, .037, .41, 'tube', 'metal');
  for (let j = 0; j < 34; j++) { const a = 2.4 * j, lean = .25 + .84 * (j / 34); k.put([0x296044, 0x417044, 0x568044, 0x204b30][j % 4], x + .55 * Math.sin(a) * Math.sin(lean), .76 + .67 * Math.cos(lean), z + .55 * Math.cos(a) * Math.sin(lean), .095, .74 - j * .005, .028, 'ball', 'matte', a, lean); }
}

/** The house's own cash machine. It has no slot for a card and asks for nothing. */
function machine(k, x) {
  const z = -.89; k.put(green, x, 1.08, z, 1.09, 2.16, .8, 'pad'); k.put(ink, x, 1.34, z - .39, .97, 1.15, .1, 'pad');
  k.label(x, 1.757, z - .446, .91, .224, 'C A I X E R', '', pi); k.label(x, 1.405, z - .445, .59, .37, 'Fora de servei', 'D I S C U L P I N', pi);
  k.put(steel, x, 1.07, z - .51, .83, .057, .38, 'pad', 'metal'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) k.put(i ? ink : [0xea5651, brass, green, 0x41ed6a][j], x - .11 + i * .058, 1.109, z - .657 + j * .053, .05, .02, .041);
  k.put(steel, x, .85, z - .436, .61, .1, .037, 'box', 'metal'); k.put(ink, x, .85, z - .461, .54, .033, .028);
}

function counters(k, side) {
  const x = side * COUNTER.x, z = COUNTER.z;
  k.put(oak, x, .52, z, 5.86, 1.04, .91); for (const y of [.08, .92]) k.put(ink, x, y, z, 5.9, .15, .98); for (const y of [.18, .89, 1.02]) k.put(brass, x, y, z + .5, 5.95, .032, .045, 'box', 'metal');
  k.put(cream, x, 1.08, z, 6.04, .119, 1.13, 'box', 'stone'); for (let i = -12; i <= 12; i++) k.put(0x673924, x + i * .23, .52, z + .46, .049, .67, .062);
  for (const dx of [-2.87, 0, 2.87]) { k.put(bronze, x + dx, 1.86, z + .22, .038, 1.46, .038, 'rod', 'metal'); k.put(brass, x + dx, 2.66, z + .22, .085, .085, .085, 'ball', 'metal'); }
  k.put(brass, x, 2.57, z + .22, 5.88, .09, .084, 'box', 'metal');
  for (const i of [-1, 1]) {
    const a = x + 1.43 * i; k.put(0xffffff, a, 1.96, z + .22, 2.8, 1.1, .02, 'box', 'glass'); k.label(a, 2.36, z + .25, 1.14, .29, 'CAIXA ' + (2 + side + (i + 1) / 2));
    k.put(brass, a, .54, z + .511, .244, .244, .032, 'disc', 'metal'); k.put(green, a, .54, z + .533, .211, .211, .018, 'disc'); k.put(brass, a, .54, z + .55, .075, .075, .023, 'disc', 'metal');
    // a tray, a screen, a keyboard, receipts and a banker's lamp
    k.put(ink, a, 1.15, z + .27, .55, .026, .36); k.put(steel, a, 1.165, z + .27, .51, .012, .32, 'box', 'metal'); k.put(ink, a + 1.03, 1.25, z - .24, .08, .23, .11); k.put(ink, a + 1.03, 1.365, z - .25, .6, .33, .059, 'pad', 'matte', .38, -.2); k.put(ink, a + .91, 1.15, z - .42, .46, .025, .17);
    for (let j = 0; j < 4; j++) k.put(cream, a - .44, 1.15 + .016 * j, z - .17, .24, .012, .32, 'box', 'matte', .07 * j);
    k.put(brass, a - 1.12, 1.17, z - .26, .11, .07, .11, 'tube', 'metal'); k.put(brass, a - 1.12, 1.29, z - .26, .017, .27, .017, 'rod', 'metal'); k.put(0x0c7955, a - 1.12, 1.424, z - .26, .36, .15, .21, 'pad'); k.put(bulb, a - 1.12, 1.36, z - .26, .3, .035, .16, 'box', 'glow');
  }
  // the side of the staff's own room; it ends where the round door slides past
  k.put(oak, side * 2.68, .52, -9.6, .15, 1.04, 3.2); for (let i = 0; i < 12; i++) k.put(0x583224, side * 2.59, .53, -8.17 - i * .25, .046, .81, .048); for (const y of [.1, .962]) k.put(ink, side * 2.59, y, -9.6, .067, .098, 3.2);
  k.put(0xffffff, side * 2.68, 1.84, -9.6, .034, 1.52, 3.2, 'box', 'glass'); for (const y of [1.09, 2.57]) k.put(brass, side * 2.68, y, -9.6, .13, .08, 3.2, 'box', 'metal'); k.put(brass, side * 2.68, 1.3, -11.2, .06, 2.6, .06, 'box', 'metal');
}

/** Two brass posts on each side with a green rope: past them only the staff may go. */
function rope(k, F) {
  for (const side of [-1, 1]) {
    for (const x of [1, 2.3]) { k.put(brass, side * x, .02, ROPE, .17, .04, .17, 'tube', 'metal'); k.put(brass, side * x, .5, ROPE, .025, .96, .025, 'rod', 'metal'); k.put(brass, side * x, 1, ROPE, .05, .05, .05, 'ball', 'metal'); }
    const sag = y => .93 - .72 * y * (1 - y); for (let i = 0; i < 8; i++) { const u = (i + .5) / 8; k.put(0x1f6a55, side * (1 + 1.3 * u), sag(u), ROPE, 1.3 / 8 + .02, .05, .05, 'pad', 'matte', 0, 0, side * Math.atan2(sag(u + .06) - sag(u - .06), 1.3 * .12)); }
    F.wall([side * .95, ROPE], [side * 2.6, ROPE], 0, 1.05);
  }
  k.label(2.3, 1.24, ROPE + .01, .5, .3, 'Privat', 'N O M É S   P E R S O N A L'); k.put(ink, 2.3, 1.24, ROPE - .002, .54, .34, .015);
}

/** The front from inside: tall windows on the square and the door between them. */
function windows(k) {
  k.put(cream, 0, 5.2, 0, 18, 1.5, .24, 'box', 'stone'); k.put(brass, 0, 4.47, -.14, 17.6, .07, .06, 'box', 'metal');
  for (const x of [-8.92, -5.42, -1.92, 1.92, 5.42, 8.92]) { k.put(cream, x, 2.25, -.04, .73, 4.5, .4, 'box', 'stone'); k.put(brass, x, .3, -.25, .75, .06, .04, 'box', 'metal'); k.put(brass, x, 4.25, -.25, .75, .06, .04, 'box', 'metal'); }
  for (const x of [-7.17, -3.67, 0, 3.67, 7.17]) {
    const w = x ? 2.78 : 3.12, low = x ? .6 : 0; k.put(0xcfe0e4, x, (low + 4.45) / 2, .1, w, 4.45 - low, .02, 'box', 'glow'); // daylight behind frosted glass
    if (x) { k.put(green, x, .3, 0, w, .6, .2); k.put(brass, x, .62, -.05, w, .05, .3, 'box', 'metal'); }
    const n = x ? 6 : 2; for (let i = 0; i <= n; i++) k.put(x ? ink : brass, x - w / 2 + w * i / n, (low + 3.3) / 2, .02, .05, 3.3 - low, .07, 'box', 'metal'); for (const y of x ? [1.3, 3.3] : [1.08, 2.8, 3.3]) k.put(ink, x, y, .02, w, .08, .1);
    for (let i = -4; i <= 4; i++) { const a = i * pi / 9; k.put(brass, x + .62 * Math.sin(a), 3.34 + .5 * Math.cos(a), .02, .03, 1.06, .04, 'box', 'metal', 0, 0, -a); }
  }
  for (const side of [-1, 1]) k.put(brass, side * .13, 1.2, -.08, .03, .7, .03, 'rod', 'metal'); k.label(0, 3.05, -.06, 2.4, .42, 'S O R T I D A', '', pi);
}

export function hall(k, F) {
  // the ground, the walls and what one bumps into
  F.flat(-8.8, -DEEP, 8.8, 0, 0, { top: 5.4 }); F.wall([-8.7, -.15], [8.7, -.15], 0, H); for (const side of [-1, 1]) { F.wall([side * 8.7, -.15], [side * 8.7, -DEEP], 0, H); F.wall([side * 8.7, -DEEP], [side * 1.02, -DEEP], 0, H); }
  const floor = new T.Mesh(new T.PlaneGeometry(17.6, DEEP).rotateX(-pi / 2), hallFloor()); floor.receiveShadow = true; k.hang(floor, 0, 0, -DEEP / 2);
  k.put(cream, 0, H + .1, -DEEP / 2, 18, .2, DEEP + .6, 'box', 'stone'); k.put(ink, 0, .009, -.95, 3.08, .018, 1.6); for (let i = -11; i <= 11; i++) k.put(0x3a4845, i * .13, .02, -.95, .052, .01, 1.54); windows(k);
  const poster = print();
  for (const side of [-1, 1]) {
    k.put(cream, side * 8.98, 2.96, -DEEP / 2, .42, 6, DEEP + .4, 'box', 'stone'); k.put(green, side * 8.78, .68, -DEEP / 2, .12, 1.36, DEEP); for (const y of [.16, 1.3, 4.81, 5.55]) k.put(brass, side * 8.72, y, -DEEP / 2, .1, .066, DEEP, 'box', 'metal');
    for (let j = 1; j < 8; j++) k.put(0xbda88b, side * 8.76, 3.05, -j * 1.56, .06, 3.4, .045);
    for (const z of [-2.34, -6.2]) { k.put(oak, side * 8.7, 2.57, z, .1, 1.99, 1.4); k.put(brass, side * 8.64, 2.57, z, .03, 1.92, 1.35, 'box', 'metal'); k.hang(new T.Mesh(new T.PlaneGeometry(1.29, 1.83), poster), side * 8.62, 2.57, z, -side * pi / 2); k.put(brass, side * 8.45, 3.7, z, .116, .1, .89, 'pad', 'metal'); k.put(bulb, side * 8.45, 3.64, z, .079, .025, .79, 'box', 'glow'); }
    for (const z of [-2.6, -6.4]) {
      const x = side * 3.3; k.put(cream, x, 2.95, z, .34, 5.9, .34, 'tube', 'stone'); for (let j = 0; j < 18; j++) { const a = j * pi / 9; k.put(0xd2bfa4, x + .338 * Math.cos(a), 2.99, z + .338 * Math.sin(a), .024, 4.6, .024, 'rod', 'stone'); }
      for (const [y, r, h, color] of [[.21, .52, .42, green], [.48, .47, .12, brass], [.6, .4, .13, cream], [5.29, .4, .15, brass], [5.47, .48, .22, cream], [5.67, .57, .2, green]]) k.put(color, x, y, z, r, h, r, 'tube', color === brass ? 'metal' : 'stone');
      F.block(x - .46, z - .46, x + .46, z + .46, 0, H);
    }
    for (let i = -1; i <= 1; i++) { const z = -4.25 + i * .95; k.put(green, side * 7.82, .42, z, .91, .23, .91, 'pad'); k.put(green, side * 8.18, .79, z, .23, .78, .93, 'pad'); for (const dx of [-.28, .28]) for (const dz of [-.35, .35]) k.put(brass, side * 7.82 + dx, .16, z + dz, .034, .32, .034, 'rod', 'metal'); }
    k.put(bronze, side * 6.42, .26, -4.25, .094, .5, .094, 'tube', 'metal'); k.put(cream, side * 6.42, .53, -4.25, .51, .06, .51, 'tube', 'stone'); for (let j = 0; j < 3; j++) k.put([green, cream, bronze][j], side * 6.42 + .052 * j, .575 + j * .026, -4.25, .23, .024, .33, 'box', 'matte', j * .31);
    F.block(side * 7.82 - .48, -5.7, side * 7.82 + .48, -2.8, 0, 1.13); F.block(side * 6.42 - .45, -4.7, side * 6.42 + .45, -3.8, 0, .57);
    for (const z of [-1.1, -6.62]) { palm(k, side * 7.98, z); F.block(side * 7.98 - .38, z - .38, side * 7.98 + .38, z + .38, 0, 1.43); }
    machine(k, side * 5.42); F.block(side * 5.42 - .55, -1.4, side * 5.42 + .55, 0, 0, 2.1);
    counters(k, side); F.block(side * COUNTER.x - 3.02, COUNTER.z - .56, side * COUNTER.x + 3.02, COUNTER.z + .56, 0, 1.2); F.wall([side * 2.6, COUNTER.z], [side * 2.6, WALL], 0, 1.2);
    for (const z of [-3.3, -9.2]) chandelier(k, side * 5.8, 4.6, z, .62);
    // a camera on the wall. It has been out of film since 1974
    k.put(ink, side * 2.6, 4.35, -11.95, .09, .5, .09); k.put(cream, side * 2.6, 4.1, -11.8, .3, .22, .5, 'pad', 'matte', 0, .32); k.put(ink, side * 2.6, 4.02, -11.55, .08, .08, .12, 'disc', 'metal', 0, .32);
  }
  for (let i = -2; i <= 2; i++) for (let j = 0; j < 3; j++) { const x = i * 3.5, z = -2.1 - 4 * j; k.put(green, x, 5.88, z, 3.44, .08, 3.94); k.put(brass, x, 5.83, z, 3.17, .06, 3.67, 'box', 'metal'); k.put(cream, x, 5.79, z, 3, .05, 3.5, 'box', 'stone'); for (const side of [-1, 1]) k.put(bulb, x + side * 1.42, 5.75, z, .04, .04, 3.3, 'box', 'glow'); }
  chandelier(k, 0, 4.93, -5, 1.2); rope(k, F);
  k.label(0, 4.86, WALL + .33, 5.18, .66, spaced('Cambra cuirassada')); for (const side of [-1, 1]) k.label(side * 5.7, 3.42, WALL + .36, 4.6, .92, BANK.name, 'S E R V E I S   F I N A N C E R S', 0, { sealed: true });
}
