import { MathUtils, Vector3 } from 'three';
import { pitch } from './pitch.js';
import { kick } from './kick.js';
import './match.css';

const clamp = MathUtils.clamp;

function scoreboard() {
  const root = document.createElement('section');
  root.className = 'penalties'; root.tabIndex = -1; root.setAttribute('aria-label', 'Camp Nou penalties');
  root.innerHTML = `
    <header><div class="pn-name"><strong>Camp Nou</strong><span>vs FC Barcelona</span></div>
      <div class="pn-score"><b></b><div>${'<i></i>'.repeat(5)}</div></div></header>
    <button class="pn-exit"><kbd>Esc</kbd> Leave pitch</button>
    <div class="pn-target"></div>
    <output aria-live="polite"></output>
    <div class="pn-controls">
      <div class="pn-force">Power <div><i></i></div><b></b></div>
      <span></span>
      <button hidden>Play again <kbd>Enter</kbd></button>
    </div>`;
  document.body.append(root); root.focus();
  const find = s => root.querySelector(s);
  return { root, exit: find('.pn-exit'), score: find('.pn-score b'), pips: root.querySelectorAll('.pn-score i'),
    target: find('.pn-target'), outcome: find('output'), power: find('.pn-force'), fill: find('.pn-force i'), value: find('.pn-force b'),
    hint: find('.pn-controls span'), replay: find('.pn-controls button') };
}

/** Borrows the city renderer until the player leaves the pitch. The host routes key presses here while the city sleeps. */
export function play({ renderer, keys, sound, input }) {
  const game = pitch(), hud = scoreboard(), events = new AbortController(), { signal } = events;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const old = { clear: renderer.autoClear, shadow: renderer.shadowMap.autoUpdate, reset: renderer.info.autoReset };
  renderer.autoClear = renderer.shadowMap.autoUpdate = renderer.info.autoReset = true;
  const mixer = sound.m;
  if (mixer) mixer.to(mixer.town.gain, 0, .08);
  const held = new Set(), aim = new Vector3(), cursor = new Vector3(), ray = new Vector3();
  let raf, shot, done, since, elapsed = 0, goals = 0, taken = 0, scored = false, previous, source, clock = 0;
  let pad = keys.pad, button = false, last = performance.now();
  const power = () => source === undefined ? 0 : clamp((performance.now() - since) / 970, 0, 1);
  function controls() {
    hud.hint.textContent = pad ? 'Left stick to aim · Hold A, release to shoot' : 'Aim with the mouse or arrows · Hold click or Space, release to shoot';
    hud.exit.firstElementChild.textContent = pad ? 'B' : 'Esc';
    hud.replay.firstElementChild.textContent = pad ? 'A' : 'Enter';
  }
  function score() {
    hud.score.textContent = `${goals} / 5`;
    for (let i = 0; i < 5; i++) {
      if (i >= taken) hud.pips[i].className = i === taken ? 'pn-next' : '';
    }
  }
  function ready() {
    shot = null; scored = false; elapsed = 0; hud.outcome.textContent = '';
    hud.replay.hidden = true; hud.target.hidden = hud.power.hidden = hud.hint.hidden = false;
    hud.root.focus(); score(); controls();
  }
  function restart() {
    taken = goals = 0; previous = undefined; aim.set(0, 1.15, 0); ready();
  }
  function charge(who) {
    if (!hud.replay.hidden && who === 'pad') return restart();
    if (shot || source !== undefined) return;
    source = who; since = performance.now();
  }
  function shoot(who) {
    if (source !== who || shot) return;
    shot = kick(aim.x, aim.y, power(), previous);
    previous = Math.abs(aim.x) < .7 ? 0 : Math.sign(aim.x);
    source = undefined; hud.target.hidden = hud.hint.hidden = hud.power.hidden = true;
  }
  function point(e) {
    if (shot || (source !== undefined && source !== e.pointerId)) return;
    if (pad) { pad = false; controls(); }
    const eye = game.camera.position;
    ray.set(2 * e.clientX / innerWidth - 1, 1 - 2 * e.clientY / innerHeight, .5).unproject(game.camera).sub(eye);
    aim.copy(eye).addScaledVector(ray, -eye.z / ray.z);
  }
  function key(e) {
    const k = e.code;
    if (e.type === 'keyup') {
      held.delete(k); if (k === 'Space') shoot('key'); return;
    }
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (k === 'Escape') return done();
    if (e.target.tagName === 'BUTTON' && (k === 'Space' || k === 'Enter')) return;
    if (pad) { pad = false; controls(); }
    if (k === 'Enter' && !hud.replay.hidden) return restart();
    if (k === 'Space') charge('key');
    held.add(k);
  }
  function cancel() { held.clear(); source = undefined; }
  function steer(dt) {
    const down = (...codes) => Number(codes.some(c => held.has(c)));
    let x = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'), y = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown');
    const g = keys.g && navigator.getGamepads?.()[keys.g.index];
    if (g) {
      const a = g.buttons[0].pressed, b = g.buttons[1].pressed;
      if (b) return done();
      const ax = Math.abs(g.axes[0]) > .16 ? g.axes[0] : 0, ay = Math.abs(g.axes[1]) > .16 ? g.axes[1] : 0;
      if (a || ax || ay) { if (!pad) { pad = true; controls(); } x = ax; y = -ay; }
      if (a !== button) { button = a; a ? charge('pad') : shoot('pad'); }
    } else if (button) { button = false; cancel(); }
    if (!shot) {
      aim.x = clamp(aim.x + x * 3.75 * dt, -4.4, 4.4); aim.y = clamp(aim.y + y * 2.45 * dt, .1, 3.2);
    }
  }
  function result() {
    scored = true; const goal = shot.result === 'Goal';
    if (goal) goals++;
    hud.pips[taken++].className = goal ? 'pn-goal' : 'pn-miss'; score();
    hud.outcome.innerHTML = `<strong>${shot.result}</strong><span>${shot.kmh} km/h</span>`;
    keys.rumble(goal ? .5 : .25, .6, 170);
    if (goal) mixer?.shot('crowd', { gain: .58, rate: 1.25, bus: mixer.ui });
    else if (shot.result === 'Saved') sound.thud(.32);
    else if (shot.result === 'Post' || shot.result === 'Crossbar') sound.ping(368, .36, .12);
  }
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, .06); last = now; clock += dt;
    steer(dt);
    if (shot && hud.replay.hidden) {
      elapsed += dt;
      const before = shot.t;
      shot.advance(elapsed, game.player, clock);
      if (before < 0 && shot.t >= 0) { sound.thud(.8); keys.rumble(.25, .32, 90); }
      if (shot.result && !scored) result();
      if (shot.t > 1.96) {
        if (taken === 5) {
          hud.outcome.innerHTML = `<strong>${goals} out of 5</strong><span>Against FC Barcelona</span>`;
          hud.replay.hidden = false;
        } else ready();
      }
    }
    game.update(shot, dt, clock, reduced);
    if (!shot) {
      cursor.copy(aim).project(game.camera);
      hud.target.style.left = `${50 + 50 * cursor.x}%`; hud.target.style.top = `${50 - 50 * cursor.y}%`;
      const value = Math.round(power() * 100);
      hud.fill.style.width = `${value}%`; hud.value.textContent = value + '%';
    }
    renderer.render(game.scene, game.camera);
    raf = requestAnimationFrame(frame);
  }
  return new Promise(resolve => {
    done = resolve; input.key = key;
    hud.exit.onclick = done; hud.replay.onclick = restart;
    hud.root.onpointermove = point;
    hud.root.onpointerdown = e => {
      if (!e.isPrimary || e.button || e.target.closest('button')) return;
      hud.root.focus(); point(e); charge(e.pointerId); hud.root.setPointerCapture(e.pointerId);
    };
    hud.root.onpointerup = e => { if (source === e.pointerId) { point(e); shoot(e.pointerId); } };
    hud.root.onpointercancel = cancel;
    addEventListener('blur', cancel, { signal });
    restart(); frame(last);
  }).finally(() => {
    cancelAnimationFrame(raf); events.abort(); hud.root.remove(); game.dispose();
    renderer.autoClear = old.clear; renderer.shadowMap.autoUpdate = old.shadow; renderer.info.autoReset = old.reset;
  });
}
