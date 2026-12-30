import { carChooser, coverChooser } from './chooser.js';
import { BRANDS } from '../hire/brands.js';
import { schemeRow } from './scheme.js';

/** What is being prepared: each line names something that is really being built or fetched, spread evenly over the wait. */
const LINES = globalThis.COVER_LINES || /* another city brings its own: tools/city-page.mjs */ [[0, 'Ruling Cerdà’s grid, 113 metres to a block'], [.071, 'Cutting the corners off the Eixample'], [.143, 'Raising Montjuïc, Collserola and the Carmel'], [.214, 'Pouring the sea in at Barceloneta'], [.286, 'Lifting the last cross onto the Sagrada Família'], [.357, 'Smashing tiles for Gaudí’s benches'], [.429, 'Filling 540 Bicing stations'], [.5, 'Setting the metro clocks to the second'], [.571, 'Feeding the pigeons of Plaça de Catalunya'], [.643, 'Planting plane trees down the Rambla'], [.714, 'Hanging the washing in the Raval'], [.786, 'Rolling out the striped awnings'], [.857, 'Laying the panots, 20 centimetres each'], [.929, 'Sweeping the pavement'], [1, 'Som-hi! (Let’s go)']];
const lineAt = v => { let t = LINES[0][1]; for (const [a, s] of LINES) if (v >= a) t = s; return t; };

function labelReel(video, name) {
  const shots = ['Arc de Triomf', 'Passeig de Colom', 'Arc de Triomf · Metro', 'Sagrada Família'];
  const update = () => {
    const place = shots[Math.floor(video.currentTime / 3)] || shots[0];
    if (name.textContent !== place) name.textContent = place;
  };
  update();
  video.ontimeupdate = video.onemptied = update;
}

/** A city without a film shows its pictures, one after the other: [file, place]. */
function pictures(video, name, list) {
  for (const [src] of list) new Image().src = src;
  let i = 0; const show = () => { [video.poster, name.textContent] = list[i++ % list.length]; };
  show();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const clock = setInterval(() => video.isConnected ? show() : clearInterval(clock), 5000);
}

(() => {
  const el = document.querySelector('.load.cv');
  if (!el) return;
  const st = el.querySelector('[role=status]'), pc = el.querySelector('.pc'), bar = el.querySelector('.bar2 i'), meter = bar.parentNode;
  const car = carChooser(), release = coverChooser(el, schemeRow(BRANDS), car);
  const video = el.querySelector('.reel'), start = el.querySelector('.start');
  const own = globalThis.COVER_PICTURES, place = el.querySelector('.landmark span');
  if (own) pictures(video, place, own); else labelReel(video, place);
  const direct = /[?&](ride|film)\b/.test(location.search);
  if (!own && !direct && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.src = './cover/reel.mp4';
    video.play().catch(() => video.removeAttribute('src'));
  }
  const started = new Promise(resolve => {
    start.onclick = () => {
      start.disabled = true;
      start.textContent = 'Starting…';
      el.querySelector('.loadout').inert = true;
      resolve();
    };
    if (direct) el.querySelector('.loadout').inert = true;
  });
  let done = 0, want = 0, until = 0, run = 0, last = 0, was = -1, held = '';
  const paint = () => {
    bar.style.width = done * 100 + '%';
    const n = Math.floor(done * 100);
    if (n === was) return;
    was = n;
    pc.textContent = held ? '' : n + '%';
    meter.setAttribute('aria-valuenow', n);
    const text = held || lineAt(done);
    if (st.textContent !== text) st.textContent = text;
    if (n === 100) {
      el.classList.add('ready');
      start.disabled = false;
      if (direct) start.click();
    }
  };
  const tick = t => { const d = Math.min(.05, (t - last) / 1000 || .016); last = t; done = done < want ? Math.min(want, done + Math.max(d * .12, (want - done) * d * (want === 1 ? 9 : 2.2))) : Math.min(until, done + (until - done) * d * .16); paint(); run = done < want || done < until - .004 ? requestAnimationFrame(tick) : 0; };
  // the game's own count, and the share of the wait that has really passed by then (measured; the last hundredth is a third of it). Between two reports the floor goes on slowly, never as far as the next.
  const PACE = [[0, 0], [.6, .1], [.66, .16], [.737, .3], [.839, .41], [.873, .55], [.98, .7], [1, 1]];
  self.FLOOR = {
    get carModel() { return car.model; },
    get carColour() { return car.colour; },
    get drift() { return car.drift; },
    async chosen() {
      self.FLOOR.progress(1);
      await started;
      el.inert = true;
      if (el.querySelector('input[value=car]:checked')) st.textContent = held = 'Preparing your car…';
      release();
      video.pause();
      video.removeAttribute('src');
      video.load();
    },
    progress(v) { let i = PACE.findIndex(q => q[0] > v); if (i < 0) want = until = 1; else { const [a, b] = PACE[i - 1], [c, d] = PACE[i]; want = b + (d - b) * (v - a) / (c - a); until = d; } if (!run) { last = performance.now(); run = requestAnimationFrame(tick); } }
  };
  paint(); self.FLOOR.progress(0);
})();
