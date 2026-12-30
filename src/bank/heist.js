// The rules of the caper, without pictures: a hall with a guard, a dial, a bag to fill against the clock, and a way home. Nobody is threatened, and nobody is hurt.
//   calm   she is a customer      open   the vault stands open and the clock runs      street   outside with the bag, on foot      chase   on the bike, with the Guardia Urbana behind her
import { ROPE } from './plan.js';

/** Seconds: with the vault open, from the door to a bike, and until the vault can be tried again. */
export const CLOCK = 45, GRACE = 30, COUNTED = 180, SHOWN_OUT = 45;
/** Euros in a handful, and how many handfuls each trolley holds. */
export const LOOT = { cash: { worth: 12000, n: 4, name: 'Banknotes' }, gold: { worth: 24000, n: 3, name: 'Gold bar' } };
/** How fast the needle of each tumbler turns, in radians a second, and how far off the notch still counts. */
const TUMBLERS = [[2.3, .34], [-2.9, .29], [3.5, .25]];
const GRAB = .7, NOTICE = 1.5, TAU = Math.PI * 2;
const between = (a, b) => ((a - b) % TAU + TAU * 1.5) % TAU - Math.PI;

export class Dial {
  constructor(dice = Math.random) { this.dice = dice; this.n = 0; this.a = 0; this.stuck = 0; this.turn(); }
  turn() { this.notch = this.a + Math.PI * (.6 + this.dice() * .8); }
  get width() { return TUMBLERS[Math.min(this.n, 2)][1]; }
  get open() { return this.n === TUMBLERS.length; }
  step(dt) { if (this.stuck > 0) this.stuck -= dt; else if (!this.open) this.a += TUMBLERS[this.n][0] * dt; }
  /** 'click', 'open' or 'miss'. A miss lets the last tumbler fall back, and makes a noise. */
  press() {
    if (this.open || this.stuck > 0) return '';
    if (Math.abs(between(this.a, this.notch)) > this.width) { this.n = Math.max(0, this.n - 1); this.stuck = .5; this.turn(); return 'miss'; }
    this.n++; this.stuck = .12; this.turn(); return this.open ? 'open' : 'click';
  }
}

export class Heist {
  constructor(dice) { this.dice = dice; this.phase = 'calm'; this.shut = 0; this.reset(); }
  reset() { this.phase = 'calm'; this.dial = null; this.taken = { cash: 0, gold: 0 }; this.left = 0; this.grab = 0; this.heed = 0; this.warned = false; }
  get bag() { return Object.entries(this.taken).reduce((sum, [k, n]) => sum + n * LOOT[k].worth, 0); }
  /** More of it brings more of them. */
  get force() { return this.taken.gold ? 3 : 1; }
  /** It ends here, and the vault stays shut for a while. */
  end(wait = COUNTED) { const bag = this.bag; this.reset(); this.shut = wait; return bag; }

  /** Begins to turn the dial, or goes on where she left it. */
  try() { return this.phase === 'calm' && this.shut <= 0 ? this.dial ??= new Dial(this.dice) : null; }
  press() { const what = this.dial?.press() || ''; if (what === 'open') { this.phase = 'open'; this.left = CLOCK; this.dial = null; this.heed = 0; } return what; }
  /** One handful out of a trolley. */
  take(kind) { if (this.phase !== 'open' || this.grab > 0 || this.taken[kind] >= LOOT[kind].n) return 0; this.taken[kind]++; this.grab = GRAB; return LOOT[kind].worth; }
  /** Out of the door. True if there is something in the bag. */
  leave() { if (this.phase !== 'open') { this.dial = null; this.heed = 0; return false; } if (!this.bag) { this.end(SHOWN_OUT); return false; } this.phase = 'street'; this.left = GRACE; return true; }

  /**
   * One step on foot. own: [x, z] in the bank, or null outside. seen: the guard has her before his eyes.
   * 'warned' and 'out': he found her behind the rope, once and twice. 'bag': he saw her with the vault open. 'late': the clock has run out.
   */
  step(dt, own, seen) {
    this.shut = Math.max(0, this.shut - dt); this.grab = Math.max(0, this.grab - dt);
    if (this.phase === 'open' || this.phase === 'street') { this.left -= dt; if (this.left <= 0) return 'late'; }
    const wrong = !!own && own[1] < ROPE && seen; this.heed = wrong ? this.heed + dt : Math.max(0, this.heed - dt * .7);
    if (this.heed < NOTICE) return '';
    this.heed = 0; if (this.phase === 'open') { if (this.left <= 12) return ''; this.left = 12; return 'bag'; }
    this.dial = null; if (this.warned) { this.end(SHOWN_OUT); return 'out'; } this.warned = true; return 'warned';
  }
  /** What the guard knows, from 0 to 1. */
  get notice() { return Math.min(1, this.heed / NOTICE); }
}
