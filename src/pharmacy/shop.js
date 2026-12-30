// The shop itself: oak, green and brass, eight walls of shelves, two islands, the counter and the drawers behind it. Ported from the Farmàcia Verda of Barcelona Open City. Built at the door, gone when she leaves.
import * as T from 'three';
import { aloof } from '../land.js';
import { Floors } from '../transit/floor.js';
import { Kit } from '../poblenou/kit.js';
import { Print, bay, canvas, dice, printed } from './goods.js';
import { COUNTER, DEPTH, ENTRY, HEIGHT, ISLAND, SCALES, SOLID, WIDTH } from './plan.js';

const pi = Math.PI, SIDES = [-1, 1];
const IVORY = 0xefe9db, GREEN = 0x00594a, JADE = 0x00a271, BRASS = 0xcb9b5b, COAL = 0x1d2929, OAK = 0xb58150, CREAM = 0xfff9ec, LED = 0xfff1d6;

const grain = () => canvas(256, 256, (c, w, h) => {
  const r = dice(217); c.fillStyle = '#efe1cb'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 700; i++) { const x = r() * w, y = r() * h; c.strokeStyle = r() < .48 ? '#70432723' : '#fff8e03c'; c.lineWidth = .2 + r() * 1.5; c.beginPath(); c.moveTo(x, y - 90); c.bezierCurveTo(x + 3 * Math.sin(x), y - 28, x - 1, y + 38, x, y + 90); c.stroke(); }
});
/** Tiles of 80 cm with chips of stone, and the shade that shelves and islands leave on them. */
const terrazzo = () => canvas(1024, 1024, (c, w, h) => {
  const r = dice(862), sx = w / WIDTH, sz = h / DEPTH, chips = ['#524e4539', '#fffef496', '#74665856', '#9c744b66', '#43444145'];
  c.fillStyle = '#8f8d85'; c.fillRect(0, 0, w, h);
  for (let j = 0; j < 13; j++) for (let i = 0; i < 11; i++) { const t = 188 + r() * 14; c.fillStyle = `rgb(${t},${t - 4},${t - 12})`; c.fillRect(i * sx * .8, j * sz * .8, sx * .8 - 1, sz * .8 - 1); }
  for (let i = 0; i < 16000; i++) { const x = r() * w, y = r() * h, q = .5 + r() ** 3 * 3; c.fillStyle = chips[i % 5]; c.beginPath(); c.moveTo(x - q, y); c.lineTo(x + .7 * q, y - q); c.lineTo(x + q, y + .5 * q); c.lineTo(x, y + q); c.fill(); }
  const shade = (x, z, a, b) => { c.shadowColor = '#221e1bd0'; c.fillStyle = '#6b675f'; for (const blur of [40, 12]) { c.shadowBlur = blur; c.fillRect(w / 2 + sx * (x - a / 2), h + sz * (z - b / 2), a * sx, b * sz); } };
  for (const s of SIDES) { shade(s * ISLAND.x, ISLAND.z, .74, 2.5); shade(3.92 * s, -5.07, .68, 7.75); shade(2.84 * s, -.4, 2.48, .77); }
  shade(0, COUNTER.z, 4.73, .78); shade(0, -10, 8.4, .94);
});

function shell(k) {
  const floor = new T.Mesh(new T.PlaneGeometry(WIDTH, DEPTH).rotateX(-pi / 2), aloof(new T.MeshStandardMaterial({ map: terrazzo(), roughness: .38 })));
  floor.position.set(0, .006, -DEPTH / 2); floor.receiveShadow = true; k.root.add(floor);
  k.box(0, HEIGHT - .075, -DEPTH / 2, WIDTH, .15, DEPTH, CREAM); k.box(0, 1.66, -DEPTH + .07, WIDTH, 3.35, .14, IVORY);
  for (const s of SIDES) {
    k.box(s * 4.12, 1.662, -DEPTH / 2, .16, 3.34, DEPTH, CREAM); k.box(s * 3.86, 3.04, -5.1, .44, .58, 9.96, OAK, 'wood'); k.box(s * 3.638, 2.794, -5.1, .046, .033, 9.86, LED, 'light');
    k.box(s * 2.85, 3.28, -5, .078, .09, 9.8, COAL, 'metal');
    for (let i = 0; i < 8; i++) { const z = -.84 - i * 1.14; k.box(s * 2.85, 3.165, z, .137, .2, .137, COAL, 'drum'); k.box(s * 2.85, 3.063, z, .115, .015, .115, LED, 'light'); }
    k.box(s * 1.226, 3.2, -5.08, .054, .042, 10, LED, 'light');
  }
  for (let i = -12; i <= 12; i++) k.box(i * .095, 3.256, -5.08, .058, .132, 10, i % 3 ? OAK : 0xa27246, 'wood');
  for (const z of [-2.32, -5.13]) for (const s of SIDES) k.box(s * .585, 3.03, z, .009, .42, .009, COAL);
  for (const [r, y, color, light] of [[.6, 2.833, 0x917349], [.59, 2.79, LED, true]]) for (const z of [-2.32, -5.13]) {
    const ring = new T.Mesh(new T.TorusGeometry(r, .03, 6, 40).rotateX(pi / 2), aloof(light ? new T.MeshBasicMaterial({ color }) : new T.MeshStandardMaterial({ color, metalness: .4, roughness: .35 }))); ring.position.set(0, y, z); k.root.add(ring);
  }
  k.box(0, .014, -.72, 2.29, .016, 1.18, 0x223d39); for (let i = -19; i <= 19; i++) k.box(i * .056, .024, -.72, .037, .005, 1.15, 0x2d4943);
}

/** The wall to the street as it is from within: two shop windows, what is set out in them, and the way out. */
function front(k, print, art) {
  k.box(0, 3.02, .1, WIDTH, .92, .2, CREAM); k.box(0, 2.56, .06, 2.4, .13, .3, COAL); k.box(0, .008, .4, ENTRY, .016, .8, 0x8d8b84);
  for (const s of SIDES) {
    k.box(s * 4.06, 1.28, .1, .28, 2.56, .2, CREAM); for (const x of [1.124, 2.6, 3.89]) k.box(s * x, 1.28, .102, .06, 2.56, .14, COAL);
    k.box(s * 2.51, 1.44, .113, 2.76, 2.31, .02, 0xb8e0de, 'glass'); k.box(s * 2.6, .15, .1, 2.94, .3, .2, GREEN);
    k.box(s * 2.84, .177, -.414, 2.45, .37, .84, CREAM); k.box(s * 2.84, .385, -.414, 2.47, .05, .875, OAK, 'wood'); k.box(s * 2.84, .356, -.846, 2.4, .02, .01, LED, 'light');
  }
  const poster = print.draw(226, 330, (c, w, h) => {
    c.fillStyle = '#eee8d7'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.fillStyle = '#075449'; c.fillRect(0, 0, w, 98); c.fillStyle = '#f9f8f2'; c.font = 'italic 27px Georgia'; c.fillText('Els nostres', w / 2, 42); c.fillText('serveis', w / 2, 75);
    ['Consell', 'Nutrició', 'Salut bucal', 'Pesar-se: gratis'].forEach((t, i) => { c.fillStyle = '#075449'; c.font = '17px Arial'; c.fillText(t, w / 2, 134 + 40 * i); c.fillStyle = '#b9b395'; c.fillRect(36, 149 + 40 * i, 154, 1); });
    c.fillStyle = '#00a271'; c.fillRect(w / 2 - 7, 280, 14, 42); c.fillRect(w / 2 - 21, 294, 42, 14);
  });
  k.box(-3.07, 1.504, -.51, 1.295, 1.926, .05, COAL); print.put(poster, -3.07, 1.504, -.537, 1.25, 1.88, pi); print.put(poster, -3.07, 1.504, -.483, 1.25, 1.88);
  print.put(print.label('SORTIDA  ↓', '#048055', '#ffffff', 250, 66), 0, 2.86, -.003, 1.07, .28, pi);
  k.box(3, 2.085, -.387, 1.59, .5, .023, GREEN); print.put(art.names[0], 3, 2.085, -.4, 1.5, .26, pi); for (const x of [2.4, 3.6]) k.box(x, 2.43, -.39, .012, .24, .012, BRASS, 'metal');
  for (let j = 0; j < 3; j++) {
    const x = 2.41 + j * .51, h = [.33, .68, .48][j]; k.box(x, .41 + h / 2, -.44, .445, h, .445, [0xb4dbce, 0x317a68, 0xeee4cc][j], 'drum');
    for (let i = -1; i < 2; i++) { const u = x + i * .134, q = i ? .25 : .34, y = .41 + h + q / 2; k.box(u, y, -.44, .119, q, .1, CREAM); print.put(art.packs[1 + j], u, y, -.492, .118, q, pi); print.put(art.packs[1 + j], u, y, -.388, .118, q); }
  }
  for (let j = 0; j < 2; j++) k.box(-3.035, .469 + j * .118, -.265, 1.47 - j * .44, .119, .4, j ? 0xec884a : IVORY);
  for (let i = -3; i <= 3; i++) { k.box(-3.035 + i * .143, .788, -.265, .122, .284, .1, CREAM); for (const s of SIDES) print.put(art.packs[0], -3.035 + i * .143, .788, -.265 + s * .0505, .12, .28, s > 0 ? 0 : pi); }
}

function islands(k, print, art) {
  for (const s of SIDES) {
    const X = s * ISLAND.x, Z = ISLAND.z, id = s > 0 ? 2 : 0; k.box(X, .079, Z, .73, .147, 2.49, COAL);
    for (const d of SIDES) k.at(X + .402 * d, Z, -d * pi / 2, () => bay(k, print, art, 2.55, s > 0 ? 6 : 1, false));
    k.box(X, 1.236, Z, .85, .063, 2.65, OAK, 'wood');
    for (const d of SIDES) {
      const z = Z + d * 1.297; k.box(X, .68, z, .836, 1.16, .057, OAK, 'wood'); for (let j = -9; j <= 9; j++) k.box(X + j * .041, .69, z + d * .035, .024, 1.1, .022, OAK, 'wood');
      k.box(X, 1.075, z + d * .056, .786, .192, .023, GREEN); print.put(art.names[s > 0 ? 6 : 1], X, 1.075, z + d * .07, .76, .14, d < 0 ? pi : 0);
    }
    for (let j = 0; j < 12; j++) {
      const x = X - .29 + (j % 4) * .19, z = Z - .37 + Math.floor(j / 4) * .28; k.box(x, 1.36, z, .132, .18, .134, IVORY); k.box(x, 1.4585, z, .134, .017, .136, s > 0 ? 0xdc8796 : 0xd37530);
      for (const d of SIDES) { print.put(art.packs[id], x, 1.36, z + d * .068, .13, .177, d < 0 ? pi : 0); if (j % 4 === (d < 0 ? 0 : 3)) print.put(art.packs[id], x + .067 * d, 1.36, z, .132, .177, d * pi / 2); }
    }
  }
}

function counter(k, print, name) {
  const Z = COUNTER.z, card = print.draw(110, 24, (c, w, h) => { c.fillStyle = '#f7f3e7'; c.fillRect(0, 0, w, h); c.fillStyle = '#374843'; c.font = 'bold 14px Arial'; c.fillText('A — Z', 8, 17); for (let i = 0; i < 16; i++) c.fillRect(60 + i * 2.8, 5, i % 3 ? 1 : 1.8, 14); });
  k.box(0, 1.39, -9.84, 8.05, 2.76, .49, 0x62584b); // the wall of drawers
  for (let i = -7; i <= 7; i++) for (let j = 0; j < 10; j++) { if (Math.abs(i) < 4 && j >= 4) continue; const x = i * .523, y = .218 + j * .258; k.box(x, y, -9.57, .514, .247, .131, 0xcec7b9); k.box(x, y - .04, -9.483, .19, .035, .042, 0xb7aa8c, 'metal'); print.put(card, x, y + .047, -9.501, .158, .035); }
  k.box(0, 1.915, -9.51, 3.67, 1.74, .22, GREEN); for (let j = -28; j <= 28; j++) k.box(j * .063, 1.914, -9.385, .033, 1.715, .041, 0x0f6353);
  const sign = new T.Mesh(new T.PlaneGeometry(3.42, .49), aloof(new T.MeshBasicMaterial({ map: canvas(1024, 147, (c, w, h) => { c.fillStyle = '#064a3e'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fd4b0'; c.fillRect(66, 24, 34, h - 48); c.fillRect(83 - (h - 48) / 2, h / 2 - 17, h - 48, 34); c.fillStyle = '#e8e2d2'; c.textAlign = 'center'; c.textBaseline = 'middle'; let px = 84; do c.font = `600 ${px -= 2}px Georgia`; while (c.measureText(name).width > w - 210 && px > 26); c.fillText(name, (w + 130) / 2, h / 2 + 4, w - 200); }) })));
  sign.position.set(0, 2.2, -9.345); k.root.add(sign);
  k.box(0, 2.785, -9.447, 7.99, .049, .235, LED, 'light'); k.box(0, 1.117, -9.349, 3.8, .079, .52, OAK, 'wood');
  for (let i = -7; i <= 7; i++) { const x = i * .222, h = .22 + (i & 1 ? .02 : .06); k.box(x, 1.157 + h / 2, -9.238, .131, h, .131, 0x773c20, 'drum'); k.box(x, 1.169 + h, -9.238, .084, .049, .084, BRASS, 'drum'); k.box(x, 1.147 + h / 2, -9.17, .082, .084, .012, IVORY); }
  k.box(0, .088, Z, 4.71, .164, .76, COAL); k.box(0, .54, Z, 4.82, .85, .793, 0x855634, 'wood'); for (let i = -39; i <= 39; i++) k.box(i * .061, .534, Z + .41, .038, .82, .039, i % 3 ? OAK : 0xcca371, 'wood');
  k.box(0, .944, Z + .422, 4.86, .022, .038, LED, 'light'); k.box(0, 1, Z, COUNTER.w, .08, COUNTER.d, 0xd9d2c3); k.box(0, .575, Z + .462, 1.51, .5, .071, GREEN); print.put(print.label('DISPENSACIÓ', '#055546', '#f5eee1', 200, 42), 0, .58, Z + .5, 1.36, .282);
  const screen = print.draw(200, 116, (c, w, h) => { c.fillStyle = '#13594b'; c.fillRect(0, 0, w, h); c.font = '9px Arial'; for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#f8f6ee' : '#d5eae2'; c.fillRect(8, 22 + i * 15, 184, 14); c.fillStyle = '#39635e'; c.fillText(['Catàleg', 'Codi', 'Article', 'Unitats', 'Caramels', 'Total'][i], 13, 32 + i * 15); } });
  for (const s of SIDES) { // a till each: screen, keys, reader
    const x = s * 1.75; k.box(x, 1.055, Z, .344, .03, .203, COAL); k.box(x, 1.2, Z, .05, .3, .05, COAL); k.box(x, 1.425, Z, .566, .352, .05, COAL); print.put(screen, x, 1.428, Z - .027, .535, .312, pi);
    k.box(x, 1.055, Z - .28, .458, .03, .149, 0x3a3c3b); k.box(x - s * .42, 1.11, Z + .22, .12, .14, .16, COAL); k.box(x - s * .42, 1.185, Z + .22, .1, .01, .1, 0x2ccb83);
  }
  const turn = print.draw(200, 90, (c, w, h) => { c.fillStyle = '#14211d'; c.fillRect(0, 0, w, h); c.fillStyle = '#e9e4d6'; c.font = 'bold 17px Arial'; c.fillText('TORN', 14, 28); c.fillStyle = '#ff6a3d'; c.font = 'bold 66px Courier New'; c.fillText('042', 76, 67); });
  k.box(2.62, 2.32, -9.42, .82, .4, .06, COAL); print.put(turn, 2.62, 2.32, -9.385, .76, .342);
  const leaflet = print.draw(100, 140, (c, w, h) => { c.fillStyle = '#f9f4e7'; c.fillRect(0, 0, w, h); c.fillStyle = '#006457'; c.fillRect(0, 0, w, 32); c.fillStyle = '#ffffff'; c.font = 'bold 15px Arial'; c.fillText('SALUT', 8, 22); c.fillStyle = '#008864'; c.font = 'italic 14px Georgia'; c.fillText('a prop teu', 8, 54); c.fillRect(38, 82, 25, 7); c.fillRect(47, 73, 7, 25); });
  k.box(.62, 1.18, Z + .12, .216, .27, .02, IVORY); k.box(.62, 1.05, Z + .1, .25, .03, .17, CREAM); print.put(leaflet, .62, 1.185, Z + .131, .2, .26);
  k.box(.2, 1.06, Z + .2, .2, .04, .2, BRASS, 'drum'); for (let i = 0; i < 9; i++) k.box(.2 + .055 * Math.sin(i * 2.4), 1.092 + (i % 2) * .012, Z + .2 + .055 * Math.cos(i * 2.4), .034, .024, .034, i % 3 ? 0xf0a92e : 0xf7dc6a, 'leaf'); // the honey drops
  for (const s of SIDES) { k.box(s * 2.98, .56, Z, .95, .8, .035, OAK, 'wood'); k.box(s * 2.98, .98, Z, 1, .04, .06, BRASS, 'metal'); }
}

/** The scales every pharmacy has by the wall: a pan for the feet and a dial at the height of the eyes. */
function scales(k, print) {
  const face = print.draw(150, 150, (c, w) => {
    const m = w / 2; c.fillStyle = '#1d2929'; c.fillRect(0, 0, w, w); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(m, m, 70, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = '#1d2929'; c.textAlign = 'center'; c.font = 'bold 12px Arial';
    for (let i = 0; i < 60; i++) { const a = i * pi / 30, r = i % 5 ? 64 : 58; c.lineWidth = i % 5 ? 1 : 2.4; c.beginPath(); c.moveTo(m + 68 * Math.sin(a), m - 68 * Math.cos(a)); c.lineTo(m + r * Math.sin(a), m - r * Math.cos(a)); c.stroke(); if (i % 10 === 0) c.fillText(i * 2, m + 47 * Math.sin(a), m + 4 - 47 * Math.cos(a)); }
    c.strokeStyle = '#c33a26'; c.lineWidth = 3; c.beginPath(); c.moveTo(m, m); c.lineTo(m, 16); c.stroke(); c.fillStyle = '#00594a'; c.beginPath(); c.arc(m, m, 6, 0, 7); c.fill(); c.font = '9px Arial'; c.fillText('kg', m, 104);
  });
  k.at(SCALES.x, SCALES.z, -pi / 2, () => {
    k.shade(0, .1, .9, 1); k.box(0, .05, .06, .46, .1, .56, 0xd8d2c4, 'pad'); k.box(0, .105, .14, .36, .012, .32, 0x33403c); k.box(0, .82, -.13, .17, 1.5, .13, 0xf4efe2, 'pad'); k.box(0, 1.64, -.13, .47, .47, .15, 0xd8b06a, 'pad');
    print.put(face, 0, 1.64, -.05, .42, .42); print.put(print.label('PES EXACTE', '#00594a', '#fcf8ee', 160, 26), 0, 1.24, -.06, .16, .05);
  });
}

function doors(k) { // two leaves of glass on one rail; they slide apart before her
  return SIDES.map(s => {
    const q = new Kit(); q.box(0, 1.27, .205, ENTRY / 2, 2.44, .015, 0xb8e0de, 'glass'); for (const x of [-.53, .53]) q.box(x, 1.27, .205, .03, 2.5, .045, 0x667775); for (const y of [.05, 2.49]) q.box(0, y, .205, 1.09, .06, .05, COAL); for (let i = -2; i <= 2; i++) { q.box(i * .204, .97, .216, .074, .024, .006, JADE); q.box(i * .204, .97, .216, .024, .074, .006, JADE); }
    const leaf = q.finish(); leaf.position.x = s * ENTRY / 4; k.root.add(leaf); return leaf;
  });
}

/** at: the doorway on the wall { x, z, nx, nz }, y the pavement before it, name what the sign over the counter says. */
export function build(at, y, name) {
  const floors = new Floors({ x: at.x, z: at.z, y, yaw: Math.atan2(-at.nx, at.nz) });
  floors.flat(-WIDTH / 2, -DEPTH, WIDTH / 2, 1.6, 0, { sound: 'stone', top: HEIGHT });
  for (const [x, z, w, d, h] of SOLID) floors.block(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, h);
  const k = new Kit(), print = new Print(k), art = printed(print);
  shell(k); front(k, print, art); islands(k, print, art); counter(k, print, name); scales(k, print);
  for (const s of SIDES) for (let j = 0; j < 4; j++) k.at(s * 3.54, -2.16 - 1.94 * j, s * pi / 2, () => bay(k, print, art, 1.935, (s > 0 ? 4 : 0) + j, true));
  const leaves = doors(k), root = k.finish(), dress = (kind, o) => { const m = root.getObjectByName('Poblenou · ' + kind)?.material; if (m) Object.assign(m, o); };
  dress('wood', { map: grain(), roughness: .5 }); dress('metal', { metalness: .45, roughness: .32 }); dress('light', { color: new T.Color(1.7, 1.65, 1.5) }); root.traverse(o => { o.name = o.name.replace('Poblenou', 'Pharmacy'); });
  root.add(print.finish()); root.position.set(at.x, y, at.z); root.rotation.y = -floors.fa; root.updateMatrixWorld(true);
  return { root, floors, leaves, seats: [], id: 'pharmacy', name };
}
