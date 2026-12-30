// What stands on the shelves, and everything printed in the shop on one sheet of 1024 by 1280 dots. The brands are invented.
import * as T from 'three';
import { aloof } from '../land.js';

const TALL = 1280, OAK = 0xb58150, CREAM = 0xfff9ec, GREEN = 0x00594a;
const BRANDS = [
  ['SOLAIA', 'SOLAR 50+', '#ef7029'], ['ONADA', 'AQUA', '#197ea3'], ['LUMINA', 'SÈRUM', '#b76a84'], ['VERN', 'BOTÀNICA', '#378979'], ['NÚVOL', 'BABY', '#61abc9'], ['VITAL', 'SPORT', '#3d5696'],
  ['ARREL', 'CAPIL·LAR', '#855860'], ['MIRALL', 'DENTAL', '#217276'], ['VITAL', 'PLUS', '#c57c37'], ['NIVAL', 'SENSITIVE', '#527497'], ['SÈPAL', 'NATURA', '#80a34e'], ['ONA', 'CARE', '#6063aa'],
];
const SHELVES = ['Dermocosmètica', 'Protecció solar', 'Cabell', 'Higiene bucal', 'Infantil', 'Nutrició', 'Cura corporal', 'Salut natural'];
const CAPS = [0xd37530, 0x218da3, 0xdc8796, 0x248277, 0x78b2c5, 0x3a4f9d, 0x9d4a3c, 0x208878, 0xc58244, 0x688db5, 0x639648, 0x6063aa];

/** The same shop every time: chance from a number. */
export function dice(seed) { let s = seed >>> 0; return () => { s = s + 0x6d2b79f5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function canvas(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; return map;
}

/** All labels, price rails and posters as one mesh with one picture. Places are in the frame of the kit, so a bay carries its labels along. */
export class Print {
  constructor(kit) {
    this.kit = kit; this.sheet = document.createElement('canvas'); this.sheet.width = 1024; this.sheet.height = TALL; this.c = this.sheet.getContext('2d');
    this.x = this.y = this.row = 0; this.pos = []; this.uv = []; this.normal = []; this.index = [];
  }
  /** Paints one piece of w by h dots and returns its place on the sheet. */
  draw(w, h, paint) {
    if (this.x + w > 1024) { this.x = 0; this.y += this.row + 2; this.row = 0; } if (this.y + h > TALL) throw new RangeError('the sheet of the pharmacy is full');
    const c = this.c, at = [this.x, this.y, w, h]; c.save(); c.translate(this.x, this.y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); paint(c, w, h); c.restore();
    this.x += w + 2; this.row = Math.max(this.row, h); return at;
  }
  label(text, back, ink, w, h) { return this.draw(w, h, c => { c.fillStyle = back; c.fillRect(0, 0, w, h); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `bold ${Math.round(h * .62)}px Arial`; c.fillText(text, w / 2, h * .53, w * .92); }); }
  /** One piece as a picture of w by h metres; it looks along +z, turned by yaw to the left. */
  put([a, b, p, q], x, y, z, w, h, yaw = 0) {
    const M = this.kit.frame, c = Math.cos(yaw), s = Math.sin(yaw), n = new T.Vector3(s, 0, c).transformDirection(M), i = this.pos.length / 3;
    for (const [u, v] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { const o = new T.Vector3(x + c * u * w, y + v * h, z - s * u * w).applyMatrix4(M); this.pos.push(o.x, o.y, o.z); this.normal.push(n.x, n.y, n.z); this.uv.push((a + .5 + (u + .5) * (p - 1)) / 1024, 1 - (b + .5 + (.5 - v) * (q - 1)) / TALL); }
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  finish() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.normal, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.index);
    const map = new T.CanvasTexture(this.sheet); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; const m = new T.Mesh(g, aloof(new T.MeshStandardMaterial({ map, roughness: .72 }))); m.name = 'Pharmacy · print'; m.receiveShadow = true; return m;
  }
}

/** The faces of the twelve brands, the names over the shelves and the price rails. */
export function printed(print) {
  const rnd = dice(1990);
  const packs = BRANDS.map(([name, kind, color], i) => print.draw(100, 148, (c, w, h) => {
    const full = i % 4 === 1, ink = full ? '#ffffff' : color; c.fillStyle = full ? color : '#f9f8f2'; c.fillRect(0, 0, w, h); c.fillStyle = ink; c.fillRect(0, 0, w, 8); c.fillRect(0, h - 11, w, 11);
    c.textAlign = 'center'; c.font = 'bold 21px Arial'; c.fillText(name, w / 2, 38, w - 8); c.beginPath(); c.arc(w / 2, 70, 21, 0, 7); c.fill(); c.font = 'bold 12px Arial'; c.fillText(kind, w / 2, 111, w - 10); c.fillRect(15, 118, w - 30, 2); c.fillRect(24, 123, w - 48, 2);
    c.fillStyle = full ? color : '#ffffff'; c.font = 'bold 19px Georgia'; c.fillText(i ? name[0] : '50+', w / 2, 77, 36);
  }));
  const names = SHELVES.map(t => print.label(t, '#075249', '#fcf8ee', 330, 54));
  const prices = Array.from({ length: 6 }, () => print.draw(948, 36, (c, w, h) => {
    c.fillStyle = '#d5cec2'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) { const x = 18 + 187 * i; c.fillStyle = rnd() < .13 ? '#fff09a' : '#ffffff'; c.fillRect(x, 1, 129, 34); c.fillStyle = '#162024'; c.font = 'bold 19px Arial'; c.fillText((3 + rnd() * 22).toFixed(2).replace('.', ',') + ' €', x + 53, 25, 72); for (let j = 0; j < 20; j++) c.fillRect(x + 6 + 2 * j, 10, rnd() * 2, 17); }
  }));
  return { packs, names, prices, rnd };
}

/** One run of shelves, len metres wide, whose front looks along +z at z = 0. kind: which goods; wall: high, with a back, drawers and a name above, or one side of an island. */
export function bay(k, print, art, len, kind, wall) {
  const deep = wall ? .5 : .38, r = art.rnd;
  if (wall) {
    k.box(0, 1.35, -.49, len, 2.65, .08, 0x9b9383); k.box(0, .24, -.25, len, .43, .5, OAK, 'wood');
    for (let j = -1; j < 2; j++) { const u = j * len / 3; k.box(u, .265, 0, len / 3 - .013, .35, .027, CREAM); k.box(u, .36, .025, .17, .016, .018, 0xcb9b5b, 'metal'); }
    for (const s of [-1, 1]) k.box(s * (len / 2 - .022), 1.46, -.245, .044, 2.45, .49, OAK, 'wood');
    k.box(0, 2.51, -.22, len, .275, .48, GREEN); print.put(art.names[kind], 0, 2.51, .024, 1.53, .25); k.box(0, 2.356, -.06, len - .08, .018, .047, 0xfff1d6, 'light');
  } else k.box(0, .68, -.38, len, 1.26, .04, 0xefe9db);
  const n = wall ? 16 : 21, pitch = (len - .12) / n;
  for (let j = 0; j < (wall ? 6 : 4); j++) {
    const y = wall ? .48 + j * .315 : .175 + j * .285;
    k.box(0, y, -deep / 2, len - .03, .036, deep, 0xccc6b9); print.put(art.prices[(j + kind) % 6], 0, y, .003, len - .06, .05); if (wall) k.box(0, y - .022, -.108, len - .095, .008, .02, 0xfff1d6, 'light');
    for (let i = 0; i < n; i++) {
      if (r() < .067) continue; // sold
      const g = Math.floor(i / 4), id = (kind * 2 + j + g) % 12, form = (kind + j + g) % 5, u = (i + .5 - n / 2) * pitch, y0 = y + .019, w = pitch * (.64 + .08 * (id % 3)), h = form === 4 ? .114 : .166 + .024 * (id % 4), v = -.095 - r() * .034, cap = CAPS[id], body = id % 4 === 1 ? cap : 0xe6e1d5;
      if (form === 0 || form === 3) { k.box(u, y0 + h / 2, v, w, h, .115, body); print.put(art.packs[id], u, y0 + h / 2, v + .0585, w * .985, h * .98); } // a carton
      else if (form === 2) { k.box(u, y0 + h * .56, v, w * .92, h * .88, w * .56, body, 'pad'); k.box(u, y0 + h * .07, v, w * .8, h * .14, w * .52, cap, 'drum'); print.put(art.packs[id], u, y0 + h * .56, v + w * .285, w * .72, h * .66); } // a tube on its cap
      else { const b = form === 4 ? w : w * .85, glass = id % 3 ? body : 0x9c5a27, f = form === 4 ? .98 : .56; k.box(u, y0 + h * .4, v, b, h * .8, b, glass, 'drum'); k.box(u, y0 + h * .9, v, b * f, h * .2, b * f, cap, 'drum'); print.put(art.packs[id], u, y0 + h * .4, v + b * .502, b * .6, h * .62); } // a bottle or a jar
      if (i % 4) k.box(u, y0 + h * .46, v - .143, w * .94, h * .92, .096, body); // the next one behind it
    }
  }
}
