import { me } from '../together/me.js';
import { carChooser, coverChooser } from './chooser.js';
import { dressCover, forgetPeople } from './person.js';
import { BRANDS, hire } from '../hire/brands.js';
import { schemeRow } from './scheme.js';
import { density } from '../screen.js';

/** The O of VOLTA: one panot, the cement tile of Barcelona, after the Escofet drawing (millimetres of a tile of 200). While the game loads it makes one full turn, and its circles are carved into the stone, a quarter at a time: what is loaded lies deep and dark, the rest is only marked.
 *  const o = panot(canvas); o.set(0..1) */
function panot(cv) {
  if (cv.clientWidth) cv.width = cv.height = Math.min(640, Math.round(cv.clientWidth * density()));
  const n = cv.width, cap = v => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a + (b - a) * t; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, W = 9, C = Array.from({ length: W * W }, rnd);
  const H = new Float32Array((n + 1) ** 2), G = new Float32Array((n + 1) ** 2), groove = (x, y) => { const r = Math.hypot(x, y), c = Math.abs(r - 32.4); return r > 32.4 ? Math.min(c, Math.abs(Math.hypot(Math.abs(x) - 32.5, Math.abs(y) - 32.5) - 29.3)) : c; };
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = (i + .5) / n * 200 - 100, y = (j + .5) / n * 200 - 100, k = cap(1 - groove(x * .86, y * .86) / 8.3), e = 100 - Math.max(Math.abs(x), Math.abs(y)), u = i / n * (W - 1.01), v = j / n * (W - 1.01), a = u | 0, b = v | 0, q = mix(mix(C[b * W + a], C[b * W + a + 1], u - a), mix(C[(b + 1) * W + a], C[(b + 1) * W + a + 1], u - a), v - b), z = j * (n + 1) + i; G[z] = k; H[z] = -(k * .72 + k * k * .28) * 4.6 - 3.4 * cap(1 - (e + q * 1.4 - .7) / 5) ** 1.6 + q * .5 + (rnd() - .5) * .14; }
  /** The tile with its circles only marked, or carved: deep and dark, darkest towards the light, where the edge throws its shade. */
  const draw = deep => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), I = g.createImageData(n, n), D = I.data, s = n / 200 * 1.2, h = z => H[z] + (deep ? -G[z] * .9 : G[z] * 3.5);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const z = j * (n + 1) + i, x = ((i + .5) / n * 200 - 100) * .86, y = ((j + .5) / n * 200 - 100) * .86, dx = (h(z + 1) - h(z)) * s, dy = (h(z + n + 1) - h(z)) * s, lit = cap((dx * .60 + dy * .52 + .60) / Math.hypot(dx, dy, 1)); let b = (.40 + lit * 1.08) * (1 - (deep ? .22 : .05) * G[z]) * (1 + (rnd() - .5) * .06);
      if (deep) { const heart = Math.hypot(x, y) < 32.4, on = heart ? 1 : cap((37.3 - Math.hypot(Math.abs(x) - 32.5, Math.abs(y) - 32.5)) / 2), u = heart ? x : x - Math.sign(x) * 32.5, v = heart ? y : y - Math.sign(y) * 32.5; b *= mix(1, mix(.27, .74, cap(.5 + (u * .75 + v * .66) / 66)), on); }
      const t = (j * n + i) * 4; D[t] = 205 * b; D[t + 1] = 204 * b; D[t + 2] = 197 * b; D[t + 3] = 255; } g.putImageData(I, 0, 0); return c; };
  const marked = draw(false), carved = draw(true), g = cv.getContext('2d'), part = document.createElement('canvas'); part.width = part.height = n; const pg = part.getContext('2d'), SOFT = 16, EDGE = .55, R = 33.4 / .86 / 200 * n; let now = -1;
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return { set(v) { if (v === now) return; now = v; const q = v * 4, k = Math.min(4, Math.floor(q + 1e-6)), f = q - k, turn = v >= 1 ? 0 : (k + (still ? 0 : ease(cap((f - .72) / .28)))) * Math.PI / 2, to = (k + cap(f / .72)) * (Math.PI / 2 + EDGE / 4); pg.globalAlpha = 1; pg.drawImage(marked, 0, 0);
    const within = (path, a) => { pg.save(); pg.beginPath(); path(); pg.clip(); pg.globalAlpha = a; pg.drawImage(carved, 0, 0); pg.restore(); };
    for (let m = 0; m < SOFT; m++) { const end = Math.min(Math.PI * 2, to - m / (SOFT - 1) * EDGE); if (end > 0) within(() => { pg.moveTo(n / 2, n / 2); pg.arc(n / 2, n / 2, n, 0, -end, true); }, 1 / (SOFT - m)); } // the petals one after the other, with a soft edge
    const heart = () => pg.arc(n / 2, n / 2, R, 0, 7); pg.save(); pg.beginPath(); heart(); pg.clip(); pg.drawImage(marked, 0, 0); pg.restore(); if (v > 0) within(heart, cap(v)); // the heart grows darker with the whole
    g.clearRect(0, 0, n, n); g.save(); g.translate(n / 2, n / 2); const m = Math.abs(Math.sin(turn * 2)), z = .86 - .13 * m; g.scale(z, z); g.rotate(turn); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = n * .05; g.shadowOffsetY = n * .025; g.drawImage(part, -n / 2, -n / 2); g.restore(); } };
}
/** What is being prepared: each line names something that is really being built or fetched, spread evenly over the wait. */
const LINES = globalThis.COVER_LINES || /* another city brings its own: tools/city-page.mjs */ [[0, 'Ruling Cerdà’s grid, 113 metres to a block'], [.071, 'Cutting the corners off the Eixample'], [.143, 'Raising Montjuïc, Collserola and the Carmel'], [.214, 'Pouring the sea in at Barceloneta'], [.286, 'Lifting the last cross onto the Sagrada Família'], [.357, 'Smashing tiles for Gaudí’s benches'], [.429, 'Filling 540 Bicing stations'], [.5, 'Setting the metro clocks to the second'], [.571, 'Feeding the pigeons of Plaça de Catalunya'], [.643, 'Planting plane trees down the Rambla'], [.714, 'Hanging the washing in the Raval'], [.786, 'Rolling out the striped awnings'], [.857, 'Laying the panots, 20 centimetres each'], [.929, 'Sweeping the pavement'], [1, 'Som-hi! (Let’s go)']];
const lineAt = v => { let t = LINES[0][1]; for (const [a, s] of LINES) if (v >= a) t = s; return t; };
/** Sets the cover of the page in motion: picture and way go together, the O makes its one turn (volta) while the game loads. */
(() => {
  const el = document.querySelector('.load.cv'); if (!el) return; const O = panot(el.querySelector('.logo canvas')), st = el.querySelector('[role=status]'), pc = el.querySelector('.pc'), bar = el.querySelector('.bar2 i'), meter = bar.parentNode, I = [...el.querySelectorAll('input')], A = [...el.querySelectorAll('.art')]; let P = A.map(a => a.appendChild(document.createElement('canvas'))), who = coverChooser(el.querySelector('.in'), el.querySelector('.menu'), el.querySelector('.foot')), VERBS = { walk: 'Walk', bike: 'Ride', car: 'Choose', pigeon: 'Fly' }, bikes = schemeRow(BRANDS);
  const car = carChooser(el.querySelector('.foot'));
  I.find(q => q.value === 'bike').parentNode.after(bikes);
  I.find(q => q.value === 'car').parentNode.after(car.row);
  let done = 0, want = 0, until = 0, run = 0, last = 0, was = -1, seen = false, held = '';
  const show = async () => {
    const way = I.find(q => q.checked)?.value;
    car.show(way === 'car');
    who.verb(VERBS[way]);
    bikes.classList.toggle('off', way !== 'bike');
    const i = A.findIndex(a => a.dataset.w === way);
    if (way !== 'car') {
      A[i].style.backgroundImage ||= `url(./cover/${way}.webp)`;
      const dressed = dressCover(P[i], way, { ...me }, hire.brand);
      if (!seen) await Promise.race([dressed, new Promise(f => setTimeout(f, 1500))]);
    }
    if (I.find(q => q.checked)?.value !== way) return;
    seen = true;
    for (const a of A) a.classList.toggle('on', a.dataset.w === way);
  };
  for (const q of I) q.addEventListener('change', show); show(); addEventListener('me', show); addEventListener('brand', show); addEventListener('load', () => setTimeout(() => { for (const a of A) if (a.dataset.w !== 'car') a.style.backgroundImage ||= `url(./cover/${a.dataset.w}.webp)`; }, 2500));
  const paint = () => { O.set(done); bar.style.width = done * 100 + '%'; const n = Math.round(done * 100); if (n !== was) { was = n; pc.textContent = held ? '' : n + ' %'; meter.setAttribute('aria-valuenow', n); const t = held || lineAt(done); if (st.textContent !== t) st.textContent = t; } };
  const tick = t => { const d = Math.min(.05, (t - last) / 1000 || .016); last = t; done = done < want ? Math.min(want, done + Math.max(d * .12, (want - done) * d * (want === 1 ? 9 : 2.2))) : Math.min(until, done + (until - done) * d * .16); paint(); run = done < want || done < until - .004 ? requestAnimationFrame(tick) : 0; };
  // the game's own count, and the share of the wait that has really passed by then (measured; the last hundredth is a third of it). Between two reports the floor goes on slowly, never as far as the next.
  const PACE = [[0, 0], [.6, .1], [.66, .16], [.737, .3], [.839, .41], [.873, .55], [.98, .7], [1, 1]];
  self.FLOOR = { preview: car.preview, get carModel() { return car.model; }, get carColour() { return car.colour; }, /** Resolves when nobody is choosing any more. After that the cover changes no more and lets go of its people. */ async chosen() { if (who.busy) { held = 'Ready when you are'; was = -1; self.FLOOR.progress(1); } await who.free(); el.inert = true; if (el.querySelector('.driving')) st.textContent = held = 'Preparing your car…'; removeEventListener('me', show); removeEventListener('brand', show); setTimeout(() => { car.release(); forgetPeople(); for (const c of P) c.width = c.height = 0; }, 6000); }, progress(v) { let i = PACE.findIndex(q => q[0] > v); if (i < 0) want = until = 1; else { const [a, b] = PACE[i - 1], [c, d] = PACE[i]; want = b + (d - b) * (v - a) / (c - a); until = d; } if (!run) { last = performance.now(); run = requestAnimationFrame(tick); } } }; paint(); self.FLOOR.progress(0);
})();
