// The tall black post at the end of a Bicing station: a small screen, how it works, and a map of the quarter on the back.
// Front (-z): screen, card reader, how it works. Back (+z): the map, drawn from the plan of the Eixample itself, 113.3 m blocks and 20 m streets.
import { BCN, HIRE } from '../city.js';
export const meta = {
  id: 'bicing_totem', name: 'Bicing station post',
  about: 'Bicing opened in March 2007. Its map shows Cerdà\'s grid of 1859: square blocks of 113 metres with their corners cut off.',
  kind: 'street',
};
const RED = HIRE, BLK = 0x121315, W = .46, D = .15, H = 2.32;
const SHEET = [1024, 2048], R = { map: [0, 0, 512, 1240], front: [512, 0, 512, 700], screen: [512, 700, 512, 400], steps: [512, 1100, 512, 560], side: [0, 1240, 160, 700], reader: [180, 1260, 300, 300] };
const PAPER = '#efece4', INK = '#17181a', RD = BCN ? '#c8140c' : '#35595f';

function art(k) {
  return c => {
    const F = k.FONT, T = (t, x, y, s, col = PAPER, w = 700, al = 'left', max) => { c.font = `${w} ${s}px ${F}`; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'alphabetic'; c.fillText(t, x, y, max); }, at = (r, f) => { const [x, y, w, h] = R[r]; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); f(w, h); c.restore(); }, disc = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }, pill = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    const bike = (x, y, s, col) => { c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.lineWidth = .07; for (const q of [-.5, .5]) { c.beginPath(); c.arc(q, 0, .28, 0, 7); c.stroke(); } c.lineWidth = .1; c.beginPath(); c.moveTo(.33, -.44); c.quadraticCurveTo(.18, .05, -.08, .05); c.lineTo(-.5, 0); c.stroke(); c.lineWidth = .06; c.beginPath(); c.moveTo(-.08, .05); c.lineTo(-.24, -.46); c.moveTo(-.36, -.48); c.lineTo(-.13, -.48); c.moveTo(.5, 0); c.lineTo(.31, -.6); c.lineTo(.2, -.64); c.moveTo(.42, -.32); c.lineTo(.66, -.32); c.lineTo(.7, -.54); c.stroke(); c.restore(); };
    /** Blocks with cut corners on the turned grid: u towards Besòs (north-east), v towards the sea (south-east). North is up. */
    const plan = (x0, y0, w, h, s, night) => {
      const P = 133.3, B = 113.3 / 2, q = 14.1, a = Math.SQRT1_2, X = (u, v) => x0 + w / 2 + (u * a + v * a) * s, Y = (u, v) => y0 + h / 2 + (-u * a + v * a) * s; c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.fillStyle = night ? '#23272b' : '#ffffff'; c.fillRect(x0, y0, w, h);
      const n = Math.ceil(Math.hypot(w, h) / s / P / 2) + 1, line = (pts, col, wd) => { c.strokeStyle = col; c.lineWidth = wd * s; c.beginPath(); pts.forEach(([u, v]) => c.lineTo(X(u, v), Y(u, v))); c.stroke(); };
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const u = i * P + P / 2, v = j * P + P / 2, L = [[-B + q, -B], [B - q, -B], [B, -B + q], [B, B - q], [B - q, B], [-B + q, B], [-B, B - q], [-B, -B + q]], park = (i === 2 && j === -2) || (i === -3 && j === 3); c.fillStyle = park ? (night ? '#31513a' : '#b7d2a1') : night ? '#3a4046' : ['#e4dfd2', '#e9e4d8', '#dfdacd'][(i * 7 + j * 3 + 90) % 3]; c.beginPath(); L.forEach(([p, r]) => c.lineTo(X(u + p, v + r), Y(u + p, v + r))); c.closePath(); c.fill(); if (!park) { c.fillStyle = night ? '#2b3035' : '#f5f2ea'; c.beginPath(); for (const [p, r] of [[-30, -30], [30, -30], [30, 30], [-30, 30]]) c.lineTo(X(u + p, v + r), Y(u + p, v + r)); c.closePath(); c.fill(); } }
      const far = n * P; line([[-far, 2 * P], [far, 2 * P]], night ? '#7d6a35' : '#f4d27a', 30); line([[-far, -2.6 * P], [far, -1.1 * P]], night ? '#7d6a35' : '#f4d27a', 34); line([[-2 * P, -far], [-2 * P, far]], night ? '#7d6a35' : '#f4d27a', 40); // Gran Via, Diagonal, a passeig
      line([[-far, 0], [far, 0]], night ? '#8d2a22' : '#d8463a', 6); line([[P, -far], [P, far]], night ? '#8d2a22' : '#d8463a', 6); // bicycle lanes
      c.restore(); return [X, Y, P];
    };
    c.clearRect(0, 0, ...SHEET);
    if (!BCN) at('map', (w, h) => { c.fillStyle = PAPER; c.fillRect(0, 0, w, h); c.fillStyle = RD; c.fillRect(0, 0, w, 120); T('Bicicletes', 28, 78, 48); bike(w / 2, 520, 270, RD); T('Agafa-la aquí,', w / 2, 800, 50, INK, 700, 'center'); T('torna-la a qualsevol estació.', w / 2, 852, 32, INK, 600, 'center', w - 40); T('Circula per la calçada o pel carril.', 28, 1084, 25, INK, 700, 'left', w - 56); T('Les voreres són per als vianants.', 28, 1120, 25, INK, 700, 'left', w - 56); }); // no plan of the Eixample in another town
    else at('map', (w, h) => {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h); c.fillStyle = RD; c.fillRect(0, 0, w, 120); T('Estacions a prop', 28, 76, 42); bike(450, 84, 50, PAPER);
      const [X, Y, P] = plan(16, 136, w - 32, 760, .62); for (const [i, j, n] of [[2, 1, 96], [-1, 2, 61], [3, -2, 220], [-3, -1, 74], [1, -4, 318], [-2, 4, 53], [4, 3, 402], [-4, 2, 12], [0, 3, 88]]) { const u = i * P + 9, v = j * P + 24, x = X(u, v), y = Y(u, v); disc(x, y, 14, PAPER); disc(x, y, 11.5, RD); T(n, x + 17, y + 6, 17, INK, 700); }
      { const x = X(0, 0), y = Y(0, 0); disc(x, y, 30, PAPER); disc(x, y, 26, INK); bike(x, y + 6, 27, PAPER); pill(x - 58, y - 72, 116, 32, 8, INK); T('Sou aquí', x, y - 49, 23, PAPER, 700, 'center'); c.strokeStyle = 'rgba(20,20,22,.35)'; c.setLineDash([7, 7]); c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 300 * .62, 0, 7); c.stroke(); c.setLineDash([]); T('5 min a peu', x, y + 300 * .62 - 9, 18, INK, 600, 'center'); }
      disc(456, 186, 25, PAPER); c.fillStyle = INK; c.beginPath(); c.moveTo(456, 164); c.lineTo(467, 196); c.lineTo(456, 189); c.lineTo(445, 196); c.fill(); T('N', 456, 226, 18, INK, 700, 'center');
      c.fillStyle = INK; c.fillRect(28, 925, 200 * .62, 5); T('200 m', 28, 952, 20, INK, 600); c.fillStyle = '#d8463a'; c.fillRect(250, 924, 50, 6); T('carril bici', 312, 934, 20, INK, 600);
      disc(40, 1000, 11.5, RD); T('Estació', 64, 1008, 24, INK, 600); pill(250, 986, 40, 27, 4, '#b7d2a1'); T('Jardí', 304, 1008, 24, INK, 600); T('Circula per la calçada o pel carril.', 28, 1084, 25, INK, 700, 'left', w - 56); T('Les voreres són per als vianants.', 28, 1120, 25, INK, 700, 'left', w - 56); c.fillStyle = RD; c.fillRect(0, h - 70, w, 70); T('010  Informació', 28, h - 24, 32);
    });
    at('front', w => { T('Estació', 36, 150, 116, PAPER, 700, 'left', w - 72); T('de bicicletes', 38, 226, 62, '#c9c6bd', 600, 'left', w - 72); c.fillStyle = RD; c.fillRect(36, 284, w - 72, 10); bike(256, 575, 215, PAPER); });
    at('screen', (w, h) => { if (BCN) plan(0, 74, w, h - 74, .42, true); else { c.fillStyle = '#23272b'; c.fillRect(0, 74, w, h - 74); } c.fillStyle = '#0e1012'; c.fillRect(0, 0, w, 74); T('Bon dia!', 22, 50, 38); T('18°', w - 22, 50, 34, '#c9c6bd', 600, 'right'); disc(w / 2, 226, 28, PAPER); disc(w / 2, 226, 24, RD); bike(w / 2, 232, 25, PAPER); pill(18, 300, 232, 82, 12, '#1f7f41'); T('14', 36, 360, 56); T('bicicletes', 108, 353, 27); pill(262, 300, 232, 82, 12, '#2f4a78'); T('9', 280, 360, 56); T('llocs lliures', 322, 353, 27); });
    at('steps', w => { T('Com funciona', 36, 60, 46); [['Acosta la targeta', 'o el mòbil a l’ancoratge'], ['Espera la llum verda', 'i estira la bicicleta'], ['Per tornar-la, encaixa-la', 'i comprova la llum verda']].forEach(([a, b], i) => { const y = 142 + i * 142; disc(72, y, 38, RD); T(i + 1, 72, y + 18, 50, PAPER, 700, 'center'); T(a, 130, y - 4, 33, PAPER, 700, 'left', w - 150); T(b, 130, y + 34, 29, '#c9c6bd', 500, 'left', w - 150); }); });
    at('side', (w, h) => { c.save(); c.translate(w / 2, h); c.rotate(-Math.PI / 2); T('BICICLETES', 24, 24, 70); c.restore(); });
    at('reader', (w, h) => { c.strokeStyle = PAPER; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.roundRect(30, 40, w - 60, 150, 70); c.stroke(); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(80, 115, 34 + i * 28, -.7, .7); c.stroke(); } T('Targeta aquí', w / 2, h - 44, 40, PAPER, 700, 'center'); });
  };
}

export function build(k, detail) {
  const { box, cyl, put, plate, card, merge, shade } = k, far = detail > 0, PI = Math.PI, paint = [], matte = [], metal = [], glow = [], glass = [], L = [];
  const outline = (w, d, r, n) => { const p = []; for (const [sx, sy, a0] of [[1, -1, -PI / 2], [1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI]]) for (let i = 0; i <= n; i++) { const a = a0 + i / n * PI / 2; p.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (d / 2 - r) + Math.sin(a) * r]); } return p; };
  const shell = (w, d, r, y0, y1, hex, b = 0) => put(plate(outline(w, d, r, far ? 1 : 5), y1 - y0, hex, [], far ? 0 : b), { at: [0, (y0 + y1) / 2, 0], rot: [-PI / 2, 0, 0] });
  paint.push(shade(shell(W, D, .035, .10, H - .055, BLK), (x, y, z, c) => c.multiplyScalar(.75 + .25 * Math.min(1, y / .5))), shell(W + .012, D + .012, .04, H - .05, H, RED, .008)); matte.push(shell(W - .02, D - .02, .03, H - .056, H - .049, 0x050506), shell(W + .02, D + .02, .04, .012, .10, 0x1c1e20, .006)); metal.push(shell(W + .16, D + .16, .04, 0, .014, 0x85888a, .004));
  const f = D / 2, front = g => put(g, { rot: [0, PI, 0] }); // built facing +z, then turned to -z
  const uv = (g, [a, b, w, h]) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (a + u.getX(i) * w) / SHEET[0], 1 - (b + (1 - u.getY(i)) * h) / SHEET[1]); return g; }, print = (r, w, x, y, z) => uv(card(w, w * R[r][3] / R[r][2], x, y, z), R[r]);
  // back: the map behind glass in a thin steel frame
  { const w = .40, h = w * R.map[3] / R.map[2], y = 1.60 - .02, z = f; if (!far) metal.push(put(plate(outline(w + .02, h + .02, .008, 2), .008, 0x9a9da0, [outline(w - .002, h - .002, .003, 1)], .002), { at: [0, y - .02, z + .003] })); L.push(print('map', w, 0, y - .02, z + (far ? .006 : .002))); }
  // front: number and name, screen under a hood, reader, the three steps
  L.push(...front([print('front', .38, 0, 1.955, f + .0015), print('steps', .38, 0, .72, f + .0015)])); if (!far) L.push(...front([print('reader', .10, .115, 1.115, f + .0125)]), ...[-1, 1].map(s => put(print('side', .10, 0, 0, 0), { at: [s * (W / 2 + .0012), 1.75, 0], rot: [0, s * PI / 2, 0] })));
  const scr = front(card(.34, .34 * R.screen[3] / R.screen[2], 0, 1.40, f + (far ? .004 : .006)));
  if (!far) {
    matte.push(front(put(plate(outline(.39, .315, .012, 3), .016, 0x0b0c0d, [outline(.338, .263, .004, 1)], .003), { at: [0, 1.40, f + .006] })), front(put(k.rbox(.39, .012, .05, .004, 0x0b0c0d), { at: [0, 1.566, f + .022], rot: [.18, 0, 0] })));
    matte.push(front(put(k.rbox(.13, .14, .014, .006, 0x1d2023), { at: [.115, 1.115, f + .005] }))); glow.push(front(box(.05, .005, .003, 0x35d060, .115, 1.176, f + .012)));
    for (let i = 0; i < 12; i++) metal.push(front(box(.024, .020, .006, 0xa2a6a9, -.145 + (i % 3) * .032, 1.158 - Math.floor(i / 3) * .028, f + .003))); matte.push(front(box(.11, .125, .003, 0x1d2023, -.113, 1.116, f + .001)));
    for (const [x, y] of [[-.195, .27], [.195, .27], [-.195, 2.2], [.195, 2.2]]) metal.push(front(cyl(.007, .007, .004, 0x5d6164, 6, x, y, f + .001, PI / 2)), cyl(.007, .007, .004, 0x5d6164, 6, x, y, f + .001, PI / 2)); for (const s of [-1, 1]) for (const e of [-1, 1]) metal.push(cyl(.011, .013, .010, 0x5d6164, 6, s * .275, .018, e * .12));
    paint.push(put(box(W - .06, .004, .002, 0x1f2124, 0, .245, f + .001)), front(box(W - .06, .004, .002, 0x1f2124, 0, .40, f + .001))); // door seams
  }
  for (const e of [-1, 1]) glow.push(box(W - .06, .008, .004, 0xffe9d0, 0, H - .062, e * (f + .001))); // a line of light under the red cap
  const draw = art(k); return { parts: { paint, matte, metal, glow }, extra: [k.decal(merge(L), ...SHEET, draw, { key: 'bicing-totem', clear: 1, rough: .16, glow: .4, shiny: true }), k.decal(scr, R.screen[2], R.screen[3], c => { c.translate(-R.screen[0], -R.screen[1]); draw(c); }, { key: 'bicing-totem-screen', rough: .1, glow: .95 })] };
}
