// The colours and painted surfaces of the bank. Everything is drawn here on a canvas; the marble, the brass and the seal are those of the same bank in Barcelona Open City.
import * as T from 'three';
import { hash } from '../data.js';
import { aloof } from '../land.js';
import { BANK } from './plan.js';

export const brass = 0xe6b365, bronze = 0x95603c, green = 0x123e38, ink = 0x132326, cream = 0xe6d8ba, oak = 0x844627, steel = 0x95a4ae, bulb = 0xffe9b8;
const pi = Math.PI;
export const spaced = s => s.toUpperCase().split('').join(' ');

function dice(k) { let n = 0; return () => hash(n++, k); }

export function painted(w, h, draw, anisotropy = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h; draw(canvas.getContext('2d'));
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = anisotropy; return map;
}

function veins(g, w, h) {
  const rnd = dice(193);
  for (let i = 0; i < w * .4; i++) {
    let x = (rnd() * 1.6 - .5) * w, y = rnd() * h;
    g.strokeStyle = rnd() < .6 ? '#756859' : '#ffffff'; g.lineWidth = .5 + rnd() * 1.4; g.globalAlpha = .05 + rnd() * .1; g.beginPath();
    for (let k = 0; k < 40; k++) { g.lineTo(x, y); x += rnd() * 7; y += (rnd() - .74) * 13; }
    g.stroke();
  }
  g.globalAlpha = 1;
}

/** The seal of the bank: a compass rose round a B. */
function seal(g, x, y, r) {
  g.save(); g.translate(x, y);
  for (const [k, color] of [[1, '#15352e'], [.97, '#e8bc72'], [.955, '#10352f'], [.84, '#c99851'], [.83, '#17453c']]) { g.fillStyle = color; g.beginPath(); g.arc(0, 0, k * r, 0, 2 * pi); g.fill(); }
  for (let i = 0; i < 16; i++) {
    g.rotate(pi / 8);
    for (const side of [-1, 1]) { g.fillStyle = side < 0 ? '#fbdf9f' : '#b68246'; g.beginPath(); g.moveTo(0, 0); g.lineTo(side * .09 * r, .36 * r); g.lineTo(0, (i % 2 ? .79 : .62) * r); g.fill(); }
  }
  g.fillStyle = '#133933'; g.beginPath(); g.arc(0, 0, .17 * r, 0, 2 * pi); g.fill();
  g.fillStyle = '#fce3ac'; g.font = `bold ${r * .27}px Georgia, serif`; g.textAlign = 'center'; g.fillText('B', 0, r * .092); g.restore();
}

/** Materials shared by all parts of one room. Take a new set for every room: they go with it. */
export function finishes() {
  const stone = painted(512, 512, g => {
    g.fillStyle = '#fbf5ee'; g.fillRect(0, 0, 512, 512); veins(g, 512, 512);
    const rnd = dice(135); g.fillStyle = 'rgba(90,60,35,.09)'; for (let i = 0; i < 5000; i++) g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1);
  });
  const M = o => aloof(new T.MeshStandardMaterial(o));
  return {
    matte: M({ roughness: .74 }), metal: M({ roughness: .3, metalness: .55 }), stone: M({ map: stone, roughness: .46 }),
    glass: M({ color: 0x94c5bb, roughness: .12, metalness: .3, transparent: true, opacity: .2, depthWrite: false }),
    glow: aloof(new T.MeshBasicMaterial()),
  };
}

/** The mosaic of the hall, 17.6 by 12.2 metres, with its wear and the shade under what stands on it. */
export function hallFloor() {
  const map = painted(1408, 976, g => {
    const rnd = dice(541), W = 1408, D = 976; g.fillStyle = '#645340'; g.fillRect(0, 0, W, D);
    for (let x = 0; x < W; x += 72) for (let y = 0; y < D; y += 72) { g.fillStyle = `hsl(38 32% ${75 + rnd() * 12}%)`; g.fillRect(x + 1, y + 1, 70, 70); g.save(); g.translate(x, y); g.rotate(pi / 4); g.fillStyle = '#244039'; g.fillRect(-7, -7, 14, 14); g.restore(); }
    for (const x of [56, 424, W - 424, W - 56]) {
      g.fillStyle = '#133a34'; g.fillRect(x - 23, 0, 46, D); g.fillStyle = '#d7a95d'; for (const d of [-17, 17]) g.fillRect(x + d - 1.5, 0, 3, D);
      for (let y = 0; y < D; y += 32) { g.save(); g.translate(x, y); g.rotate(pi / 4); g.fillRect(-5, -5, 10, 10); g.restore(); }
    }
    // the front door is at the bottom of the picture, the vault at its top
    seal(g, W / 2, D - 400, 180); veins(g, W, D);
    g.save(); g.shadowBlur = 36; g.shadowColor = '#2b1408'; g.strokeStyle = '#2d231b'; g.lineWidth = 50; g.strokeRect(-20, -20, W + 40, D + 40); g.fillStyle = '#241c18';
    for (const side of [-1, 1]) { g.fillRect(W / 2 + side * 444 - 235, D - 660, 470, 72); for (const y of [208, 512]) { g.beginPath(); g.arc(W / 2 + side * 264, D - y, 38, 0, 2 * pi); g.fill(); } g.fillRect(W / 2 + side * 626 - 34, D - 450, 68, 224); }
    g.restore();
  }, 8);
  return aloof(new T.MeshStandardMaterial({ map, roughness: .3, metalness: .08 }));
}

/** A plate of dark enamel with a brass rim. */
export function plaque(w, h, text, sub = '', { sealed = false, wide = 0 } = {}) {
  const W = wide || (w > 4 ? 1024 : 512), D = Math.max(64, Math.round(W * h / w)), serif = 'Georgia, serif';
  const map = painted(W, D, g => {
    const shade = g.createLinearGradient(0, 0, 0, D); shade.addColorStop(0, '#236050'); shade.addColorStop(1, '#061f20'); g.fillStyle = shade; g.fillRect(0, 0, W, D);
    g.strokeStyle = '#ebc477'; for (const [d, k] of [[.05, .02], [.1, .008]]) { g.lineWidth = Math.max(1, D * k); g.strokeRect(D * d, D * d, W - 2 * D * d, D - 2 * D * d); }
    if (sealed) for (const x of [D * .72, W - D * .72]) seal(g, x, D / 2, D * .36);
    g.textAlign = 'center'; g.fillStyle = '#ffe2a5'; const room = W - D * (sealed ? 2.7 : .5);
    g.font = `bold ${D * (sub ? .44 : .5)}px ${serif}`; g.fillText(text, W / 2, D * (sub ? .57 : .67), room);
    if (sub) { g.font = `600 ${D * .15}px Arial, sans-serif`; g.fillStyle = '#f6e4c3'; g.fillText(sub, W / 2, D * .81, room); }
  });
  return new T.Mesh(new T.PlaneGeometry(w, h), aloof(new T.MeshBasicMaterial({ map })));
}
export const nameplate = (w, h) => plaque(w, h, spaced(BANK.name), 'E S T A L V I S   ·   M C M X X I V', { sealed: true });

/** The picture on the walls: blocks of the Eixample with their cut corners, and the Diagonal in gold. */
export function print() {
  const map = painted(384, 540, g => {
    g.fillStyle = '#e8d4a1'; g.fillRect(0, 0, 384, 540); g.fillStyle = '#112f30'; g.fillRect(11, 11, 362, 518);
    g.save(); g.beginPath(); g.rect(24, 24, 336, 376); g.clip(); g.fillStyle = '#b88a47'; g.fillRect(24, 24, 336, 376); g.translate(192, 212); g.rotate(-.76);
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
      g.save(); g.translate(i * 50, j * 50); g.fillStyle = (i + j) % 3 ? '#173536' : '#144449';
      for (const r of [22, 11]) { g.beginPath(); for (let k = 0; k < 4; k++) { g.lineTo(-r + 7, -r); g.lineTo(r - 7, -r); g.rotate(pi / 2); } g.closePath(); g.fill(); g.fillStyle = '#28726a'; }
      g.restore();
    }
    g.rotate(1.06); g.fillStyle = '#f0cb84'; g.fillRect(-340, -7, 680, 14); g.restore(); seal(g, 192, 212, 76);
    g.fillStyle = '#eed394'; g.textAlign = 'center'; g.font = 'bold 38px Georgia, serif'; g.fillText(BANK.name, 192, 456); g.font = 'bold 14px Georgia, serif'; g.fillText('E S T A L V I S   ·   1 9 2 4', 192, 494);
  });
  return aloof(new T.MeshStandardMaterial({ map, roughness: .55 }));
}

/** The turned steel round the wheel of the vault door, with an engraved scale. */
export function machined() {
  const map = painted(512, 512, g => {
    const rnd = dice(103); g.translate(256, 256); const sheen = g.createConicGradient(.25, 0, 0);
    for (let i = 0; i <= 2; i++) { sheen.addColorStop(i / 2, '#434a52'); if (i < 2) for (const [d, c] of [[.066, '#a3adb0'], [.15, '#535d66'], [.28, '#d4d3c9'], [.33, '#99a5a6'], [.4, '#5f7174']]) sheen.addColorStop(i / 2 + d, c); }
    g.fillStyle = sheen; g.fillRect(-256, -256, 512, 512);
    for (let i = 1; i <= 256; i++) { g.strokeStyle = rnd() < .5 ? '#291d1530' : '#ffffff26'; g.beginPath(); g.arc(0, 0, i, 0, pi * 2); g.stroke(); }
    for (let i = 0; i < 120; i++) { g.fillStyle = '#21272b'; g.fillRect(-1, -202, 2, i % 5 ? 5 : 13); if (i % 10 === 5) { g.font = 'bold 14px monospace'; g.textAlign = 'center'; g.fillText(String(i).padStart(3, '0'), 0, -172); } g.rotate(pi / 60); }
  });
  return aloof(new T.MeshStandardMaterial({ map, roughness: .4, metalness: .5 }));
}

/** The number plates of one wall of deposit boxes, all in one picture. */
export function boxNumbers(count, first) {
  const map = painted(1024, 512, g => {
    const w = 1024 / count, h = 51.2; g.textAlign = 'center'; g.font = 'bold 9px monospace';
    for (let y = 0; y < 10; y++) for (let x = 0; x < count; x++) { const a = w * (x + .24), b = h * (y + .26); g.fillStyle = '#f5e7cb'; g.fillRect(a - 12, b - 5, 24, 10); g.fillStyle = '#36261b'; g.fillText(String(first + x + y * count).padStart(4, '0'), a, b + 3); }
  });
  return new T.Mesh(new T.PlaneGeometry(count * .58, 3.57), aloof(new T.MeshStandardMaterial({ map, alphaTest: .35, roughness: .8 })));
}

/** What is printed on a bundle of notes or on a bar of gold. The notes are nobody's money. */
export function stamp(gold) {
  const map = painted(256, 144, g => {
    g.fillStyle = gold ? '#fbd063' : '#cddfce'; g.fillRect(0, 0, 256, 144); g.strokeStyle = g.fillStyle = gold ? '#925317' : '#19574b'; g.lineWidth = 3; g.strokeRect(9, 8, 238, 128); g.textAlign = 'center';
    g.font = 'bold 23px Georgia, serif'; g.fillText(BANK.name, 128, 43); g.font = 'bold 46px Georgia, serif'; g.fillText(gold ? '999,9' : 'V A L', 128, 92); g.font = 'bold 16px monospace'; g.fillText(gold ? 'OR FI   ·   1 kg' : 'B A R C E L O N A', 128, 119);
  });
  return aloof(new T.MeshStandardMaterial({ map, roughness: gold ? .35 : .84, metalness: gold ? .35 : 0 }));
}
