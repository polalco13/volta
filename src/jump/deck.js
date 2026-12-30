// The way up and the place to jump from: the lift's door in the street, a steel platform with rails and a board at the top, and the rings on the ground.
// None of the four towers has such a platform; it is invented. In its own frame the lift's doors are at z = 0 and the drop is towards -z.
import * as THREE from 'three';
import { box, rbox, cyl, rod, merge } from '../shapes.js';
import { Floors } from '../transit/floor.js';
import { H, whole, lies, cutGeometry } from '../land.js';

export const WIDE = 3.2, BOARD = 1.7, GAP = .62; // metres: the platform, the board beyond its edge, half the opening in the rail
const STEEL = 0x8d9499, DARK = 0x3b4147, YELLOW = 0xf2b61f, RED = 0xc8242b, INK = 0x22262a, WHITE = 0xf1efe8;
const painted = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .1 }); m.name = 'jump-steel'; return m; };
const mesh = (L, m) => { const q = new THREE.Mesh(merge(L), m); q.castShadow = q.receiveShadow = true; return q; };

function sign(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12 }); m.name = 'jump-sign'; return m;
}
/** A canopy, its lines and somebody under it. */
function picture(g, x, y, r, col) {
  g.fillStyle = g.strokeStyle = col; g.lineWidth = r * .07; g.beginPath(); g.arc(x, y, r, Math.PI, 0); for (let i = 0; i < 4; i++) g.arc(x + r * (.75 - i * .5), y, r * .25, 0, Math.PI, true); g.fill();
  for (const u of [-1, -.5, .5, 1]) { g.beginPath(); g.moveTo(x + u * r, y); g.lineTo(x, y + r * 1.02); g.stroke(); }
  g.beginPath(); g.arc(x, y + r * 1.02, r * .14, 0, 7); g.fill(); g.lineWidth = r * .17; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y + r * 1.2); g.lineTo(x, y + r * 1.45); g.stroke();
}
const plate = (title, line) => sign(512, 192, (g, w, h) => {
  g.fillStyle = '#1d2b45'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2b61f'; g.fillRect(0, h - 12, w, 12); picture(g, 84, 78, 48, '#f6ead0');
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = '700 58px "Helvetica Neue", Arial, sans-serif'; g.fillText(title, 164, 68); g.font = '500 32px "Helvetica Neue", Arial, sans-serif'; g.fillStyle = '#d5dcea'; g.fillText(line, 166, 124, 330);
});

/** Cabin with two steel leaves; its front stands at z = 0, 2.4 m wide and 1.9 m deep. */
function cabin(m, face) {
  const g = new THREE.Group(), W = 2.4, h = 2.75, d = 1.9;
  g.add(mesh([box(.14, h, d, DARK, -W / 2 + .07, h / 2, d / 2), box(.14, h, d, DARK, W / 2 - .07, h / 2, d / 2), box(W, h, .1, DARK, 0, h / 2, d - .05), box(W + .16, .12, d + .16, STEEL, 0, h + .06, d / 2),
    box(.42, h, .1, STEEL, -W / 2 + .21, h / 2, .05), box(.42, h, .1, STEEL, W / 2 - .21, h / 2, .05), box(W - .8, .6, .1, STEEL, 0, h - .3, .05), box(W, .04, .3, INK, 0, .02, .1),
    ...[-1, 1].flatMap(s => [box(.74, 2.12, .05, 0xb9bec2, s * .375, 1.07, .06), box(.03, 2, .06, 0x7d848a, s * .72, 1.07, .055)]), box(.012, 2.12, .055, INK, 0, 1.07, .058),
    rbox(.13, .24, .04, .012, INK, .98, 1.16, -.01), cyl(.028, .028, .02, YELLOW, 12, .98, 1.19, -.035, Math.PI / 2)], m));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.44, .54), face); p.position.set(0, 2.45, -.012); p.rotation.y = Math.PI; g.add(p); return g;
}

/** The lift's door in the street. at: { x, y, z, yaw }, yaw the way somebody looks who comes out. */
export function kiosk(at, name) { const g = whole(new THREE.Group()); g.add(cabin(painted(), plate('Ascensor', name))); g.position.set(at.x, at.y, at.z); g.rotation.y = -at.yaw; g.name = 'jump-lift'; return g; }

/** The platform at the top. at.y: a true height. len: metres from the lift's doors to the edge. -> { group, floor, tip, sock } */
export function deck(at, name, len, tall) {
  const g = whole(new THREE.Group()), m = painted(), L = [], w = WIDE / 2, tip = -len - BOARD;
  const post = (x, z) => L.push(box(.055, 1.12, .055, STEEL, x, .56, z), box(.13, .02, .13, DARK, x, .01, z));
  const rail = (a, b) => { for (const [y, r] of [[1.12, .032], [.6, .018], [.32, .018]]) L.push(rod([a[0], y, a[1]], [b[0], y, b[1]], r, STEEL)); };
  g.add(cabin(m, plate('Mirador', `${name} · ${Math.round(tall)} m`)));
  for (let i = 0, n = Math.round(len / .3); i < n; i++) L.push(box(WIDE - .02, .05, len / n - .02, i % 2 ? 0x6b7278 : 0x646b71, 0, -.025, -(i + .5) * len / n)); // grating
  for (const x of [-w + .05, w - .05]) L.push(box(.1, .24, len + 1.2, DARK, x, -.18, -len / 2 + .6)); for (const x of [-.42, .42]) L.push(box(.09, .2, len + BOARD, DARK, x, -.17, tip / 2)); for (const z of [-len + .06, -len * .5, -.3]) L.push(box(WIDE, .18, .1, DARK, 0, -.19, z));
  for (const x of [-w + .1, w - .1]) for (const z of [-.6, 1.2]) L.push(box(.16, 2.4, .16, DARK, x, -1.5, z)); // it stands on the roof with these
  for (const s of [-1, 1]) {
    const n = Math.max(2, Math.round(len / 1.3)); for (let i = 0; i <= n; i++) post(s * w, -len * i / n); rail([s * w, 0], [s * w, -len]); post(s * GAP, -len); rail([s * w, -len], [s * GAP, -len]);
    L.push(box(.02, .12, len, 0xd8dadb, s * w, .07, -len / 2), box(.03, .05, BOARD, YELLOW, s * .56, .005, -len - BOARD / 2));
  }
  L.push(box(1.1, .06, BOARD, WHITE, 0, -.03, -len - BOARD / 2)); for (let i = 0; i < 6; i++) L.push(box(.19, .012, .34, i % 2 ? INK : YELLOW, -.46 + i * .184, .004, tip + .2)); L.push(box(GAP * 2, .012, .09, RED, 0, .004, -len - .02)); // the board, black and yellow at its end
  // two spare packs on a bench, and a windsock on its pole
  L.push(box(.42, .05, 1.5, 0x9a6b41, w - .32, .45, -1.15), box(.36, .42, .06, DARK, w - .32, .21, -.55), box(.36, .42, .06, DARK, w - .32, .21, -1.75)); for (const [z, c] of [[-.8, RED], [-1.42, YELLOW]]) L.push(rbox(.3, .42, .34, .06, 0x2b3037, w - .32, .69, z), box(.02, .3, .24, c, w - .478, .69, z));
  L.push(cyl(.03, .045, 3.6, WHITE, 8, -w, 1.8, -len)); g.add(mesh(L, m));
  const sock = new THREE.Group(), rings = [[.2, .24], [.17, .2], [.145, .17], [.12, .145], [.1, .12]].map(([a, b], i) => cyl(b, a, .34, i % 2 ? WHITE : 0xe8622c, 12, 0, 0, 0).rotateX(Math.PI / 2).translate(0, -.02 * i * i, -(.2 + i * .34)));
  sock.add(mesh(rings, m)); sock.position.set(-w, 3.5, -len); g.add(sock);
  g.position.set(at.x, at.y - H(at.x, at.z), at.z); g.rotation.y = -at.yaw; g.name = 'jump-deck';
  const floor = new Floors(), o = { top: 30, sound: 'metal' }, e = { edge: true }, W = (a, b, y, q) => floor.wall(a, b, 0, y, q); floor.flat(-w, -len, w, 0, 0, o); floor.flat(-.55, tip, .55, -len, 0, o); W([-w, 0], [w, 0], 2.7); // rails stop her, not the eye behind her
  for (const s of [-1, 1]) { W([s * w, 0], [s * w, -len], 1.1, e); W([s * w, -len], [s * GAP, -len], 1.1, e); }
  W([w - .55, -.4], [w - .55, -1.9], .9, e); W([w - .55, -1.9], [w, -1.9], .9, e); W([w - .55, -.4], [w, -.4], .9, e);
  return { group: g, floor, tip, sock };
}

/** Rings to land in, painted on the ground: 1, 4, 8 and 12 metres. */
export function target({ x, z }, y) {
  const rings = [[0, .75, RED], [.75, 3, WHITE], [3, 5, RED], [5, 8, WHITE], [8, 8.6, RED], [11.4, 12, WHITE]].map(([a, b, c]) => {
    const g = new THREE.RingGeometry(a, b, 56, Math.max(1, Math.ceil((b - a) / 1.5))), n = g.attributes.position.count, col = new THREE.Color(c), q = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.toArray(q, i * 3); g.setAttribute('color', new THREE.BufferAttribute(q, 3)); return g.rotateX(-Math.PI / 2);
  });
  const m = lies(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); m.name = 'jump-target';
  const q = new THREE.Mesh(cutGeometry(merge(rings), x, z), m); q.position.set(x, y, z); q.receiveShadow = true; q.name = 'jump-rings'; return q;
}
export const dispose = o => { if (!o) return; o.removeFromParent(); o.traverse(q => { q.geometry?.dispose(); q.material?.map?.dispose(); q.material?.dispose(); }); };
