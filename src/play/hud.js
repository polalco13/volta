// What the tricks, the meter and the tasks show on the screen. Bold and short, in the colours of the street nameplate and the taxi.
import { fare, hours, left } from './fare.js'; import { mine } from '../hire/brands.js';
const SHORTCUTS = {
  ride: [['W', 'Pedal'], ['S', 'Brake'], ['Space', 'Hop'], ['M', 'Map']],
  foot: [['WASD', 'Walk'], ['Shift', 'Run'], ['V', 'View'], ['M', 'Map']],
  swim: [['WAD', 'Swim'], ['Shift', 'Faster'], ['C', 'Dive'], ['Space', 'Up'], ['V', 'View']],
  drive: [['W', 'Gas'], ['S', 'Brake'], ['Shift', 'Boost'], ['M', 'Map']],
  boat: [['W', 'Throttle'], ['S', 'Brake, astern'], ['Shift', 'Faster'], ['V', 'View'], ['R', 'Back to the mooring']],
  pigeon: [['W', 'Climb'], ['S', 'Land'], ['Shift', 'Dive'], ['Tab', 'Return']],
};
const CSS = `
.trip { display: none }
.fps { position: absolute; top: 0; left: 22px; width: 58px; background: #14161ad9; border-radius: 0 0 5px 5px; font: 700 12px/16px var(--font-sans); font-variant-numeric: tabular-nums; text-align: center }
.meter { position: absolute; left: 22px; top: 20px; background: #0c0d0f; border: 2px solid #2b2d31; border-radius: 7px; padding: 8px 13px 9px; box-shadow: 0 4px 16px #0007; font-variant-numeric: tabular-nums; min-width: 178px }
.meter .eur { font: 700 32px/1 var(--font-sans); letter-spacing: -.035em; color: #ffb21e; text-shadow: 0 0 10px #ff8a0066; display: flex; justify-content: space-between; align-items: baseline } .meter .eur small { font-size: 17px; color: #b98a3a }
.meter .sub { display: flex; justify-content: space-between; font: 700 15px/1 var(--font-sans); color: #ff5a4a; margin-top: 6px } .meter .sub span:last-child { color: #8fd6a4 }
.meter.up .eur { animation: jump .5s } @keyframes jump { 0%, 100% { transform: none } 30% { transform: scale(1.12); color: #fff } }
.points { position: absolute; left: 24px; top: 104px; font: 700 25px/1 var(--font-sans); text-shadow: 0 2px 8px #000b, 0 0 2px #000; font-variant-numeric: tabular-nums; display: flex; align-items: center; gap: 10px } .points small { font-size: 16px; opacity: .85 }
.heat { display: inline-flex; gap: 2px; font-size: 21px; color: #6fb4ff } .heat i { font-style: normal; opacity: .22 } .heat i.on { opacity: 1; animation: blue .7s infinite alternate } @keyframes blue { to { color: #ff5a4a } }
.spec { position: absolute; left: 24px; top: 138px; width: 176px; height: 9px; background: #0c0d0fbb; border: 1.5px solid #f7f5ee99; border-radius: 5px; overflow: hidden } .spec i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #2456a6, #1f7a8c, #3b8b5a, #f2b632, #d1495b) ; background-size: 176px 100% }
.spec.full { box-shadow: 0 0 12px #f2b632 } .spec.full i { animation: glow .5s infinite alternate } @keyframes glow { to { filter: brightness(1.6) } }
.combo { position: absolute; left: 50%; bottom: 17%; transform: translateX(-50%); text-align: center; width: max-content; max-width: min(860px, calc(100vw - 40px)); text-shadow: 0 2px 8px #000c, 0 0 3px #000 } .combo b { display: block; font: 700 24px/1.12 var(--font-sans); text-transform: uppercase; letter-spacing: .01em } .combo b em { font-style: normal; color: #ffd23a } .combo b s { text-decoration: none; opacity: .55; margin: 0 5px }
.combo span { display: block; font: 700 38px/1 var(--font-sans); font-variant-numeric: tabular-nums; margin-top: 3px } .combo span u { text-decoration: none; color: #ffb21e }
.combo.won { animation: won 1.1s forwards } .combo.won span { color: #ffd23a } @keyframes won { 0% { transform: translateX(-50%) scale(1.16) } 14%, 60% { transform: translateX(-50%); opacity: 1 } 100% { transform: translate(-50%, -34px); opacity: 0 } }
.combo.gone { animation: gone .9s forwards; color: #ff6a5a } .combo.gone span { text-decoration: line-through } @keyframes gone { 0% { transform: translateX(-50%) } 10% { transform: translateX(-52%) rotate(-1.5deg) } 20% { transform: translateX(-48%) rotate(1.5deg) } 45% { opacity: 1; transform: translateX(-50%) } 100% { opacity: 0; transform: translate(-50%, 46px) rotate(4deg) } }
.bal { position: absolute; background: #0c0d0fcc; border: 2px solid #f7f5ee; border-radius: 8px; overflow: hidden } .bal::before { content: ''; position: absolute; inset: 0 } .bal i { position: absolute; background: #fff; box-shadow: 0 0 0 1.5px #101010; border-radius: 3px }
.bal.v { left: calc(50% + 150px); top: 33%; width: 22px; height: 200px } .bal.v::before { background: linear-gradient(#c8102e, #f2b632 24%, #3b8b5a 42% 58%, #f2b632 76%, #c8102e) } .bal.v i { left: -1px; right: -1px; height: 9px; margin-top: -4px }
.bal.h { left: 50%; top: 23%; width: 230px; height: 22px; margin-left: -115px } .bal.h::before { background: linear-gradient(90deg, #c8102e, #f2b632 24%, #3b8b5a 42% 58%, #f2b632 76%, #c8102e) } .bal.h i { top: -1px; bottom: -1px; width: 9px; margin-left: -4px }
.pops { position: absolute; left: 50%; top: 29%; transform: translateX(-50%); display: grid; justify-items: center; gap: 4px } .pops div { font: 700 29px/1.05 var(--font-sans); text-transform: uppercase; text-shadow: 0 2px 8px #000c, 0 0 3px #000; white-space: nowrap; animation: pop 1.7s forwards } .pops div em { font-style: normal; color: #ffd23a; margin-left: 9px } .pops div.bad em { color: #ff6a5a } .pops div.gap { background: var(--paper); color: #101010; text-shadow: none; padding: 7px 14px 5px; border: 2px solid #101010; outline: 3px solid var(--paper) } .pops div.gap em { color: var(--red) } .pops div small { display: block; font: 600 15px/1.2 var(--font-sans); text-transform: none; text-align: center }
@keyframes pop { 0% { transform: scale(1.5); opacity: 0 } 8% { transform: none; opacity: 1 } 78% { opacity: 1 } 100% { opacity: 0; transform: translateY(-14px) } }
.task { position: absolute; left: 22px; top: 164px; width: 262px; background: #14161acc; padding: 10px 14px 11px; font-size: 15px; line-height: 1.25; font-variant-numeric: tabular-nums } .task h4 { margin: 0 0 5px; font: 700 17px/1.1 var(--font-sans); text-transform: uppercase; color: #ffd23a } .task ul { list-style: none; margin: 0; padding: 0 } .task li { padding: 2px 0 2px 19px; position: relative } .task li::before { content: '○'; position: absolute; left: 0; opacity: .7 } .task li.ok { opacity: .55; text-decoration: line-through } .task li.ok::before { content: '●'; color: #8fd6a4; opacity: 1 } .task .bar { height: 7px; background: #fff3; margin-top: 7px } .task .bar i { display: block; height: 100%; background: #ffb21e } .task .word { font: 700 22px/1 var(--font-sans); letter-spacing: .22em; margin: 3px 0 5px } .task .word s { text-decoration: none; opacity: .28 } .task .word b { color: #ffd23a }
.runtime { position: absolute; left: 50%; top: 20px; transform: translateX(-50%); background: var(--paper); color: #101010; border: 2px solid #101010; outline: 3px solid var(--paper); padding: 5px 18px 2px; font: 700 40px/1 var(--font-sans); font-variant-numeric: tabular-nums; text-align: center } .runtime small { display: block; font-size: 14px; color: var(--red); text-transform: uppercase; line-height: 1.2 } .runtime.late { color: var(--red) }
#ui:has(.runtime:not(.off)) .toast { display: none } #ui:has(.runtime:not(.off)) .goal { visibility: hidden }
.task kbd, .markhint kbd { font: 700 16px/1 var(--font-sans); display: inline-block; min-width: 30px; background: var(--paper); color: var(--ink); border-radius: 6px; padding: 8px 9px; margin: 0 3px; border-bottom: 3px solid #b9b3a2 }
.quick-keys { position: absolute; bottom: 20px; left: 50%; transform: translateX(-50%); display: flex; gap: 13px; padding: 5px 10px; background: #10131bd1; border-radius: 6px; font: 500 12px/16px var(--font-sans); white-space: nowrap }
.quick-keys kbd { font: 600 11px/14px var(--font-sans); border: 1px solid #fff7; border-radius: 3px; padding: 0 3px; margin-right: 4px }
#ui.flying .quick-keys { left: 41% }
#ui:is(.aiming,.posting,.post-scene) .quick-keys { display: none }
@media (pointer: coarse), (max-width: 900px) { .quick-keys { display: none } }
#ui:has(.tut:not(.off)) .pops { top: 34% } #ui:has(.tut:not(.off)) .toast { display: none } #ui:has(.tut:not(.off)) .bal.v { top: 40% } #ui:has(.tut:not(.off)) .bal.h { top: 35% } #ui:has(.tut:not(.off)) :is(.hint, .task) { opacity: 0 }
.play-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)) } .play-list button { width: 100%; height: 100%; text-align: left; background: #ebe7db; padding: 12px 14px; border-left: 6px solid #b9b3a2 } .play-list button:hover { background: #ded9ca } .play-list b { display: block; font-size: 17px } .play-list span { display: block; font-size: 14px; color: #55524a } .play-list .done button { border-color: #d3a012 }
.result { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(480px, calc(100vw - 32px)); background: var(--paper); color: var(--ink); padding: 20px 24px 22px; box-shadow: 0 12px 44px #0009; pointer-events: auto } .result h2 { margin: 0; font: 700 30px/1 var(--font-sans); text-transform: uppercase } .result .big { font: 700 54px/1.05 var(--font-sans); letter-spacing: -.04em; color: var(--red); font-variant-numeric: tabular-nums } .result .big small { font-size: 18px; color: #55524a; margin-left: 10px } .result ul { list-style: none; margin: 8px 0 14px; padding: 0; font-size: 15px } .result li { padding: 3px 0 3px 22px; position: relative; color: #55524a } .result .note { margin: 8px 0 4px; padding: 6px 0; border-top: 2px solid var(--ink); border-bottom: 1px solid var(--ink); font: 700 16px/1.2 var(--font-sans); text-transform: uppercase } .result li::before { content: '○'; position: absolute; left: 0 } .result li.ok { color: var(--ink); font-weight: 600 } .result li.ok::before { content: '●'; color: #2b7a4b } .result li.new { color: var(--red) } .result .go { display: grid; grid-template-columns: 1fr 1fr; gap: 8px } .result .go button { height: 46px; background: #e2ded2; font-weight: 600; color: var(--ink) } .result .go .main { background: var(--red); color: #fff }
@media (max-width: 1000px) { .task { width: 214px; font-size: 13px } .combo b { font-size: 19px } .combo span { font-size: 30px } .bal.v { left: calc(50% + 96px); height: 160px } .runtime { font-size: 32px } }
@media (max-width: 860px), (max-height: 560px) { .taxi-app { margin-top: 8px } }
@media (max-width: 760px), (max-height: 560px) { .post-route { margin-top: 10px } }
@media (max-width: 640px) { .car-radio { margin-top: 8px } }
@media (max-height: 560px) { .beak, .wanted { margin-top: 10px } }
@media (max-width: 640px), (max-height: 560px) {
  .fps { left: 12px } #ui:is(.strolling, .driving) .missions { margin-top: 8px }
  .meter { left: 12px; min-width: 128px; padding: 6px 9px } .meter .eur { font-size: 24px } .points { left: 14px; top: 86px; font-size: 20px } .spec { left: 14px; top: 112px; width: 128px } .task { left: 12px; top: 130px; width: 176px } .combo { bottom: 25% }
}
@media (prefers-reduced-motion: reduce) { .combo.won, .combo.gone, .pops div, .heat i.on, .spec.full i { animation-duration: 1.7s; animation-iteration-count: 1 } }
`;
const el = (c, h, p, t = 'div') => { const e = document.createElement(t); e.className = c; if (h) e.innerHTML = h; p.append(e); return e; };
export const num = n => Math.round(n).toLocaleString('en-US'), km = m => (Math.max(0, m) / 1000).toFixed(1), esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export class Hud {
  constructor(root) {
    el('', '', document.head, 'style').textContent = CSS; this.root = root; const r = root;
    this.fps = el('fps off', '', r);
    this.quickKeys = el('quick-keys off', '', r);
    this.meter = el('meter off', '<div class="eur"><b>0.40</b><small>€</small></div><div class="sub"><span></span></div>', r); this.pts = el('points off', '<b>0</b><small>points</small><span class="heat"><i>★</i><i>★</i><i>★</i></span>', r); this.spec = el('spec off', '<i></i>', r);
    this.combo = el('combo off', '<b></b><span></span>', r); this.bal = el('bal v off', '<i></i>', r); this.pops = el('pops', '', r); this.task = el('task off', '', r); this.clock = el('runtime off', '', r); this.tut = el('tut off', '', r); this.instruction = el('', '', this.tut); this.instruction.setAttribute('role', 'status'); this.skip = el('', '<span>Enter</span> Skip', this.tut, 'button'); this.skip.setAttribute('aria-label', 'Skip tutorial'); this.skip.setAttribute('aria-keyshortcuts', 'Enter'); this.card = el('result keep off', '', r); this.card.setAttribute('role', 'dialog'); this.card.setAttribute('aria-label', 'Result of the run'); this.meter.setAttribute('aria-label', 'Meter'); this.now = {}; this.shown = 0;
  }
  /** Writes only what changed: the page is laid out again as seldom as possible. */
  set(k, e, v, how = 'textContent') { if (this.now[k] === v) return false; this.now[k] = v; e[how] = v; return true; }
  show(e, on) { const k = !on; if (e._off !== k) { e._off = k; e.classList.toggle('off', k); } }
  frameRate(fps) { this.set('fps', this.fps, `${fps} FPS`); }
  riding(on) { for (const e of [this.fps, this.meter, this.pts, this.spec]) this.show(e, on); if (!on) { for (const e of [this.combo, this.bal, this.task, this.clock, this.tut, this.quickKeys]) this.show(e, false); } }
  hire(min, fines) { const f = fare(min, fines).toFixed(2); if (this.set('eur', this.meter.querySelector('b'), f) && this.f0 && f !== this.f0) { this.meter.classList.remove('up'); void this.meter.offsetWidth; this.meter.classList.add('up'); this.onfare?.(); } this.f0 = f; const s = this.meter.querySelectorAll('span'); this.set('min', s[0], hours(min) + ' h'); this.meter.title = mine().tariff ? `Goes up every minute` : `Goes up in ${Math.ceil(left(min))} minutes of the city`; }
  points(S, dt) { this.shown = S.total - this.shown > 0 ? Math.min(S.total, this.shown + Math.max(1, (S.total - this.shown) * dt * 9)) : S.total; this.set('pts', this.pts.firstChild, num(this.shown)); const w = Math.round(S.special * 100); if (this.now.sp !== w) { this.now.sp = w; this.spec.firstChild.style.width = w + '%'; } if (this.now.full !== S.full) { this.now.full = S.full; this.spec.classList.toggle('full', S.full); } }
  heat(n) { if (this.now.heat === n) return; this.now.heat = n; this.pts.querySelectorAll('.heat i').forEach((e, i) => e.classList.toggle('on', i < n)); }
  chain(S) { const c = this.combo; if (!S.items.length) { if (this.live) { this.live = false; if (!this.ended) this.show(c, false); } return; } if (!this.live) { this.live = true; this.ended = false; clearTimeout(this.ct); c.className = 'combo'; c._off = false; } const L = S.items, cut = L.length > 7 ? L.slice(-7) : L; this.set('names', c.firstChild, (cut.length < L.length ? '… <s>+</s> ' : '') + cut.map(i => i.special || i.gap ? `<em>${esc(i.name)}</em>` : esc(i.name)).join('<s>+</s>'), 'innerHTML'); this.set('val', c.lastChild, L.length > 1 ? `${num(S.base)} <u>× ${L.length}</u>` : num(S.base), 'innerHTML'); }
  end(d, won) { const c = this.combo; if (!d?.n) return; this.live = false; this.ended = true; if (d.n === 1 && d.points < 45 && won) { this.show(c, false); return; } c.className = 'combo ' + (won ? 'won' : 'gone'); c._off = false; this.now.val = null; c.lastChild.textContent = (won ? '+' : '') + num(d.points); clearTimeout(this.ct); this.ct = setTimeout(() => { if (!this.live) this.show(c, false); }, 1100); }
  /** The balance bar: v from -1 to 1; up: it stands (wheelie), else it lies (grind) */
  balance(on, v = 0, up = true) { const b = this.bal; this.show(b, on); if (!on) return; const k = up ? 'bal v' : 'bal h'; if (this.now.bk !== k) { this.now.bk = k; b.className = k; } const p = ((1 + v) * 50).toFixed(1) + '%', i = b.firstChild; if (up) { i.style.top = (100 - parseFloat(p)) + '%'; i.style.left = ''; } else { i.style.left = p; i.style.top = ''; } }
  pop(text, pts, o = {}) { while (this.pops.children.length > 2) this.pops.firstChild.remove(); const e = el(o.gap ? 'gap' : pts < 0 ? 'bad' : '', `${esc(text)}${pts ? `<em>${pts > 0 ? '+' : '−'}${num(Math.abs(pts))}</em>` : ''}${o.note ? `<small>${esc(o.note)}</small>` : ''}`, this.pops); setTimeout(() => e.remove(), 1700); }
  /** A task at the left: { title, word: [[letter, got]], list: [[text, done]], text, k: 0..1 } or null */
  todo(t) { if (!t) return this.show(this.task, false); const h = `<h4>${esc(t.title)}</h4>` + (t.word ? `<div class="word">${t.word.map(([c, g]) => g ? `<b>${c}</b>` : `<s>${c}</s>`).join('')}</div>` : '') + (t.list ? `<ul>${t.list.map(([x, ok]) => `<li${ok ? ' class="ok"' : ''}>${esc(x)}</li>`).join('')}</ul>` : '') + (t.text ? `<div>${esc(t.text)}</div>` : '') + (t.k !== undefined ? `<div class="bar"><i style="width:${(t.k * 100).toFixed(0)}%"></i></div>` : ''); this.set('task', this.task, h, 'innerHTML'); this.show(this.task, true); }
  /** The card at the end of a run: d { name, medal, score, unit (written before the score), best, record, goals: [[text, done, new]], note (a line under the title) }, or null to hide it. */
  result(d, again, away) { this.show(this.card, !!d); if (!d) return; this.card.innerHTML = `<h2>${esc(d.name)}${d.medal ? `: ${d.medal}` : ''}</h2>${d.note ? `<p class="note">${esc(d.note)}</p>` : ''}<div class="big">${d.unit || ''}${num(d.score)}<small>${d.record ? 'your best' : 'best ' + (d.unit || '') + num(d.best)}</small></div><ul>${d.goals.map(([t, ok, fresh]) => `<li class="${ok ? 'ok' : ''}${fresh ? ' new' : ''}">${esc(t)}</li>`).join('')}</ul><div class="go"><button class="main">Again (Enter)</button><button>Ride on</button></div>`; const b = this.card.querySelectorAll('button'); b[0].onclick = again; b[1].onclick = away; }
  timer(s, sub) { this.show(this.clock, s !== null); if (s === null) return; const n = Math.ceil(s); this.set('clk', this.clock, `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}<small>${esc(sub)}</small>`, 'innerHTML'); this.clock.classList.toggle('late', s < 10); }
  shortcuts(mode) {
    const keys = SHORTCUTS[mode];
    this.show(this.quickKeys, !!keys);
    if (!keys || this.shortcutMode === mode) return;
    this.shortcutMode = mode;
    this.quickKeys.innerHTML = keys.map(([key, action]) => `<span><kbd>${key}</kbd>${action}</span>`).join('');
  }
  teach(t) {
    if (!t) return this.show(this.tut, false);
    const count = t.step ? `<span>${t.step} / ${t.total}</span>` : '';
    const segments = t.step ? `<div class="segments">${'<i></i>'.repeat(t.total)}</div>` : '';
    const changed = this.set('tut', this.instruction, `<b>${count}${esc(t.title)}</b>${segments}<p>${t.text}</p>${t.small ? `<small>${t.small}</small>` : ''}`, 'innerHTML');
    if (t.step) {
      if (changed) {
        const bars = this.instruction.querySelector('.segments').children;
        for (let i = 0; i < t.step - 1; i++) bars[i].className = 'filled';
        this.currentBar = bars[t.step - 1];
      }
      this.currentBar.style.setProperty('--progress', `${Math.min(1, t.k || 0) * 100}%`);
    }
    this.tut.classList.toggle('yes', !!t.done);
    this.show(this.tut, true);
  }
}
