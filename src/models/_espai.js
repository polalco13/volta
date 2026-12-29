export const blue = 0x173b78, claret = 0x931d40, ivory = 0xe7e5df, steel = 0x758087, glass = 0x263947;

export function oval(a, b, power, t) {
  const c = Math.cos(t), s = Math.sin(t), r = (Math.abs(c / a) ** power + Math.abs(s / b) ** power) ** (-1 / power);
  return [c * r, s * r];
}

export function turn(x, z, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return ([u, v]) => [x + u * c + v * s, z - u * s + v * c];
}

export function fascia(k, title, width, height, ...places) {
  const panels = places.map(([x, y, z, yaw]) => new k.THREE.PlaneGeometry(width, height).rotateY(yaw).translate(x, y, z).toNonIndexed());
  return k.decal(k.merge(panels), 1024, 128, (g, w, h) => {
    g.fillStyle = '#0c2651'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i % 2 ? '#ad1745' : '#145195';
      g.fillRect(i * 16, 0, 16, h); g.fillRect(w - 96 + i * 16, 0, 16, h);
    }
    g.fillStyle = '#fff6db'; g.font = 'bold 88px sans-serif'; g.textAlign = 'center'; g.fillText(title, w / 2, 96, 770);
  }, { key: title, glow: .65 });
}

export function footballPitch(k, width, length, y, far) {
  const grass = [], lines = [], white = 0xebece0, end = length / 2;
  for (let i = 0; i < 14; i++) grass.push(k.box(width + 4, .08, length / 14, i % 2 ? 0x427937 : 0x518938, 0, y - .04, (i - 6.5) * length / 14));
  const line = (x, z, w, d) => lines.push(k.box(w, .02, d, white, x, y + .01, z));
  line(0, 0, width, .2);
  for (const s of [-1, 1]) {
    line(s * width / 2, 0, .2, length); line(0, s * end, width, .2);
    for (const [w, depth] of [[40.32, 16.5], [18.32, 5.5]]) {
      line(0, s * (end - depth), w, .2);
      for (const a of [-1, 1]) line(a * w / 2, s * (end - depth / 2), .2, depth);
    }
    if (!far) {
      line(0, s * (end - 11), .35, .35);
      for (const a of [-1, 1]) lines.push(k.box(.12, 2.44, .12, white, a * 3.72, y + 1.22, s * end));
      lines.push(k.box(7.56, .12, .12, white, 0, y + 2.5, s * end));
    }
  }
  const circle = new k.THREE.RingGeometry(9.04, 9.26, 40);
  return [...grass, ...lines, k.paint(circle, white, 0, y + .03, 0, -Math.PI / 2)];
}
