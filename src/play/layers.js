import { ICONS } from './blips.js';
import { SANS } from '../type.js';
import { Grid } from '../streets.js';
import { sites, maker, standing } from '../heritage.js';
const KINDS = { heritage: [.9, true], monument: [.7, true], water: [1.3, true], rack: [1.3, false], terrace: [1.5, false], kiosk: [1.1, false], bins: [1.5, false] }, MOST = 420;
const SAID = { water: () => ['Drinking water', ''], rack: n => ['Bicycle racks', `Room for ${n} bicycles.`], terrace: n => ['Terrace', n === 1 ? 'One table on the licence.' : `${n} tables on the licence.`], kiosk: () => ['Kiosk', ''], bins: n => ['Street bins', n === 1 ? 'One container.' : `${n} containers.`] };

export class Layers {
  constructor(map) { this.map = map; this.grids = {}; this.count = {}; const S = map.gps.saved; S.layers = { ...Object.fromEntries(Object.entries(KINDS).map(([k, q]) => [k, q[1]])), ...S.layers }; this.ready = this.load(); }
  async load() {
    const put = (kind, b) => { (this.grids[kind] ??= new Grid(256)).add(b, b.x, b.z, b.x, b.z); this.count[kind] = (this.count[kind] || 0) + 1; }, [named, flat] = await Promise.all([sites(), fetch('./data/map-places.json').then(r => r.json())]);
    for (const s of named) { const kind = 'MF'.includes(s.level) ? 'monument' : 'heritage'; put(kind, { id: s.id, x: s.x, z: s.z, kind, icon: kind, label: s.name, least: { A: .4, B: 1, E: 1.4, C: 1.8 }[s.level], note: standing(s), data: { text: maker(s) } }); }
    for (const kind in flat) for (let i = 0, L = flat[kind]; i < L.length; i += 3) { const [label, text] = SAID[kind](L[i + 2]); put(kind, { id: kind + i, x: L[i], z: L[i + 1], kind, icon: kind, label, data: { text } }); }
    this.terraces = flat.terrace || [];
    this.tables = 0;
    for (let i = 2; i < this.terraces.length; i += 3) this.tables += this.terraces[i];
    this.map.legend(); this.map.dirty = true;
  }
  /** Its switches under those of the signs. */
  legend(root, svg) {
    const S = this.map.gps.saved;
    for (const k in KINDS) {
      if (!this.count[k]) continue;
      const b = document.createElement('button'), say = () => b.setAttribute('aria-pressed', S.layers[k]);
      const count = k === 'terrace' ? `${this.count[k].toLocaleString('en')} · ${this.tables.toLocaleString('en')} tables` : this.count[k];
      b.innerHTML = `${svg(k)}<span>${ICONS[k].name}</span><i>${count}</i>`;
      say(); b.onclick = () => { S.layers[k] = !S.layers[k]; this.map.gps.save(); say(); this.map.dirty = true; }; root.append(b);
    }
  }
  /** Projects each licence into canvas pixels below the zoom for selectable terrace signs. */
  drawTerraceOverview(g, X, Y, d, night) {
    const { k, gps } = this.map, places = this.terraces;
    if (!places || !gps.saved.layers.terrace || k >= KINDS.terrace[0]) return;
    const { width, height } = g.canvas, r = Math.min(3.5, 1 + 3 * k) * d;
    g.fillStyle = night ? '#ffc06c' : ICONS.terrace.c;
    g.beginPath();
    for (let i = 0; i < places.length; i += 3) {
      const x = X(places[i]), y = Y(places[i + 1]);
      if (x < -r || x > width + r || y < -r || y > height + r) continue;
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, 2 * Math.PI);
    }
    g.fill();
  }
  /** Draws what is in the picture, w x h points of d device pixels. taken: places of the signs already drawn, [sign, x, y]; those keep their room. */
  draw(g, w, h, d, night, taken) {
    const M = this.map, k = M.k, S = M.gps.saved.layers, R = 9, spacing = M.gps.tiles.navigation ? 44 : 15, cell = new Set(), at = (x, y) => Math.round(x / spacing) * 4096 + Math.round(y / spacing), out = []; for (const [, x, y] of taken) cell.add(at(x, y));
    for (const kind in KINDS) { const G = this.grids[kind]; if (!G || !S[kind] || k < Math.min(KINDS[kind][0], kind === 'heritage' ? .4 : 9)) continue; for (const b of G.near(M.x, M.z, Math.hypot(w, h) / 2 / k + 20)) { if (k < (b.least ?? KINDS[kind][0])) continue; const x = (b.x - M.x) * k + w / 2, y = (b.z - M.z) * k + h / 2; if (x < -12 || y < -12 || x > w + 12 || y > h + 12) continue; out.push([b, x, y]); if (out.length > MOST) break; } }
    for (const [b, x, y] of out) { const main = b === M.chosen || b === M.hover, q = at(x, y); if (cell.has(q) && !main) { if (M.gps.tiles.navigation) continue; g.fillStyle = ICONS[b.icon].c; g.beginPath(); g.arc(x * d, y * d, 2.6 * d, 0, 7); g.fill(); } else { cell.add(q); M.gps.blips.draw(g, b, x * d, y * d, Math.round((main ? R * 1.4 : R) * d), { night }); } M.hits.push([b, x, y]); }
    const p = out.find(q => q[0] === M.hover); if (p) { g.font = `700 ${13 * d}px ${SANS}`; const t = p[0].label, n = g.measureText(t).width + 14 * d; g.fillStyle = '#14161aee'; g.beginPath(); g.roundRect(p[1] * d - n / 2, (p[2] - R - 27) * d, n, 21 * d, 5 * d); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, p[1] * d, (p[2] - R - 16) * d); }
  }
}
/** The names among them that one would look for, for the search of the map. */
export async function named() { const had = new Set(); return (await sites()).filter(s => !s.plain && !had.has(s.name) && had.add(s.name)).map(s => { const kind = 'MF'.includes(s.level) ? 'monument' : 'heritage'; return { id: s.id, name: s.name, x: s.x, z: s.z, kind, note: maker(s) }; }); }
