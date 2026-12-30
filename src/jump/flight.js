// How she falls and glides, and what a landing is worth. Sums only, no three.js.
// push: -1 (S) .. 1 (W). turn: -1 (left) .. 1 (right). sink: metres a second downwards. over: metres of air below her.
import { clamp, lerp } from '../data.js';

/** Under the canopy: metres a second forwards and down with no key, with W and with S; radians a second. A real round one hardly glides: this one does, or the rings could not be reached. */
export const CANOPY = { speed: 8, fast: 12, slow: 2.6, sink: 5.4, sinkFast: 8.4, sinkSlow: 3.9, turn: .95 };
export const FREEFALL = { speed: 7, fast: 11, slow: 3, sink: 54, sinkFast: 66, sinkSlow: 44, turn: 1.1 };
/** Seconds after the pull: the bag has left the pack, the lines are stretched, the mouth begins to fill, the canopy is full. */
export const DEPLOY = { bag: .22, lines: .5, snivel: 1, inflate: 1.9 };
/** Below this many metres she begins to brake by herself. */
export const FLARE = 9;
const BITE = [.8, 1.6], GRIP = 4.6, G = 9.81;
const soft = (v, a, b) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, pick = (k, mid, fast, slow) => k >= 0 ? lerp(mid, fast, k) : lerp(mid, slow, -k);

/** The speeds she tends to: { speed, sink }. */
export function glide(open, push, turn, over = 1e9) {
  const F = open ? CANOPY : FREEFALL, speed = pick(push, F.speed, F.fast, F.slow), sink = pick(push, F.sink, F.sinkFast, F.sinkSlow) + (open ? 1.5 * turn * turn : 0);
  if (!open || over >= FLARE) return { speed, sink }; const h = Math.max(0, over); return { speed: Math.min(speed, 3 + .55 * h), sink: Math.min(sink, 2.3 + .36 * h) };
}
/** Her sink after dt seconds, the same for any length of step. deploy: seconds since the pull, below 0 before it. */
export function fall(sink, dt, deploy, push, turn, over) {
  const free = glide(false, deploy < 0 ? push : 0, 0).sink, bite = deploy < 0 ? 0 : soft(deploy, ...BITE), to = lerp(free, glide(true, push, turn, over).sink, Math.sqrt(bite)), rate = lerp(G / free, GRIP, bite);
  return to + (sink - to) * Math.exp(-rate * dt);
}
/** Later than this many metres above the ground the parachute opens by itself. */
export const openHeight = sink => 22 + 1.4 * Math.max(0, sink);
/** How far each hand has drawn its handle down, 0..1. */
export function pulls(push, turn) { const both = push < 0 ? -push * .9 : 0; return { L: Math.min(1, both + Math.max(0, -turn) * .75), R: Math.min(1, both + Math.max(0, turn) * .75) }; }
/** d: metres from the middle of the rings. 1000 points there, none from 40 m on. */
export const points = d => d < .3 ? 1000 : Math.round(100 * Math.max(0, 1 - d / 40) ** 3) * 10;
export const verdict = d => d < .75 ? 'Dead centre' : d < 3 ? 'On the mark' : d < 8.6 ? 'Very close' : d < 12 ? 'In the rings' : d < 40 ? 'Not far off' : 'Safe and sound';
