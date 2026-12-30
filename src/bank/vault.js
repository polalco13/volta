import * as T from 'three';
import { aloof } from '../land.js';
import { BANK, CASH, GOLD, RESERVE, STAIRS, WALL } from './plan.js';
import { LOOT } from './heist.js';
import { boxNumbers, brass, bronze, bulb, green, ink, machined, spaced, stamp, steel } from './finishes.js';
import { Parts } from './parts.js';

const pi = Math.PI, graphite = 0x343e45, amber = 0xffe4a4, HOLE = { y: 1.62, r: 1.82 };

function ring(k, radius, n, z, r) { for (let i = 0; i < n; i++) { const a = 2 * pi * i / n, x = radius * Math.cos(a), y = radius * Math.sin(a); k.put(ink, x, y, z, r * 1.34, r * 1.34, .03, 'disc', 'metal'); k.put(steel, x, y, z + .029, r, r, .052, 'bolt', 'metal'); } }

/** The round door. Its wheel turns first, then the leaf slides along the rail on the wall. */
function door(looks) {
  const leaf = new Parts(null, looks), wheel = new Parts(null, looks);
  for (const [r, z, d, color] of [[1.93, 0, .32, graphite], [1.87, .17, .09, steel], [1.65, .214, .04, ink], [1.58, .24, .036, steel], [1.47, .26, .026, graphite], [1.39, .277, .02, 0x818d93], [.79, .32, .12, graphite], [.7, .39, .076, steel], [.55, .44, .066, ink]]) leaf.put(color, 0, 0, z, r, r, d, 'disc', 'metal');
  leaf.hang(new T.Mesh(new T.RingGeometry(.78, 1.38, 72), machined()), 0, 0, .291); ring(leaf, 1.76, 32, .23, .046); ring(leaf, .62, 12, .44, .037);
  for (let i = 0; i < 12; i++) {
    const a = i * pi / 6, x = Math.sin(a), y = Math.cos(a); leaf.put(steel, 1.09 * x, 1.09 * y, .35, .058, .89, .058, 'rod', 'metal', 0, 0, -a); leaf.put(bronze, 1.28 * x, 1.28 * y, .37, .19, .2, .17, 'box', 'metal', 0, 0, -a); leaf.put(brass, 1.28 * x, 1.28 * y, .46, .027, .027, .026, 'bolt', 'metal');
    if (i % 2) { wheel.put(brass, .46 * x, .46 * y, .59, .073, .85, .075, 'box', 'metal', 0, 0, -a); wheel.put(brass, .88 * x, .88 * y, .59, .065, .065, .065, 'ball', 'metal'); }
  }
  for (const [r, z, color] of [[1.909, .18, graphite], [1.577, .26, brass], [.805, .4, brass]]) leaf.put(color, 0, 0, z, r, r, .84, 'hoop', 'metal');
  wheel.put(brass, 0, 0, .59, .88, .88, 1.4, 'hoop', 'metal'); wheel.put(graphite, 0, 0, .55, .24, .24, .23, 'disc', 'metal'); wheel.put(brass, 0, 0, .68, .19, .19, .06, 'bolt', 'metal');
  leaf.finish().add(wheel.finish()); leaf.root.position.set(0, 1.91, WALL + .49); return { leaf: leaf.root, wheel: wheel.root };
}

function wall(k) {
  const z = WALL, shape = new T.Shape([[-9, -.65], [9, -.65], [9, BANK.height], [-9, BANK.height]].map(p => new T.Vector2(...p))), hole = new T.Path(); hole.absarc(0, HOLE.y, HOLE.r, 0, 2 * pi, true); shape.holes.push(hole);
  const mesh = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .5, bevelEnabled: false, curveSegments: 40 }), aloof(new T.MeshStandardMaterial({ color: 0x1b574d, roughness: .5 }))); mesh.receiveShadow = true; k.hang(mesh, 0, 0, z - .25);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 23; i++) k.put(i % 2 ? bronze : brass, side * (3.06 + .25 * i), 2.89, z + .27, .044, 5.56, .05, 'box', 'metal');
    k.put(brass, 0, HOLE.y, z + .27 * side, 1.84, 1.84, .84, 'hoop', 'metal'); k.put(ink, 0, HOLE.y, z + .26 * side, 1.96, 1.96, 1.32, 'hoop', 'metal'); k.put(ink, 2.26 * side, 2, z + .29, .22, 4, .2, 'box', 'metal'); k.put(brass, 2.26 * side, 2, z + .4, .07, 3.83, .045, 'box', 'metal');
  }
  for (const y of [3.96, 4.1]) k.put(steel, -2, y, z + .44, 8.46, .092, .19, 'box', 'metal'); k.label(0, 3.86, z - .28, 3.1, .42, 'S O R T I D A', '', pi);
}

function stairs(k) {
  const { top, foot, half, steps, clear } = STAIRS, run = top - foot, rise = -RESERVE.y, w = half * 2, tread = run / steps, step = rise / steps, mid = (top + foot) / 2, pitch = -Math.atan2(rise, run), long = Math.hypot(run, rise);
  k.put(0x727673, 0, -.06, (top + WALL) / 2, w, .12, WALL - top + .5, 'box', 'stone'); k.put(brass, 0, .004, top + .05, w, .01, .064, 'box', 'metal');
  for (let i = 0; i < steps; i++) {
    const z = top - (i + .5) * tread, y = -(i + 1) * step; k.put(0x2e373a, 0, y - step, z, w, 2 * step - .05, tread, 'box', 'stone'); k.put(i % 2 ? 0x8a8f8c : 0x959a96, 0, y - .025, z, w, .05, tread, 'box', 'stone'); k.put(brass, 0, y + .002, z - .103, w, .008, .027, 'box', 'metal');
    for (const side of [-1, 1]) { k.put(amber, side * (half - .25), y + .004, z, .096, .009, .135, 'box', 'glow'); if (i % 4 === 1) k.put(bronze, side * (half - .075), y + .9, z, .17, .042, .05, 'box', 'metal'); }
  }
  k.put(ink, 0, clear + .24 - rise / 2, mid, w + .4, .38, long + .63, 'box', 'metal', 0, pitch); k.put(ink, 0, 4, -12.86, w + .4, .28, .48);
  for (const side of [-1, 1]) {
    const x = side * half, slant = (color, dx, up, a, b, look, shape = 'box') => k.put(color, x - side * dx, up - rise / 2, mid, a, b, long, shape, look, 0, pitch); k.put(0x3b4a4a, x + side * .13, .1, mid + .15, .26, 9.2, run + .35, 'box', 'stone');
    slant(green, .014, .42, .034, 1.04, 'stone'); for (const y of [.09, .94, 1.3, 3.42]) slant(brass, .041, y, .039, .032, 'metal'); slant(brass, .15, 1.02, .05, .05, 'metal', 'pad'); slant(amber, .31, clear - .09, .07, .031, 'glow');
    for (let i = 0; i < 6; i += 2) { const z = top - i - .5, y = (z - top) * rise / run + 2.24; k.put(bronze, x - side * .078, y, z, .12, .99, .26, 'box', 'metal'); k.put(amber, x - side * .15, y, z, .06, .79, .16, 'box', 'glow'); }
    k.put(ink, x, RESERVE.y + 1.58, foot, .23, 3.16, .48, 'box', 'metal'); for (const z of [-.235, .235]) k.put(brass, x, RESERVE.y + 1.58, foot + z, .09, 3.16, .03, 'box', 'metal');
  }
  k.put(ink, 0, RESERVE.y + 3.78, foot, w + .2, 1.46, .46, 'box', 'metal'); k.put(steel, 0, RESERVE.y + 3.08, foot, w, .06, .55, 'box', 'metal'); for (const side of [-1, 1]) k.label(0, RESERVE.y + 3.49, foot + side * .24, 3.34, .56, side > 0 ? '−1    RESERVES' : '↑    SORTIDA', spaced(BANK.name), side > 0 ? 0 : pi);
}

/** A trolley with its load in as many heaps as there are handfuls: one goes with every grab. */
function trolley(k, [x, z], kind) {
  const y0 = RESERVE.y, gold = kind === 'gold', { n } = LOOT[kind], heaps = Array.from({ length: n }, () => new Parts(null, k.looks)); k.looks[kind] ??= stamp(gold);
  for (const i of [-1, 1]) for (const j of [-1, 1]) { const a = x + .82 * i, b = z + j * .42; k.put(ink, a, y0 + .095, b, .088, .088, .056, 'disc'); k.put(brass, a, y0 + .095, b, .043, .043, .064, 'disc', 'metal'); k.put(steel, a, y0 + .6, b, .031, 1.05, .031, 'rod', 'metal'); }
  for (const i of [-1, 1]) { k.put(ink, x + i * .82, y0 + 1.15, z, .063, .064, .9, 'pad'); for (const y of [.36, .49, .62]) k.put(steel, x, y0 + y, z + i * .453, 1.65, .024, .021, 'box', 'metal'); }
  for (const y of [.23, .9]) {
    k.put(steel, x, y0 + y, z, 1.84, .079, 1, 'pad', 'metal'); k.put(ink, x, y0 + y + .045, z, 1.74, .019, .91);
    for (let j = -1; j <= 1; j++) for (let i = -3; i <= 3; i++) {
      const a = x + i * .217, b = z + j * .25, layers = 3 + (3 - Math.abs(i)) % 3, heap = heaps[Math.min(n - 1, Math.floor((i + 3) / 7 * n))];
      for (let l = 0; l < layers; l++) {
        const h = y0 + y + .09 + .068 * l; if (gold) heap.put(0xf3a11c, a, h, b, .193, .067, .14, 'ingot', 'metal'); else { heap.put((i + l) % 2 ? 0x96ae81 : 0xa9b98f, a, h, b, .19, .064, .11); heap.put([0x176252, 0xac5527, 0xd89b41][(i + j + 4) % 3], a, h, b, .045, .068, .113); }
        if (l === layers - 1 && y > .5) heap.put(0xffffff, a, h + .036, b, gold ? .14 : .183, 1, gold ? .095 : .104, 'sheet', kind);
      }
    }
  }
  k.put(brass, x, y0 + .753, z + .48, 1.24, .245, .056, 'pad', 'metal'); k.label(x, y0 + .75, z + .515, 1.2, .22, gold ? 'O R   ·   999,9' : 'E F E C T I U'); return heaps.map(heap => heap.finish());
}

function reserve(k) {
  const { y, back, high } = RESERVE, front = STAIRS.foot, mid = (front + back) / 2, long = front - back;
  k.put(graphite, 0, y - .105, mid, 10, .21, long); k.put(0x5d676c, 0, y + high + .18, mid, 10, .36, long + .12); k.put(ink, 0, y + 2.14, back - .12, 10, 4.3, .22);
  for (let j = 0; j < 8; j++) { const z = front - .56 - j * 1.01; k.put(0x5b666b, 0, y + .006, z, 9.7, .012, .98, 'box', 'metal'); for (const side of [-1, 1]) { k.put(brass, side * 1.65, y + .013, z, .068, .012, .93, 'box', 'metal'); k.put(0xffdea1, side * 4.62, y + .016, z, .052, .026, .84, 'box', 'glow'); } }
  k.put(green, 0, y + .016, mid, 1.47, .011, 1.47, 'tube', 'stone'); for (const r of [1.2, 1.38]) { k.put(brass, 0, y + .024, mid, r, r, .24, 'hoop', 'metal', 0, pi / 2); k.put(r > 1.3 ? bulb : brass, 0, y + high - .2, mid, r, r, 1.8, 'hoop', r > 1.3 ? 'glow' : 'metal', 0, pi / 2); }
  for (const side of [-1, 1]) {
    k.put(ink, side * 5.06, y + 2.14, mid, .28, 4.3, long + .2); k.put(green, side * 3.48, y + 2.14, front, 3.16, 4.3, .21, 'box', 'stone'); for (let i = 0; i < 10; i++) k.put(brass, side * (2.24 + i * .26), y + 2.12, front - .12, .045, 4.21, .041, 'box', 'metal'); k.label(side * 3.39, y + 2.05, front - .164, 1.44, 1.1, '−1', 'R E S E R V E S', pi);
    for (const x of [1.75, 4.4]) { k.put(0xd6f0f6, side * x, y + high - .095, mid, .11, .06, 7.79, 'box', 'glow'); k.put(0x242c31, side * x, y + high - .05, mid, .32, .056, 7.83, 'box', 'metal'); } for (const h of [.17, 3.97]) k.put(bronze, side * 4.82, y + h, mid, .14, .095, 8.2, 'box', 'metal');
  }
  for (const side of [-1, 0, 1]) {
    const n = side ? 13 : 16; k.hang(boxNumbers(n, side < 0 ? 1 : side ? 291 : 131), side * 4.85, y + 2.0765, side ? mid : back + .05, -side * pi / 2);
    for (let j = 0; j < 10; j++) for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * .58, box = (color, dx, dy, dz, w, h, d) => k.put(color, side ? side * (4.9 - dz) : a + dx, y + .47 + j * .357 + dy, side ? mid + side * (a + dx) : back + dz, w, h, d, 'box', 'metal', -side * pi / 2); box((j + i) % 3 ? steel : 0x78878b, 0, 0, 0, .56, .34, .08); box(brass, 0, -.01, .055, .16, .026, .038); box(bronze, .2, 0, .045, .058, .074, .035); }
  }
  k.label(0, y + 3.82, back + .12, 3.22, .5, spaced('Reserves'));
}

/** Everything behind the round door. Returns what moves or goes. */
export function vault(k, F) {
  const { y, half, back, high } = RESERVE, S = STAIRS;
  F.flat(-.95, WALL - .6, .95, -12.1, 0, { top: 2.9 }); F.flat(-S.half, S.top, S.half, WALL - .25, 0, { top: 3.6 }); F.run([0, S.top], [0, S.foot], S.half * 2, 0, y, { steps: S.steps, top: 3.3 }); F.flat(-half, back, half, S.foot, y, { top: high - .3 });
  for (const side of [-1, 1]) { F.wall([side * 1.02, -12.1], [side * 1.02, WALL - .25], 0, 5); F.wall([side * 1.02, WALL - .25], [side * S.half, WALL - .25], 0, 5); F.wall([side * S.half, WALL - .25], [side * S.half, S.foot], y, 4.2); F.wall([side * S.half, S.foot], [side * (half - .05), S.foot], y, y + high); F.wall([side * (half - .1), S.foot], [side * (half - .1), back], y, y + high); }
  F.wall([-half, back + .1], [half, back + .1], y, y + high); for (const [x, z] of [CASH, GOLD]) F.block(x - .95, z - .52, x + .95, z + .52, y, y + 1.12);
  // low, so that the eye behind her still sees over it
  const gate = [[[-1.95, -11.35], [1.95, -11.35]], [[-1.95, -11.35], [-1.95, -12.2]], [[1.95, -11.35], [1.95, -12.2]]].map(([a, b]) => F.gate(a, b, 0, 1.2));
  wall(k); stairs(k); reserve(k); const heaps = { cash: trolley(k, CASH, 'cash'), gold: trolley(k, GOLD, 'gold') }, { leaf, wheel } = door(k.looks);
  const stock = new T.Group(); stock.add(...heaps.cash, ...heaps.gold); k.root.add(stock, leaf); return { heaps, stock, leaf, wheel, gate };
}
