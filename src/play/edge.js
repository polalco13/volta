// The edge of what is built. Nobody runs into a wall there: a quiet card over the last view says which town this is, hands over a prompt with which a coding agent can build it, or shows places inside to go to.
//   touch({ x, z, by, name })   somebody is out there (also the event `edge` of the bus: a train, a bus, the stairs of a station beyond)      back()   the way she came
import { NAME, unproject } from '../city.js';
import { CELL } from '../pack.js';
import { on } from './bus.js';
import { bird } from '../pigeon/bird.js';
import { prompt } from './expand.js';
import { T } from '../transit/timetable.js';
const REPO = typeof __REPO_URL__ === 'string' ? __REPO_URL__ : '', FAR = { bike: 0, walk: 0, pigeon: 260 }, SEA = 'the open sea', CSS = `
.edge { position: absolute; inset: 0; pointer-events: auto; overflow: auto; display: grid; align-items: end; justify-items: start; padding: 5vh 5vw; background: linear-gradient(75deg, #0b0d10d9 0, #0b0d1096 34%, #0b0d1000 72%); transition: opacity .5s, visibility .5s } #ui > .edge:not(.off) { transition: opacity .5s /* seen at once, or its button takes no focus */ }
#ui:has(.edge:not(.off)) :is(.swap, .wind) { opacity: 0 } .edge > div { width: min(620px, 100%); max-height: 90vh; overflow: auto } .edge h2 { margin: 0; font: 700 clamp(30px, 4.4vw, 52px)/1 var(--font-sans); letter-spacing: -.04em; text-shadow: 0 2px 14px #0009 } .edge p { margin: 12px 0 0; max-width: 54ch; font-size: 17px; text-shadow: 0 1px 6px #000b }
.edge .ways { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px } .edge button, .edge .repo { min-height: 46px; padding: 0 20px; border-radius: 23px; background: #14161ad9; color: #fff; font-weight: 600; display: inline-flex; align-items: center; text-decoration: none } .edge button:hover, .edge .repo:hover { background: #14161a } .edge .main { background: var(--paper); color: var(--ink) } .edge .main:hover { background: #fff } .edge [hidden] { display: none }
.edge textarea { display: block; box-sizing: border-box; width: 100%; height: min(44vh, 420px); margin-top: 18px; padding: 14px 16px; background: #0c0e11f2; color: #e9e6dc; border: 1px solid #ffffff2e; border-radius: 0; font: 500 13.5px/1.5 ui-monospace, 'SF Mono', Menlo, Consolas, monospace; resize: vertical; -webkit-user-select: text; user-select: text }`;
const el = (t, c, h, p) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; p?.append(e); return e; };
/** Is x, z inside this ring of [x, z, x, z, ...]? */
const within = (R, x, z) => { let c = false; for (let i = 0, j = R.length - 2; i < R.length; j = i, i += 2) if (R[i + 1] > z !== R[j + 1] > z && x < (R[j] - R[i]) * (z - R[i + 1]) / (R[j + 1] - R[i + 1]) + R[i]) c = !c; return c; };

export class Edge {
  /** o: { walk, foot, bike, ground, ui, A, mode() } */
  constructor(o) { Object.assign(this, o); this.trail = []; this.t = 0; this.calm = 0; this.on = false; this.towns = null; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); this.stop = on('edge', d => this.touch(d)); on('below', d => { this.up = d.station; }); /* the station whose stairs she took last */ this.hook(); this.ring = fetch('./data/outline.json').then(r => r.json()).then(d => this.R = d.ring.flat()).catch(() => null); }
  hook() { const G = this.ground, was = G.keepIn.bind(G); G.keepIn = p => { const x = p.x, z = p.z; was(p); const d = Math.hypot(p.x - x, p.z - z); if (d < .012 || bird.on) return; if (d > 30 && this.foot.active) { this.calm = 0; return this.touch({ x, z, by: 'station', name: T.stations.get(this.up)?.name }); } this.touch({ x, z, by: this.foot.active ? 'walk' : 'bike' }); }; const A = this.A, res = A.resume; A.resume = () => { this.hide(); res(); }; }
  /** Metres to the edge, below 0 outside. */
  depth(x, z) { const R = this.R; if (!R) return 1e4; let b = 1e9; for (let i = 0, j = R.length - 2; i < R.length; j = i, i += 2) { const dx = R[i] - R[j], dz = R[i + 1] - R[j + 1], t = Math.max(0, Math.min(1, ((x - R[j]) * dx + (z - R[j + 1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(R[j] + dx * t - x, R[j + 1] + dz * t - z); if (d < b) b = d; } return within(R, x, z) ? b : -b; }
  /** Once a frame; it looks twice a second. */
  step(dt) {
    this.calm = Math.max(0, this.calm - dt); if ((this.t += dt) < .5 || !this.R || this.on || this.mode() !== 'ride') return; this.t = 0; const p = bird.on ? bird.pos : this.bike.pos, d = this.depth(p.x, p.z); if (this.foot.deep) return; if (d < 700) this.know();
    if (d > 25) this.calm = 0; if (d > 12 && !this.foot.away) { let l = this.trail.at(-1); if (l && Math.hypot(l.x - p.x, l.z - p.z) > 160) { this.trail.length = 0; l = null; } /* she was set down elsewhere, perhaps close to the edge */ if (!l || (d > 45 && Math.hypot(l.x - p.x, l.z - p.z) > 25)) { this.trail.push({ x: p.x, z: p.z, yaw: bird.on ? bird.yaw : this.foot.active ? this.foot.yaw : this.bike.yaw }); if (this.trail.length > 24) this.trail.shift(); } }
    if (bird.on && d < -(this.town(p.x, p.z) === SEA ? 900 : FAR.pigeon)) this.touch({ x: p.x, z: p.z, by: 'pigeon' });
  }
  know() { return this.towns ||= fetch('./data/beyond.json').then(r => r.json()).then(d => this.list = d.towns.map(t => ({ ...t, rings: t.rings.map(r => r.map(v => v * d.unit)) }))).catch(() => this.list = []); }
  /** The town this place belongs to; the sea if it is nobody's. */
  town(x, z) { for (const t of this.list || []) if (t.rings.some(r => within(r, x, z))) return t; return SEA; }

  /** Out of the city. d: { x, z, by, name }: name if the caller knows it, such as a station's. */
  async touch(d) { if (this.on || this.calm > 0 || this.opening || !/ride/.test(this.mode())) return; this.opening = true; try { await Promise.all([this.know(), this.ring]); if (this.mode() === 'ride') this.show(d); } finally { this.opening = false; } }
  /** The square of 1024 m, on the lines of the cells, that holds the first ground out there. */
  place(d) {
    const p = this.bike.pos; let x = d.x, z = d.z; if (this.R) { const R = this.R; let b = 1e9, nx = 0, nz = 0; for (let i = 0, j = R.length - 2; i < R.length; j = i, i += 2) { const dx = R[i] - R[j], dz = R[i + 1] - R[j + 1], L = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - R[j]) * dx + (z - R[j + 1]) * dz) / L / L)), q = Math.hypot(R[j] + dx * t - x, R[j + 1] + dz * t - z); if (q < b) { b = q; nx = dz / L; nz = -dx / L; } } if (within(R, x, z) || b < 200) { if (within(R, x + nx * (b + 20), z + nz * (b + 20))) { nx = -nx; nz = -nz; } x += nx * 200; z += nz * 200; } }
    let t = this.town(x, z); if (t === SEA || t.name === NAME) { const q = this.town(d.x, d.z); if (q !== SEA && q.name !== NAME) t = q; } const c = 2 * CELL, x0 = Math.floor((x - CELL / 2) / CELL) * CELL, z0 = Math.floor((z - CELL / 2) / CELL) * CELL, [n, w] = unproject(x0, z0), [s, e] = unproject(x0 + c, z0 + c); return { x, z, town: t === SEA ? null : t, name: t === SEA ? SEA : t.name, station: d.by === 'bus' ? '' : d.name, box: [x0, z0, x0 + c, z0 + c], degrees: [s, w, n, e], from: [p.x, p.z] };
  }
  show(d) {
    const b = bird.on ? bird.pos : this.bike.pos, l = this.trail.at(-1); if (l && Math.hypot(l.x - b.x, l.z - b.z) > 160) this.trail.length = 0; // no way led from there to here
    const P = this.at = this.place(d), sea = P.name === SEA, how = { walk: 'walked', bike: 'ridden', pigeon: 'flown', bus: 'come by bus', train: 'come by train', station: 'come up' }[d.by] || 'come'; if (this.foot.active) this.foot.v = 0; this.bike.v = 0; this.pause(); this.on = true; this.walk.unlock(); this.box?.remove(); const e = this.box = el('div', 'edge keep off', '', this.ui.root), c = el('div', '', '', e); e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'The edge of the city');
    el('h2', '', '', c).textContent = sea ? 'Only sea from here on' : `${P.name[0].toUpperCase()}${P.name.slice(1)} is not built yet`; const t = el('p', '', '', c); t.textContent = sea ? `You have ${how} to the end of ${NAME}.` : `You have ${how} to where ${NAME} ends${d.name && d.name !== P.name && d.by !== 'bus' ? `, at ${d.name}` : ''}. The streets go on, but nobody has built them here. It could be you.`;
    const area = el('textarea', '', '', c); area.hidden = true; area.spellcheck = false; area.setAttribute('aria-label', 'Prompt for a coding agent'); const row = el('div', 'ways', '', c), but = (s, f, main) => { const b = el('button', main ? 'main' : '', '', row); b.textContent = s; b.onclick = f; return b; };
    const build = but(sea ? 'Build here' : 'Build it', () => { area.value = prompt(P); area.hidden = false; copy.hidden = false; build.hidden = true; if (repo) repo.hidden = false; t.textContent = 'Give this to a coding agent, such as Claude Code, in a copy of the repository. Change what you like first.'; copy.classList.add('main'); go.classList.remove('main'); copy.focus({ preventScroll: true }); }, !sea), go = but('Go back into the city', () => this.spawn(), sea); if (sea) row.prepend(go);
    const copy = but('Copy the prompt', async () => { let ok = true; try { await navigator.clipboard.writeText(area.value); } catch { area.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } } copy.textContent = ok ? 'Copied' : 'Select it and copy'; setTimeout(() => copy.textContent = 'Copy the prompt', 2400); }); copy.hidden = true; row.prepend(copy); let repo = null; if (REPO) { repo = el('a', 'repo', 'Open the repository', row); repo.href = REPO; repo.target = '_blank'; repo.rel = 'noopener'; repo.hidden = true; }
    if (this.trail.length) but('Take me back the way I came', () => this.back()); requestAnimationFrame(() => { e.classList.remove('off'); (sea ? go : build).focus({ preventScroll: true }); });
  }
  pause() { this.A.pause(); this.ui.close(); }
  hide() { if (!this.on) return; this.on = false; this.calm = 6; this.box.classList.add('off'); const e = this.box; setTimeout(() => e.remove(), 600); this.inward(); }
  /** Whoever shuts the card looks into the city again, not at its end. */
  inward() { const l = this.trail.at(-1), F = this.foot, B = this.bike; if (!l || bird.on) return; const y = Math.atan2(l.x - B.pos.x, B.pos.z - l.z); if (F.active) F.yaw = this.walk.head = y; else B.yaw = y; }
  /** Back to where the way was still long, looking the way she came from. */
  back() { const T = this.trail, l = T[Math.max(0, T.length - 4)]; if (!l) return; this.trail = T.slice(0, Math.max(1, T.length - 4)); this.leave(l.x, l.z, l.yaw + Math.PI); }
  /** To a place inside, in whatever way she is about. */
  leave(x, z, yaw) { this.hide(); if (bird.on) bird.yaw = yaw; this.walk.land(x, z, yaw, null); this.calm = 2; }
  async spawn() { const { Spawn } = await import('./spawn.js'); (this.walk.spawner ||= new Spawn(this.walk)).show(this.trail.length ? () => this.back() : null); this.on = false; this.calm = 6; this.box.classList.add('off'); }
}
