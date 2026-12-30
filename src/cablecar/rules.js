// The timetable of the harbour cable car, as a pure function of the second of the day: two cabins that leave the two ends at the same time and stop on the way at the tower in the middle. No three.js here.
export const OPEN = 10.5 * 3600, CLOSE = 20 * 3600, SPEED = 3, PUSH = .3; // metres a second, and per second squared when it pulls off or brakes
const STAND = [45, 30, 45], DOORS = 1.6, DAY = 86400, LAST = 6; // seconds; nobody is told to step in during the last LAST seconds
const unit = v => v < 0 ? 0 : v > 1 ? 1 : v;

/** Seconds from standing to standing over d metres. */
export const legTime = d => d / SPEED + SPEED / PUSH;
/** Metres, speed and push t seconds after leaving, on a leg of d metres. */
function along(d, t) {
  const T = legTime(d), up = SPEED / PUSH, e = T - t; if (t < up) return [PUSH * t * t / 2, PUSH * t, PUSH]; if (e < up) return [d - PUSH * e * e / 2, PUSH * e, -PUSH]; return [SPEED * (t - up / 2), SPEED, 0];
}

export class Timetable {
  /** stops: metres along the line of the three landings. */
  constructor(stops) {
    this.stops = stops; this.phases = [[0, 1, 2, 1, 0], [2, 1, 0, 1, 2]].map(way => { let t = 0; const L = []; for (let k = 0; k < 4; k++) { const at = way[k], to = way[k + 1]; L.push({ t, len: STAND[at], at, to }); t += STAND[at]; const len = legTime(Math.abs(stops[to] - stops[at])); L.push({ t, len, at: -1, from: at, to }); t += len; } this.round = t; return L; });
    this.rounds = Math.ceil((CLOSE - OPEN) / this.round); this.last = OPEN + this.rounds * this.round; // both are back at their own end when the day is over
  }
  /** Cabin c at second s: m metres along the line, v speed and a push along it, at which landing (-1 on the way), to which it goes next, doors 0..1, left: seconds until it leaves or arrives, rests: out of service. */
  state(c, s) {
    s = (s % DAY + DAY) % DAY; const home = c ? 2 : 0; if (s < OPEN || s >= this.last) { const u = s - this.last; return { m: this.stops[home], v: 0, a: 0, dir: c ? -1 : 1, at: home, to: 1, doors: u >= 0 ? Math.min(unit((u - .8) / DOORS), unit((60 - u) / DOORS)) : 0, left: 0, rests: true }; }
    const t = (s - OPEN) % this.round, L = this.phases[c]; let k = 7; while (L[k].t > t) k--; const p = L[k], u = t - p.t, left = p.len - u, S = this.stops;
    if (p.at >= 0) return { m: S[p.at], v: 0, a: 0, dir: Math.sign(p.to - p.at), at: p.at, to: p.to, doors: Math.min(unit((u - .8) / DOORS), unit((left - 1.2) / DOORS)), left, rests: false };
    const dir = Math.sign(p.to - p.from), [m, v, a] = along(Math.abs(S[p.to] - S[p.from]), u); return { m: S[p.from] + dir * m, v: dir * v, a: dir * a, dir, at: -1, to: p.to, doors: 0, left, rests: false };
  }
  /** The next cabin one can step into at landing i: which, where to, and in how many seconds it stands there (0: it does already). */
  next(i, s) {
    s = (s % DAY + DAY) % DAY; let b = null; for (const c of [0, 1]) for (const p of this.phases[c]) { if (p.at !== i) continue; const first = OPEN + p.t, r = Math.max(0, Math.floor((s - first - p.len + LAST) / this.round) + 1), from = r < this.rounds ? first + r * this.round : first + DAY, wait = Math.max(0, from - s); if (!b || wait < b.wait) b = { c, to: p.to, wait }; }
    return b;
  }
}
