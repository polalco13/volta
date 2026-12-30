// What the shops sell, and how it is painted. All packs, price tags and signs of a shop share one sheet, so a thousand faces are one drawing.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { aloof } from '../land.js';

const W = 2048, H = 1024, SMALL = 1.2; // the shop round the corner charges a fifth more
const item = (name, word, price, color, size, w, h, d, shape = 'pack') => ({ name, word, price, color, size, w, h, d, shape });
/** Brand and prices are invented. Metres; d is how deep the pack is. */
const GOODS = {
  coffee: item('Ground coffee', 'CAFÈ', 3.9, 0x6d2f1d, '250 g', .11, .17, .08),
  muesli: item('Muesli', 'MUESLI', 2.75, 0x285b91, '500 g', .17, .26, .08),
  biscuits: item('Biscuits', 'GALETES', 1.6, 0xc94c32, '400 g', .2, .14, .08),
  pasta: item('Macaroni', 'MACARRONS', 1.15, 0xd4932a, '500 g', .15, .23, .07),
  rice: item('Rice', 'ARRÒS', 1.85, 0x267260, '1 kg', .14, .2, .08),
  chickpeas: item('Chickpeas', 'CIGRONS', .95, 0xb8863a, '400 g', .086, .12, .086, 'jar'),
  lentils: item('Lentils', 'LLENTIES', 1.25, 0x5b4a2c, '400 g', .086, .12, .086, 'jar'),
  tomato: item('Tomato sauce', 'TOMÀQUET', .9, 0xa82a22, '390 g', .078, .11, .078, 'can'),
  tuna: item('Tuna', 'TONYINA', 2.35, 0x20618c, '3 × 80 g', .13, .075, .09),
  oil: item('Olive oil', 'OLI', 6.4, 0x6f7726, '1 L', .085, .29, .085, 'bottle'),
  honey: item('Honey', 'MEL', 4.5, 0xd98a1c, '500 g', .09, .13, .09, 'jar'),
  tea: item('Mint tea', 'TE', 2.2, 0x2f7d4f, '20 bags', .13, .09, .08),
  spices: item('Spices', 'ESPÈCIES', 1.4, 0xb5451c, '60 g', .07, .13, .05),
  crisps: item('Crisps', 'PATATES', 1.7, 0xe0a91d, '150 g', .19, .26, .07),
  juice: item('Orange juice', 'TARONJA', 1.95, 0xe97715, '1 L', .095, .24, .07),
  cola: item('Cola', 'COLA', 1.1, 0x8e1620, '1 L', .085, .27, .085, 'bottle'),
  lemonade: item('Lemonade', 'LLIMONA', 1.2, 0xd6c21f, '1 L', .085, .27, .085, 'bottle'),
  water: item('Water', 'AIGUA', .6, 0x3f86b0, '1.5 L', .09, .31, .09, 'bottle'),
  milk: item('Milk', 'LLET', 1.05, 0x3d78b4, '1 L', .095, .235, .07),
  yoghurt: item('Yoghurt', 'IOGURT', 1.3, 0x365c9a, '4 × 125 g', .15, .075, .13),
  cheese: item('Cheese', 'FORMATGE', 3.8, 0xe2b640, '250 g', .16, .1, .06),
  butter: item('Butter', 'MANTEGA', 2.6, 0x4a8a56, '250 g', .13, .06, .08),
  soap: item('Washing powder', 'SABÓ', 5.2, 0x2356a5, '2 kg', .2, .26, .1),
  oranges: item('Oranges', 'Taronja', 1.8, 0xee7a14, '1 kg', .078, .078, .078, 'fruit'),
  apples: item('Apples', 'Poma', 2.1, 0xb3222a, '1 kg', .074, .074, .074, 'fruit'),
  pears: item('Pears', 'Pera', 2.3, 0xaab03a, '1 kg', .07, .078, .07, 'fruit'),
  lemons: item('Lemons', 'Llimona', 1.6, 0xf0cc22, '1 kg', .062, .06, .062, 'fruit'),
  tomatoes: item('Tomatoes', 'Tomàquet', 1.95, 0xcc2a1a, '1 kg', .068, .062, .068, 'fruit'),
  peppers: item('Peppers', 'Pebrot', 2.4, 0x2d7a2f, '1 kg', .076, .084, .076, 'fruit'),
  aubergines: item('Aubergines', 'Albergínia', 2.2, 0x3b1c46, '1 kg', .08, .08, .1, 'fruit'),
  bread: item('Loaf of bread', 'Barra de pa', 1.1, 0xc98a45, '', .07, .5, .06, 'loaf'),
};
for (const [id, q] of Object.entries(GOODS)) q.id = id;
export const shopPrices = corner => Object.fromEntries(Object.entries(GOODS).map(([id, q]) => [id, corner ? { ...q, price: Math.round(q.price * SMALL * 20) / 20 } : q]));

const css = c => '#' + new THREE.Color(c).getHexString();
const BRAND = 'LA CANTONADA';

/** The sheet, and the faces that show pieces of it. */
export class Print {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = W;
    this.canvas.height = H;
    this.g = this.canvas.getContext('2d');
    this.y = 0;
    this.rows = new Map(); // one open row for each height
    this.named = new Map();
    this.at = [];
    this.uv = [];
    this.normal = [];
    this.map = new THREE.CanvasTexture(this.canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 8;
    const material = () => {
      const m = new THREE.MeshStandardMaterial({ map: this.map, roughness: .66 });
      m.userData.shared = true;
      return m;
    };
    this.carried = material(); // on her: her own height is added to it
    this.standing = aloof(material()); // in the room
  }
  sprite(id, w, h, paint) {
    if (this.named.has(id)) return this.named.get(id);
    let r = this.rows.get(h);
    if (!r || r.x + w > W) {
      this.rows.set(h, r = { x: 0, y: this.y });
      this.y += h + 4;
      if (this.y > H) throw new Error('No room left on the sheet of the shop for ' + id);
    }
    const { g } = this;
    g.save();
    g.translate(r.x, r.y);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    paint(g, w, h);
    g.restore();
    const s = { u: (r.x + 1) / W, v: 1 - (r.y + h - 1) / H, w: (w - 2) / W, h: (h - 2) / H };
    r.x += w + 4;
    this.named.set(id, s);
    this.map.needsUpdate = true;
    return s;
  }
  colour(c) { return this.sprite('c' + c, 12, 12, (g, w, h) => { g.fillStyle = css(c); g.fillRect(0, 0, w, h); }); }
  label(text, back = '#155748', ink = '#fff', w = 384, h = 60) {
    return this.sprite([text, back, ink].join('|'), w, h, g => {
      g.fillStyle = back;
      g.fillRect(0, 0, w, h);
      g.fillStyle = ink;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `bold ${Math.round(h * .62)}px Arial, sans-serif`;
      g.fillText(text, w / 2, h * .54, w * .92);
    });
  }
  tag(q) { return this.label(q.price.toFixed(2).replace('.', ',') + ' €', q.price < 1.5 ? '#ffe126' : '#fffdf0', '#221f18', 150); }
  /** The front of a pack: a darker one and a pale one of each. */
  face(q, pale) {
    return this.sprite(q.id + (pale ? 1 : 0), 108, 150, (g, w, h) => {
      const color = css(q.color), dark = pale ? color : '#fff9e8';
      g.fillStyle = pale ? '#fbf1d9' : color;
      g.fillRect(0, 0, w, h);
      g.fillStyle = dark;
      g.fillRect(6, 7, 96, 3);
      g.textAlign = 'center';
      g.font = 'bold 10px Georgia, serif';
      g.fillText(BRAND, 54, 23, 98);
      g.font = 'bold 25px Arial, sans-serif';
      g.fillText(q.word, 54, 51, 98);
      g.fillStyle = pale ? '#7a5530' : '#ffcf66';
      g.font = 'italic 12px Georgia, serif';
      g.fillText(pale ? 'Natural' : 'Clàssic', 54, 67);
      g.fillStyle = '#fffae5';
      g.beginPath();
      g.ellipse(54, 102, 41, 27, -.2, 0, 7);
      g.fill();
      for (let i = 0; i < 26; i++) { // a plateful of it
        const a = i * 2.4, r = Math.sqrt(i / 26) * 24;
        g.fillStyle = [color, '#eda744', '#9a5723', '#ffdc86'][i % 4];
        g.beginPath();
        g.ellipse(54 + r * Math.cos(a), 102 + r * .62 * Math.sin(a), 5 + i % 4, 3.5 + i % 3, a, 0, 7);
        g.fill();
      }
      g.fillStyle = dark;
      g.font = 'bold 11px Arial, sans-serif';
      g.fillText(q.size, 54, 143);
    });
  }

  /** A face of w × h metres in the frame of a kit, looking towards its +z; bend: the radius of the bottle it is stuck on. Returns where it begins and ends in the list of points. */
  put(frame, s, x, y, z, w, h, bend = 0) {
    const from = this.at.length / 3, n = bend ? 4 : 1, p = new THREE.Vector3(), turn = bend ? w / bend / 2 : 0;
    const corner = (i, j) => {
      const u = i / n, a = (2 * u - 1) * turn;
      p.set(x + (bend ? bend * Math.sin(a) : (u - .5) * w), y + (j - .5) * h, z + (bend ? bend * (Math.cos(a) - 1) : 0)).applyMatrix4(frame);
      this.at.push(p.x, p.y, p.z);
      this.uv.push(s.u + s.w * u, s.v + s.h * j);
      p.set(Math.sin(a), 0, Math.cos(a)).transformDirection(frame);
      this.normal.push(p.x, p.y, p.z);
    };
    for (let i = 0; i < n; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) corner(i + a, b);
    return [from, this.at.length / 3];
  }
  finish() {
    const g = new THREE.BufferGeometry();
    for (const [name, list, n] of [['position', this.at, 3], ['normal', this.normal, 3], ['uv', this.uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    this.at = this.normal = this.uv = null;
    const mesh = new THREE.Mesh(g, this.standing);
    mesh.name = 'shop · print';
    mesh.receiveShadow = true;
    return mesh;
  }

  /** One thing by itself, to be held: its foot at the origin, its face towards +z. */
  piece(q, pale) {
    const tint = (g, c) => {
      const s = this.colour(c), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, s.u + s.w / 2, s.v + s.h / 2);
      return g.index ? g.toNonIndexed() : g;
    };
    if (q.shape === 'fruit') return mergeGeometries([[0, 0, 0], [.07, 0, .02], [.03, 0, -.065], [.035, .06, 0]].map(([x, y, z], i) => tint(new THREE.SphereGeometry(.5, 12, 8).scale(q.w, q.h, q.d).translate(x - .03, y + q.h / 2, z), i % 2 ? new THREE.Color(q.color).multiplyScalar(.85).getHex() : q.color)));
    if (q.shape === 'loaf') return loaf(q, tint);
    const face = this.face(q, pale), body = pale ? 0xf3e8cc : q.color, round = q.shape !== 'pack', r = q.w / 2, tall = q.shape === 'bottle' ? q.h * .74 : q.h;
    const parts = [tint((round ? new THREE.CylinderGeometry(r, r, tall, 16) : new THREE.BoxGeometry(q.w, tall, q.d)).translate(0, tall / 2, 0), body)];
    if (q.shape === 'bottle') parts.push(tint(new THREE.CylinderGeometry(r * .36, r * .96, q.h * .16, 16).translate(0, q.h * .82, 0), body), tint(new THREE.CylinderGeometry(r * .4, r * .4, q.h * .1, 12).translate(0, q.h * .95, 0), 0xefeaea));
    if (q.shape === 'jar' || q.shape === 'can') parts.push(tint(new THREE.CylinderGeometry(r * 1.02, r * 1.02, q.h * .12, 16).translate(0, q.h * .95, 0), 0xb9bcbc));
    const front = round ? new THREE.CylinderGeometry(r + .002, r + .002, tall * .8, 10, 1, true, -1.25, 2.5).translate(0, tall * .48, 0) : new THREE.PlaneGeometry(q.w * .98, tall * .98).translate(0, tall / 2, q.d / 2 + .002);
    const uv = front.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, face.u + face.w * uv.getX(i), face.v + face.h * uv.getY(i));
    return mergeGeometries([...parts, front.toNonIndexed()]);
  }
  dispose() {
    this.map.dispose();
    this.carried.dispose();
    this.standing.dispose();
  }
}

/** Standing on one end, as in the baker's basket. */
function loaf(q, tint) {
  const g = new THREE.CapsuleGeometry(q.w / 2, q.h - q.w, 2, 8).scale(1, 1, q.d / q.w).translate(0, q.h / 2, 0), cuts = [];
  for (let i = 0; i < 4; i++) cuts.push(tint(new THREE.BoxGeometry(q.w * .62, .012, .006).rotateZ(.6).translate(0, q.h * (.24 + i * .17), q.d / 2 - .002), 0xf0d29a));
  return mergeGeometries([tint(g, q.color), ...cuts]);
}
