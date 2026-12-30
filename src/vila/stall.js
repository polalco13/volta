// A shift behind a stall of the Saturday market: somebody asks for things, she fills the bag and gives change before they lose patience. Goods are what the Penedès eats; prices, customers and their words are INVENTED.
import { hash } from '../data.js'; import { handling } from '../play/moves.js'; import { euro } from './purse.js'; import { BOARD } from './hours-signs.js';
const GOODS = [['a curly escarole for the xató', 2.2], ['a kilo of tomatoes', 2.8], ['a bag of almonds', 6.5], ['a dozen eggs', 3.6], ['a bunch of calçots', 4.5], ['two botifarres', 4.2], ['a jar of honey', 7], ['a kilo of peaches from Ordal', 3.9], ['a head of garlic', .8], ['a goat’s cheese', 5.4], ['a tray of figs', 3.4], ['a bunch of thyme', 1.2]];
const WHO = [['old_woman', 'The lady with the trolley', 'I was here first, by the way.'], ['polo_man', 'A man with a list', 'My wife wrote it. I only read.'], ['linen_woman', 'Somebody’s aunt', 'You are new. Your cousin was quicker.'], ['suit_man', 'A gentleman in a suit', 'And quickly, I am parked on the crossing.'], ['dress_woman', 'A cook', 'For forty people. No, for four. It feels like forty.'], ['shopper_woman', 'A neighbour', 'It smells good. It always smells good here.'], ['old_man', 'The man from the bench', 'I do not need anything, but since you ask.']];
const NOTES = [5, 10, 20, 50], cents = n => Math.round(n * 100) / 100, list = L => L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L[L.length - 1]}` : L[0];

export class Stall {
  constructor(G, market) { Object.assign(this, { G, F: G.foot, market, job: null }); market.shift = l => this.shift(l); this.F.more.push({ key: k => this.key(k), hint: () => this.hint() }); this.F.before.add(dt => this.step(dt)); }
  /** The last stall of the row, by the way in from the Casino. */
  get at() { const L = this.market.stalls; if (!L.length || !this.market.up) return null; return this.own ||= L.reduce((a, b) => b.x + b.z > a.x + a.z ? b : a); }
  place(a, b) { const q = this.at, c = Math.cos(q.yaw), s = Math.sin(q.yaw); return [q.x + c * a - s * b, q.z + s * a + c * b]; }
  close() { const q = this.at; if (!q) return false; const p = this.F.pos; return [[0, -1.9], [0, 1], [2.4, 0], [-2.4, 0]].some(v => { const [x, z] = this.place(...v); return Math.hypot(p.x - x, p.z - z) < 1.5; }); }
  free() { const F = this.F; return F.on && !F.floor && !F.away && !F.act && !F.shot && !F.ask.open && !this.job && !this.G.vila.hours.busy; }
  hint() { if (!this.free()) return ''; if (this.early()) return this.G.vila.festa?.on ? 'No market while the Festa Major is on' : '<kbd class="tap">E</kbd> The market is on Saturdays: wait for it'; return this.close() ? '<kbd class="tap">E</kbd> Ask for work at the stall' : ''; }
  /** No market now, and she stands by the board that says so, where the last stall would be. */
  early() { const p = this.F.pos; return !this.market.day && !this.market.up && Math.hypot(p.x - BOARD.x, p.z - BOARD.z) < 5.5; }
  key(k) { if (k !== 'use' || !this.free()) return false; if (this.early()) { if (!this.G.vila.festa?.on) this.G.vila.hours.saturday(); return true; } if (!this.close()) return false; this.G.vila.work.ask('market'); return true; }

  shift(level) {
    if (!this.at) { this.G.ui.toast('The market is over', 'It is packed at two. The next one is on Saturday.', '', 3600); return false; } /* 'One more' after the last hour */
    return new Promise(ok => {
      const F = this.F, S = this.G.streets, q = this.at, [x, z] = this.place(.15, .5), up = (a, b, h) => { const [u, v] = this.place(a, b); return [u, S.height(q.x, q.z) + h - F.lift, v]; }; this.job = { level, n: 0, all: 5 + level, right: 0, tips: 0, ok, seed: Math.floor(Math.random() * 1e4) }; F.pos.x = x; F.pos.z = z; F.yaw = this.G.bike.camYaw = q.yaw;
      F.shot = this.own2 = { from: up(1.75, 2.35, 2.25), at: up(-.25, -1.5, 1.15), fov: 58 }; F.start('stall', 1e9, { pose: () => handling(F.t, .12, [-.24, 1.0 + .015 * Math.sin(F.t * 2.1), -.42], [.24, 1.0 + .015 * Math.cos(F.t * 1.7), -.42]), end: () => {} }); F.act.private = true; this.G.ui.toast('Your stall', 'Give them what they ask for, then the right change. The strip says how long they wait.', '', 4600); setTimeout(() => this.job && this.next(), 900);
    });
  }
  next() {
    const J = this.job, P = this.G.traffic.people; if (this.man) this.man.gone = 1; this.man = null; if (J.n >= J.all) return this.end(); const r = k => hash(J.n * 13 + k, J.seed), [id, who, word] = WHO[(J.n + J.seed) % WHO.length], n = Math.min(3, 1 + (r(1) < .35 + J.level * .2 ? 1 : 0) + (J.level > 1 && r(2) < .5 ? 1 : 0)), L = GOODS.map((g, i) => [hash(i, J.seed + J.n), g]).sort((a, b) => a[0] - b[0]).map(g => g[1]), want = L.slice(0, n), other = [want.map((g, i) => i === 0 ? L[n] : g), n > 1 ? want.slice(1) : [L[n + 1]]];
    const [x, z] = this.place((r(3) - .5) * .9 - .3, -1.75); this.man = P.make({ id, x, z, yaw: this.at.yaw + Math.PI, mode: 'stand', how: 'work', spot: 9.5e6 + J.n, home: [x, z, this.at.yaw + Math.PI] }); const total = cents(want.reduce((a, g) => a + g[1], 0)), names = b => list(b.map(g => g[0]));
    J.time = J.long = 15 - J.level * 2; this.show({ who, title: 'What will it be?', text: `“${names(want)[0].toUpperCase()}${names(want).slice(1)}. ${word}”` }, [want, ...other].map((b, i) => ({ text: names(b)[0].toUpperCase() + names(b).slice(1), good: !i })), good => {
      if (good) J.right++; else this.G.ui.toast('That is not what they said', 'You put it right. They saw it, though.', '', 2200); const note = NOTES.find(v => v > total) ?? 50, change = cents(note - total), wrong = [cents(change + (r(5) < .5 ? 1 : .5)), cents(change - (change > 1 ? 1 : .1))];
      J.time = J.long = 13 - J.level * 2; this.show({ who, title: `${euro(total)}, please`, text: `They hand you ${euro(note)}. How much goes back?` }, [change, ...wrong].map((v, i) => ({ text: euro(v), good: !i })), right => { if (right) { J.right++; if (good) J.tips += J.time > J.long * .5 ? 1 : .5; this.G.sound.ping?.(1250, .12, .05, 'triangle'); } else this.G.ui.toast('They count it again', 'And then you do.', '', 2200); J.n++; this.next(); });
    });
  }
  show(o, L, done) { const J = this.job, k = J.n * 5 + J.seed + (o.title.length % 3), M = L.map((q, i) => [hash(i, k), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]); this.F.ask.show({ chat: true, sudden: true, ...o, options: M.map(q => ({ text: q.text, go: () => done(q.good) })) }); }
  step(dt) {
    const J = this.job; if (!J) return; const F = this.F; if (!F.on || F.floor || F.act?.name !== 'stall') return this.end(true); if (!F.ask.open) { if (J.time) return this.end(true); return; } /* the card was closed with Esc */
    J.time -= dt; F.ask.chase(`Customer ${Math.min(J.n + 1, J.all)} of ${J.all}`, `${Math.max(0, Math.ceil(J.time))} s`, 0); if (J.time <= 0) { F.ask.close(); this.G.ui.toast('They went to the next stall', 'With their bag, their money and an opinion.', '', 2400); J.n++; this.next(); }
  }
  end(gone) {
    const J = this.job, F = this.F; this.job = null; if (this.man) this.man.gone = 1; this.man = null; F.ask.chase(''); if (gone) F.ask.close(); if (F.act?.name === 'stall') F.act = null; if (F.shot === this.own2) F.shot = null; if (gone) return J.ok(null); J.ok({ score: J.right / (J.all * 2), tips: J.tips, note: `${J.all} customers, ${J.right} of ${J.all * 2} right.` });
  }
}
