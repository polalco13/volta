/** The lettering of races and chases: narrow, heavy, leaning forward. */
export const FAST = `"Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", "Helvetica Neue", var(--font-sans)`;
const CSS = `
@media (max-width: 640px) {
  #ui.chasing .dispatch { top: auto; bottom: 326px; padding: 5px 9px }
  #ui.chasing .pursuit { bottom: 242px }
  #ui.chasing .pursuit :is(.row,.ends) { margin: 0 }
  #ui.chasing .pursuit .row b { font-size: 20px }
  #ui.chasing .pursuit .cops i { width: 15px }
  #ui.chasing .pursuit .gauge { height: 15px }
}
@media (max-height: 560px) {
  #ui.chasing .pursuit { bottom: 12px; width: 42vw }
  #ui.chasing .pursuit .cops i { width: 12px }
}
.pursuit { position: absolute; left: 50%; bottom: 26px; transform: translateX(-50%); width: min(520px, calc(100vw - 560px)); min-width: 330px; color: #f4efdc; font-family: ${FAST}; text-shadow: 0 2px 6px #000c; font-variant-numeric: tabular-nums; pointer-events: none }
.pursuit .row { display: flex; align-items: flex-end; justify-content: space-between; font: italic 800 19px/1 ${FAST}; letter-spacing: .02em; text-transform: uppercase; padding: 0 6px 7px } .pursuit .row b { font-size: 30px; letter-spacing: 0 } .pursuit .row small { display: block; font: 700 11px/1 ${FAST}; letter-spacing: .12em; opacity: .7; margin-bottom: 4px } .pursuit .row > :last-child { text-align: right }
.pursuit .cops { display: flex; gap: 4px; justify-content: center; align-items: center; height: 22px } .pursuit .cops i { width: 24px; height: 13px; border-radius: 6px 6px 3px 3px; background: linear-gradient(90deg, #e2281c 50%, #2e6bff 50%); box-shadow: 0 0 9px #2e6bff88; animation: cops .42s steps(2) infinite } .pursuit .cops i:nth-child(2n) { animation-delay: .21s } .pursuit .cops i.none { background: #fff2; box-shadow: none; animation: none } @keyframes cops { 50% { background: linear-gradient(90deg, #2e6bff 50%, #e2281c 50%); box-shadow: 0 0 9px #ff3a2a88 } }
.pursuit .gauge { position: relative; height: 24px; background: #0b0c0ed9; border: 2px solid #c9b98a; transform: skewX(-14deg); overflow: hidden; box-shadow: 0 3px 16px #000a, inset 0 0 12px #000 } .pursuit .gauge::before { content: ''; position: absolute; left: 50%; top: 0; bottom: 0; width: 2px; background: #f4efdc; z-index: 2 } .pursuit .gauge i { position: absolute; top: 2px; bottom: 2px } .pursuit .gauge .bust { right: 50%; background: linear-gradient(270deg, #ff9a2e, #e01414); box-shadow: 0 0 16px #ff2a1a } .pursuit .gauge .free { left: 50%; background: linear-gradient(90deg, #6fd0ff, #1f6cff); box-shadow: 0 0 16px #2f8dff }
.pursuit.search .gauge::before { display: none } .pursuit.search .gauge .free { left: 2px; background: linear-gradient(90deg, #2b5fae, #8fe3ff) } .pursuit.search.safe .gauge .free { background: linear-gradient(90deg, #1b8f5a, #a4f5b8) }
.pursuit .ends { display: flex; justify-content: space-between; font: italic 800 14px/1 ${FAST}; letter-spacing: .1em; text-transform: uppercase; padding: 6px 4px 0 } .pursuit .ends .l { color: #ff6a4a } .pursuit .ends .r { color: #7cc4ff } .pursuit .ends .on { animation: blinkbar .3s steps(2) infinite } @keyframes blinkbar { 50% { opacity: .25 } }
.wanted { position: absolute; left: 26px; top: 22px; color: #f4efdc; font-family: ${FAST}; text-shadow: 0 2px 6px #000c; font-variant-numeric: tabular-nums } .wanted h4 { margin: 0; font: italic 800 15px/1 ${FAST}; letter-spacing: .16em; text-transform: uppercase; color: #ffb62e } .wanted .x { font: italic 900 66px/.9 ${FAST}; margin: 3px 0 5px -2px } .wanted .x span { font-size: 38px; color: #ffb62e } .wanted p { margin: 0; font: italic 800 23px/1.12 ${FAST} } .wanted p small { font: 700 11px/1 ${FAST}; letter-spacing: .12em; text-transform: uppercase; opacity: .7; margin-left: 8px }
.wanted .air { position: absolute; top: 21px; left: 80px; white-space: nowrap; background: #0b0c0ed9; padding: 4px 7px; border-left: 3px solid currentColor; color: #ffcc57; font: italic 800 16px/1.1 ${FAST} } .wanted .air.lost { color: #89e4ff } .wanted .air b { display: block; color: #f4efdc }
#ui.racing.chasing .wanted .air { left: auto; right: 80px }
@media (max-width: 640px), (max-height: 560px) { .wanted .air { top: 16px; left: 58px; padding: 3px 4px; font-size: 13px } }
@media (max-width: 1000px), (max-height: 560px) { #ui.racing.chasing .wanted .air { top: 16px; right: 58px; padding: 3px 4px; font-size: 13px } }
.trap-count { position: absolute; transform: translate(-50%, -100%) skewX(-14deg); pointer-events: none; display: flex; padding: 4px 6px; gap: 3px; background: #0b0c0ed9; border-bottom: 2px solid #ff4836 } .trap-count i { width: 7px; height: 13px; background: #ffefad; box-shadow: 0 0 7px #ffac2d }
.wanted .pips { display: flex; gap: 4px; margin-bottom: 9px } .wanted .pips i { width: 27px; height: 8px; background: #0009; border: 1.5px solid #c9b98a99; transform: skewX(-18deg) } .wanted .pips i.on { background: linear-gradient(#ffd25a, #ff7a1a); box-shadow: 0 0 10px #ff8a1a }
.shout { position: absolute; left: 50%; top: 27%; transform: translateX(-50%); text-align: center; white-space: nowrap; font: italic 900 46px/1 ${FAST}; text-transform: uppercase; letter-spacing: .01em; color: #fff6dc; text-shadow: 0 3px 0 #0008, 0 0 24px #ff9a2e99, 0 2px 14px #000c } .shout small { display: block; font: italic 800 25px/1.1 ${FAST}; color: #ffc34a; margin-top: 4px; text-transform: none } .shout.go { animation: shout 2.2s forwards } .shout.warn { color: #ff5a3c } @keyframes shout { 0% { opacity: 0; transform: translateX(-50%) scale(2.1) skewX(-10deg) } 9% { opacity: 1; transform: translateX(-50%) } 80% { opacity: 1; transform: translateX(-50%) } 100% { opacity: 0; transform: translateX(-46%) } }
.dispatch { position: absolute; left: 50%; top: 24px; transform: translateX(-50%); max-width: min(620px, calc(100vw - 620px)); min-width: 300px; background: linear-gradient(90deg, #0a0f1cd9, #101a30d9); border-left: 4px solid #2e6bff; padding: 9px 16px 10px 13px; font: 600 15px/1.3 var(--font-sans); color: #dfe9ff } .dispatch b { display: block; font: 800 11px/1 ${FAST}; letter-spacing: .16em; text-transform: uppercase; color: #7fa8ff; margin-bottom: 4px } .dispatch b::after { content: ''; display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #ff4a3a; margin-left: 8px; animation: blinkbar .5s steps(2) infinite }
.verdict { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; background: linear-gradient(#0006, #000c 45%, #0006); color: #f4efdc; font-family: ${FAST}; pointer-events: auto } .verdict h2 { margin: 0; font: italic 900 clamp(70px, 13vw, 172px)/.84 ${FAST}; letter-spacing: -.02em; text-transform: uppercase; animation: slam .42s cubic-bezier(.2, 1.4, .4, 1) } .verdict.lost h2 { color: #e81d14; text-shadow: 0 0 44px #ff2a1a88, 0 5px 0 #3a0502 } .verdict.won h2 { color: #ffcf4a; text-shadow: 0 0 44px #ffae2a77, 0 5px 0 #4a2a02 } @keyframes slam { from { transform: scale(3); opacity: 0 } }
.verdict table { margin: 20px 0 4px; border-collapse: collapse; font: italic 800 21px/1 ${FAST}; min-width: min(440px, 88vw); font-variant-numeric: tabular-nums } .verdict td { padding: 7px 14px; border-bottom: 1px solid #c9b98a44 } .verdict td:last-child { text-align: right; color: #ffcf4a } .verdict tr.sum td { font-size: 31px; border: 0; padding-top: 13px } .verdict button { margin-top: 16px; pointer-events: auto; font: italic 800 19px/1 ${FAST}; text-transform: uppercase; letter-spacing: .05em; padding: 13px 26px; border-radius: 0; background: #ffb62e; color: #14110a; transform: skewX(-10deg) }
#ui:is(.chasing, .racing) :is(.top, .moment) { opacity: 0; pointer-events: none } #ui.chasing .roadsign.on { display: none } #ui:is(.chasing, .racing):not(.touch) .swap { display: none } #ui.chasing .toast { top: 100px } #ui:is(.chasing, .racing) .gps-mini { border-color: #c9b98a; border-radius: 10px; background: #1b2230 } #ui:is(.chasing, .racing) .plate { background: #0b0c0ed9; color: #f4efdc; font: italic 800 16px/28px ${FAST}; border-radius: 0; transform: skewX(-8deg) }
@media (max-width: 1000px) { .pursuit { width: min(420px, calc(100vw - 40px)); min-width: 0; bottom: 200px } .dispatch { max-width: calc(100vw - 330px); min-width: 0; font-size: 13px } .shout { font-size: 34px } } @media (max-width: 640px) { .dispatch { top: auto; bottom: 280px; max-width: calc(100vw - 32px); width: calc(100vw - 32px) } .wanted .x { font-size: 44px } .wanted p { font-size: 17px } .shout { white-space: normal; width: 92vw } }
@media (max-height: 560px) { .pursuit { bottom: 12px; width: min(330px, calc(100vw - 520px)); min-width: 220px } .wanted { top: 10px; left: 14px } .wanted .x { font-size: 38px } .shout { font-size: 30px; top: 26% } } @media (prefers-reduced-motion: reduce) { .shout.go, .verdict h2, .pursuit .cops i, .pursuit .ends .on, .dispatch b::after { animation-duration: 2.2s; animation-iteration-count: 1 } .shout.go { animation-name: none } }`;
const el = (tag, name, html, into) => { const e = document.createElement(tag); e.className = name; if (html) e.innerHTML = html; into.append(e); return e; }, safe = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), num = n => Math.round(n).toLocaleString('en-US'), clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** What a chase writes on the screen: how close they are to an arrest or an escape, how hot it is, what the radio says, and the result. */
export class ChaseBoard {
  constructor(root) {
    this.root = root; el('style', '', CSS, document.head); this.bar = el('div', 'pursuit off', '<div class="row"><div><small>Pursuit</small><b></b></div><div class="cops"></div><div><small>Backup</small><b></b></div></div><div class="gauge"><i class="bust"></i><i class="free"></i></div><div class="ends"><span class="l">Busted</span><span class="r">Evade</span></div>', root); this.left = el('div', 'wanted off', '<h4>Heat</h4><div class="x"></div><div class="pips"><i></i><i></i><i></i><i></i><i></i></div><p class="bounty"></p><p class="cost"></p>', root);
    this.air = el('div', 'air off', '', this.left); this.notches = el('div', 'trap-count off', '', root);
    this.word = el('div', 'shout off', '', root); this.word.setAttribute('role', 'status'); this.talk = el('div', 'dispatch off', '', root); this.end = el('div', 'verdict off', '', root); this.end.setAttribute('role', 'dialog'); this.end.setAttribute('aria-label', 'Result of the chase'); this.now = {}; this.t = 0;
    const [time, cops, back] = this.bar.querySelector('.row').children; Object.assign(this, { time: time.lastChild, cops, back: back.lastChild, bust: this.bar.querySelector('.bust'), free: this.bar.querySelector('.free'), l: this.bar.querySelector('.l'), r: this.bar.querySelector('.r'), x: this.left.querySelector('.x'), pips: [...this.left.querySelectorAll('.pips i')], bounty: this.left.querySelector('.bounty'), cost: this.left.querySelector('.cost') });
  }
  open(on) { this.root.classList.toggle('chasing', on); this.bar.classList.toggle('off', !on); this.left.classList.toggle('off', !on); }
  set(k, e, v, how = 'textContent') { if (this.now[k] !== v) { this.now[k] = v; e[how] = v; } }
  step(dt, C) {
    if ((this.t += dt) < .08 || !C.on || C.state === 'called') return; this.t = 0; const search = C.state === 'search', safe = search && !!C.hidden, n = Math.floor(C.heat), alive = C.units.filter(u => !u.dead).length, back = C.backup; this.set('mode', this.bar, `pursuit${search ? ' search' : ''}${safe ? ' safe' : ''}`, 'className');
    this.set('time', this.time, clock(C.t)); this.set('cops', this.cops, Array.from({ length: C.level.cars }, (_, i) => `<i${i < alive ? '' : ' class="none"'}></i>`).join(''), 'innerHTML'); this.set('back', this.back, back === null ? '–' : `0:${String(Math.ceil(back)).padStart(2, '0')}`);
    this.bust.style.width = search ? 0 : `${(C.caught * 50).toFixed(1)}%`; this.free.style.width = search ? `calc(${(C.cool / C.level.search * 100).toFixed(1)}% - 4px)` : `${(Math.min(1, C.evade / C.level.evade) * 50).toFixed(1)}%`; this.set('l', this.l, search ? 'Cooldown' : 'Busted'); this.set('r', this.r, search ? safe ? 'Hidden' : 'Stay out of sight' : 'Evade'); this.set('lc', this.l, C.caught > .3 && !search ? 'l on' : 'l', 'className');
    this.set('x', this.x, `<span>×</span>${n}`, 'innerHTML'); this.pips.forEach((p, i) => this.set('pip' + i, p, i < n ? 'on' : '', 'className')); this.set('bounty', this.bounty, `${num(C.bounty)}<small>Bounty</small>`, 'innerHTML'); this.set('cost', this.cost, `€${num(C.cost)}<small>Cost to the city</small>`, 'innerHTML');
  }
  helicopter(left, sees) {
    this.set('airMode', this.air, left ? sees ? 'air' : 'air lost' : 'air off', 'className');
    this.set('air', this.air, left ? `<b>Helicopter</b>${sees ? 'In sight' : 'Lost'} · ${Math.ceil(left)}s` : '', 'innerHTML');
  }
  trap(count, x, y) {
    this.set('notches', this.notches, '<i></i>'.repeat(count), 'innerHTML');
    this.set('trapMode', this.notches, count ? 'trap-count' : 'trap-count off', 'className');
    if (!count) return;
    this.notches.style.left = `clamp(54px, ${x}%, calc(100% - 54px))`;
    this.notches.style.top = `clamp(30px, ${y}%, calc(100% - 30px))`;
  }
  /** Large words in the middle, for a moment. */
  flash(text, small = '', kind = '') { const w = this.word; w.className = 'shout'; w.innerHTML = safe(text) + (small ? `<small>${safe(small)}</small>` : ''); void w.offsetWidth; w.className = `shout go ${kind}`; clearTimeout(this.wt); this.wt = setTimeout(() => w.className = 'shout off', 2200); }
  level(n) { this.flash(`Heat level ${n}`, ['', '', 'Roadblocks', 'More cars, more roadblocks', 'Spike strips', 'Everybody'][n], 'warn'); }
  radio(text) { this.talk.classList.toggle('off', !text); if (text) this.talk.innerHTML = `<b>Guàrdia Urbana, channel 3</b>${safe(text)}`; }
  /** r: { won, time, bounty, total, record, fine, money, heat, cost, cars, down, traps, blocks, spikes }; null closes it. */
  result(r, go) {
    this.shown = !!r; this.end.className = `verdict ${r ? r.won ? 'won' : 'lost' : 'off'}`; if (!r) return; const row = (a, b, c = '') => `<tr class="${c}"><td>${a}</td><td>${b}</td></tr>`;
    this.end.innerHTML = `<h2>${r.won ? 'Escaped' : 'Busted'}</h2><table>${row('Length of the pursuit', clock(r.time)) + row('Heat level', '×' + r.heat) + row('Police cars involved', r.cars) + row('Police cars disabled', r.down) + (r.traps ? row('Crushed by traps', r.traps) : '') + row('Roadblocks passed', r.blocks) + row('Cost to the city', '€' + num(r.cost)) + (r.won ? row(r.record ? 'Bounty, your best' : 'Bounty', num(r.bounty), 'sum') : row('Fine', '€' + num(r.fine), 'sum'))}</table><button>${r.won ? 'Drive on' : 'To the station'} (Enter)</button>`; this.end.querySelector('button').onclick = go;
  }
}
