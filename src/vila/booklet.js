// The little book on the town that Entre línies sells for four euros: six double pages one turns with the arrows. The book is INVENTED, what it says is not: under each page stands where it was read.
const WIKI = ['Catalan Wikipedia, Vilafranca del Penedès', 'https://ca.wikipedia.org/wiki/Vilafranca_del_Pened%C3%A8s'], MAP = ['Heritage map, Diputació de Barcelona', 'https://patrimonicultural.diba.cat/'], TOWN = ['Tourist office, guide to the modernista route (2025)', 'https://www.turismevilafranca.com/'];
export const PAGES = [
  ['A free town', 'The name says it: vila franca, a town with freedoms, given to whoever came to live here. It is first written about between 1108 and 1151, when the old hill town of Olèrdola was emptying and the plain filling up.', 'In 1218 King Jaume I called an assembly here.', WIKI],
  ['The railway and the vines', 'The railway arrived in 1865, between Martorell and Tarragona, and wine and barrels had a quick way to the sea and to Barcelona.', 'Today some 42,600 people live here, and the vines still begin where the last street ends.', WIKI],
  ['Thirty-three houses', 'With the money of the wine came new fronts: stucco, iron, glass and glazed tile. The modernista route of the tourist office counts thirty-three stops, most of them a short walk from the Rambla.', 'Look up: the best is seldom at the height of the shop windows.', TOWN],
  ['People upon people', 'The Castellers de Vilafranca began in 1948, the Xicots in 1982. Towers of people go up in front of the town hall at the Festa Major, for Sant Fèlix, on 30 August.', 'The Falcons, who build pyramids of their own kind, are here since 1959.', WIKI],
  ['The beasts', 'The dragon is written about since 1600: 3.95 metres, 107 kilos, six places for fire. The eagle since 1601; it dances on somebody’s shoulders with a dove in its beak. The giants since 1600.', 'All of them come out for the Festa Major, and the fire with them.', MAP],
  ['An almond in five coats', 'A catània is a toasted almond in caramel, in a paste of almond, hazelnut, cocoa and milk, and in dark chocolate powder. The Cudié family has made them here since 1946.', 'The name was registered in 1989.', ['Heritage map, Diputació de Barcelona, no. 73633', 'https://patrimonicultural.diba.cat/print/pdf/node/73633']],
];
const CSS = `
.booklet { position: absolute; inset: 0; display: grid; place-items: center; background: #0d0a07b8; pointer-events: auto; z-index: 30; padding: 16px } .booklet.off { display: none }
.booklet article { position: relative; box-sizing: border-box; display: grid; grid-template-columns: 1fr 1fr; width: min(940px, 96vw); min-height: min(560px, 74dvh); max-height: 86dvh; overflow: auto; color: #2b2118; background: linear-gradient(90deg, #f3ead6 0 46%, #d9caa9 49.6%, #b7a37d 50%, #dccdac 50.4%, #f5edda 54%); border-radius: 4px 10px 10px 4px; box-shadow: 0 0 0 6px #5b1f1a, 0 26px 70px #000a; font: 400 19px/1.55 Georgia, "Times New Roman", serif }
.booklet section { padding: 52px 46px 74px; min-width: 0 } .booklet h2 { font: italic 400 38px/1.12 Georgia, serif; margin: 0 0 20px; color: #6b2019; text-transform: none; text-wrap: balance } .booklet p { margin: 0 0 16px; text-wrap: pretty } .booklet .big { font: italic 400 150px/1 Georgia, serif; color: #6b201933; margin: 0 0 14px } .booklet .src { font: 500 14px/1.4 var(--font-sans); color: #5c4b38 } .booklet a { color: inherit }
.booklet nav { position: absolute; right: 22px; bottom: 16px; display: flex; gap: 8px; align-items: center; font: 600 15px/1 var(--font-sans) } .booklet nav button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 22px; background: #2b2118; color: #f5edda; font: inherit } .booklet nav button:disabled { opacity: .35 } .booklet nav span { font-variant-numeric: tabular-nums; padding: 0 6px }
@media (max-width: 700px) { .booklet article { grid-template-columns: 1fr; background: #f3ead6; font-size: 17px } .booklet section { padding: 26px 24px 0 } .booklet section + section { padding: 12px 24px 84px } .booklet .big { font-size: 60px; margin: 0 } .booklet h2 { font-size: 30px } }`;
export class Booklet {
  constructor(root, closed) {
    this.closed = closed; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); const e = this.el = document.createElement('div'); e.className = 'booklet off'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'A little book on Vilafranca'); root.append(e); this.n = 0;
    addEventListener('keydown', q => { if (!this.open) return; const d = { ArrowRight: 1, Space: 1, ArrowLeft: -1 }[q.code]; if (d) this.turn(d); else if (q.code === 'Escape' || q.code === 'KeyE') this.close(); else if (q.code === 'Tab' || q.code === 'Enter') return q.stopImmediatePropagation(); q.preventDefault(); q.stopImmediatePropagation(); }, true); e.onclick = q => { if (q.target === e) this.close(); };
  }
  get open() { return !this.el.classList.contains('off'); }
  read() { this.n = 0; this.el.classList.remove('off'); this.draw(); this.el.querySelector('.next').focus(); }
  turn(d) { const n = this.n + d; if (n < 0 || n >= PAGES.length) return; this.n = n; this.draw(); }
  close() { this.el.classList.add('off'); document.activeElement?.blur?.(); this.closed?.(); }
  draw() {
    const [h, a, b, [name, link]] = PAGES[this.n]; this.el.innerHTML = `<article><section><p class="big" aria-hidden="true">${this.n + 1}</p><h2>${h}</h2></section><section><p>${a}</p><p>${b}</p><p class="src">From: <a href="${link}" target="_blank" rel="noopener">${name}</a></p></section><nav><button class="back">Back</button><span>${this.n + 1} / ${PAGES.length}</span><button class="next">Next</button><button class="shut">Close</button></nav></article>`;
    const q = c => this.el.querySelector(c); q('.back').disabled = !this.n; q('.next').disabled = this.n === PAGES.length - 1; q('.back').onclick = () => this.turn(-1); q('.next').onclick = () => this.turn(1); q('.shut').onclick = () => this.close();
  }
}
