import { Dash } from './dash.js';
import { DOORS } from './doors.js';
import { TESLAS } from './teslas.js';
const CSS = `
.parked { position: absolute; bottom: max(24px, env(safe-area-inset-bottom)); left: 50%; transform: translateX(-50%); pointer-events: auto; text-align: center; color: white; font: 650 14px/1 var(--font-sans) }
.parked button { font: inherit; color: inherit; background: #101725e8; padding: 0 16px; height: 42px; white-space: nowrap; border-radius: 22px; cursor: pointer }
.parked kbd { font: inherit; margin-right: 6px; opacity: .7 }
.parked button:hover, .parked button:focus-visible { box-shadow: inset 0 0 0 2px white }
.parked button[aria-pressed=true] { color: #14161a; background: #ffb21e }
.parked div:not([hidden]) { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; margin-bottom: 6px }
@media (max-width: 700px) { .parked { bottom: 86px } .parked kbd { display: none } .parked button { padding: 0 12px } }
#ui.driving :is(.meter, .points, .spec, .trip) { display: none } #ui.driving .wind { bottom: 90px } #ui.driving .hint { bottom: auto; top: 84px } #ui.driving.cabin :is(.gps-box, .speed) { opacity: 0 } #ui.driving.cabin .roadsign.on { display: none }
.wiring { position: absolute; left: 50%; top: 58%; transform: translateX(-50%); width: 240px; text-align: center; font: 700 15px/1 var(--font-sans); text-transform: uppercase; letter-spacing: .06em; text-shadow: 0 2px 8px #000c } .wiring i { display: block; height: 8px; margin-top: 9px; background: #000a; border: 1.5px solid #fff9 } .wiring i::after { content: ''; display: block; height: 100%; width: var(--k); background: #ffb21e }
.roadsign { position: absolute; right: 196px; bottom: 92px; width: 42px; height: 42px; border-radius: 50%; background: #fff; border: 6px solid #d4121f; color: #14161a; display: none; place-items: center; font-weight: 800; font-size: 16px; line-height: 1; letter-spacing: -.02em } #ui.driving .roadsign.on { display: grid } #ui.driving .speed.off ~ .roadsign.on { display: none } .roadsign.over { animation: over .5s ease-in-out infinite alternate } @keyframes over { to { background: #ffd9d9 } }
@media (max-width: 640px) { .roadsign { right: 24px; bottom: 132px; width: 38px; height: 38px } } @media (max-height: 560px) { .roadsign { right: 22px; bottom: 84px } } @media (prefers-reduced-motion: reduce) { .roadsign.over { animation: none } }`;
const make = (tag, name, html, into) => { const e = document.createElement(tag); e.className = name; e.innerHTML = html; into.append(e); return e; };

/** What is written on the screen while one drives: the speed limit of the street beside the speed, and buttons for fingers. */
export class DriveHud {
  constructor(ui, drive) {
    this.root = ui.root; this.drive = drive; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); this.sign = make('b', 'roadsign', '', this.root); this.sign.setAttribute('aria-label', 'Speed limit');
    this.panel = make('div', 'parked', '', this.root); this.panel.hidden = true;
    this.choices = make('div', '', '', this.panel); this.choices.hidden = true;
    this.panel.onpointerdown = e => e.stopPropagation();
    this.buttons = ['Front left', 'Front right', 'Rear left', 'Rear right'].map((title, i) => {
      const b = make('button', '', `<kbd>${i + 1}</kbd>${title}`, this.choices);
      b.onclick = () => { if (drive.canUseDoors) drive.tesla.own.doors.toggle(DOORS[i]); };
      return b;
    });
    this.handle = make('button', '', '<kbd>U</kbd>Doors', this.panel);
    this.handle.setAttribute('aria-expanded', 'false');
    this.handle.onclick = () => { this.choices.hidden = !this.choices.hidden; this.handle.setAttribute('aria-expanded', !this.choices.hidden); };
    this.dash = new Dash(this.root); this.wires = make('div', 'wiring off', 'Hotwiring<i></i>', this.root); this.t = 0;
  }
  doorKey(code) {
    if (code === 'KeyU') { this.handle.click(); return true; }
    if (this.choices.hidden || !/^Digit[1-4]$/.test(code)) return false;
    this.buttons[Number(code.at(-1)) - 1].click(); return true;
  }
  parked(show, doors) {
    if (this.panel.hidden === show) this.panel.hidden = !show;
    if (this.choices.hidden) return;
    if (!show) return this.handle.click();
    for (const [i, b] of this.buttons.entries()) {
      const open = String(doors.open(DOORS[i]));
      if (b.getAttribute('aria-pressed') !== open) b.setAttribute('aria-pressed', open);
    }
  }
  /** How far the car without a key has got, 0 to 1; null when it runs. */
  wiring(k) { this.wires.classList.toggle('off', k === null); if (k !== null) this.wires.style.setProperty('--k', `${(k * 100).toFixed(0)}%`); }
  show(on) { this.root.classList.toggle('driving', on); if (on) this.root.classList.remove('strolling'); else this.sign.classList.remove('on'); }
  inside(on) { this.root.classList.toggle('cabin', on && Object.hasOwn(TESLAS, this.drive.looks.id)); }
  update(dt, d) {
    if ((this.t += dt) < .25) return; this.t = 0; const S = d.streets, c = d.body, q = S.nearest(c.x, c.z, 16, 7), limit = q && q.d < S.w[q.e] / 2 + 2 ? S.speed[q.e] : 0;
    this.sign.classList.toggle('on', limit > 0); if (limit && limit !== this.limit) this.sign.textContent = limit; this.limit = limit; this.sign.classList.toggle('over', limit > 0 && c.speed * 3.6 > limit + 9);
  }
}
