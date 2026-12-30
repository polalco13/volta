import { studio } from './_rac1.js';

const angle = .321, width = 19.25, depth = 45.6, front = -depth / 2;
const outline = [[-11.35, -3.2], [-16.25, -18.8], [1.95, -24.7], [16.35, 18.2], [-2.15, 24.7], [-4.85, 16.5]];

export const meta = {
  id: 'torre_barcelona', name: 'Torre Barcelona · RAC1', kind: 'landmark',
  about: 'In February 2026 RAC1 moved down twelve floors, from the fifteenth to the third, without leaving Diagonal 477.',
  at: [41.3925586, 2.1457825], covers: [outline],
};

export function build(k, detail) {
  const { box, cyl, hash, put, card, decal } = k;
  const plain = [], metal = [], glass = [], window = [], glow = [], matte = [], clear = [], extra = [];
  const parts = { plain, metal, glass, window, glow, matte, clear };
  const silver = 0xc4c9cf, frame = 0x343d48, seam = 0x626e79, granite = 0x83817d;
  const step = 3.14, first = 5.18, top = first + 21 * step;
  for (let i = 0; i <= 21; i++) {
    const y = first + step * i;
    const h = i ? 1.02 : 1.88;
    if (!detail && (i === 2 || i === 3)) {
      plain.push(box(width, h, depth - 8, silver, 0, y - h / 2, 4), box(width, h, .09, silver, 0, y - h / 2, front + .045));
      for (const s of [-1, 1]) plain.push(box(1.6, h, 7.91, silver, s * (width / 2 - .8), y - h / 2, front + 4.045));
    } else plain.push(box(width, h, depth, silver, 0, y - h / 2));
    if (!detail) {
      for (const s of [-1, 1]) metal.push(box(width + .19, .092, .19, frame, 0, y, s * depth / 2), box(.19, .092, depth, frame, s * width / 2, y));
      if (i < 21) for (const s of [-1, 1]) metal.push(box(width + .12, .068, .14, seam, 0, y + 1.01, s * depth / 2), box(.14, .068, depth, seam, s * width / 2, y + 1.01));
    }
  }
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI / 2, horizontal = side % 2 === 0;
    const w = horizontal ? width : depth, d = (horizontal ? depth : width) / 2;
    const bays = horizontal ? 10 : 24, pitch = w / bays;
    const band = (b, h, t, color, x, y, z) => box(b, h, t, color, x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a), 0, a);
    if (detail) {
      window.push(band(w, top - first, .08, 0x385877, 0, (top + first) / 2, d - .12));
      continue;
    }
    for (let j = 0; j <= bays; j++) {
      const x = j * pitch - w / 2;
      metal.push(band(.042, top - first, .081, seam, x, (top + first) / 2, d - .034));
      if (j === bays || !horizontal && Math.abs(x + pitch / 2) < 7.6) continue;
      for (let i = 0; i < 21; i++) {
        const y = first + i * step + 1.06, cx = x + pitch / 2;
        if (side === 2 && i === 2 && j > 0 && j < bays - 1) {
          clear.push(band(pitch - .025, 2.12, .018, 0x86a8ba, cx, y, d - .075));
          continue;
        }
        const v = hash(j + 37 * side, i + 81), color = v < .09 ? 0x64819a : v < .3 ? 0x456889 : v < .55 ? 0x385975 : 0x33536e;
        const pane = k.paint(new k.THREE.PlaneGeometry(pitch, 2.14), color, cx, y, d - .075);
        window.push(pane.rotateY(a));
        if (v < .04) {
          glass.push(band(pitch - .16, .79, .13, 0x1b2c39, cx, y + .49, d - .02));
          metal.push(band(pitch - .12, .04, .28, 0xabb7c4, cx, y + .11, d + .085));
        }
      }
    }
  }
  if (!detail) studio(k, parts, extra, first + step * 2 - .24, front + .12);
  for (const s of [-1, 1]) {
    const x = s * (width / 2 + .15);
    plain.push(box(.62, 70.2, 15.55, 0x696768, x, 38.3, 0));
    if (!detail) {
      for (let j = 0; j < 19; j++) plain.push(box(.12, 68, .798, [0x737271, 0x6e6b6b, 0x706f6f][j % 3], x + s * .32, 38.94, (j - 9) * .81));
      for (let j = 0; j <= 126; j++) metal.push(box(.09, .033, 15.32, 0x484745, x + s * .385, 5 + j * .54));
    }
  }
  plain.push(box(width, 2.25, depth, 0x95afa9, 0, top + 1.125));
  metal.push(box(width + .15, .12, depth + .15, seam, 0, top + 2.25));
  plain.push(box(width - .48, .13, depth - .48, 0xb87662, 0, top + 2.3));
  if (!detail) {
    for (const s of [-1, 1]) {
      for (let j = -11; j <= 11; j++) metal.push(box(.09, 2.23, .046, seam, s * width / 2, top + 1.13, j * 1.91));
      for (let j = -5; j <= 5; j++) metal.push(box(.042, 2.23, .1, seam, j * 1.9, top + 1.13, s * depth / 2));
      metal.push(box(.12, .12, depth, silver, s * 9.32, 75.14), box(width, .12, .12, silver, 0, 75.14, s * 22.56));
      for (let j = -7; j <= 7; j++) metal.push(k.rod([s * 8.3, 73.46, j * 3 - .9], [s * 9.32, 75.14, j * 3], .06, silver, .06, 5));
    }
    for (let i = 0; i < 6; i++) {
      const x = i % 2 ? 3 : -3, z = (i >> 1) * 7 - 11;
      plain.push(box(4.5, 1.9, 5.1, 0x8e9694, x, 74.3, z));
      for (const off of [-1.12, 1.12]) metal.push(cyl(.9, .9, .18, frame, 12, x, 75.31, z + off));
    }
    metal.push(cyl(.052, .13, 5, silver, 7, 3.8, 76.8, -9));
  }
  const label = (text, w, h, x, y, z, a) => {
    const panel = put(card(w, h), { at: [x, y, z], rot: [0, a, 0] });
    extra.push(decal(panel, Math.round(128 * w / h), 128, (c, u, v) => {
      c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = 'bold 113px Georgia, serif';
      c.fillStyle = '#36373a'; c.fillText(text, u / 2 + 5, v * .58, u - 16);
      c.fillStyle = '#f6f4eb'; c.fillText(text, u / 2, v * .52, u - 16);
    }, { key: 'torre-barcelona-' + text, clear: true, glow: .58 }));
  };
  label('TORRE BARCELONA', 14.5, 1.87, -10.21, 70.61, 0, -Math.PI / 2);
  label('DIAGONAL 477', 13.45, 1.79, 0, 72.24, front - .09, Math.PI);
  glass.push(box(width - .6, 3.3, depth - .68, 0x27323a, 0, 1.65));
  if (!detail) {
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 2.27;
      plain.push(box(.19, 3.48, .46, granite, x, 1.74, front + .14));
      if (i === 8) break;
      window.push(box(2.07, 3.1, .08, 0x41494b, x + 1.135, 1.8, front + .24));
      glow.push(box(2.1, .075, .14, 0xffe6bc, x + 1.135, 3.1, front + .12));
      metal.push(box(.045, 3, .11, frame, x + 1.135, 1.8, front + .11));
    }
    for (const s of [-1, 1]) {
      plain.push(cyl(.38, .4, 3.48, 0xd0cec5, 16, s * 4.4, 1.74, front - .13));
      for (let j = -7; j < 8; j++) metal.push(box(.19, 3.3, .14, seam, s * 9.4, 1.65, j * 3.19));
    }
    for (let i = 0; i < 13; i++) metal.push(box(.089, .17, 2.58, silver, (i - 6) * 1.56, 3.45, front - 1.07));
    metal.push(box(width + .24, .24, .16, silver, 0, 3.46, front - 2.34), box(5.2, .58, .34, frame, 6.66, 3.08, front - .14));
    clear.push(box(width, .055, 2.3, 0x91aebb, 0, 3.57, front - 1.12));
    for (const x of [5.4, 7.91]) metal.push(box(.13, 2.98, .19, silver, x, 1.49, front - .11));
    for (const x of [6.43, 6.87]) metal.push(cyl(.033, .033, 1.08, silver, 8, x, 1.69, front - .14));
    for (const x of [-7, -2.2, 2.2, 7]) glow.push(box(3.88, .036, .081, 0xffe6bc, x, 3.31, front - 2.07));
    label('477', 1.06, .48, 6.66, 3.06, front - .33, Math.PI);
  }
  for (const list of Object.values(parts)) for (const g of list) g.rotateY(angle);
  for (const p of extra) p.geo.rotateY(angle);
  return { parts, extra };
}
