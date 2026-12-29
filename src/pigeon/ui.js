import { bird } from './bird.js';
const CSS = `.swap { position: absolute; right: 26px; bottom: 22px; display: flex; gap: 8px; pointer-events: auto } .swap button { width: 52px; height: 52px; border-radius: 50%; background: #14161ab8; color: #fff; display: grid; place-items: center; padding: 0; transition: background .18s, transform .18s } .swap button:hover { background: #14161a; transform: scale(1.06) } .swap button[aria-pressed=true] { background: #fff; color: #14161a } .swap svg { width: 34px; height: 34px } .swap .call { width: auto; height: 34px; align-self: center; border-radius: 17px; padding: 0 14px; font-weight: 700; font-size: 14px; display: none } #ui.flying .swap .call { display: block }
#ui.flying .goal, #ui.flying .trip { opacity: 0 !important } #ui.flying .hint { bottom: auto; top: 84px }
@media (max-width: 900px), (max-height: 560px) { .swap .call { position: absolute; left: 0; bottom: calc(100% + 10px) } }
@media (max-width: 640px) { .swap { left: 12px; right: 12px; bottom: 14px; gap: 6px; justify-content: center } .swap button { width: 46px; height: 46px } .swap .call { left: auto; right: 4px; bottom: calc(100% + 52px) } #ui.flying .hint { top: 122px } }
@media (max-width: 420px) { .swap { gap: 5px } .swap button { width: 40px; height: 40px } .swap svg { width: 28px; height: 28px } }
@media (max-height: 560px) { .swap { left: auto; right: 128px; bottom: 14px; gap: 6px } .swap button { width: 44px; height: 44px } .swap .call { left: 0; right: auto; bottom: calc(100% + 10px) } }`;
export const BIKE = '<svg viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8.6" cy="21.5" r="5.4"/><circle cx="25.4" cy="21.5" r="5.4"/><path d="M8.6 21.5l4.6-9h8.6M13.2 12.5l3.6 9 5-9M16.8 21.5H8.6M25.4 21.5l-4.4-12h3.4M11.4 11h3.8"/></svg>';
export const BIRD = '<svg viewBox="0 0 34 34" fill="currentColor" aria-hidden="true"><path d="M27.6 8.1c-2.5-.9-4.6.3-5.6 2.4-.8 1.700-1.500 2.500-3.300 3.200C14.200 15.400 9.600 17 2.800 23.600c3 .200 5.200-.200 7-.900 1.500 1.700 3.700 2.700 6.300 2.700h.200l-.700 3.300h-1.700v1.100h5v-1.100h-2.100l.800-3.700c4.900-1.200 7.600-5.200 7.900-9.900l.100-2.700 3.200-1.100z"/><circle cx="26" cy="10.300" r=".95" fill="#fff" class="eye"/></svg>';

export const FEET = '<svg viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18.6" cy="6.2" r="2.9" fill="currentColor" stroke="none"/><path d="M17.6 12.2l-1.7 8.2M15.9 20.4l4.3 3.6 1.5 5.6M15.9 20.4l-2 5-3.6 4M17.4 12.7l-4.6 2.2-1.4 4.2M18 12.7l2.6 3.8 4 1.3"/></svg>';

export const CAR = '<svg viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.400 22.500H5.600c-.9 0-1.500-.6-1.500-1.500v-2.600c0-1.200.8-2.100 2-2.300l4.300-.8 4.200-3.700c.7-.6 1.600-1 2.600-1h2.900c1 0 2 .4 2.700 1.100l3.500 3.500 1.900.3c1.300.2 2.200 1.300 2.200 2.600V21c0 .9-.6 1.500-1.500 1.500h-1.600M12.800 22.500h8.700"/><circle cx="10.100" cy="22.700" r="2.700"/><circle cx="24.200" cy="22.700" r="2.700"/></svg>';

export class Switch {
  /** go(way): bike, walk, pigeon, car or call. */
  constructor(root, go) {
    this.root = root; this.go = go; const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); const e = this.el = document.createElement('div'); e.className = 'swap off'; e.innerHTML = `<button class="call" title="The bike comes to the nearest street below you">Bike, come here</button><button aria-label="Ride the bike" title="Ride the bike (Tab)">${BIKE}</button><button aria-label="Walk" title="Walk (Z)">${FEET}</button><button aria-label="Be the pigeon" title="Be the pigeon (Tab)">${BIRD}</button><button aria-label="Drive the car" title="Drive the car (N)">${CAR}</button>`; root.append(e); const [call, a, w, b, d] = e.children; this.a = a; this.w = w; this.b = b; this.d = d; const off = f => ev => { f(); ev.currentTarget.blur(); }; call.onclick = off(() => this.go('call')); a.onclick = off(() => this.go('bike')); w.onclick = off(() => this.go('walk')); b.onclick = off(() => this.go('pigeon')); d.onclick = off(() => this.go('car')); this.set(false);
  }
  set(on) { this.a.setAttribute('aria-pressed', !on); this.b.setAttribute('aria-pressed', on); this.b.querySelector('.eye').setAttribute('fill', on ? '#fff' : '#14161a'); this.root.classList.toggle('flying', on); }
  /** Which of the four she is now: src/play/walk.js knows. */
  mark(way) { for (const [e, k] of [[this.a, 'bike'], [this.w, 'walk'], [this.b, 'pigeon'], [this.d, 'car']]) e.setAttribute('aria-pressed', k === way); }
  show(on) { if (on === this.on) return; this.on = on; this.el.classList.toggle('off', !on); }
}
export const speed = () => Math.round(bird.speed * 3.6);
