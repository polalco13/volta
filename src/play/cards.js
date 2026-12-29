// Keeps the cards on the screen apart. Each stands where its own style puts it; if a more important one is already there, it moves down (or up, if it hangs at the bottom), and where there is no room at all it waits.
// The most important first. 0 never moves: it only takes up its place. A new card that may meet others belongs in this list.
const ORDER = [['.walkask', 'up'], ['.meter', 0], ['.points', 0], ['.spec', 0], ['.beak', 0], ['.where', 0], ['.speed', 0], ['.top', 0], ['.swap', 0], ['.parked', 0], ['.mask', 0], ['.trip', 0], ['.receipt', 0], ['.result', 0], ['.chase', 'down'], ['.patrol', 'down'], ['.runtime', 'down'], ['.tut', 'down'], ['.goal', 'down'], ['.toast', 'down'], ['.task', 'down'], ['.hunted', 'down'], ['.missions', 'down'], ['.hint', 'up'], ['.quick-keys', 'up'], ['.crow', 'down'], ['.markhint', 'up'], ['.wind', 0], ['.pops', 'down'], ['.combo', 'up']], GAP = 8, EVERY = .1;
const meet = (a, b) => a.l < b.r + GAP && a.r > b.l - GAP && a.t < b.b + GAP && a.b > b.t - GAP;
export class Cards {
  constructor(root) { this.root = root; this.wait = 0; this.at = new Map(); }
  update(dt) {
    if ((this.wait -= dt) > 0) return; this.wait = EVERY; const set = [], H = innerHeight, want = [];
    for (const [q, way] of ORDER) for (const e of this.root.querySelectorAll(':scope > ' + q)) {
      const was = this.at.get(e) || 0; if (e.classList.contains('off')) { if (was && getComputedStyle(e).visibility === 'hidden') want.push([e, 0]); continue; } const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2) { if (was) want.push([e, 0]); continue; }
      const now = was === 'none' ? 0 : was, r = { l: b.left, r: b.right, t: b.top - now, b: b.bottom - now }, box = d => ({ ...r, t: r.t + d, b: r.b + d }); let to = 0;
      if (way) { const go = way => { let d = 0; for (let i = 0; i < 9; i++) { const o = set.find(s => meet(box(d), s)); if (!o) return box(d).b < H - 4 && box(d).t > 4 || !d ? d : null; d = way === 'down' ? o.b + GAP + 1 - r.t : o.t - GAP - 1 - r.b; } return null; }; to = go(way) ?? go(way === 'down' ? 'up' : 'down') ?? 'none'; }
      if (to !== 'none') set.push(box(to)); if (to !== was) want.push([e, to]);
    }
    for (const [e, to] of want) { if (to) this.at.set(e, to); else this.at.delete(e); e.style.translate = to && to !== 'none' ? `0 ${Math.round(to)}px` : ''; e.inert = to === 'none'; e.style.opacity = to === 'none' ? '0' : ''; } // `translate` adds to what the style and its animations do with `transform`
  }
}
