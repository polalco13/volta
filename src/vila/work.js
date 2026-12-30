// Jobs with wages in Vilafranca. A job is a place, somebody one asks there, and a shift of about two minutes that says how well it went; here it is paid, counted and promoted.
// Places and trades are real, employers and wages INVENTED. Volunteers (the castellers) are not a job.
// A shift: shift(level 0..3) -> Promise of { score 0..1, tips: euros, note: one line }, or null if she walked out.
import { project } from '../city.js'; import { emit } from '../play/bus.js'; import { MARKET, HARVEST, CELLAR, CLUB, CINEMA, GRILL } from '../cities/vilafranca-missions.js'; import { SHOPS } from './shops-list.js'; import { euro } from './purse.js';
/** Inside a sentence: Usher -> usher, DJ stays as it is. */
const low = t => /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
const GOOD = .6, STEPS = [0, 2, 5, 9]; // good shifts needed for each step up
export const TRADES = [
  { id: 'dj', name: 'Behind the decks', where: 'Casino, Rambla de Sant Francesc', at: CLUB.at, titles: ['Warm-up DJ', 'DJ on Fridays', 'Resident', 'The name on the poster'], pay: [24, 34, 48, 65], room: 'casino', who: 'The DJ', ask: 'My ears need a break. Two minutes, my records, your hands. Read the floor and come in on the beat.' },
  { id: 'cellar', name: 'In the cellar', where: 'Mastinell, among the vines', at: CELLAR.at, titles: ['Bottle turner', 'Cellar hand', 'Second in the cellar', 'Cellar master'], pay: [20, 28, 38, 52], room: 'cellar', who: 'The cellar master', ask: 'A rack to turn and a table of guests. An eighth of a turn each, and nobody loses an eye to a cork.' },
  { id: 'harvest', name: 'Grape harvest', where: 'The vines below Sant Pau', at: HARVEST.at, titles: ['Picker', 'Fast picker', 'Head of the row', 'Foreman'], pay: [18, 25, 34, 46], who: 'The foreman', ask: 'The dark ones in the box, the green ones on the vine. The sun does not wait and neither do I.' },
  { id: 'market', name: 'Market stall', where: 'Rambla de Sant Francesc', at: MARKET.to, metres: true, titles: ['Saturday help', 'Stallholder’s right hand', 'Seller', 'Stall of your own'], pay: [16, 23, 32, 44], who: 'At the stall', ask: 'I have to move the van. You sell, you give change, and you smile at my aunt whatever she says.' },
  { id: 'grill', name: 'At the grill', where: 'El Grill, Rambla de Nostra Senyora', at: GRILL.at, titles: ['Runner', 'Waiter', 'Grill cook', 'Head of the kitchen'], pay: [20, 28, 39, 54], room: 'grill', who: 'In the kitchen', ask: 'Full terrace and one cook short. Apron is on the hook.' },
  { id: 'cinema', name: 'At the cinema', where: 'Kubrick, Carrer del General Prim', at: CINEMA.at, titles: ['Box office', 'Usher', 'Projectionist', 'Programmer'], pay: [18, 25, 35, 48], room: 'cinema', who: 'At the box office', ask: 'Tickets first, then the projector. The lights go down on the minute, not after it.' },
];
const COURIER = { id: 'courier', name: 'Bicycle courier', titles: ['Errand rider', 'Courier', 'Trusted courier', 'The fastest in the Penedès'] };

export class Work {
  constructor(G, V) {
    Object.assign(this, { G, V, F: G.foot, purse: V.purse, busy: null, last: 0 });
    for (const t of TRADES) t.xz = t.metres ? t.at : t.at && project(...t.at);
    const D = G.game, fin = D.finish.bind(D), go = D.start.bind(D); D.start = id => { this.from = G.ui.saved.metres; return go(id); }; D.finish = () => { const J = D.job, r = fin(); return J && J.j.id !== 'race' ? this.delivered(J, r) : r; };
    G.ui.town = Object.assign(G.ui.town || {}, { work: q => this.page(q) }); // the page Work of the menu
  }
  of(id) { return this.purse.saved.work[id] ||= { shifts: 0, good: 0, best: 0 }; }
  level(id) { const g = this.of(id).good; return STEPS.filter(n => g >= n).length - 1; }
  ready(t) { return !!(t.room ? this.V[t.room]?.shift : this.V[t.id]?.shift); }
  /** 'Now open until 20:30' for the cards of the menu. */
  now(t) { const w = this.V.hours.when(t.room === 'cellar' ? 'celler' : t.id === 'dj' ? 'casino' : t.id); return w ? `Now ${w}` : ''; }
  /** Puts the question of the boss in a room: a key at the place where one asks. near: () -> is she there? */
  hang(id, near) { const t = TRADES.find(q => q.id === id), R = this.V[t.room]; R.keys.unshift({ hint: () => !this.busy && near() ? 'Ask for a shift' : '', go: () => this.ask(id) }); }
  ask(id, more = []) {
    const t = TRADES.find(q => q.id === id), l = this.level(id), w = this.of(id), need = STEPS[l + 1] - w.good;
    this.F.ask.show({ chat: true, who: t.who, title: w.shifts ? `${t.titles[l]}, are you?` : 'Looking for work?', text: t.ask, rows: [['Wage for a shift', euro(t.pay[l])], ['Shifts worked', String(w.shifts)], [l < 3 ? `To become ${low(t.titles[l + 1])}` : 'As high as it goes', l < 3 ? `${need} good ${need === 1 ? 'shift' : 'shifts'}` : '']], options: [{ text: 'Start the shift', go: () => this.start(id) }, ...more, { text: 'Another day', go: () => {} }] });
  }
  async start(id) {
    if (this.busy) return; const t = TRADES.find(q => q.id === id), R = t.room ? this.V[t.room] : this.V[id], l = this.level(id); this.busy = id; let r = null;
    try { r = await R.shift(l); } catch (e) { console.error('shift ' + id, e); } finally { this.busy = null; }
    if (r === false) return; /* there was no shift, and the place has said why */ if (!r) return void this.G.ui.toast('Off before the end', 'No shift, no wage. They will ask again tomorrow, and so can you.', '', 3600); this.paid(t, l, r);
  }
  /** The wage: half of it for being there, the rest for doing it well. Whoever only stands there gets nothing. */
  paid(t, l, { score, tips = 0, note = '' }) {
    const w = this.of(t.id), base = Math.round(t.pay[l] * (.5 + .5 * Math.min(1, Math.max(0, score))) * Math.min(1, Math.max(0, score) / .15) * 2) / 2, plus = score >= .95 ? Math.round(t.pay[l] * .2) : 0, all = base + tips + plus; w.shifts++; w.best = Math.max(w.best, Math.round(score * 100)); if (score >= GOOD) w.good++; const up = this.level(t.id) > l; this.purse.earn(all, t.name);
    const rows = [['Wage', euro(base)]]; if (tips) rows.push(['Tips', euro(tips)]); if (plus) rows.push(['Not one mistake', euro(plus)]); rows.push(['In your pocket', euro(all)]); if (up) { this.G.sound.found?.(); } emit('worked', { id: t.id, score, pay: all, level: this.level(t.id) }); emit('vila', { id: 'work' });
    this.F.ask.show({ chat: true, sudden: true, who: t.who, title: up ? `From today: ${low(t.titles[l + 1])}` : score >= GOOD ? 'A good shift' : score > .3 ? 'It will do' : 'We have all had a first day', text: note + (up ? ` The next shift pays ${euro(t.pay[l + 1])}.` : ''), rows, sum: true, options: [{ text: 'One more', go: () => this.start(t.id) }, { text: 'That is it for today', go: () => {} }] });
  }
  /** Errands are paid by the way ridden, with a tip for speed. */
  delivered(J, r) {
    if (this.G.ui.saved.metres - this.from < J.len / 2) return { ...r, note: 'Nobody pays for a way that was not ridden: you landed at the door.' }; // the map puts her down anywhere, and the clock had not even started
    const w = this.of('courier'), l = this.level('courier'), tip = [0, 1, 2.5, 5][r.medal || 0] ?? 0, pay = Math.round((4 + J.len / 1000 * 3) * (1 + .15 * l) * 2) / 2; w.shifts++; w.best = Math.max(w.best, r.medal || 0); if (r.medal) w.good++; const up = this.level('courier') > l; this.purse.earn(pay + tip, 'An errand'); emit('worked', { id: 'courier', pay: pay + tip, level: this.level('courier') });
    return { ...r, note: `${euro(pay + tip)} earned${tip ? `, ${euro(tip)} of it for speed` : ''}. ${up ? `From today: ${low(COURIER.titles[l + 1])}. ` : ''}${r.note}` };
  }

  // ---- the page of the menu
  page(q) {
    const el = (t, c, h, p) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; p.append(e); return e; }, P = this.purse, go = (name, [x, z]) => () => { this.G.play.A.resume(); this.G.walk.gps()?.set({ x, z, name }); this.G.ui.toast(name, 'Follow the line on the map.', '', 2600); }, card = (u, title, text, foot, done, f) => { const b = el('button', '', '', el('li', done ? 'done' : '', '', u)); for (const [k, s] of [['b', title], ['span', text], ['span', foot]]) el(k, '', '', b).textContent = s; b.onclick = f; };
    const n = Object.values(P.saved.work).reduce((a, w) => a + w.shifts, 0); el('ul', 'stats', `<li><b>${euro(P.money)}</b>in your pocket</li><li><b>${n}</b>shifts and errands</li><li><b>${P.saved.own.length}</b>things bought</li>`, q);
    el('h3', '', 'Work', q); el('p', '', 'Go there and ask with E. A good shift counts towards the next step up. Employers and wages are invented.', q); let u = el('ul', 'play-list', '', q);
    for (const t of TRADES) if (t.xz && this.ready(t)) { const l = this.level(t.id), w = this.of(t.id); card(u, t.name, t.where, `${w.shifts ? t.titles[l] : 'Not worked yet'}, ${euro(t.pay[l])} a shift${w.best ? `, best ${w.best} %` : ''}. ${this.now(t)}`, l === 3, go(t.name, t.xz)); }
    if (!this.V.market.day && !this.V.festa?.on) { const r = el('div', 'row', '<span>No market now</span>', q); el('button', '', 'Wait for Saturday', r).onclick = () => { this.G.play.A.resume(); this.V.hours.saturday(); }; u = el('ul', 'play-list', '', q); }
    { const l = this.level('courier'), w = this.of('courier'); card(u, COURIER.name, 'All over town: pick one under Errands', `${w.shifts ? COURIER.titles[l] : 'Not worked yet'}, from €4 an errand`, l === 3, () => this.G.ui.open('jobs')); }
    if (SHOPS.length) { el('h3', '', 'Where to spend it', q); u = el('ul', 'play-list', '', q); for (const s of SHOPS) card(u, s.name, s.what, `${s.street}. ${this.now({ id: 'shop_' + s.id })}`, false, go(s.name, project(...s.at))); }
  }
}
