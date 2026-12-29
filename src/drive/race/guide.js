import { clamp } from '../../data.js';
import { wrap } from '../../play/ways.js';
import { Pilot } from './pilot.js';
import { Ribbon } from './ribbon.js';
import { TOP } from './route.js';

const STRAY = 20, MISSED = 20, LIFT = 1, BRAKE = 1.22, HOT = .5, COOL = .1, AHEAD = .4, SOON = 5, LEAST = 90, NEXT = 70, PASSED = 6, BACKWARDS = -.3;

/** Tells the player the fastest way along the course and through the traffic, with the eyes of a rival. It only shows: whoever leaves the line is pointed to the next gate instead. */
export class Guide {
  constructor(scene, streets) { this.streets = streets; this.ribbon = new Ribbon(scene, streets); }
  /** line: from racingLine(); steps: the turns of the way; finish: metres along the way. */
  start(line, steps, finish) { this.line = line; this.finish = finish; this.turns = steps.filter(s => !s.there && s.m < finish); this.pilot = new Pilot(line); this.cap = TOP; this.hot = false; this.ribbon.place(line, this.turns, finish); }
  stop() { this.ribbon.hide(); this.ribbon.mesh.removeFromParent(); }

  step(dt, car, others, gate, { go, night, shown, closest }) {
    const P = this.pilot, L = this.line; P.follow(dt, car); if (this.away(car) > STRAY) P.i = closest();
    const q = L[P.i], off = this.away(car) > STRAY, missed = q.way > gate.m + MISSED, at = q.way + (car.x - q.x) * q.dx + (car.z - q.z) * q.dz;
    if (go && !off) P.heed(dt, car, others, this.streets); else { P.aside = P.want = 0; P.slow = Infinity; }
    this.cap += (Math.min(P.slow, TOP) - this.cap) * Math.min(1, dt * 8); const heat = v => { const most = Math.min(v, this.cap); return most > TOP - 1 ? 0 : clamp((car.speed / most - LIFT) / (BRAKE - LIFT), 0, 1); };
    if (go && shown && !off && !missed) this.ribbon.draw(at, night); else this.ribbon.hide();
    if (off || missed) return { kind: 'gate', turn: wrap(Math.atan2(gate.x - car.x, car.z - gate.z) - car.yaw), m: Math.hypot(gate.x - car.x, gate.z - car.z), missed };
    if (car.speed > 2 && car.fx * q.dx + car.fz * q.dz < BACKWARDS) return { kind: 'round' };
    const k = this.turns.findIndex(s => s.m > at - PASSED), s = this.turns[k], near = Math.max(LEAST, car.speed * SOON); this.hot = heat(L[Math.min(L.length - 1, P.i + Math.ceil(car.speed * AHEAD / 4))].v) > (this.hot ? COOL : HOT);
    if (s && s.m - at < near) { const then = this.turns[k + 1]; return { kind: 'turn', turn: s.turn, m: Math.max(0, s.m - at), name: s.name, then: then && then.m - s.m < NEXT ? then.turn : 0, hot: this.hot }; }
    return this.finish - at < near ? { kind: 'finish', m: Math.max(0, this.finish - at) } : null;
  }
  away(car) { const q = this.line[this.pilot.i]; return Math.hypot(q.x - car.x, q.z - car.z); }
}
