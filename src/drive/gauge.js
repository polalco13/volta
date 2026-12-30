/** What the synthesiser hears about: sixty times a second one row of numbers, and now and then a blow. No three.js, no page, no sound. */
import { RADIUS } from './body.js';
import { engineSpeed } from './engine.js';
export const VOICES = ['', '3', 's', 'y', 'cyberbeast', 'taycan', 'carmen'];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const OWN = ['on', 'inside', 'speed', 'pull', 'regen', 'revs', 'wet', 'left', 'right', 'scrape', 'side', 'voice', 'brake', 'throttle', 'cylinders', 'rpm', 'red', 'load', 'shift', 'down', 'turbo', 'boost', 'wear', 'highGear', 'flatPlane'], EACH = ['rate', 'load', 'slip', 'ground'], FAR = ['gain', 'low', 'pan', 'pitch', 'speed', 'pull', 'slip'];
/** Where each number stands in the row: AT.speed; AT.wheel + 4 * i + W.slip; AT.rival + 7 * i + R.gain. */
export const LIGHT = 8, AT = Object.fromEntries(OWN.map((k, i) => [k, i])), W = Object.fromEntries(EACH.map((k, i) => [k, i])), R = Object.fromEntries(FAR.map((k, i) => [k, i]));
AT.wheel = OWN.length; AT.rival = AT.wheel + 4 * EACH.length; export const SIZE = AT.rival + LIGHT * FAR.length;
/** Kinds of ground: as streets.surface() has them, and setts, which only the ears tell from asphalt. */
export const SETTS = 5;
export const BLOWS = ['spring', 'kerb', 'wall', 'post', 'car'];
const JOLT = .45, CALM = .13;

export class Gauge {
  constructor() { this.row = new Float32Array(SIZE); this.blows = []; this.was = [0, 1, 2, 3].map(() => ({ up: 0, fast: 0, ground: null, calm: 0 })); this.rub = this.at = this.x = this.z = 0; }
  /** The car has jumped to another place: what the wheels stood on before means nothing. */
  forget() { for (const q of this.was) { q.ground = null; q.calm = CALM * 2; } this.rub = 0; this.blows.length = 0; }
  /** about: { on, inside, throttle 0..1, revs 0..1, wet 0..1, stone: null, 'setts', 'paving' or 'asphalt', left, right: how near the houses are, 0..1 }. */
  read(dt, car, { on = true, inside = false, throttle = 0, revs = 0, rpm = engineSpeed(car, revs), wet = 0, stone = null, left = 0, right = 0 } = {}) {
    if (Math.hypot(car.x - this.x, car.z - this.z) > 3 + car.speed * dt * 3) this.forget(); this.x = car.x; this.z = car.z; const q = this.row, v = car.speed, push = car.push2 * (car.v < -.3 ? -1 : 1);
    const petrol = car.spec?.petrol, box = petrol && car.gearbox, reverse = car.v < -.3, pedal = car.pedal || 0;
    q[AT.on] = on && !car.damage?.dead ? 1 : 0; q[AT.inside] = inside ? 1 : 0; q[AT.speed] = v; q[AT.revs] = revs; q[AT.wet] = wet; q[AT.left] = left; q[AT.right] = right;
    q[AT.voice] = Math.max(0, VOICES.indexOf(car.spec?.voice));
    q[AT.highGear] = car.highGear ? 1 : 0;
    q[AT.flatPlane] = petrol?.flatPlane ? 1 : 0;
    q[AT.brake] = reverse ? throttle : pedal;
    q[AT.throttle] = Math.max(revs, reverse ? pedal : throttle);
    q[AT.pull] = clamp(Math.max(push / 7.8, q[AT.throttle] * clamp((v - 12) / 26, 0, .62)), 0, 1);
    q[AT.regen] = v > .6 ? clamp((-push - .5) / 3.6, 0, 1) * (1 - q[AT.throttle]) : 0;
    q[AT.cylinders] = petrol ? petrol.cylinders || 4 : 0;
    q[AT.rpm] = rpm; q[AT.red] = petrol?.red || 6500;
    q[AT.load] = Math.max(box?.load ?? q[AT.throttle], revs * .68);
    q[AT.shift] = box?.shift || 0; q[AT.down] = box?.down ? 1 : 0;
    q[AT.turbo] = petrol?.turbo ? 1 : 0; q[AT.boost] = petrol?.turbo ? box?.boost || 0 : 0;
    q[AT.wear] = car.damage?.wear || 0;
    q[AT.scrape] = this.rub; q[AT.side] = this.at; this.rub = 0; const hit = [0, 0], kind = [0, 0];
    car.wheels.forEach((w, i) => {
      const k = AT.wheel + 4 * i, p = this.was[i], fast = dt > 0 ? (w.up - p.up) / dt : 0, jolt = Math.abs(fast - p.fast), axle = i >> 1, high = w.ground > 0;
      q[k + W.rate] = w.rate; q[k + W.load] = w.load; q[k + W.slip] = w.slip; q[k + W.ground] = w.ground > 1 ? w.ground : stone === 'setts' ? SETTS : stone === 'paving' || w.ground === 1 && stone !== 'asphalt' ? 1 : 0;
      p.calm = Math.max(0, p.calm - dt); if (!p.calm && p.ground !== null && v > .7) { const step = p.ground !== high; if (step || jolt > JOLT) { const s = Math.max(step ? clamp(.12 + v / 42, 0, .8) : 0, clamp((jolt - JOLT * .6) / 3, 0, 1)); if (s > hit[axle]) { hit[axle] = s; kind[axle] = step ? 1 : 0; } p.calm = CALM; } }
      p.up = w.up; p.fast = fast; p.ground = high;
    });
    hit.forEach((s, i) => s && this.blows.push([kind[i], s, 0])); return q;
  }
  /** Something is touched at t: the car slides along it. their: metres a second it moves itself. */
  touch(car, t, their = 0) { const [vx, vz] = car.at(t.x, t.z), along = Math.max(0, Math.abs(vz * t.nx - vx * t.nz) - their); if (along > this.rub) { this.rub = along; this.at = this.side(car, t); } }
  /** A blow of so many metres a second at t. kind: one of BLOWS. */
  blow(car, t, blow, kind) { this.blows.push([BLOWS.indexOf(kind), clamp(blow / 13, .05, 1), this.side(car, t) * .6]); }
  side(car, t) { return clamp(((t.z - car.z) * car.fx - (t.x - car.x) * car.fz) / car.hw, -1, 1); }
  rival(i, { gain, low, pan, pitch }, body) {
    const q = this.row, k = AT.rival + 7 * i; q[k + R.gain] = gain; if (!(gain > 0)) return; let slip = 0, rate = 0; for (const w of body.wheels) { slip = Math.max(slip, w.slip * (w.ground < 2 ? 1 : 0)); rate = Math.max(rate, Math.abs(w.rate)); }
    q[k + R.low] = low; q[k + R.pan] = pan; q[k + R.pitch] = pitch; q[k + R.speed] = Math.min(rate * RADIUS, 60); q[k + R.pull] = clamp(body.push2 / 7.8, -.6, 1); q[k + R.slip] = slip * (1 - .85 * q[AT.wet]);
  }
}
