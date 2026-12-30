import { clamp, damp } from '../data.js';
import { FAST } from './chase/board.js';

const SIZE = 236, FROM = Math.PI * .75, SWEEP = Math.PI * 1.28, IVORY = '#f3ecd4', GOLD = '#ffb62e', RED = '#ff3a22';
const CSS = `.dash { position: absolute; right: 22px; bottom: 84px; width: ${SIZE}px; height: ${SIZE}px; pointer-events: none; display: none; filter: drop-shadow(0 4px 14px #000a) } #ui.driving:not(.cabin) .speed:not(.off) ~ .dash { display: block } #ui.driving:not(.cabin) .speed { visibility: hidden } #ui:is(.chasing, .racing) .dash { bottom: 20px } #ui.driving .roadsign { right: 268px; bottom: 98px }
@media (max-width: 760px), (max-height: 560px) { .dash { width: 150px; height: 150px; right: 8px; bottom: 74px } #ui.driving .roadsign { right: 166px; bottom: 90px } }
@media (max-width: 430px) { #ui.driving .roadsign { right: 16px; bottom: 215px } }`;

/** The dial at the bottom right while one drives: revolutions, speed and gear, with the boost on its left rim, the slow motion on its right one, and the state of the car below. */
export class Dash {
  constructor(root) { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); const c = this.canvas = document.createElement('canvas'); c.className = 'dash'; c.setAttribute('aria-hidden', 'true'); this.d = Math.min(2, devicePixelRatio || 1); c.width = c.height = SIZE * this.d; root.append(c); this.g = c.getContext('2d'); this.rev = 0; this.t = 0; }
  /** Petrol dials read thousands of RPM. Electric cars use a road speed scale instead. */
  dial(spec) {
    this.spec = spec;
    const unit = spec.petrol ? 1 : 40;
    const limit = spec.petrol ? spec.petrol.red / 1000 : spec.top * 3.6 / unit;
    const marks = Math.ceil(limit + .25);
    this.scale = limit / marks;
    const c = document.createElement('canvas'), d = this.d, m = SIZE / 2; c.width = c.height = SIZE * d; const g = c.getContext('2d'); g.scale(d, d); const b = g.createRadialGradient(m, m, 20, m, m, 104); b.addColorStop(0, '#11130fd9'); b.addColorStop(.8, '#0b0c0ac9'); b.addColorStop(1, '#0b0c0a00'); g.fillStyle = b; g.beginPath(); g.arc(m, m, 104, 0, 7); g.fill();
    g.lineCap = 'butt'; g.strokeStyle = '#f3ecd433'; g.lineWidth = 9; g.beginPath(); g.arc(m, m, 86, FROM, FROM + SWEEP); g.stroke(); g.strokeStyle = '#d3200f'; g.beginPath(); g.arc(m, m, 86, FROM + SWEEP * this.scale, FROM + SWEEP); g.stroke();
    for (let i = 0; i <= marks * 4; i++) {
      const a = FROM + SWEEP * i / marks / 4, big = i % 4 === 0, r = big ? 72 : 78;
      g.strokeStyle = i / 4 >= limit ? RED : IVORY; g.lineWidth = big ? 3 : 1.3;
      g.beginPath(); g.moveTo(m + Math.cos(a) * r, m + Math.sin(a) * r); g.lineTo(m + Math.cos(a) * 90, m + Math.sin(a) * 90); g.stroke();
      if (!big) continue;
      g.fillStyle = g.strokeStyle; g.font = `italic 800 ${spec.petrol ? 16 : 12}px ${face()}`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(i * unit / 4, m + Math.cos(a) * 60, m + Math.sin(a) * 60);
    }
    return c;
  }
  draw(dt, q) {
    if (q.spec !== this.spec) this.face = this.dial(q.spec);
    const fraction = q.spec.petrol ? q.rev : q.kmh / (3.6 * q.spec.top);
    this.rev = damp(this.rev, fraction * this.scale, 16, dt); if ((this.t += dt) < .03) return; this.t = 0; const g = this.g, d = this.d, m = SIZE / 2; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, SIZE * d, SIZE * d); g.drawImage(this.face, 0, 0); g.setTransform(d, 0, 0, d, 0, 0);
    const a = FROM + SWEEP * clamp(this.rev, 0, 1.02) + (q.spec.petrol && this.rev > this.scale * .94 ? Math.random() * .02 : 0), hot = this.rev > this.scale * .93; g.strokeStyle = hot ? RED : '#ffe9b0'; g.lineWidth = 9; g.globalAlpha = .8; g.shadowColor = hot ? RED : GOLD; g.shadowBlur = 12; g.beginPath(); g.arc(m, m, 86, FROM, a); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = '#ff5a1f'; g.beginPath(); g.moveTo(m + Math.cos(a) * 92, m + Math.sin(a) * 92); g.lineTo(m + Math.cos(a + 1.57) * 4 + Math.cos(a) * 34, m + Math.sin(a + 1.57) * 4 + Math.sin(a) * 34); g.lineTo(m + Math.cos(a - 1.57) * 4 + Math.cos(a) * 34, m + Math.sin(a - 1.57) * 4 + Math.sin(a) * 34); g.closePath(); g.fill(); g.shadowBlur = 0;
    const rim = (from, to, k, on, col, off) => { g.lineWidth = 8; g.strokeStyle = '#0b0c0acc'; g.beginPath(); g.arc(m, m, 106, from, to, to < from); g.stroke(); if (k > .01) { g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = on ? 16 : 5; g.beginPath(); g.arc(m, m, 106, from, from + (to - from) * k, to < from); g.stroke(); g.shadowBlur = 0; } g.fillStyle = col; g.font = `800 10px ${face()}`; g.textAlign = 'center'; const e = from + (to < from ? .12 : -.12); g.fillText(off, m + Math.cos(e) * 106, m + Math.sin(e) * 106 + 3); };
    rim(Math.PI * .8, Math.PI * 1.32, q.boost, q.boosting, '#59e08a', 'N'); rim(Math.PI * 2.2, Math.PI * 1.68, q.focus, q.focused, '#ffa42e', 'S');
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = IVORY; g.font = `italic 900 58px ${face()}`; g.fillText(q.kmh, m + 1, m + 26); g.font = `italic 800 13px ${face()}`; g.globalAlpha = .75; g.fillText('KM/H', m, m + 43); g.globalAlpha = 1; g.fillStyle = hot ? RED : GOLD; g.font = `italic 900 25px ${face()}`; g.fillText(q.gear, m, m - 27);
    const w = 74, x = m - w / 2, y = m + 66, life = 1 - q.wear; g.fillStyle = '#0b0c0ad0'; g.fillRect(x - 2, y - 2, w + 4, 9); g.fillStyle = q.flat || life < .3 ? RED : life < .6 ? GOLD : '#d9e6c8'; g.fillRect(x, y, w * life, 5); g.globalAlpha = .7; g.fillStyle = IVORY; g.font = `800 9px ${face()}`; g.fillText(q.flat ? 'FLAT TYRES' : life <= 0 ? 'WRECKED' : 'CONDITION', m, y + 17); g.globalAlpha = 1;
  }
}
const face = () => FAST.replace(', var(--font-sans)', '');
