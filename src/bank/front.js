import * as T from 'three';
import { aloof } from '../land.js';
import { BANK } from './plan.js';
import { brass, bronze, bulb, cream, green, ink, nameplate, spaced } from './finishes.js';
import { Parts } from './parts.js';

/** W: the width it is drawn at. OUT: how far it stands before the wall, past the air conditioners of the first floor. */
const pi = Math.PI, W = 18.6;
export const OUT = .4;
/** The ground floor on the square, laid over that of the house: marble pilasters, tall windows behind brass bars and a door in the middle. Out of the house is +z. */
export function front() {
  const k = new Parts(); k.looks.glass = aloof(new T.MeshStandardMaterial({ color: 0x2b4a48, roughness: .16, metalness: .4, emissive: 0x3a2a12, emissiveIntensity: .8 }));
  k.put(ink, 0, 2.6, .05 - OUT / 2, W, 5.2, .1 + OUT); k.put(green, 0, 5.1, .195 - OUT / 2, W, 1.2, .39 + OUT); k.put(bronze, 0, 5.98, -OUT / 2, W, .12, OUT, 'box', 'metal');
  for (const [y, d, h, color] of [[4.47, .5, .18, cream], [4.58, .56, .06, brass], [5.72, .5, .07, brass], [5.84, .62, .2, cream], [5.98, .74, .12, bronze]]) k.put(color, 0, y, d / 2, W, h, d, 'box', color === cream ? 'stone' : 'metal');
  k.hang(nameplate(10, 1.06), 0, 5.12, .4);
  for (const x of [-8.92, -5.42, -1.92, 1.92, 5.42, 8.92]) {
    for (let j = 0; j < 11; j++) k.put(cream, x, .2 + j * .39, .16, .73, .376, .32, 'box', 'stone'); for (let i = -2; i <= 2; i++) k.put(0xdac6a3, x + i * .118, 2.28, .322, .036, 3.4, .03, 'rod', 'stone');
    for (const [y, w, h, color] of [[.21, .86, .52, ink], [.51, .84, .08, brass], [4.03, .82, .1, bronze], [4.2, .88, .24, cream]]) k.put(color, x, y, .2, w, h, .4, 'box', color === cream || color === ink ? 'stone' : 'metal');
    k.put(ink, x, 2.98, .44, .09, .09, .26); k.put(bulb, x, 2.66, .56, .2, .5, .2, 'box', 'glow'); for (const y of [2.38, 2.94]) k.put(bronze, x, y, .56, .29, .07, .29, 'box', 'metal'); for (const a of [-.1, .1]) for (const b of [-.1, .1]) k.put(ink, x + a, 2.66, .56 + b, .025, .52, .025);
  }
  for (const x of [-7.17, -3.67, 0, 3.67, 7.17]) {
    const w = x ? 2.8 : 3.12, low = x ? .62 : 0; k.put(0xffffff, x, (low + 4.4) / 2, .11, w, 4.4 - low, .03, 'box', 'glass');
    if (x) { k.put(ink, x, .3, .14, w, .6, .24, 'box', 'stone'); k.put(brass, x, .62, .18, w, .06, .3, 'box', 'metal'); for (let i = -3; i <= 3; i++) { k.put(ink, x + i * .39, 1.95, .2, .035, 2.7, .035, 'box', 'metal'); k.put(brass, x + i * .39, 1.93, .22, .055, .075, .05, 'ball', 'metal'); } for (const y of [1.26, 1.36]) k.put(brass, x, y, .22, w, .036, .04, 'box', 'metal'); }
    else { for (const side of [-1, 1]) { for (const a of [.04, 1.52]) k.put(brass, side * a, 1.4, .16, .07, 2.8, .09, 'box', 'metal'); for (const y of [.12, 1.1, 2.76]) k.put(green, side * .78, y, .16, 1.46, y < .5 ? .24 : .08, .07); k.put(brass, side * .2, 1.3, .25, .03, .7, .03, 'rod', 'metal'); } k.label(0, 3.02, .2, 3, .42, spaced(BANK.street)); }
    k.put(green, x, 3.86, .14, w, 1.08, .05); for (let i = -5; i <= 5; i++) { const a = i * pi / 12, dx = 1.25 * Math.sin(a), dy = Math.cos(a); k.put(brass, x + dx / 2, 3.34 + dy / 2, .19, .032, Math.hypot(dx, dy), .036, 'box', 'metal', 0, 0, -Math.atan2(dx, dy)); } k.put(brass, x, 3.4, .2, .19, .19, .07, 'disc', 'metal'); for (const y of [3.28, 4.38]) k.put(ink, x, y, .17, w, .1, .14, 'box', 'metal');
  }
  for (const side of [-1, 1]) { k.put(bronze, side * 1.92, 1.54, .35, .56, .8, .05, 'pad', 'metal'); k.label(side * 1.92, 1.54, .38, .5, .68, side < 0 ? 'B' : '9–14 h', side < 0 ? '1 9 2 4' : 'O B E R T', 0, { wide: 256 }); }
  k.put(cream, 0, .02, .55, 3.3, .1, 1.1, 'box', 'stone'); k.root.scale.x = BANK.width / W; return k.finish();
}
