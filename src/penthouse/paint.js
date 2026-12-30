// The pictures of the penthouse, all painted on canvases. Those that tile are nearly white, so that the colour of each piece shows through.

/** The same scatter every time. */
function dice(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const TAU = Math.PI * 2,
  grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;

export function grain(c, w, h) {
  const r = dice(7);
  c.fillStyle = '#eee';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 190; i++) {
    const y = r() * h,
      sway = 2 + r() * 5,
      k = Math.floor(1 + r() * 2);
    c.strokeStyle = r() < 0.7 ? grey(60, 0.05 + r() * 0.13) : grey(255, 0.25);
    c.lineWidth = 0.6 + r() * 2.2;
    for (const o of [-h, 0, h]) {
      c.beginPath();
      for (let x = 0; x <= w; x += 16) c.lineTo(x, y + o + Math.sin((x / w) * TAU * k + i) * sway);
      c.stroke();
    }
  }
}

/** Floor boards along u, eight rows, each cut at two places. */
export function boards(c, w, h) {
  const r = dice(11),
    rows = 8,
    t = h / rows;
  grain(c, w, h);
  for (let i = 0; i < rows; i++) {
    const cut = r() * w,
      next = cut + w * (0.38 + r() * 0.24);
    for (const [a, b] of [[cut, next], [next, cut + w]]) {
      c.fillStyle = r() < 0.5 ? grey(90, r() * 0.2) : `rgba(255,236,205,${r() * 0.35})`;
      for (const o of [-w, 0]) c.fillRect(a + o, i * t, b - a, t);
      c.fillStyle = grey(35, 0.55);
      for (const o of [-w, 0]) c.fillRect(a + o, i * t, 2, t);
    }
    c.fillStyle = grey(35, 0.5);
    c.fillRect(0, i * t, w, 1.6);
  }
}

export function weave(c, w, h) {
  const r = dice(5);
  for (let x = 0; x < w; x += 4)
    for (let y = 0; y < h; y += 4) {
      const v = 214 + r() * 34 - ((x + y) & 4 ? 14 : 0);
      c.fillStyle = grey(v | 0);
      c.fillRect(x, y, 4, 4);
    }
}

export function marble(c, w, h) {
  const r = dice(23);
  c.fillStyle = '#f4f3f1';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const x = r() * w,
      y = r() * h,
      s = w * (0.1 + r() * 0.2);
    for (const a of [-w, 0, w])
      for (const b of [-h, 0, h]) {
        const g = c.createRadialGradient(x + a, y + b, 0, x + a, y + b, s);
        g.addColorStop(0, grey(150, 0.09));
        g.addColorStop(1, grey(150, 0));
        c.fillStyle = g;
        c.fillRect(x + a - s, y + b - s, s * 2, s * 2);
      }
  }
  for (let i = 0; i < 9; i++) {
    const points = [];
    let x = r() * w,
      y = r() * h,
      a = 0.5 + r() * 0.8;
    for (let k = 0; k < 26; k++) {
      points.push([x, y]);
      a += (r() - 0.5) * 0.9;
      a += (0.8 - a) * 0.15;
      x += Math.cos(a) * w * 0.035;
      y += Math.sin(a) * h * 0.035;
    }
    c.strokeStyle = grey(95, 0.22 + r() * 0.25);
    c.lineWidth = 0.8 + r() * 2.2;
    for (const o of [-w, 0, w])
      for (const q of [-h, 0, h]) {
        c.beginPath();
        for (const p of points) c.lineTo(p[0] + o, p[1] + q);
        c.stroke();
      }
  }
}

/** Two rows of two slabs. */
export function paving(c, w, h) {
  const r = dice(31);
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++) {
      const x = (i * w) / 2 + (j * w) / 4,
        v = 226 + r() * 22;
      for (const o of [0, -w]) {
        c.fillStyle = grey(v | 0);
        c.fillRect(x + o, (j * h) / 2, w / 2, h / 2);
        c.fillStyle = grey(110, 0.75);
        c.fillRect(x + o, (j * h) / 2, 3, h / 2);
      }
      c.fillRect(0, (j * h) / 2, w, 3);
    }
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = grey(r() < 0.6 ? 120 : 255, 0.16);
    c.fillRect(r() * w, r() * h, 2, 2);
  }
}

export function tiles(c, w, h) {
  const r = dice(41),
    n = 8,
    t = w / n;
  c.fillStyle = '#dfeeee';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      c.fillStyle = `hsl(${186 + r() * 12},${46 + r() * 16}%,${56 + r() * 14}%)`;
      c.fillRect(i * t + 1.5, j * t + 1.5, t - 3, t - 3);
    }
}

/** Left half: warm discs. Right half: a calm sea. */
export function pictures(c, w, h) {
  const m = w / 2,
    r = dice(3),
    disc = (x, y, rx, ry, ink, a = 0) => {
      c.fillStyle = ink;
      c.beginPath();
      c.ellipse(x * m, y * h, rx * m, ry * h, a, 0, TAU);
      c.fill();
    };
  c.fillStyle = '#f3ead8';
  c.fillRect(0, 0, m, h);
  disc(0.42, 0.6, 0.27, 0.2, '#f0c968');
  disc(0.36, 0.42, 0.25, 0.2, '#e8704a', -0.2);
  disc(0.64, 0.52, 0.2, 0.17, '#ef9474', 0.4);
  disc(0.6, 0.38, 0.085, 0.09, '#47505c');
  disc(0.24, 0.8, 0.05, 0.05, '#e2b04c');
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#dfe6e6');
  g.addColorStop(0.42, '#a9c0c8');
  g.addColorStop(0.43, '#5d8797');
  g.addColorStop(1, '#1f4657');
  c.fillStyle = g;
  c.fillRect(m, 0, m, h);
  c.save();
  c.beginPath();
  c.rect(m, 0, m, h);
  c.clip();
  for (let i = 0; i < 46; i++) {
    const u = i / 46,
      y = h * (0.44 + 0.56 * u * u);
    c.strokeStyle = `rgba(225,240,240,${0.1 + r() * 0.28})`;
    c.lineWidth = 1 + 5 * u;
    c.beginPath();
    for (let x = 0; x <= m; x += 12) c.lineTo(m + x, y + Math.sin(x * 0.02 + i * 1.7) * 9 * u);
    c.stroke();
  }
  c.restore();
}

/** The hall behind the street door, as one sees it from the pavement: stone floor, walnut walls, a desk and the lift. */
export function hall(c, w, h) {
  const x0 = w * 0.27,
    x1 = w * 0.73,
    y0 = h * 0.2,
    y1 = h * 0.68;
  const face = (points, a, b, across) => {
    const g = across ? c.createLinearGradient(points[0][0], 0, points[1][0], 0) : c.createLinearGradient(0, points[0][1], 0, points[2][1]);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    c.fillStyle = g;
    c.beginPath();
    for (const p of points) c.lineTo(...p);
    c.fill();
  };
  face([[0, 0], [w, 0], [x1, y0], [x0, y0]], '#b89a74', '#f3dcb4');
  face([[0, h], [w, h], [x1, y1], [x0, y1]], '#8d7c66', '#d9c3a0');
  face([[0, 0], [x0, y0], [x0, y1], [0, h]], '#5b3a26', '#a87249', true);
  face([[w, 0], [x1, y0], [x1, y1], [w, h]], '#5b3a26', '#a87249', true);
  face([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], '#e9d3ab', '#c9a677');
  c.lineWidth = 2;
  c.strokeStyle = 'rgba(40,22,12,.5)';
  for (let i = 1; i < 14; i++) // the slats of the walls run away from the eye
    for (const s of [0, 1]) {
      const t = 1 - (1 - i / 14) ** 1.8,
        x = s ? w - (w - x1) * t : x0 * t,
        u = s ? (w - x) / (w - x1) : x / x0;
      c.beginPath();
      c.moveTo(x, y0 * u);
      c.lineTo(x, h - (h - y1) * u);
      c.stroke();
    }
  c.strokeStyle = 'rgba(90,72,52,.4)';
  for (let i = 1; i < 8; i++) {
    const t = (i / 8) ** 2,
      y = y1 + (h - y1) * t,
      l = x0 * (1 - t);
    c.beginPath();
    c.moveTo(l, y);
    c.lineTo(w - l, y);
    c.stroke();
  }
  for (let i = -5; i <= 5; i++) {
    c.beginPath();
    c.moveTo(w / 2 + i * 42, y1);
    c.lineTo(w / 2 + i * 190, h);
    c.stroke();
  }
  const block = (ink, x, y, a, b) => {
    c.fillStyle = ink;
    c.fillRect(w * x, h * y, w * a, h * b);
  };
  c.fillStyle = '#fff1cd'; // the strip in the ceiling
  c.beginPath();
  for (const p of [[w * 0.46, y0], [w * 0.54, y0], [w * 0.62, 0], [w * 0.38, 0]]) c.lineTo(...p);
  c.fill();
  block('#4a3020', 0.54, 0.31, 0.13, 0.37); // the lift
  block('#c79a58', 0.55, 0.33, 0.11, 0.35);
  block('#4a3020', 0.604, 0.33, 0.003, 0.35);
  block('#7c4f35', 0.33, 0.53, 0.16, 0.17); // the desk, with a lamp and flowers
  block('#efe6d8', 0.322, 0.515, 0.176, 0.02);
  block('#8a6a3c', 0.358, 0.475, 0.004, 0.04);
  c.fillStyle = '#ffe2a6';
  c.beginPath();
  c.ellipse(w * 0.36, h * 0.455, w * 0.02, h * 0.026, 0, 0, TAU);
  c.fill();
  c.fillStyle = '#56713f';
  for (let i = 0; i < 9; i++) {
    c.beginPath();
    c.ellipse(w * 0.455 + Math.cos(i * 2.4) * w * 0.014, h * 0.465 + Math.sin(i * 2.4) * h * 0.022, w * 0.009, h * 0.016, i, 0, TAU);
    c.fill();
  }
}

export function sign(c, w, h) {
  c.fillStyle = '#2a211b';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#e8c27c';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '600 38px Georgia, serif';
  [...'PASSEIG DE GRÀCIA 111'].forEach((letter, i, all) => c.fillText(letter, w / 2 + (i - (all.length - 1) / 2) * 40, h / 2 + 2));
}

/** A soft round spot, white on clear. */
export function spot(c, n) {
  const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(255,255,255,${(1 - i / 8) ** 1.6})`);
  c.fillStyle = g;
  c.fillRect(0, 0, n, n);
}
