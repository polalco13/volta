// The outside: a light rendered ground floor with shutters, and above it a glass wall two storeys high that glows with the music after dark. The other sides are plain walls round the ring of the land register.
import * as T from 'three';
import { aloof } from '../land.js';
import { Kit, dispose } from '../poblenou/kit.js';
import { slab } from '../poblenou/architecture.js';
import { BARRIERS, NAME, wall } from './site.js';

const L = wall.length, BASE = 4.66, TOP = 11.66, render = 0xd6d1c6, dark = 0x17191d, steel = 0x9fa3a5, white = 0xe9e7e0;

/** A picture painted once: draw(g, w, h). */
export function painted(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function plane(root, map, x, y, z, w, h, o = {}) {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), aloof(new T.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, roughness: .5, ...o })));
  m.position.set(x, y, z); root.add(m); return m;
}
/** Behind the panes: blinds, lamps and walls, each pane a little different. */
const panes = (g, w, h) => {
  g.fillStyle = '#4a2a78'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 24; i++) for (let j = 0; j < 4; j++) {
    const u = Math.abs(Math.sin(i * 12.9 + j * 78.2) * 43758.5) % 1, x = i * w / 24, y = j * h / 4, s = g.createLinearGradient(0, y, 0, y + h / 4), hue = 262 + u * 46;
    s.addColorStop(0, `hsl(${hue} 62% ${18 + u * 20}%)`); s.addColorStop(1, `hsl(${hue + 14} 70% ${30 + u * 26}%)`); g.fillStyle = s; g.fillRect(x, y, w / 24, h / 4);
  }
};
/** A roller shutter somebody has painted, each of them otherwise. */
const shutter = n => (g, w, h) => {
  g.fillStyle = '#6c7174'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = y % 16 ? '#5b6063' : '#7b8083'; g.fillRect(0, y, w, 3); }
  const at = q => { const u = Math.sin(n * 37.7 + q * 91.3) * 9999; return 28 + (u - Math.floor(u)) * 200; }; g.lineCap = 'round';
  for (let i = 0; i < 5; i++) { g.strokeStyle = ['#d8487f', '#3c7fc0', '#e0a935', '#e9e6df', '#2c9a78'][(i + n) % 5]; g.lineWidth = 6 + at(i) / 14; g.beginPath(); g.moveTo(at(i + 9), at(i + 17)); g.bezierCurveTo(at(i + 23), at(i + 31), at(i + 47), at(i + 59), at(i + 61), at(i + 73)); g.stroke(); }
};
const letters = (text, font, ink) => (g, w, h) => { g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font; g.fillText(text, w / 2, h * .54, w * .97); };

/** ring: the outline in the frame of the street wall. y: true height of the pavement. */
export function house(ring, y) {
  const k = new Kit(), g = k.root, glow = [];
  g.name = NAME; g.position.set(wall.x, y, wall.z); g.rotation.y = -wall.yaw;
  // the other walls and the roof
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length], w = Math.hypot(bx - ax, bz - az); if (Math.max(Math.abs(az), Math.abs(bz)) < .4) return;
    k.box((ax + bx) / 2, 5.8, (az + bz) / 2, w + .1, 11.8, .2, 0xc3bdb0, 'box', Math.atan2(bz - az, bx - ax));
  });
  slab(k, ring, 11.3, 0x8d8780);
  for (const [x, z, w, h, d] of [[-7, -5, 2.6, 1.5, 1.6], [-3, -5.4, 1.5, 1.2, 1.5], [6.5, -7, 3.4, 1.7, 2], [2, -9, 1, 2.1, 1]]) { k.box(x, 11.3 + h / 2, z, w, h, d, 0xb4b5b2); k.box(x, 11.32 + h, z, w * .7, .08, d * .7, 0x4a4d50); }
  // ground floor
  const doors = [[0, 3.6], [-.33 * L, 2.3], [.33 * L, 2.3]];
  k.box(0, BASE / 2, 0, L, BASE, .3, render); k.box(0, .35, .17, L, .7, .06, 0x8b867d);
  for (const [x, w] of doors) {
    k.box(x, 1.42, .16, w, 2.84, .05, 0x07070a); k.box(x, 2.9, .2, w + .3, .14, .16, dark); for (const q of [-1, 1]) k.box(x + q * (w / 2 + .07), 1.45, .2, .14, 2.9, .16, dark);
    for (const q of [-1, 1]) { k.box(x + q * w / 4, 1.4, .2, w / 2 - .05, 2.7, .05, x ? 0x2a2d33 : 0x35191f); k.box(x + q * .12, 1.25, .26, .04, .7, .05, steel, 'drum'); }
  }
  for (const [i, u] of [-.45, -.17, .17, .45].entries()) plane(g, painted(256, 256, shutter(i)), u * L * .965, 1.6, .17, 2.7, 3.1, { emissive: 0 });
  for (const x of [-.25 * L, .25 * L]) { k.box(x, 2.9, .18, 1.5, 1.2, .05, 0x20262b); for (const q of [-.5, 0, .5]) k.box(x + q, 2.9, .22, .03, 1.2, .04, steel); }
  // glow: what shines, by day, at night, and how much of it goes with the beat. First the light box over the door
  k.box(0, 3.62, .42, 6.4, 1.05, .56, dark); glow.push([plane(g, painted(1024, 156, (q, w, h) => { q.fillStyle = '#fff4dd'; q.fillRect(0, 0, w, h); q.fillStyle = '#1c1a20'; q.font = '800 66px Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('AVUI  ·  HOUSE  ·  FINS TARD', w / 2, h * .54, w * .94); }), 0, 3.62, .71, 6.2, .92), .08, .5, 0]);
  k.box(0, BASE + .02, .16, L + .1, .2, .5, white);
  // the glass wall
  glow.push([plane(g, painted(768, 192, panes), 0, (BASE + TOP) / 2 + .05, .16, L - .1, TOP - BASE - .1, { color: 0x55607a, roughness: .12, metalness: .35 }), 0, .4, .2]);
  for (let i = 0; i <= 24; i++) k.box(-L / 2 + i * L / 24, (BASE + TOP) / 2, .2, i % 4 ? .045 : .09, TOP - BASE, .1, white);
  for (const h of [1.75, 3.5, 5.25]) k.box(0, BASE + h, .2, L, h === 3.5 ? .16 : .06, .1, white);
  k.box(0, TOP + .17, .05, L + .16, .5, .62, white);
  // the letters stand off the glass, with their own shade behind them
  const text = NAME.toUpperCase(), font = '900 176px "Arial Black", Arial, sans-serif', put = (ink, x, h, z, o) => plane(g, painted(2048, 224, letters(text, font, ink)), x, h, z, 21.6, 2.36, { alphaTest: .4, ...o });
  put('#1b1626', .07, 8.2, .3, { emissive: 0 }); glow.push([put('#ffffff', 0, 8.26, .44, { color: 0xf2f2f0 }), .02, .95, .15]);
  for (let x = -L / 2 + 1.2; x < L / 2; x += 2.4) k.box(x, BASE + .16, .42, .24, .1, .1, 0x7a5cff, 'light');
  // on the pavement: the mat and the barriers
  k.box(0, .012, 1.15, 3.2, .02, 1.7, 0x3a1218);
  for (const x of BARRIERS.x) { for (const h of [.16, 1.02]) k.box(x, h, BARRIERS.z, BARRIERS.w, .04, .04, steel); for (let i = 0; i <= 10; i++) k.box(x - BARRIERS.w / 2 + i * BARRIERS.w / 10, .58, BARRIERS.z, .02, .86, .02, steel); for (const q of [-.9, .9]) k.box(x + q, .03, BARRIERS.z, .05, .05, .6, steel); }
  k.finish(); g.updateMatrixWorld(true);
  return {
    root: g,
    /** night 0..1; pulse 0..1: how near the last beat is. Pale by day, breathing with the music after dark. */
    glow(night, pulse) { for (const [m, day, at, beat] of glow) m.material.emissiveIntensity = day + (at - day) * night * (1 - beat + beat * pulse); },
    dispose() { dispose(g); },
  };
}
