// The rules of the caper at Banc Barcelona, without a browser: node --test tools/bank/heist.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { CLOCK, COUNTED, Dial, Heist } from '../../src/bank/heist.js';
const DT = 1 / 60, dice = () => .5;
/** Waits for the needle to stand on the notch, then presses. */
const click = (press, dial) => { for (let i = 0; i < 600; i++) { const d = ((dial.a - dial.notch) % 6.283185 + 9.424778) % 6.283185 - 3.141593; if (dial.stuck <= 0 && Math.abs(d) < .05) return press(); dial.step(DT); } return 'never'; };
const opened = () => { const h = new Heist(dice), d = h.try(); assert.deepEqual([click(() => h.press(), d), click(() => h.press(), d), click(() => h.press(), d)], ['click', 'click', 'open']); return h; };

test('three clicks open the vault, a miss costs one', () => {
  const d = new Dial(dice); assert.equal(click(() => d.press(), d), 'click'); d.step(.2); assert.equal(d.press(), 'miss'); assert.equal(d.n, 0); assert.equal(d.press(), '', 'it sticks for a moment');
  const h = opened(); assert.equal(h.phase, 'open'); assert.equal(h.left, CLOCK);
});
test('the guard warns once, then shows her out', () => {
  const h = new Heist(dice); h.try(); for (let i = 0; i < 60; i++) assert.equal(h.step(DT, [0, -11], true), '', 'a second is forgiven');
  for (let i = 0; i < 200; i++) h.step(DT, [0, -7], true); assert.equal(h.notice, 0, 'before the rope he does not mind'); const seen = () => { for (let i = 0; i < 200; i++) { const w = h.step(DT, [0, -11], true); if (w) return w; } };
  assert.equal(seen(), 'warned'); assert.equal(h.dial, null); assert.equal(seen(), 'out'); assert.equal(h.try(), null, 'not again at once');
});
test('the bag holds what was taken, gold brings more police, and the clock ends it', () => {
  const h = opened(); assert.equal(h.take('cash'), 12000); assert.equal(h.take('cash'), 0, 'one handful at a time'); assert.equal(h.force, 1);
  for (let i = 0; i < 60; i++) h.step(DT, [3, -24], false); assert.equal(h.take('gold'), 24000); assert.equal(h.bag, 36000); assert.equal(h.force, 3); assert.equal(h.leave(), true); assert.equal(h.phase, 'street');
  let what = ''; for (let i = 0; i < 4000 && !what; i++) what = h.step(DT, null, false); assert.equal(what, 'late'); assert.equal(h.end(), 36000); assert.equal(h.phase, 'calm'); assert.equal(h.shut, COUNTED);
});
test('leaving with nothing is no crime', () => { const h = opened(); assert.equal(h.leave(), false); assert.equal(h.phase, 'calm'); });
