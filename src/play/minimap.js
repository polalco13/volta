// The small map at the bottom left: a card lying on a table, turned with the rider. The city is copied to a sheet a few times a second; 30 times a second the sheet is turned, tilted and drawn into the card, strip by strip, with the signs upright on it. One small canvas in the page: a large sheet tilted by the browser itself cost 10 frames a second.
import { rimOf } from './blips.js';
import { SANS } from '../type.js';
import { at } from './ways.js';
const W = 250, H = 164, TILT = .62, EYE = 420, R = 330, FOOT = H * .72, FW = 330, FH = 250, FV = 190; // CSS pixels: the card, its tilt (radians), the distance of the eye, half the turning sheet, where the rider stands; the turned but not yet tilted part of it: width, height, rows ahead of the rider
const MARGIN = 64;
const FIXED_PLACES = new Set(['bus', 'metro', 'fgc', 'dock', 'share', 'company', 'house', 'sight']);
/** Where a logo may move to, in its own widths, when its place is taken: the nearest first. */
const ROUND = [[0, 0], [1, 0], [-1, 0], [0, -1], [1, -1], [-1, -1], [2, 0], [-2, 0], [2, -1], [-2, -1], [0, -2], [1, -2], [-1, -2]];

export function riderDot(g, x, y, d, alpha) {
  g.save(); g.setTransform(d, 0, 0, d, x, y); g.globalAlpha = alpha;
  g.fillStyle = '#007b75'; g.strokeStyle = '#fff'; g.lineWidth = 1.5;
  g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
}

export class MiniMap {
  #nearby;
  constructor(gps) {
    this.gps = gps; const e = this.el = document.createElement('button'); e.className = 'gps-mini'; e.title = 'City map (M)'; e.setAttribute('aria-label', 'Open the city map'); e.innerHTML = '<canvas class="gps-signs"></canvas>';
    this.sheet = document.createElement('canvas'); this.flat = document.createElement('canvas'); this.f = this.flat.getContext('2d', { alpha: false }); this.wait = 0; this.odd = false; this.signs = e.lastChild; this.g = this.sheet.getContext('2d', { alpha: false }); this.s = this.signs.getContext('2d'); this.k = 1; this.turn = 0; this.at = null; this.names = []; this.text = new Map(); this.t = 0; this.age = 9; this.asked = 0; this.fit();
  }
  /** As sharp as the screen, whichever one the window is on; the game asks before each update, the film keeps a density of its own. */
  fit() {
    const d = Math.min(this.gps.tiles.fit(), 3); if (d === this.d) return;
    this.d = d; for (const [c, w, h] of [[this.sheet, R * 2, R * 2], [this.flat, FW, FH], [this.signs, W, H]]) { c.width = Math.round(w * d); c.height = Math.round(h * d); } this.text.clear(); this.at = null;
  }
  /** World place to card: turned with the rider, then tilted away from the eye as the browser does it. Gives x, y from the rider's spot, and how large things are there. */
  place(x, z) { const p = this.p, dx = (x - p.x) * this.k, dz = (z - p.z) * this.k, u = dx * this.c + dz * this.n, v = -dx * this.n + dz * this.c, w = EYE / (EYE - v * this.st); return [u * w, v * this.ct * w, w]; }
  /** The part of the sheet that can be seen, turned to the rider; then row by row onto the card: what lies ahead is farther away and drawn smaller. */
  tilt(g, yaw, p) {
    const d = this.d, f = this.f, B = this.at, s = this.k / B.k, a = -yaw, c = Math.cos(a) * s, n = Math.sin(a) * s, mx = (B.x - p.x) * this.k * d, mz = (B.z - p.z) * this.k * d, q = R * d, ca = Math.cos(a), sa = Math.sin(a), x = FW / 2 * d + mx * ca - mz * sa, y = FV * d + mx * sa + mz * ca;
    f.setTransform(c, n, -n, c, x, y); f.drawImage(this.sheet, -q, -q); g.setTransform(1, 0, 0, 1, 0, 0); const row = v => v * EYE / (this.ct * EYE + v * this.st), step = 2;
    for (let t = 0; t < H; t += step) { const v0 = row(t - FOOT), v1 = row(Math.min(H, t + step) - FOOT), w = EYE / (EYE - (v0 + v1) / 2 * this.st), u = W / w; g.drawImage(this.flat, (FW - u) / 2 * d, (FV + v0) * d, u * d, (v1 - v0) * d, 0, t * d, W * d, step * d + .5); }
  }
  #candidates(p) {
    const { all, version } = this.gps.blips;
    if (!version) return all.values();
    const radius = R / this.k, near = this.#nearby;
    if (near && near.all === all && near.version === version && Math.hypot(p.x - near.x, p.z - near.z) + Math.abs(radius - near.radius) < MARGIN) return near.list;
    const list = [];
    for (const b of all.values()) {
      if (b.live || b.edge || !FIXED_PLACES.has(b.kind) || Math.hypot(b.x - p.x, b.z - p.z) <= radius + MARGIN) list.push(b);
    }
    this.#nearby = { all, version, x: p.x, z: p.z, radius, list };
    return list;
  }
  update(dt, p, yaw, speed, foot) {
    this.wait += dt; this.odd = !this.odd; if (this.odd && dt < .03 && this.at) return; dt = this.wait; this.wait = 0;
    const G = this.gps, T = G.tiles, d = this.d, night = G.night; this.t += dt; this.age += dt; this.p = p; const room = G.inside?.on ? G.inside.plan2d : G.norrsken?.on ? G.norrsken.plan2d : G.metro?.plan2d; /* under a roof its plan takes the place of the streets */ if (this.room !== room) { this.room = room; this.names = room?.names || []; this.age = 9; this.at = null; this.k = room ? room.zoom ?? 2.3 : 1.5; } const want = room ? room.zoom ?? 2.3 : foot ? 1.5 : Math.max(.5, 1.2 - Math.abs(speed) * .055); this.k += (want - this.k) * Math.min(1, dt * .9); this.c = Math.cos(yaw); this.n = Math.sin(yaw); this.st = Math.sin(TILT); this.ct = Math.cos(TILT);
    // the sheet
    const A = this.at, off = A ? Math.hypot(p.x - A.x, p.z - A.z) * this.k : 1e9, zoom = A ? this.k / A.k : 1; if (this.age > .24 && (off > 24 || zoom > 1.06 || zoom < .94 || night !== A?.night || A?.way !== G.way || A?.version !== T.version || G.way && this.age > 1) || off > 90) { this.copy(p, night); this.age = 0; }
    // the signs
    const g = this.s, X = W / 2 * d, Y = FOOT * d; g.setTransform(1, 0, 0, 1, 0, 0); this.tilt(g, yaw, p); this.write(g, X, Y, night);
    const L = []; if (!room) for (const b of this.#candidates(p)) { if (!G.shown(b)) continue; const q = G.blips.at(b); if (!q) continue; if (!b.edge && Math.hypot(q.x - p.x, q.z - p.z) * this.k > R) continue; L.push(b); } L.sort((a, b) => G.top(a) - G.top(b)); const r = Math.round(9.5 * d);
    const firms = [], logo = Math.round(13 * d); // companies carry their logo, larger than other signs; those at one address stand side by side
    for (const b of L) { let [x, y, w] = this.place(b.x, b.z); const behind = !(w > 0) || w > 3; if (behind) { const l = Math.hypot(b.x - p.x, b.z - p.z) || 1, a = b.x - p.x, c = b.z - p.z; x = (a * this.c + c * this.n) / l * 999; y = (-a * this.n + c * this.c) / l * 999; } const cy = (H / 2 - FOOT), e = rimOf(x, y - cy, W / 2 - 14, H / 2 - 14); if (e && !b.edge) continue; const [sx, sy] = e ? [e[0], e[1] + cy] : [x, y]; if (b.mark && !e) { const up = Y + sy * d; G.blips.stand(g, b, X + sx * d, up, 34 * d * Math.max(.55, Math.min(1, up / (54 * d))), night); /* smaller near the far edge, so that no tower loses its top */ continue; } const firm = b.kind === 'company'; let px = X + sx * d, py = Y + sy * d; if (firm) { const free = (x, y) => x > logo && x < W * d - logo && y > logo && !firms.some(q => Math.hypot(q[0] - x, q[1] - y) < logo * 1.9), spot = ROUND.map(([i, j]) => [px + i * logo * 2, py + j * logo * 2]).find(q => free(...q)); if (spot) [px, py] = spot; firms.push([px, py]); } G.blips.draw(g, b, px, py, firm ? logo : r, { rim: !!e, turn: Math.atan2(sx, -(sy - cy)), night, t: this.t }); }
    if (!room) for (const q of [...G.riders || [], ...G.cars || []]) {
      const [x, y, w] = this.place(q.x, q.z);
      if (w > 0 && w < 3) riderDot(g, X + x * d, Y + y * d, d, q.alpha);
    }
    // the rider, and north on the rim
    g.setTransform(d, 0, 0, d, X, Y); g.fillStyle = G.foot ? '#1a6fd6' : '#c8102e'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 7); g.lineTo(0, 3.4); g.lineTo(-7, 7); g.closePath(); g.stroke(); g.fill();
    const e = rimOf(-this.n * 999, -this.c * 999, W / 2 - 11, H / 2 - 11); g.setTransform(d, 0, 0, d, X + e[0] * d, Y + (e[1] + H / 2 - FOOT) * d); g.fillStyle = '#14161acc'; g.beginPath(); g.arc(0, 0, 7.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `700 10px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', 0, .6);
  }
  copy(p, night) {
    const G = this.gps, g = this.g, d = this.d, k = this.k * d, c = R * d; g.setTransform(1, 0, 0, 1, 0, 0); (this.room || G.tiles).draw(g, p.x, p.z, k, c, c, c * 2, c * 2, night); this.at = { x: p.x, z: p.z, k: this.k, night, way: G.way, version: G.tiles.version };
    if (G.way && !this.room) { g.setTransform(k, 0, 0, k, c - p.x * k, c - p.z * k); road(g, G.way, G.done, 6.5 * d / k, G.color); }
    if (!this.room && performance.now() - this.asked > 1400) { this.asked = performance.now(); const r = 210 / this.k; G.tiles.ask('names', { box: [p.x - r, p.z - r, p.x + r, p.z + r], k, most: 7, big: 5 }).then(L => { if (!this.room) this.names = L; }); }
  }
  /** Names lie on the streets, but always the right way up. */
  write(g, X, Y, night) {
    const d = this.d; for (const n of this.names) { const [x, y, w] = this.place(n.x, n.z); if (!(w > 0) || w > 2 || Math.abs(x) > W / 2 - 18 || y < 14 - FOOT || y > H - FOOT - 12 || Math.hypot(x, y) < 20) continue; const c = Math.cos(n.turn), s = Math.sin(n.turn), [x2, y2] = this.place(n.x + c * 8, n.z + s * 8); let a = Math.atan2(y2 - y, x2 - x); if (a > Math.PI / 2) a -= Math.PI; else if (a < -Math.PI / 2) a += Math.PI; const q = this.word(n.text, night, d); g.setTransform(1, 0, 0, 1, X + x * d, Y + y * d); g.rotate(a); g.drawImage(q, -q.width / 2, -q.height / 2); } g.setTransform(1, 0, 0, 1, 0, 0);
  }
  word(t, night, d) { const k = t + (night ? 1 : 0); let c = this.text.get(k); if (c) return c; if (this.text.size > 80) this.text.clear(); c = new OffscreenCanvas(8, 8); let g = c.getContext('2d'); const f = `600 ${9.5 * d}px ${SANS}`; g.font = f; c.width = Math.ceil(g.measureText(t).width + 8 * d); c.height = 16 * d; g = c.getContext('2d'); g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = night ? '#141b28' : '#fffdf6'; g.lineWidth = 3 * d; g.strokeText(t, c.width / 2, c.height / 2); g.fillStyle = night ? '#d5deee' : '#3d3a33'; g.fillText(t, c.width / 2, c.height / 2); this.text.set(k, c); return c; }
}

/** The way as a line in metres; what is done is left out. */
export function road(g, way, done, wide, color) {
  const P = way.pts, n = P.length / 4, o = at(way, done); g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(o.x, o.z); for (let i = o.i + 1; i < n; i++) g.lineTo(P[i * 4], P[i * 4 + 1]); g.strokeStyle = '#ffffff'; g.lineWidth = wide * 1.5; g.stroke(); g.strokeStyle = color; g.lineWidth = wide; g.stroke();
}
