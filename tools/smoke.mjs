// Does the built game start, and does every shader of it build, wherever one goes? A shader that fails is not reported by the built game: what it should draw is simply not there.
//   npm run build && node tools/smoke.mjs [seconds]
// Needs Chrome, but no graphics card and no network: nothing is drawn. The shaders are made all the same, and those that fail do so before anything is drawn.
// The game makes its shaders gently, so that no ride stutters: one a picture, with a rest after each and a wait for the graphics card. Nobody rides here, so the rests, that wait and the pictures in between are left out (hurry); which shaders are made, and that each must link, stays the same.
// On GitHub's computer one picture takes seconds. So nothing here goes by the clock: every place is waited for, and left only when no more shaders come. The other riders are handed to the game directly: over a room their news would always be too old there, and they would fade before they are seen.
import fs from 'node:fs';
import path from 'node:path';
import { open } from './chrome.mjs';
import { serve, ROOT } from './serve.mjs';
import { PEOPLE, packLook, unpackLook } from '../src/together/people.js';
import { revolve, toWorld, turned } from '../src/norrsken/entrance.js';

const dist = path.join(ROOT, 'dist'), most = (+process.argv[2] || 300) * 1000, began = Date.now();
if (!fs.existsSync(path.join(dist, 'index.html'))) { console.error('no dist/: run npm run build first'); process.exit(2); }

/** Runs in the page before the game: switches drawing off, notes in BROKEN every program that does not link, counts pictures in FRAMES, and says that there are rooms, for only then the game loads what other riders need. */
function withoutDrawing() {
  const gl = WebGL2RenderingContext.prototype, { getExtension, linkProgram } = gl, nothing = () => {};
  for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer', 'generateMipmap']) gl[k] = nothing;
  gl.getExtension = function (name) {
    const ext = getExtension.call(this, name);
    if (ext && name === 'WEBGL_multi_draw') for (const k of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']) Object.defineProperty(ext, k, { value: nothing });
    return ext;
  };
  gl.getSyncParameter = function () { return this.SIGNALED; }; // no card, nothing to wait for
  window.FRAMES = 0;
  const count = () => { window.FRAMES++; requestAnimationFrame(count); };
  requestAnimationFrame(count);
  addEventListener('DOMContentLoaded', () => { if (!document.querySelector('meta[name=rooms]')) document.head.append(Object.assign(document.createElement('meta'), { name: 'rooms' })); });
  window.LINKED = 0;
  window.BROKEN = [];
  gl.linkProgram = function (program) {
    linkProgram.call(this, program);
    window.LINKED++;
    if (this.getProgramParameter(program, this.LINK_STATUS)) return;
    const shaders = this.getAttachedShaders(program), named = shaders.map(s => this.getShaderSource(s).match(/#define SHADER_NAME (.+)/)?.[1]).find(Boolean);
    window.BROKEN.push({ name: named ?? 'a shader without a name', log: [...shaders.map(s => this.getShaderInfoLog(s)), this.getProgramInfoLog(program)].join('\n').replace(/\0/g, '').trim() });
  };
}

// Without a card Chrome's own one makes a finished pipeline of every shader as soon as it links, for a drawing that never comes: half of the time a shader takes.
const SOFTWARE = process.platform === 'darwin' ? {} : { software: true, args: ['--disable-angle-features=warmUpPipelineCacheAtLink'] };
const wrong = [], pause = ms => new Promise(ok => setTimeout(ok, ms)), left = () => most - (Date.now() - began);
const say = text => console.log(((Date.now() - began) / 1000).toFixed(0).padStart(4) + ' s  ' + text);
const site = await serve(dist), here = `http://127.0.0.1:${site.port}/`, page = await open('about:blank', { w: 480, h: 300, ...SOFTWARE }), { p, errors } = page;
let known = 0;

/** Fails if something broke since it was last asked. */
async function check(place) {
  const { linked, broken } = await p.evaluate(() => ({ linked: LINKED, broken: BROKEN }));
  for (const { name, log } of broken.slice(known)) wrong.push(`${place}: ${name} does not build\n${log.split('\n').slice(0, 6).map(l => '      ' + l).join('\n')}`);
  say(`${place}: ${linked} shaders${broken.length > known ? `, ${broken.length - known} BROKEN` : ''}`);
  known = broken.length;
}

/** Waits until the map is read and the town stands. */
async function start() {
  const lost = r => { if (r.url().startsWith(here) && r.status() >= 400) wrong.push(`${r.status()} ${r.url().slice(here.length - 1)}`); };
  p.on('response', lost);
  await p.goto(here + 'index.html?ride');
  for (let told = ''; ;) {
    const now = await p.evaluate(() => {
      document.querySelector('.graphics[open] .continue')?.click();
      return { ready: !!window.LDN, failed: document.querySelector('.err, .graphics[open]')?.textContent, text: document.querySelector('.load p[role=status]')?.textContent };
    }).catch(() => ({}));
    if (now.failed) wrong.push('the page says: ' + now.failed);
    if (now.text && now.text !== told) say(told = now.text);
    if (now.ready || wrong.length) break;
    if (left() < 0) { wrong.push(`still loading after ${most / 1000} s`); break; }
    await pause(200);
  }
  p.off('response', lost);
}

/** Lets the game make its shaders one after the other without a rest, and draws nothing new while some still wait their turn: the next whole picture comes when they are done, and asks for whatever is still missing. */
const hurry = () => p.evaluate(() => {
  const { firsts, finish } = LDN, draw = finish.render;
  firsts.rest = 0;
  finish.render = function (...a) { if (!firsts.jobs.length) return draw.apply(this, a); };
});

/** What the game is doing, for the log when a place is not reached. */
const state = () => p.evaluate(() => {
  const { together: T, firsts, pigeon, foot, below, mode } = LDN;
  return JSON.stringify({ mode, pigeon: pigeon.on, foot: foot.active, below: below?.mode, pictures: FRAMES, waiting: firsts.jobs.length, riders: { part: !!T, loading: !!T?.loading, loaded: !!T?.riders, listed: T?.list?.length, seen: T?.riders?.visible.length, far: T?.riders?.far.mesh.visible } });
}).catch(e => e.message.split('\n')[0]);

/** Does `act` in the page, again every second, for it may be refused while something else moves, until `there` holds. */
async function reach(there, act = () => {}) {
  while (!await p.evaluate(there)) {
    if (left() < 0) throw new Error('not reached. ' + await state());
    await p.evaluate(act);
    await pause(1000);
  }
}

/** Waits until twenty pictures in a row, and two seconds, have asked for no new shader; never longer than a minute. */
async function settle() {
  const look = () => p.evaluate(() => ({ linked: LINKED, frames: FRAMES, waiting: LDN.firsts.jobs.length })), until = Date.now() + 60000;
  for (let from = await look(), since = Date.now(); Date.now() < until;) {
    await pause(250);
    const now = await look();
    if (now.linked !== from.linked || now.waiting) { from = now; since = Date.now(); } else if (now.frames >= from.frames + 20 && Date.now() - since >= 2000) break;
  }
}

/** Other riders as the rooms would give them: one close by, with a face of his own, and one far off. */
const riders = [8, 25].map((metres, i) => ({ metres, sample: { id: 'smoke' + i, looks: { id: 'smoke' + i, name: ['Marta', 'Jordi'][i], ...unpackLook(packLook({ ...PEOPLE[i], person: PEOPLE[i].id })) }, way: 'bike', v: 0, lean: 0, steer: 0, pitch: 0, crank: 0, flags: 0, alpha: 1, deeds: [] } }));

/** Every place that draws in its own way: [name, how to get there]. */
const PLACES = [
  ['street', () => p.evaluate(() => LDN.warm.then(() => { LDN.play.lesson?.end?.(true); LDN.A.quality('high'); }))],
  ['rain at night', () => p.evaluate(() => LDN.sky.set('night', 1))],
  ['on foot', () => reach(() => LDN.foot.active, () => LDN.walk.go('walk'))],
  ['pigeon', () => reach(() => LDN.pigeon.on && !LDN.pigeon.fly, () => { if (!LDN.pigeon.on) LDN.walk.go('pigeon'); })],
  ['riders', async () => {
    await reach(() => !LDN.pigeon.on && !LDN.pigeon.fly, () => { if (LDN.pigeon.on) LDN.walk.go('bike'); });
    await p.evaluate(riders => {
      const T = LDN.together, me = T.self(), all = riders.map(({ metres, sample }) => ({ ...sample, x: me.x + Math.sin(me.yaw) * metres, y: 0, z: me.z - Math.cos(me.yaw) * metres, yaw: me.yaw }));
      T.list = [...all];
      T.see = out => { out.length = 0; out.push(...all); return out; };
    }, riders);
    await reach(() => LDN.together.riders?.far.mesh.visible && LDN.together.riders.active.size > 0);
  }],
  ['Norrsken House', async () => {
    const [x, z] = toWorld(revolve.x, revolve.z + 2.45);
    await p.evaluate(async ([x, z, yaw]) => { LDN.together.see = out => { out.length = 0; return out; }; await LDN.A.to(x, z, 0); LDN.fly = null; if (!LDN.foot.active) LDN.foot.leave('drop'); LDN.foot.land(null, x, z, undefined, yaw); await LDN.there(); }, [x, z, turned(Math.PI)]);
    await reach(() => LDN.below.norrsken.on, () => LDN.below.norrsken.enter());
  }],
  ['Sagrada Família', async () => { await p.evaluate(async () => { await LDN.below.temple.need(); await LDN.below.temple.visit(); }); await reach(() => LDN.below.temple.on); }],
  ['station', async () => { await p.evaluate(async () => { await LDN.below.enter({ station: 'catalunya' }); }); await reach(() => LDN.below.on); }],
  ['interview', () => p.evaluate(() => { LDN.A.interview('amenitiz', {}).catch(e => BROKEN.push({ name: 'the interview', log: e.message })); })],
];

await p.addInitScript(withoutDrawing);
await start();
if (!wrong.length) {
  await hurry();
  await p.waitForFunction(() => LDN.below?.temple && LDN.below.norrsken && LDN.together, null, { timeout: Math.max(1, left()) }).catch(() => wrong.push('the world under the street or the other riders did not load'));
  for (const [place, go] of PLACES) {
    if (left() < 0) { wrong.push(`${place}: not reached within ${most / 1000} s`); break; }
    await go().then(settle).catch(e => wrong.push(`${place}: ${e.message.split('\n')[0]}`));
    await check(place);
  }
}
wrong.push(...new Set(errors.filter(e => e.startsWith('page:'))));
console.log(wrong.length ? 'BAD\n' + wrong.join('\n') : 'the game starts, and every shader builds');
await Promise.race([page.close(), pause(3000)]);
site.close();
process.exit(wrong.length ? 1 : 0);
