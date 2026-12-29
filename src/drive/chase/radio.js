import { hash } from '../../data.js'; import { BCN } from '../../city.js'; import { RADIO, ROADS } from '../../cities/vilafranca-places.js';

/** What the police say to one another. {car}, {street}, {way} and {n} are filled in. */
const LINES = {
  call: ['A {car} has been stolen on {street}. The owner is sitting in the road and describing it with both hands.', 'All cars: {car}, taken on {street}. The driver was still in it. He is not any more.', 'Stolen {car}, {street}. Yes, while waiting at a light. No, the light was red.'],
  ram: ['Somebody has just driven into us on {street}. On purpose, I think.', 'We have been rammed on {street}. My coffee is on the windscreen.'],
  seen: ['I see it: {car}, {street}, {way}.', 'Got them. {street}, {way}. They are not using the indicator.', 'Behind the {car} on {street}, {way}.'],
  way: ['{street}, {way}. Much too fast for a street with that many scooters.', 'Still on {street}, {way}.', 'They are on {street} now, {way}.', '{street}. Whoever parks here should look away.'],
  heat: ['This is getting serious. Heat level {n}.', 'Level {n}. Wake up the others.', 'Level {n}. Tell the mayor it is not about the superblocks.'],
  block: ['Roadblock on {street}. Nobody gets through here.', 'We are closing {street}. Put the cars across.'],
  spikes: ['Spike strip on {street}. Mind your own tyres.'], through: ['They went through the roadblock. Through it!', 'The roadblock is now two roadblocks.'], burst: ['All four tyres. They are driving on the rims.'],
  down: ['We are out. The car is finished. We are fine.', 'Unit down. We will take the metro.', 'Our car is wrecked. The siren still works.'],
  trap: ['The whole thing came down on us!', 'We are under it. Send somebody. Send a broom.'],
  barrels: ['Barrels. Many barrels. They are full.', 'We are standing in red wine. It is a good year, too.'],
  pastry: ['It is an ensaïmada. A big one. It is coming towards us.', 'We have been hit by a pastry. I will not write that in the report.'],
  lost: ['Where did they go? {street}, anybody?', 'I have lost them near {street}.', 'No sign of the {car}. Search the side streets.'],
  again: ['There! {street}!', 'Found them. {street}, {way}.'],
  swapped: ['They have changed cars. We are looking for a {car} with nobody in it.'],
  gone: ['That was that. Back to the bicycles.', 'Let them go. The shift ends at ten.'], busted: ['We have them. {street}. Bring the long form.', 'Out of the car. Slowly. Mind the bike lane.'],
  bird: ['They ... I do not know how to say this. There is only a pigeon.'], back: ['More cars are on their way.', 'Backup is coming. They only have to find a parking space first.'],
};
if (!BCN) Object.assign(LINES, RADIO);
/** In Barcelona nobody says north: it is the sea, the mountain, or one of the two rivers. */
const way = yaw => { const a = ((yaw * 180 / Math.PI) % 360 + 360) % 360; if (!BCN) return ROADS[Math.floor(((a + 45) % 360) / 90 + 3) % 4]; return a > 90 && a <= 180 ? 'towards the sea' : a > 180 && a <= 270 ? 'towards the Llobregat' : a > 270 ? 'towards the mountain' : 'towards the Besòs'; };
/** An everyday word for a paint, given as 0xrrggbb. */
export function colour(hex) { const r = hex >> 16 & 255, g = hex >> 8 & 255, b = hex & 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b); if (hi - lo < 26) return hi > 205 ? 'white' : hi > 120 ? 'silver' : hi > 60 ? 'grey' : 'black'; if (hi === r) return g > 150 ? 'yellow' : g > 90 && b < 90 ? 'orange' : 'red'; return hi === g ? 'green' : 'blue'; }

const HOLD = 4.6, REST = 1.2, GAP = 13;
/** The police radio: one sentence at a time, with a click before and after. */
export class Radio {
  constructor(sound, streets, show) { Object.assign(this, { sound, streets, show }); this.k = 0; this.left = 0; this.next = null; this.quiet = 0; this.car = 'car'; }
  /** at: { x, z, yaw }. now: it cannot wait for the one before. */
  say(what, at, { n = '', now = false } = {}) {
    const L = LINES[what]; if (!L) return; const w = this.streets.where(at.x, at.z, Math.sin(at.yaw), -Math.cos(at.yaw)), text = L[Math.floor(hash(++this.k, 311) * L.length)].replace('{car}', this.car).replace('{street}', w.street || w.hood || 'a side street').replace('{way}', way(at.yaw)).replace('{n}', n); if (now) { this.left = 0; this.next = text; } else if (this.left > REST) this.next ??= text; else this.speak(text);
  }
  speak(text) { this.next = null; this.left = HOLD; this.quiet = 0; this.show(text); this.click(); }
  click() { this.sound.ping(1480, .035, .03, 'square'); this.sound.ping(990, .05, .025, 'square', .05); this.sound.one('grit2', .1, { rate: 2.2, low: 3200, send: 0 }); }
  step(dt) { this.quiet += dt; if (this.left > 0 && (this.left -= dt) <= 0) { this.show(null); this.click(); } if (this.next && this.left <= REST) this.speak(this.next); }
  /** Long enough without a word? */
  get idle() { return this.quiet > GAP; }
  stop() { this.left = 0; this.next = null; this.show(null); }
}
