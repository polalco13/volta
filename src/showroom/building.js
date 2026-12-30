import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { U } from '../data.js';
import { H, cutGeometry, lies, whole } from '../land.js';
import { COLOURS } from '../drive/colours.js';
import { MODELS } from '../drive/models.js';
import { COLUMNS, DESK, DOOR, HALL, SITE, TOTEM, point } from './site.js';
import { STANDS, TABLE } from './stands.js';
import { Pieces, badge, font, painted } from './kit.js';

const { half: W, front: F, back: B, high: HIGH } = HALL, MID = (F + B) / 2, DEEP = B - F, BLIND = 24, PAVED = .127;
export const STRIPS = [-11, -5.5, 0, 5.5, 11];
/** Sofas: u, w, length, turn. */
export const LOUNGE = [[13.2, 29.6, 2.3, -Math.PI / 2], [11.4, 31.6, 1.9, Math.PI]];
export const PLANTS = [[13.9, 33.7], [-13.9, 33.9], [-13.9, 24.9]];

/** The glass hall with its white roof, the desk, the boards and the totem. All its pieces stand on one height, that of the middle of the hall; only the floor and the drive lie on the land. light: roomLight() of kit.js. */
export function building(light) {
  const made = [], keep = q => { made.push(q); return q; }, lamps = [], lit = [];
  const inside = o => { const m = keep(new THREE.MeshStandardMaterial({ envMap: light.soft, ...o })); lit.push(m); return m; };
  const wood = keep(painted(256, 256, c => { for (let x = 0; x < 256; x += 32) { const k = Math.random() * 18; c.fillStyle = `rgb(${96 + k},${70 + k * .7},${49 + k * .5})`; c.fillRect(x, 0, 32, 256); c.fillStyle = '#1d130c'; c.fillRect(x + 26, 0, 6, 256); } })); wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  const stone = keep(painted(512, 512, c => {
    c.fillStyle = '#a3a19b'; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) { const k = 120 + Math.random() * 90; c.fillStyle = `rgba(${k},${k},${k - 6},.3)`; c.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 4, 1 + Math.random() * 3); }
    c.strokeStyle = '#7f7d78'; c.lineWidth = 2; c.strokeRect(0, 0, 512, 512);
  })); stone.wrapS = stone.wrapT = THREE.RepeatWrapping;
  const M = {
    wood: inside({ map: wood, roughness: .6 }), dark: inside({ color: 0x1b1d20, roughness: .5 }), white: inside({ color: 0xe9e8e4, roughness: .7 }), cloth: inside({ color: 0x5d6b66, roughness: .95 }), leaf: inside({ color: 0x3f6b38, roughness: .8, side: THREE.DoubleSide }),
    shell: keep(new THREE.MeshStandardMaterial({ color: 0xd9d7d0, roughness: .55 })), frame: keep(new THREE.MeshStandardMaterial({ color: 0x25272a, roughness: .45, metalness: .5 })),
    glass: keep(new THREE.MeshStandardMaterial({ color: 0xa9c3c9, roughness: .06, metalness: .1, transparent: true, opacity: .13, depthWrite: false })),
    panel: keep(new THREE.MeshBasicMaterial({ color: 0xfffaf0 })), strip: keep(new THREE.MeshBasicMaterial({ color: 0xffffff })),
  };
  M.glass.userData.noShadow = true; lamps.push([M.panel, 5, 3.2], [M.strip, 3, 2.6]);

  const root = whole(new THREE.Group()), c0 = point(0, 0), high0 = point(0, MID), k = new Pieces(); root.name = 'salo-motors'; root.position.set(high0.x, .12, high0.z); root.rotation.y = SITE.yaw;
  // Everything below is told from the kerb, with −z into the plot; the group itself stands in the middle of the hall. land: how much higher the floor is at a place than there.
  const inner = new THREE.Group(), base = H(high0.x, high0.z), land = (u, w) => { const p = point(u, w); return H(p.x, p.z) - base; }; inner.position.z = MID; root.add(inner);

  // The back wall of slats; the sides glass in front and blind behind. All walls go down into the slope.
  k.box(M.wood, 0, -.6, -B + .1, W * 2, HIGH + .6, .2, 2.4); k.box(M.shell, 0, -1.2, -B - .1, W * 2 + .4, HIGH + 1.2, .2);
  for (const s of [-1, 1]) {
    k.box(M.white, s * (W - .1), -.6, -(BLIND + B) / 2, .2, HIGH + .6, B - BLIND); k.box(M.shell, s * (W + .1), -1.2, -(BLIND + B) / 2, .2, HIGH + 1.2, B - BLIND);
    k.box(M.glass, s * W, -.2, -(F + BLIND) / 2, .05, HIGH + .2, BLIND - F); k.box(M.shell, s * W, -1.4, -(F + BLIND) / 2, .3, 1.32, BLIND - F);
    for (let w = F; w <= BLIND; w += 11 / 4) k.box(M.frame, s * W, -.3, -w, .12, HIGH + .3, .08);
    k.box(M.frame, s * W, 2.9, -(F + BLIND) / 2, .1, .07, BLIND - F);
  }
  // The front of glass, open in the middle under a black portal wide enough for a car.
  for (const s of [-1, 1]) {
    k.box(M.glass, s * (W + DOOR) / 2, -.4, -F, W - DOOR, HIGH + .4, .05);
    for (let i = 0; i <= 4; i++) k.box(M.frame, s * (DOOR + .25 + (W - DOOR - .25) * i / 4), -.8, -F, .1, HIGH + .8, .16);
    k.box(M.shell, s * (W + DOOR + .3) / 2, -1.2, -F, W - DOOR - .3, .98, .3); k.box(M.frame, s * (W + DOOR) / 2, 2.9, -F, W - DOOR, .07, .1);
    k.box(M.dark, s * (DOOR + .15), -1, -F, .3, 4.3, 1.5); k.box(M.glass, s * (DOOR + 1.35), -.35, -F - .14, 2, 3.2, .04);
  }
  k.box(M.glass, 0, 3.3, -F, DOOR * 2, HIGH - 3.3, .05); k.box(M.dark, 0, 3, -F, DOOR * 2 + .6, .34, 1.5); k.box(M.strip, 0, 2.985, -F, DOOR * 2, .015, .12);
  // The white roof reaches out over the pavement and ends in a round edge.
  const long = DEEP + 5.4, at = -MID + 2;
  k.box(M.shell, 0, HIGH + .02, at, W * 2 + 2.4, .62, long);
  k.add(M.shell, new THREE.CylinderGeometry(.31, .31, W * 2 + 2.4, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, HIGH + .33, at + long / 2));
  k.box(M.strip, 0, HIGH - .02, -F + 4.2, W * 2 + 2, .04, .1);
  k.box(M.white, 0, HIGH - .06, -MID, W * 2 - .4, .06, DEEP - .2);
  for (const u of STRIPS) k.box(M.panel, u, HIGH - .1, -MID, .5, .04, DEEP - 3);
  for (const [u, w] of COLUMNS) k.add(M.white, new THREE.CylinderGeometry(.16, .16, HIGH + .4, 20).translate(u, HIGH / 2 - .2, -w));
  // Desk, turntable, a corner to sit in.
  { const y = land(DESK.u, DESK.w); k.box(M.dark, DESK.u, y - .2, -DESK.w, 4.2, 1.26, .7); k.box(M.white, DESK.u, y + 1.06, -DESK.w + .04, 4.4, .05, .86); k.box(M.strip, DESK.u, y + .16, -DESK.w + .36, 4, .03, .02);
    for (const s of [-1, 1]) { k.box(M.dark, DESK.u + s * 2.06, y - .2, -(DESK.w + B) / 2, .08, 1.26, B - DESK.w); k.box(M.dark, DESK.u + s * 1.1, y + 1.11, -DESK.w, .26, .02, .2); k.box(M.dark, DESK.u + s * 1.1, y + 1.2, -DESK.w, .62, .38, .03); } }
  k.add(M.white, new THREE.CylinderGeometry(TABLE.r - .06, TABLE.r, TABLE.high + .3, 72).translate(0, (TABLE.high - .3) / 2, -TABLE.w));
  k.add(M.strip, new THREE.TorusGeometry(TABLE.r - .02, .018, 6, 80).rotateX(Math.PI / 2).translate(0, TABLE.high - .05, -TABLE.w));
  for (const [u, w, long, turn] of LOUNGE) {
    const place = (g, x, y, z) => k.add(M.cloth, g.translate(x, y, z).rotateY(turn).translate(u, land(u, w), -w));
    place(new RoundedBoxGeometry(long, .36, .86, 2, .08), 0, .26, 0); place(new RoundedBoxGeometry(long, .5, .24, 2, .09), 0, .6, .36);
    for (const s of [-1, 1]) place(new RoundedBoxGeometry(.2, .56, .86, 2, .08), s * (long / 2 - .02), .34, 0);
  }
  { const y = land(11.4, 29.6); k.add(M.white, new THREE.CylinderGeometry(.5, .5, .04, 40).translate(11.4, y + .4, -29.6)); k.add(M.dark, new THREE.CylinderGeometry(.05, .24, .4, 20).translate(11.4, y + .2, -29.6)); }
  for (const [u, w] of PLANTS) plant(k, M, u, w, land(u, w));
  // The totem by the avenue.
  k.box(M.frame, TOTEM.u, -1.6, -TOTEM.w, 1.9, 11.4, .5);
  for (const m of k.meshes()) { inner.add(m); keep(m.geometry); }

  // Paint to choose from, on the blind wall by the sofas.
  { const p = new Pieces(), m = keep(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, clearcoat: 1, clearcoatRoughness: .04, envMap: light.soft, side: THREE.DoubleSide })); lit.push(m);
    COLOURS.forEach(({ base }, i) => { const g = new THREE.CylinderGeometry(1.1, 1.1, .92, 24, 1, true, -.42, .84).rotateZ(Math.PI / 2).rotateY(-Math.PI / 2).translate(W + .72, 1.9, -(25.4 + i * 1.25)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, j) => base[j % 3]), 3)); p.add(m, g); });
    const [o] = p.meshes(); keep(o.geometry); inner.add(o); }

  const face = (map, w, h, o = {}) => { const m = o.lit ? inside({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .25, roughness: .6 }) : keep(new THREE.MeshBasicMaterial({ map, transparent: !!o.clear, alphaTest: o.clear ? .05 : 0 })); m.userData.noShadow = true; const q = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), m); inner.add(q); return q; };
  const name = keep(painted(1024, 160, c => { c.fillStyle = '#16181b'; c.fillRect(0, 0, 1024, 160); c.fillStyle = c.strokeStyle = '#fff'; badge(c, 90, 80, 56); font(c, 116); c.textBaseline = 'middle'; c.fillText('SALÓ MOTORS', 188, 86, 800); }));
  const big = face(name, 14, 2.2); big.position.set(0, HIGH + 1.86, -F + 3.31); lamps.push([big.material, .85, 1.7]);
  { const post = new THREE.Mesh(keep(new THREE.BoxGeometry(14.2, 2.4, .2)), M.frame); post.position.set(0, HIGH + 1.86, -F + 3.18); post.castShadow = true; inner.add(post); }
  const tall = keep(painted(192, 1024, c => { c.fillStyle = '#16181b'; c.fillRect(0, 0, 192, 1024); c.strokeStyle = c.fillStyle = '#fff'; badge(c, 96, 110, 66); font(c, 108); c.textAlign = 'center'; c.textBaseline = 'middle'; [...'MOTORS'].forEach((l, i) => c.fillText(l, 96, 270 + i * 124)); }));
  for (const s of [1, -1]) { const q = face(tall, 1.86, 9.6); q.position.set(TOTEM.u, 4.9, -TOTEM.w + s * .26); q.rotation.y = s > 0 ? 0 : Math.PI; lamps.push([q.material, .85, 1.7]); }
  const title = keep(painted(1024, 160, c => { c.fillStyle = c.strokeStyle = '#fff'; badge(c, 90, 80, 62); font(c, 116); c.textBaseline = 'middle'; c.fillText('SALÓ MOTORS', 188, 86, 820); }));
  { const q = face(title, 7.6, 1.19, { clear: true }); q.position.set(DESK.u, 3.7, -B + .22); lamps.push([q.material, .95, 1.3]); }
  const info = keep(painted(640, 400, c => {
    c.fillStyle = '#12333a'; c.fillRect(0, 0, 640, 400); c.fillStyle = '#fff'; font(c, 50); c.fillText('Try before you buy', 36, 86, 570); font(c, 33, 400);
    ['Walk up to a car and press E.', 'Pick the paint, take the key', 'and drive straight out of the door.', 'It costs nothing and there is no hurry.'].forEach((t, i) => c.fillText(t, 36, 160 + i * 54, 570));
  }));
  { const q = face(info, 3.4, 2.125, { lit: true }); q.position.set(-W + .22, 2.6, -29.6); q.rotation.y = Math.PI / 2; }

  // One board beside each car, all on one picture.
  const board = new Pieces(), sheet = keep(painted(1024, 600, c => STANDS.forEach((st, i) => {
    const car = MODELS[st.id]; c.save(); c.translate(i % 2 * 512, (i >> 1) * 300); c.fillStyle = '#f3f1ea'; c.fillRect(0, 0, 512, 300); c.fillStyle = '#1f8f7a'; c.fillRect(0, 0, 512, 12);
    c.fillStyle = '#17191c'; font(c, 70); c.fillText(car.name, 28, 92, 456); c.fillStyle = '#5a5d61'; font(c, 34, 400); c.fillText(st.kind, 28, 146, 456); c.fillStyle = '#17191c'; font(c, 44); c.fillText(`${Math.round(car.spec.top * 3.6)} km/h`, 28, 218, 456); c.fillStyle = '#5a5d61'; font(c, 34, 400); c.fillText(`0 to 60 mph in ${car.mph60} s`, 28, 264, 456); c.restore();
  })));
  const print = inside({ map: sheet, emissive: 0xffffff, emissiveMap: sheet, emissiveIntensity: .1, color: 0xc8c8c8, roughness: .8 });
  STANDS.forEach(({ board: b }, i) => {
    const put = g => g.rotateY(b.turn).translate(b.u, land(b.u, b.w), -b.w), tilt = g => g.translate(0, 1.13, 0).rotateX(-.18), g = new THREE.PlaneGeometry(.72, .42), uv = g.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, (uv.getX(j) + i % 2) / 2, (uv.getY(j) + 1 - (i >> 1)) / 2);
    board.add(print, put(tilt(g.translate(0, 0, .013)))); board.add(M.dark, put(tilt(new THREE.BoxGeometry(.76, .46, .02)))); board.add(M.dark, put(new THREE.CylinderGeometry(.02, .02, 1.2, 10).translate(0, .42, -.24))); board.add(M.dark, put(new THREE.CylinderGeometry(.17, .17, .05, 24).translate(0, 0, -.24)));
  });
  for (const m of board.meshes()) { inner.add(m); keep(m.geometry); m.castShadow = false; }

  // The floor and the way out to the kerb follow the land, as the pavement does.
  const ground = new Pieces(), over = { map: stone, polygonOffset: true, polygonOffsetFactor: -.5, polygonOffsetUnits: -1 }, // just above the pavement, and still below the shadows under a car
    floor = lies(inside({ ...over, roughness: .3, metalness: .05 })), drive = lies(keep(new THREE.MeshStandardMaterial({ ...over, color: 0xb9b6ae, roughness: .9 })));
  const sheetOf = (u0, u1, w0, w1) => { const g = new THREE.PlaneGeometry(u1 - u0, w1 - w0, Math.ceil((u1 - u0) / 1.5), Math.ceil((w1 - w0) / 1.5)).rotateX(-Math.PI / 2).translate((u0 + u1) / 2, 0, -(w0 + w1) / 2), P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / 3, P.getZ(i) / 3); return g.rotateY(SITE.yaw); };
  ground.add(floor, sheetOf(-W, W, F, B)); ground.add(drive, sheetOf(-DOOR - .6, DOOR + .6, .25, F));
  const lying = ground.meshes(); for (const m of lying) { cutGeometry(m.geometry, c0.x, c0.z); keep(m.geometry); m.position.set(c0.x, PAVED, c0.z); m.castShadow = false; m.name = 'salo-floor'; }

  const group = new THREE.Group(); group.add(root, ...lying); let was = -1;
  return {
    group,
    /** The lamps of the house come up at dusk; by day the glass front does half the work. */
    night() { const n = U.uNight.value; if (Math.abs(n - was) < .01) return; was = n; for (const [m, day, dusk] of lamps) m.color.setScalar(day + (dusk - day) * n); for (const m of lit) m.envMapIntensity = 1.5 - .7 * n; },
    dispose() { group.removeFromParent(); for (const q of made) q.dispose(); },
  };
}

function plant(k, M, u, w, y) {
  k.add(M.white, new THREE.CylinderGeometry(.3, .22, .62, 24).translate(u, y + .28, -w)); k.add(M.dark, new THREE.CylinderGeometry(.27, .27, .02, 24).translate(u, y + .56, -w));
  for (let i = 0; i < 16; i++) { // long leaves that bend over
    const long = .9 + (i * 7 % 5) * .13, g = new THREE.PlaneGeometry(.13, long, 1, 6).translate(0, long / 2, 0), P = g.attributes.position, lean = .25 + (i % 4) * .2;
    for (let j = 0; j < P.count; j++) { const t = P.getY(j) / long; P.setXYZ(j, P.getX(j) * (1 - t * t) * (.5 + 2 * t * (1 - t) * 1.6), .55 + long * (t - lean * .55 * t * t), long * lean * t * t); }
    g.computeVertexNormals(); k.add(M.leaf, g.rotateY(i * 2.399).translate(u, y, -w));
  }
}
