// A visit to the bank, from the front door to the money that is hers or not. Loaded when somebody goes in. What counts is in heist.js; here it is seen, heard and played.
import { Color } from 'three';
import { U, clamp } from '../data.js';
import { Stage } from '../inside/stage.js';
import { breath } from '../transit/kit/breath.js';
import { Floors } from '../transit/floor.js';
import { on } from '../play/bus.js';
import { dispose } from '../poblenou/kit.js';
import { BANK, CASH, COUNTER, GOLD, HALL, RESERVE, ROPE, toOwn, toWorld } from './plan.js';
import { CLOCK, GRACE, Heist, LOOT } from './heist.js';
import { BankHud, money } from './hud.js';
import { Loot } from './loot.js';
import { Parts } from './parts.js';
import { Staff } from './staff.js';
import { hall } from './hall.js';
import { vault } from './vault.js';

const FULL = Object.values(LOOT).reduce((a, q) => a + q.n * q.worth, 0), DOOR = 2.6; // euros in the vault; seconds in which the round door opens
/** x, y, z in the bank, power, reach, colour. */
const LAMPS = [[0, 3.9, -4.4, 30, 11, 0xffdfac], [-5.6, 3.7, -6.4, 14, 8, 0xffd495], [5.6, 3.7, -6.4, 14, 8, 0xffd495], [0, 4.1, -10.2, 16, 7, 0xffe2b3], [0, 1, -16, 12, 7, 0xffdfad], [0, RESERVE.y + 3.6, -23.1, 26, 10, 0xffeed8]];
const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const minutes = s => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;

export class Caper {
  constructor(bank) {
    this.bank = bank; const G = this.G = bank.G; this.foot = bank.foot; this.play = G.play; this.ui = G.ui; this.sound = G.sound; this.rules = new Heist(); this.room = this.staff = null; this.door = 0; this.turning = false;
    this.saved = this.play.saved.bank ||= { cash: 0, best: 0, done: 0, caught: 0 }; this.hud = new BankHud(this.ui.root); this.loot = new Loot(G.bike.hero);
    this.stage = new Stage(bank.b); this.stage.scene.name = 'bank'; this.stage.scene.background = new Color(0x1a1713); this.stage.sky.intensity = 1.05; this.stage.sun.intensity = .9;
    on('fined', () => { if (this.rules.phase === 'chase') this.lose('Caught', 'back in the vault before lunch'); }); on('abandoned', () => { if (this.rules.phase === 'chase') this.lose('Left behind', 'the bag stayed with the bike'); });
  }

  // ---- in and out
  /** Builds the inside. y: the height of its marble above the sea. */
  async open(y) {
    const { x, z, yaw } = BANK, floors = new Floors({ x, y, z, yaw }), k = new Parts(floors); hall(k, floors); const moving = vault(k, floors), root = k.finish(); root.position.set(x, y, z); root.rotation.y = -yaw; root.updateMatrixWorld(true);
    LAMPS.forEach(([a, h, b, power, far, color], i) => { const lamp = this.stage.lamps[i]; if (!lamp) return; const [u, v] = toWorld(a, b); lamp.position.set(u, y + h, v); lamp.color.setHex(color); lamp.intensity = power; lamp.distance = far; });
    try { await this.bank.b.above.ready(this.stage.scene, root, breath); } catch (e) { dispose(root); throw e; } return { ...moving, root, floors };
  }
  enter(room) { this.room = room; this.stage.scene.add(room.root); this.turning = false; this.ajar(0); this.staff = Staff.of(this); if (this.rules.phase !== 'calm') this.rules.end(0); }
  drop(room) { dispose(room.root); }
  /** Lets go of the room and sends its people back to the street. */
  end() { this.staff?.leave(); this.staff = null; this.turning = false; this.hud.turn(null); this.hud.show('', ''); if (this.room) dispose(this.room.root); this.room = null; }
  /** She is out by some other way than the door, by the map for one: nothing goes with her. */
  quit() { this.end(); if (this.rules.phase === 'open') this.lose('Left behind', 'the bag is still down there'); }
  /** Out by the front door. With something in the bag it begins in earnest. */
  leave() {
    const got = this.rules.leave(); this.bank.out(!got); if (!got) return this.strip();
    this.play.heat.trill(); this.play.hud.pop('The alarm!', 0, { note: 'The Guardia Urbana is on its way. Get on a bike' });
  }

  // ---- what she can do
  get own() { return toOwn(this.foot.pos); }
  /** [words, what happens] of the E key where she stands. */
  action() {
    const R = this.rules, [x, z] = this.own, y = this.foot.y - this.room.floors.fy, near = ([a, b], r) => Math.hypot(x - a, z - b) < r;
    if (y < -3) { for (const [kind, at] of [['cash', CASH], ['gold', GOLD]]) if (R.phase === 'open' && near(at, 2.1) && R.taken[kind] < LOOT[kind].n) return [`${LOOT[kind].name} into the bag · ${money(LOOT[kind].worth)}`, () => this.grab(kind)]; return null; }
    if (z > HALL - .9 && Math.abs(x) < 1.7) return [R.bag ? 'Out with the bag' : 'Leave the bank', () => this.leave()];
    if (z < -10 && Math.abs(x) < 1.25 && R.phase === 'calm') return R.shut > 0 ? [`The vault is being counted. Again in ${minutes(R.shut)}`, () => {}] : this.turning ? ['Stop the needle on the green', () => this.press()] : ['Turn the dial', () => { this.turning = !!R.try(); }];
    if (z < COUNTER.z + 2.1 && z > COUNTER.z && Math.abs(Math.abs(x) - COUNTER.x) < 2.9) return ['Talk to the teller', () => this.talk()];
    return null;
  }
  talk() {
    const say = (text, options) => this.foot.ask.show({ who: 'The teller', title: BANK.name, text, options }), bye = { text: 'Nothing, thank you.' };
    say('Bon dia! We take buttons, foreign coins and good advice. How can I help?', [
      { text: 'What is behind the round door?', go: () => say('The reserves. Three clicks on the dial and it opens, but past the rope it is staff only. Ramon looks that way every time he comes down the hall.', [{ text: 'And when he goes back up?', go: () => say('Then he looks at the square. He likes the pigeons. Why do you ask?', [{ text: 'No reason.' }]) }, bye]) },
      { text: 'Is the cash machine broken?', go: () => say('Since 1974. The part is on its way.', [bye]) }, bye]);
  }
  press() {
    const S = this.sound, what = this.rules.press();
    if (what === 'miss') { S.thud(.3); S.ping(180, .3, .07, 'square'); this.staff?.noise(); }
    if (what === 'click') { S.ping(1240, .06, .06, 'triangle'); S.thud(.12); }
    if (what === 'open') { this.turning = false; S.ping(520, .5, .06, 'triangle'); S.ping(780, .7, .06, 'triangle', .16); S.thud(.5); this.staff?.chat(); this.play.hud.pop('Open!', 0, { note: `${CLOCK} seconds, while Ramon has a chat at the counter` }); }
  }
  grab(kind) {
    const worth = this.rules.take(kind); if (!worth) return; this.room.heaps[kind][this.rules.taken[kind] - 1].visible = false; this.loot.fill(this.rules.bag / FULL);
    if (kind === 'gold') { this.sound.ping(1760, .3, .05, 'triangle'); this.sound.thud(.25); } else this.sound.one('knock', .1, { rate: 2.2 });
  }

  // ---- as time goes by
  /** Once a step while she is on foot. */
  step(dt) {
    const R = this.rules, inside = this.bank.on; let own = null, seen = false;
    if (!inside && R.phase === 'calm') { if (R.shut) R.step(dt, null, false); return; }
    if (inside) {
      own = this.own; this.staff?.step(dt); this.seen = seen = !!this.staff?.sees(own, this.foot.y - this.room.floors.fy);
      if (this.turning && (own[1] > -9.8 || Math.abs(own[0]) > 1.5)) this.turning = false; if (this.turning) R.dial?.step(dt); if (R.phase === 'open' && this.door < 1) this.ajar(Math.min(1, this.door + dt / DOOR));
    }
    const what = R.step(dt, own, seen);
    if (what === 'warned') { this.turning = false; this.foot.glide(); const F = this.room.floors, [a, b] = F.out(1.5, -6.4); this.foot.land(F, a, b, F.fy, F.fa); this.G.walk.head = this.foot.yaw; this.ui.toast('“Perdoni, that is staff only”', 'The guard walks you back over the rope. He will not say it twice.', '', 4200); }
    if (what === 'out') { this.bank.out(true); this.ui.toast('Shown to the door', 'Politely. Come back in a minute.', '', 4200); }
    if (what === 'bag') { this.play.heat.trill(); this.ui.toast('“Ei! La bossa!”', 'He has seen you. Run!', '', 2600); }
    if (what === 'late') this.lose('Too slow', inside ? 'the guard closes the vault and shows you out' : 'the Guardia was there before you found a bike');
    this.strip();
  }
  /** Once a picture, however she moves: on the bike the Guardia comes, and when nobody is behind her any more the bag is hers. */
  ride(dt) {
    const R = this.rules; if (R.phase === 'calm' && !R.shut) return;
    const heat = this.play.heat, mode = this.play.mode(); if (mode !== 'foot') R.shut = Math.max(0, R.shut - dt); // on foot step() counts
    if (R.phase === 'street') {
      if (mode === 'ride') { const L = this.play.lesson; L.seen = true; if (L.on) L.end(true); heat.off = false; heat.steal(R.force); R.phase = 'chase'; this.play.hud.pop('Guardia Urbana!', 0, { note: 'Lose them, and the loot is yours' }); this.strip(); }
      else if (mode === 'pigeon' || mode === 'drive') this.lose('Left behind', mode === 'pigeon' ? 'the bag is too heavy for wings' : 'the bag stayed on the pavement');
    } else if (R.phase === 'chase') { if (mode === 'foot' || mode === 'pigeon' || mode === 'drive') this.lose('Left behind', 'the bag stayed with the bike'); else if (mode === 'ride' && !heat.cop && !heat.coming && !heat.stars) this.keep(); }
  }
  strip() {
    const R = this.rules, H = this.hud, bag = R.bag ? ` · Loot ${money(R.bag)}` : '', y = this.bank.on ? this.foot.y - this.room.floors.fy : 0; H.turn(this.turning ? R.dial : null);
    if (R.phase === 'open') return H.show(BANK.name + bag, y < -3 ? R.bag < FULL ? 'Fill the bag, then up and out' : 'That is all of it. Up and out!' : R.bag ? 'Out by the front door' : 'Down the stairs to the reserves', R.left / CLOCK, R.left < 13);
    if (R.phase === 'street') return H.show(BANK.name + bag, this.foot.near() ? 'Get on your bike!' : `Get to a bike: Z calls one · ${Math.ceil(R.left)} s`, R.left / GRACE, R.left < 11);
    if (R.phase === 'calm' && this.bank.on && this.own[1] < ROPE && !R.shut) return H.show('Staff only', this.seen ? 'The guard is looking this way! Back over the rope' : 'The guard has his back to you', R.notice, this.seen);
    H.show('', '');
  }

  // ---- how it ends
  lose(title, why) { const inside = this.bank.on, bag = this.rules.end(); this.loot.fill(0); if (bag) { this.saved.caught++; this.ui.save(); } if (inside) this.bank.out(true); this.strip(); this.play.hud.pop(title, 0, { note: bag ? `${money(bag)}: ${why}` : why }); this.sound.ping(233, .4, .06, 'square'); }
  keep() {
    const R = this.rules, S = this.saved, all = R.bag === FULL, gold = R.taken.gold, sum = R.end(), record = sum > S.best; this.loot.fill(0); S.cash += sum; S.done++; S.best = Math.max(S.best, sum); this.strip(); this.play.score.city('Clean getaway', Math.round(sum / 60), 'Nobody hurt, nobody the wiser'); this.ui.save(); this.sound.found();
    this.play.result({ name: BANK.name, unit: '€', score: sum, best: S.best, record, goals: [['Three clicks on the dial', true], [gold ? `${gold} of ${LOOT.gold.n} heaps of gold` : 'No gold: it stands at the back on the right', gold > 0], [all ? 'Not a note left behind' : 'Something was left for the next one', all], ['Lost the Guardia Urbana', true]], note: '“Mystery on Plaça de Catalunya: thief wipes feet on the way out”' }, () => { this.play.shut(); this.G.gps?.set({ x: BANK.x, z: BANK.z, name: BANK.name, icon: 'door' }); });
  }

  // ---- drawing
  /** k: how far the round door is open, from 0 to 1. She can pass once the leaf is out of the way. */
  ajar(k) { this.door = k; const { leaf, wheel, gate, stock } = this.room; stock.visible = k > 0; wheel.rotation.z = -smooth(k, 0, .47) * 2.3 * Math.PI; leaf.position.x = -4.17 * smooth(k, .38, 1); for (const g of gate) g.open = k > .8 ? 1 : 0; }
  draw(finish, camera, dt) {
    const b = this.bank.b, f = this.foot, scene = this.stage.scene; b.mode = 'below'; b.depth = 1; b.open(null); b.above.tick(); if (b.hero.parent !== scene) scene.add(b.hero); if (camera.parent && camera.parent !== scene) scene.add(camera);
    this.stage.follow(f.pos.x, f.y, f.pos.z); this.staff?.draw(camera, dt); const night = U.uNight.value, wet = U.uWet.value;
    finish.paint = (r, s, c) => { b.swap(); try { r.render(s, c); } finally { b.swap(); } U.uNight.value = U.uWet.value = 0; };
    try { finish.render(scene, camera, 1.1); } finally { finish.paint = null; U.uNight.value = night; U.uWet.value = wet; }
  }
}
