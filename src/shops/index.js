// Supermarkets and corner shops one can walk into: docs/SUPERMARKETS.md. Only this file, kinds.js and fronts.js are there from the start; the rooms come with the first door she opens.
import { Color } from 'three';
import { U } from '../data.js';
import { H } from '../land.js';
import { Stage } from '../inside/stage.js';
import { cents, pay, price, purse } from '../play/purse.js';
import { doorNear } from './fronts.js';
import { BCN } from '../city.js';

const REACH = 2.7, FULL = 12, POCKET = BCN ? 'Pocket money today' : 'In your pocket';
const key = text => '<kbd class="tap">E</kbd> ' + text.replace(/[<&]/g, '');

export class Shops {
  constructor(below) {
    this.b = below;
    this.G = below.G;
    this.foot = below.foot;
    this.foot.more.push(this);
    this.cart = [];
    this.wait = 0;
  }

  get on() { return !!this.room && this.foot.floor === this.room.floors; }
  get sum() { return cents(this.cart.reduce((n, q) => n + q.price, 0)); }
  get place() {
    const n = this.cart.length;
    return { street: this.door.name, hood: n ? `In the basket: ${n} · ${price(this.sum)}` : this.carried?.packed ? 'All paid' : 'The basket is empty', cross: '', two: true };
  }
  get plan2d() { return this.room.map; }

  // ---- in the street
  update(dt) {
    const f = this.foot;
    if (this.on) return this.room.update(this);
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = .4;
    this.near = f.on && !f.away ? doorNear(this.G.city.relief, f.pos, REACH) : null;
  }
  frame() {
    if (this.room && !this.on) this.end(); // the map took her away
    if (this.foot.on) this.carried?.follow(this.foot);
    else if (this.carried) this.empty(); // she needs both hands on the bike
  }

  hint() {
    if (this.on) {
      const a = this.action();
      return a ? key(a[0]) : '';
    }
    return this.reachable() ? key('Enter ' + this.near.name) : '';
  }
  /** Her own bike comes first if it stands closer than the door. */
  reachable() {
    const f = this.foot, d = this.near;
    if (!d || !f.on || f.away || f.act) return false;
    const far = Math.hypot(d.x - f.pos.x, d.z - f.pos.z);
    return far < REACH + .6 && !(f.near() && Math.hypot(f.left.x - f.pos.x, f.left.z - f.pos.z) < far);
  }
  key(k) {
    if (k !== 'use') return false;
    if (this.busy) return true;
    if (this.on) {
      this.action()?.[1]();
      return true;
    }
    if (!this.reachable()) return false;
    this.enter(this.near);
    return true;
  }

  async enter(door) {
    this.busy = true;
    const f = this.foot, { ui, sound, firsts } = this.G, gone = () => !f.on || f.away || Math.hypot(door.x - f.pos.x, door.z - f.pos.z) > 5;
    f.glide();
    try {
      const { build, Carried, crew } = await import('./rooms.js');
      if (gone()) return;
      if (!this.stage) {
        this.stage = new Stage(this.b);
        this.stage.scene.name = 'shop';
        this.stage.scene.background = new Color();
        this.stage.sky.groundColor.set(0xb9ae9c); // the floor is pale and gives much of the light back
      }
      const x = door.x + door.nx * 1.2, z = door.z + door.nz * 1.2;
      const room = build(door, H(x, z) + this.G.streets.height(x, z));
      await Promise.race([firsts?.ready(room.root, this.stage.scene), new Promise(ok => setTimeout(ok, 5000))]); // the door opens when the shelves are ready to be drawn
      if (gone()) {
        room.dispose();
        room.print.dispose();
        return;
      }
      this.empty();
      this.door = door;
      this.stage.scene.add(room.root);
      this.light(room);
      this.room = room;
      this.carried = new Carried(f.bike.hero, room.print, room.bag);
      const spot = room.floors.out(...room.enter);
      f.land(room.floors, ...spot, room.floors.fy, room.floors.fa);
      f.blend = null;
      f.last = [...spot, f.y];
      this.G.walk.head = f.yaw;
      this.G.bike.look = this.G.bike.camPitch = 0;
      this.b.mode = 'below';
      f.loss.stop();
      this.crew = crew(this);
      sound.ping(988, .3, .035);
      sound.ping(784, .45, .03, 'sine', .14);
      ui.toast(door.name, 'Press E at a shelf to take something, then pay at the till.', `${POCKET}: ${price(purse(ui).euros)}`, 4200);
    } catch (error) {
      console.error('shop ' + door.name, error);
      ui.toast(door.name, 'The door is stuck. Press E to try again.', '', 3000);
    } finally { this.busy = false; }
  }

  light({ floors, lamps, kind }) {
    const { scene, sky, sun, lamps: L } = this.stage, night = U.uNight.value;
    scene.background.set(0xb9d4e6).lerp(new Color(0x0d1420), night);
    sky.intensity = 2;
    sun.intensity = kind === 'super' ? .8 : .65;
    L.forEach((lamp, i) => {
      if (!lamps[i]) { lamp.intensity = 0; return; }
      const [x, y, z, power] = lamps[i], [a, b] = floors.out(x, z);
      lamp.position.set(a, floors.fy + y, b);
      lamp.color.set(0xfff6e6);
      lamp.distance = 9;
      lamp.intensity = power;
    });
  }

  // ---- inside
  action() {
    const f = this.foot, room = this.room;
    if (f.act || f.shot || f.ask.open || this.busy) return;
    const [x, z] = room.local(f.pos);
    if (Math.hypot(x, z) < 1.75) return ['Leave the shop', () => this.go()];
    const slot = room.aimed, full = this.cart.length >= FULL;
    if (this.cart.length && (!slot || full) && room.till.near(x, z)) return [`Pay at the till · ${price(this.sum)}`, () => this.till()]; // the bread stands close to the till
    if (!slot || this.carried.packed) return;
    if (full) return ['The basket is full. Pay at the till', () => {}];
    return [`Take · ${slot.item.name} · ${price(slot.item.price)}`, () => this.take(slot)];
  }

  take(slot) {
    const f = this.foot, bag = this.carried, move = bag.reach(f, this.room.take(slot));
    this.G.sound.one('knock', .08, { rate: 1.9 });
    this.cart.push({ ...slot.item, slot });
    f.start('shelf', bag.LONG, {
      pose: move.pose,
      end: () => {
        move.end();
        bag.fill(this.cart);
        this.G.sound.one('gear', .06, { rate: 1.3 });
      },
    });
  }
  back() {
    const q = this.cart.pop();
    if (q) this.room.back(q.slot);
    this.carried.fill(this.cart);
  }

  till() {
    const { ask } = this.foot, money = purse(this.G.ui).euros, sum = this.sum, lines = new Map(), enough = money >= sum;
    for (const q of this.cart) {
      const l = lines.get(q.name) ?? [0, 0];
      lines.set(q.name, [l[0] + 1, l[1] + q.price]);
    }
    ask.show({
      chat: true, who: 'Bon dia!', title: this.door.name, sum: true,
      text: enough ? '' : BCN ? 'That is more than your pocket money. It is topped up tomorrow.' : 'That is more than you have. There is work in town: menu, Work.',
      rows: [[POCKET, price(money)], ...[...lines].map(([name, [n, c]]) => [n > 1 ? `${name} × ${n}` : name, price(cents(c))]), ['Total', price(sum)]],
      options: [
        ...(enough ? [{ text: 'Pay ' + price(sum), go: () => this.pay() }] : []),
        { text: 'Put the last thing back', note: this.cart.at(-1).name, go: () => { this.back(); if (this.cart.length) this.till(); } },
        { text: 'Keep shopping' },
      ],
    });
  }
  pay() {
    const f = this.foot, room = this.room, { ui, sound } = this.G, sum = this.sum;
    if (!this.on || f.act || !pay(ui, sum)) return;
    const [x, z] = room.floors.out(...room.till.stand);
    f.glide();
    f.pos.set(x, 0, z);
    f.yaw = this.G.walk.head = room.floors.fa + room.till.yaw;
    const scene = this.carried.till(room, this.cart, sound);
    f.shot = room.till.shot(f);
    f.start('till', scene.long, {
      pose: scene.pose,
      end: () => {
        f.glide();
        f.shot = null;
        scene.end();
        this.cart = [];
        this.carried.pack();
        ui.toast('Moltes gràcies!', `Paid ${price(sum)} · ${price(purse(ui).euros)} left${BCN ? ' today' : ''}`, 'The bag is yours. Leave by the door.', 3600);
      },
    });
  }

  go() {
    const n = this.cart.length;
    if (!n) return this.leave();
    this.foot.ask.show({
      chat: true, title: 'You have not paid', text: `${n === 1 ? 'One thing is' : n + ' things are'} still in your basket, ${price(this.sum)} in all.`,
      options: [
        { text: 'Go to the till' },
        { text: 'Put everything back and leave', go: () => { while (this.cart.length) this.back(); this.leave(); } },
        { text: 'Walk out without paying', note: 'The alarm will ring', go: () => { this.leave(); this.alarm(); } },
      ],
    });
  }
  /** At most two stars: an officer whistles, but nobody chases a walker with a basket of yoghurt. */
  alarm() {
    const { sound, ui, play } = this.G, heat = play.heat;
    for (let i = 0; i < 14; i++) sound.ping(i & 1 ? 1180 : 1560, .16, .035, 'square', i * .19);
    ui.toast('The shop alarm is ringing', 'You left without paying.' + (heat.off ? '' : ' The Guardia Urbana has been told.'), '', 4200);
    setTimeout(() => heat.add(Math.max(0, Math.min(1.9, 2.8 - heat.v))), 900);
  }

  leave() {
    const f = this.foot, d = this.door, keep = this.carried.packed || this.cart.length > 0;
    f.land(null, d.x + d.nx * 1.25, d.z + d.nz * 1.25, undefined, Math.atan2(d.nx, -d.nz));
    f.last = f.blend = null;
    this.G.walk.head = f.yaw;
    if (f.left && !f.left.away && !f.left.dock) f.loss.start();
    this.end(keep);
  }
  /** Lets the room go. What she bought (or did not) stays in her hand until she gets on a bike. */
  end(keep) {
    const f = this.foot, { print } = this.room;
    if (f.act?.name === 'shelf' || f.act?.name === 'till') f.act = null;
    f.shot = null;
    f.ask.close();
    this.crew?.leave();
    this.crew = null;
    this.room.dispose();
    this.room = null;
    this.cart = [];
    this.wait = .8;
    this.near = null;
    if (keep) this.print = print;
    else { this.empty(); print.dispose(); }
  }
  /** Nothing in her hands any more. */
  empty() {
    this.carried?.dispose();
    this.print?.dispose();
    this.carried = this.print = null;
  }

  render(finish, camera, dt) {
    const b = this.b, f = this.foot, scene = this.stage.scene;
    b.mode = 'below';
    b.depth = 1;
    b.open(null);
    b.above.tick();
    if (b.hero.parent !== scene) scene.add(b.hero);
    if (camera.parent && camera.parent !== scene) scene.add(camera);
    this.stage.follow(f.pos.x, f.y, f.pos.z);
    this.carried?.follow(f);
    this.crew?.draw(camera, dt);
    const night = U.uNight.value, wet = U.uWet.value;
    this.room.dusk(night);
    finish.paint = (r, s, c) => {
      b.swap();
      try { r.render(s, c); } finally { b.swap(); }
      U.uNight.value = U.uWet.value = 0;
    };
    try { finish.render(scene, camera, 1.22); } finally {
      finish.paint = null;
      U.uNight.value = night;
      U.uWet.value = wet;
    }
  }
}
