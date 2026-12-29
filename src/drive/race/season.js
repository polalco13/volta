import { BCN } from '../../city.js';
import { RACES, RIVALS } from './places.js';
import './season.css';
import './patrol.css';

const EVENTS = {
  nit: ['arago', 'Win a red-light dare', r => r.dares >= 1, 'Taxi gold', '#ffbf24'],
  corall: ['poblenou', 'Escape the police', (_, c) => c.escapes >= 1, 'Coral', '#fa415d'],
  brasa: ['platja', 'Bank 5,000 bounty in one escape', (_, c) => c.best >= 5000, 'Ember', '#ff6715'],
  pols: ['arago', 'Win two red-light dares', r => r.dares >= 2, 'Pearl', '#fff6db'],
  seda: ['tibidabo', BCN ? 'Win at the Sagrada Família' : 'Win the Night of Sant Fèlix', r => r.won.includes(LAST), 'Silk violet', '#9638df'],
  ona: ['meridiana', 'Bank 10,000 total bounty', (_, c) => c.bounty >= 10000, 'Electric blue', '#2372fa'],
  fletxa: ['poblenou', 'Escape the police three times', (_, c) => c.escapes >= 3, 'Express lime', '#b6ed24']
};
/** The race of the third goal of Àvia Rosario. */
const LAST = BCN ? 'sagrada' : 'vf_nit';
if (!BCN) for (const r of RIVALS) EVENTS[r.kit][0] = r.second;
const route = id => RACES.find(r => r.id === id).name;

export class Season {
  constructor(races) { this.races = races; }
  get store() { return this.races.store.season ??= { podiums: [], legs: {}, paint: null }; }
  status(kit) {
    const first = RIVALS.find(r => r.kit === kit).home, [second, extra, met, paint, colour] = EVENTS[kit];
    const r = this.races.store, s = this.store, legs = s.legs[kit] || 0;
    const goals = [
      { label: 'Top three · ' + route(first), id: first, done: s.podiums.includes(first) || r.won.includes(first) },
      { label: 'Win · ' + route(second), id: second, done: r.won.includes(second) },
      { label: extra, id: kit === 'seda' ? LAST : null, done: met(r, this.races.saved().chase || {}) }
    ];
    const count = goals.filter(g => g.done).length;
    return { goals, count, legs, paint, colour, next: legs === 1 ? second : first, ready: legs < 2 && (legs > 0 || count >= 2) };
  }
  opponent(id) {
    if (!this.duel || !Object.hasOwn(EVENTS, this.duel)) return null;
    const s = this.status(this.duel);
    if (s.next !== id || !s.ready) return null;
    return RIVALS.find(r => r.kit === this.duel);
  }
  cancel() { this.duel = null; }
  start(kit) {
    const s = this.status(kit), r = this.races;
    if (!s.ready || r.state !== 'done' || r.drive.chase.on) return;
    r.begin(s.next, kit);
  }
  finish(place) {
    const s = this.store, id = this.races.race.id, kit = this.opponent(id)?.kit;
    this.outcome = null;
    this.cancel();
    if (!kit) {
      if (id !== 'dare' && place <= 3 && !s.podiums.includes(id)) s.podiums.push(id);
      return;
    }
    const { legs, paint } = this.status(kit);
    if (place === 1) {
      s.legs[kit] = legs + 1;
      if (legs === 1) s.paint = kit;
    }
    this.outcome = { kit, text: place !== 1 ? `Leg ${legs + 1} lost` : legs === 0 ? 'First leg won' : `${paint} race paint earned` };
  }
  wear(on) {
    const d = this.races.drive, look = d.tesla;
    if (!look || d.car) return;
    const kit = on && this.store.paint;
    if (kit && this.store.legs[kit] === 2) look.racePaint = this.status(kit).colour;
    else if (look.racePaint) look.racePaint = null;
    else return;
    look.paint(look.colour);
  }
  results() {
    const end = this.races.board.end, go = end.querySelector('.go');
    const ready = RIVALS.filter(r => this.status(r.kit).ready);
    const first = this.outcome?.kit || ready[0]?.kit || RIVALS.find(r => this.status(r.kit).legs < 2)?.kit || this.store.paint || RIVALS[0].kit;
    if (this.outcome) {
      const line = document.createElement('strong');
      line.textContent = this.outcome.text;
      end.querySelector('.sub').append(document.createElement('br'), line);
    }
    const button = document.createElement('button');
    button.textContent = ready.length ? `Season · ${ready.length} ready` : 'Season';
    button.onclick = () => this.open(first);
    go.append(button);
  }
  open(kit) {
    const end = this.races.board.end, s = this.status(kit), selected = this.store.paint === kit;
    const panel = end.querySelector('.season') || document.createElement('section');
    panel.className = 'season';
    panel.style.setProperty('--swatch', s.colour);
    panel.innerHTML = `<header><h3>Seven-driver season</h3><button data-back>Results</button></header>
      <p>Complete any two goals for a showdown. Win both legs for race paint.</p>
      <div class="season-grid"><nav>${RIVALS.map(r => {
        const t = this.status(r.kit);
        return `<button data-kit="${r.kit}" aria-pressed="${kit === r.kit}">${r.name}<b>${t.legs === 2 ? 'Won' : t.ready ? 'Leg ' + (t.legs + 1) : t.count + '/2'}</b></button>`;
      }).join('')}</nav><div class="season-goals">
      ${s.goals.map(g => `<button ${g.id ? `data-race="${g.id}"` : 'disabled'}><b>${g.done ? '✓' : '○'}</b> ${g.label}${g.id ? ' →' : ''}</button>`).join('')}
      <p><i></i>${s.paint} · your car in races only</p>
      ${s.legs === 2 ? `<button class="main" data-wear>${selected ? 'Use original paint' : 'Wear ' + s.paint}</button>` : `<button class="main" data-leg ${s.ready ? '' : 'disabled'}>${s.ready ? `Leg ${s.legs + 1}/2 · ${route(s.next)} →` : 'Showdown locked'}</button>`}</div></div>`;
    if (!panel.isConnected) end.append(panel);
    panel.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      const a = b.dataset;
      if (a.kit) this.open(a.kit);
      if (a.race) this.races.begin(a.race);
      if ('leg' in a) this.start(kit);
      if ('back' in a) panel.remove();
      if ('wear' in a) { this.store.paint = selected ? null : kit; this.races.save(); this.open(kit); }
    };
  }
}
