// The Festa Major of Sant Fèlix, played act by act from the page Festa of the menu. While it is off the town is as on any other day; while it is on the parts that dress the streets are up. An act is a file of its own (see `use`).
// What is real of it (days, places, order, beasts, dances) carries its source in docs/CITIES.md; that all of it can be lived on any day, one act after another, is INVENTED.
import { project } from '../city.js'; import { emit } from '../play/bus.js';
const el = (t, c, h, p) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; p.append(e); return e; };

/** While an act is played its own words have the picture to themselves. */
const CSS = '#ui.acting .missions { visibility: hidden } @media (max-width: 1180px) { #ui.acting :is(.gps-box, .purse) { visibility: hidden } }';
export class Festa {
  constructor(G) { Object.assign(this, { G, on: false, act: null, acts: [], dress: [] }); const S = this.saved = G.ui.saved.festa ||= { done: {} }; S.done ||= {}; document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); }
  /** An act: { id, order, name, when (the day and hour it has, in words), text, at: [lat, lon] or metres: [x, z], yaw in degrees, clock: 'morning' | 'noon' | 'golden' | 'night',
   *  need?() -> Promise: what it has to load, before the veil lifts; play(F) -> Promise<{ score 0..1, note, rows? } | null>: resolves when it is over, null if she walked away; stop(): ends it at once and clears everything away, may be called at any time, also twice }. */
  use(a) { const G = this.G; G.ui.town = Object.assign(G.ui.town || {}, { festa: q => this.page(q) }); /* no page before there is an act */ this.acts.push(a); this.acts.sort((p, q) => p.order - q.order); return a; }
  /** What stands in the streets while the feast is on: { up() -> Promise, down() }. */
  deck(d) { this.dress.push(d); if (this.on) d.up(); return d; }
  async begin() { if (this.on) return; this.on = true; this.was = this.G.ui.saved.clock; await Promise.all(this.dress.map(d => Promise.resolve(d.up()).catch(e => console.error('festa', e)))); emit('festa', { on: true }); }
  end() { if (!this.on) return; this.halt(); this.on = false; for (const d of this.dress) d.down(); if (this.was !== undefined) this.clock(this.was); emit('festa', { on: false }); }
  clock(k) { const A = this.G.play.A; if (this.G.ui.saved.clock !== k) A.when(k); }
  halt() { this.turn = (this.turn || 0) + 1; /* one that is still being set up gives up too */ const a = this.act; if (!a) return; this.set(null); a.stop(); }
  set(a) { this.act = a; this.G.ui.root.classList.toggle('acting', !!a); }
  /** Goes to an act and plays it: she is set down where it starts, at its hour. told(result or null): called at its end in place of the card. */
  async go(id, told) {
    const G = this.G, a = this.acts.find(q => q.id === id); if (!a || this.busy) return told?.(null); this.busy = true; this.halt(); const turn = this.turn, off = () => turn !== this.turn; G.play.A.resume();
    try { await this.begin(); await a.need?.(); if (off()) { this.busy = false; return told?.(null); } this.clock(a.clock); const [x, z] = a.metres || project(...a.at); await G.walk.land(x, z, (a.yaw || 0) * Math.PI / 180); } catch (e) { console.error('festa ' + id, e); this.busy = false; told?.(null); return G.ui.toast('Not today', 'This act could not be set up. Try again from the menu.', '', 4000); }
    this.busy = false; this.set(a); let r = null; G.ui.toast(a.name, a.when, '', 4200);
    try { r = await a.play(this); } catch (e) { console.error('festa ' + id, e); } if (this.act !== a || off()) return told?.(null); this.set(null); a.stop(); if (told) return told(r);
    if (!r) return G.ui.toast(a.name, 'It goes on without you. The menu, Festa, brings you back.', '', 3600); this.over(a, r);
  }
  over(a, { score = 1, note = '', rows = [] }) {
    const D = this.saved.done, first = D[a.id] === undefined, i = this.acts.indexOf(a), next = this.acts[i + 1]; D[a.id] = Math.max(D[a.id] || 0, Math.round(score * 100)); this.G.ui.save(); if (first) this.G.sound.found?.(); emit('festa', { act: a.id, score }); if (this.acts.every(q => D[q.id] !== undefined)) emit('vila', { id: 'festa' });
    this.G.foot.ask.show({ chat: true, sudden: true, who: 'Festa Major', title: a.name, text: note, rows, options: [...next ? [{ text: `On to: ${next.name}`, go: () => this.go(next.id) }] : [], { text: 'Once more', go: () => this.go(a.id) }, { text: 'Stay a while', go: () => {} }, { text: 'Back to an ordinary day', go: () => this.end() }] });
  }
  page(q) {
    const D = this.saved.done, n = this.acts.filter(a => D[a.id] !== undefined).length; el('p', '', 'The Festa Major of Sant Fèlix fills the last days of August. Here it waits for you all year: pick an act and you stand in the middle of it.', q);
    const row = el('div', 'row', `<span>${this.on ? 'The feast is on' : 'An ordinary day'}</span>`, q), b = el('button', '', this.on ? 'Take it all down' : 'Dress the town', row); b.onclick = () => { if (this.on) this.end(); else this.begin(); this.G.play.A.resume(); };
    el('h3', '', `The acts, ${n} of ${this.acts.length} lived`, q); const u = el('ul', 'play-list', '', q); for (const a of this.acts) { const k = el('button', '', '', el('li', D[a.id] !== undefined ? 'done' : '', '', u)); for (const [t, s] of [['b', a.name], ['span', a.text], ['span', `${a.when}${D[a.id] !== undefined ? `. Best ${D[a.id]} %` : ''}`]]) el(t, '', '', k).textContent = s; k.onclick = () => this.go(a.id); }
  }
}
