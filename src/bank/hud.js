// What the bank writes on the screen: a strip with the clock and the bag, and the dial of the vault.
const CSS = `.bankstrip { position: absolute; left: 50%; top: 84px; transform: translateX(-50%); min-width: 300px; max-width: calc(100vw - 32px); box-sizing: border-box; padding: 9px 16px 12px; background: #14161aee; border-top: 4px solid #e6b365; text-align: center; font: 600 17px/1.25 var(--font-sans); color: #fff; pointer-events: none }
.bankstrip small { display: block; font-size: 14px; font-weight: 500; color: #ffd98f } .bankstrip i { position: absolute; left: 0; bottom: 0; height: 4px; width: 100%; background: #e6b365; transform-origin: left } .bankstrip.hot { border-color: var(--red) } .bankstrip.hot i { background: var(--red) }
.bankdial { position: absolute; left: 50%; top: 47%; width: 230px; margin: -115px; pointer-events: none } .bankdial svg { display: block; width: 230px; height: 230px } .bankdial.bad .face { stroke: var(--red) }`;
const TICKS = Array.from({ length: 60 }, (_, i) => `<path d="M0-88v${i % 5 ? 5 : 11}" transform="rotate(${i * 6})"/>`).join('');
export const money = n => '€' + Math.round(n).toLocaleString('en-GB');

export class BankHud {
  constructor(root) {
    this.style = document.createElement('style'); this.style.textContent = CSS; document.head.append(this.style);
    this.strip = document.createElement('div'); this.strip.className = 'bankstrip off'; this.strip.setAttribute('role', 'status'); this.strip.innerHTML = '<small></small><span></span><i></i>';
    this.dial = document.createElement('div'); this.dial.className = 'bankdial off'; this.dial.innerHTML = `<svg viewBox="-100 -100 200 200"><circle class="face" r="95" fill="#14161ad9" stroke="#e6b365" stroke-width="4"/><g stroke="#cfd6d8" stroke-width="1.6">${TICKS}</g><path class="notch" fill="none" stroke="#37d67a" stroke-width="13"/><g class="hand"><path d="M-4 14 0-86 4 14Z" fill="#fff"/><circle r="11" fill="#e6b365"/></g><g class="pins">${[-1, 0, 1].map(i => `<circle cx="${i * 20}" cy="38" r="6.5" stroke="#e6b365" stroke-width="2"/>`).join('')}</g></svg>`; root.append(this.strip, this.dial);
    [this.title, this.line, this.bar] = this.strip.children; this.notch = this.dial.querySelector('.notch'); this.hand = this.dial.querySelector('.hand'); this.pins = [...this.dial.querySelectorAll('.pins circle')];
  }
  write(el, text) { if (el.textContent !== text) el.textContent = text; }
  /** k: how full the bar is, from 0 to 1. No title hides the strip. */
  show(title, line, k = 0, hot = false) { this.strip.classList.toggle('off', !title); if (!title) return; this.write(this.title, title); this.write(this.line, line); this.bar.style.transform = `scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})`; this.strip.classList.toggle('hot', hot); }
  /** D: a Dial of heist.js, or null to hide it. */
  turn(D) {
    this.dial.classList.toggle('off', !D); if (!D) return; const w = D.width, p = a => `${(82 * Math.sin(a)).toFixed(1)} ${(-82 * Math.cos(a)).toFixed(1)}`;
    this.notch.setAttribute('d', `M${p(D.notch - w)}A82 82 0 0 1 ${p(D.notch + w)}`); this.hand.setAttribute('transform', `rotate(${(D.a * 180 / Math.PI).toFixed(1)})`); this.pins.forEach((c, i) => c.setAttribute('fill', i < D.n ? '#37d67a' : '#14161a')); this.dial.classList.toggle('bad', D.stuck > .13);
  }
}
