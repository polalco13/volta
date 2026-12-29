import { Vector3 } from 'three';
import { BCN } from '../city.js';
import { bird, emit } from './bird.js';
import { contacts, dispatches, clipId } from './dispatches.js';
import { Handoff } from './handoff.js';
import { TourQueue } from './tour-queue.js';
import { Intercept } from './intercept.js';
import { Post } from './post.js';
import { LYING } from './food.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bearing = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);

export class Courier {
  constructor(pigeon, game) {
    this.pigeon = pigeon;
    this.game = game;
    this.flight = pigeon.flight;
    this.view = pigeon.view;
    this.intercept = new Intercept(this);
    this.handoff = new Handoff(this);
    this.post = new Post(this);
    game.courier = this;
  }

  get dispatch() { return dispatches[this.index]; }
  get checkpoint() { return this.game.saved.crumbCase || 0; }
  get stage() { return this.contact ? this.index + Number(this.carrying) : this.checkpoint; }
  get sample() { return this.carrying && this.dispatch.samples?.[this.sampleIndex]; }
  get destination() { return this.sample || this.queue?.next || this.contact || contacts[this.stage]; }

  start() {
    if (this.contact) return;
    this.ignore = null;
    this.index = this.stage;
    this.pickup();
    this.post.show(true);
  }

  get nearby() {
    return !this.contact && !this.ignore && this.inside(this.destination);
  }

  stop() {
    if (!this.contact) return;
    if (this.scene) {
      this.endScene();
      this.flight.takeoff();
    }
    if (this.inside(this.contact)) this.ignore = this.contact;
    if (this.contact.person) this.contact.person.gone = 1;
    this.queue?.clear();
    this.queue = null;
    this.contact = null;
    this.carrying = false;
    this.intercept.clear();
    this.handoff.letter.visible = false;
    this.post.show(false);
  }

  key(code) {
    if (code === 'KeyJ') {
      if (this.contact) this.stop();
      else this.start();
      return true;
    }
    if (this.scene) {
      if (code === 'KeyE' || code === 'Space') this.next();
      return true;
    }
    if (code !== 'KeyQ' && code !== 'KeyF') return false;
    if (!this.carrying) this.game.card.shout('Claw dive', this.contact ? 'Pick up the message first' : 'J · Start a secret mission to fight lookouts');
    else if (code === 'KeyQ') this.intercept.select();
    else this.intercept.attack();
    return true;
  }

  pickup() {
    this.carrying = false;
    this.sampleIndex = 0;
    this.contact = { ...contacts[this.index] };
  }

  pavement(at) {
    const { streets, people, place } = this.game, { solid } = this.pigeon;
    for (let r = 0; r <= 56; r += r < 12 ? 2 : 5) {
      for (let i = 0; i < (r ? 20 : 1); i++) {
        const a = i * Math.PI / 10 + r;
        const q = { x: at.x + r * Math.cos(a), z: at.z + r * Math.sin(a) };
        if (streets.surface(q.x, q.z) < 1 || streets.resolve(q, .9) || streets.bumpPosts(q, .8)) continue;
        if (at.cover && (distance(at.cover, q) < 8 || place.cut(at.cover, { ...q, y: 1.55 }))) continue;
        if (people.p.some(p => !p.gone && distance(p, q) < 1.35)) continue;
        if (solid.water(q.x, q.z) || solid.floor(q.x, 40, q.z).y > .45) continue;
        if (solid.ray(new Vector3(q.x, .25, q.z), new Vector3(0, 1, 0), 55)) continue;
        return q;
      }
    }
  }

  actor(at) {
    if (!at.person || at.person.gone) {
      if (distance(at, bird.pos) > 85 || this.game.t < at.retry) return null;
      at.retry = this.game.t + .65;
      const q = this.pavement(at);
      if (!q) {
        if (at.cover) at.cover = null;
        else if (at.weapon && distance(at, bird.pos) < 40) Object.assign(at, { x: bird.pos.x, z: bird.pos.z });
        return null;
      }
      const yaw = bearing(q, bird.pos);
      const p = this.game.people.make({ ...q, id: at.id, yaw, mode: 'stand', home: [q.x, q.z, yaw], fed: 2 });
      if (!p) return null;
      p.has = [];
      p.R = p.L = p.s0.R = p.s0.L = null;
      Object.assign(at, q, { person: p });
    }
    const p = at.person;
    p.home[2] = bearing(p, bird.pos);
    return p;
  }

  inside(at) {
    return bird.pos.y <= 97 && distance(at, bird.pos) < 5;
  }

  meet() {
    const p = this.contact.person, { game } = this;
    const receiving = !!(this.carrying || this.queue);
    this.intercept.clear();
    this.queue?.clear();
    this.queue = null;
    this.scene = { line: 0, t: 0, view: bird.view, receiving, lines: receiving ? this.dispatch.receive : this.dispatch.send };
    bird.sight = null;
    bird.view = 0;
    this.pigeon.fly = null;
    p.yaw = bearing(p, bird.pos);
    this.handoff.perch(p);
    const { x, z } = p;
    game.voices.hush();
    game.voices.dialogue = true;
    if (!receiving) {
      game.fill(LYING.seeds);
      game.noise('peck', x, z);
      emit('eat', { food: LYING.seeds.name, from: 'hand', contact: true });
    } else {
      game.saved.crumbCase = (this.index + 1) % dispatches.length;
      game.add(500 * (this.index + 1), 'Case closed', x, 2, z);
      emit('dispatchDelivered', { index: this.index });
      game.keep();
    }
    this.speak();
  }

  async speak() {
    const s = this.scene, line = s.line, { m } = this.game.sound;
    s.t = 0;
    s.source?.stop();
    s.source = null;
    s.ended = false;
    this.handoff.pose();
    this.post.dialogue();
    if (!m || !BCN || line === s.lines.length) return; // the voices were recorded for Barcelona
    const id = clipId(this.index, s.receiving ? 'receive' : 'send', line);
    try {
      const response = await fetch(`./data/voices/${id}.mp3`);
      if (!response.ok) return;
      const buffer = await m.c.decodeAudioData(await response.arrayBuffer());
      if (this.scene !== s || line !== s.line) return;
      const source = s.source = m.c.createBufferSource();
      source.buffer = buffer;
      source.connect(m.ui);
      source.onended = () => { if (s.source === source) s.ended = true; };
      source.start();
    } catch {
      return;
    }
  }

  next() {
    const s = this.scene;
    if (++s.line < s.lines.length || (!s.receiving && this.dispatch.note && s.line === s.lines.length)) return this.speak();
    this.endScene();
    if (s.receiving) {
      if (++this.index === dispatches.length) {
        this.flight.takeoff();
        this.stop();
        this.game.card.shout('Crumb Society', 'All five cases closed');
      } else {
        this.carrying = false;
        this.sampleIndex = 0;
        this.meet();
      }
      return;
    }
    if (this.dispatch.queue) {
      this.queue = new TourQueue(this);
    } else {
      const from = this.contact;
      this.game.after(6, () => { from.person.gone = 1; });
      this.contact = { ...contacts[this.index + 1] };
      this.carrying = true;
      this.intercept.start(from, this.contact, this.dispatch.ambush);
    }
    bird.yaw = bearing(bird.pos, this.destination);
    this.flight.takeoff(1.35);
    this.view.reset();
  }

  endScene() {
    if (!this.scene) return;
    this.scene.source?.stop();
    this.handoff.release(this.contact.person);
    this.game.voices.dialogue = false;
    bird.view = this.scene.view;
    this.scene = null;
    this.flight.peck = 0;
    this.view.reset();
    this.post.dialogue();
  }

  fail() {
    this.intercept.clear();
    if (this.contact.person) this.contact.person.gone = 1;
    this.pickup();
    this.game.card.shout('Message lost', `Find ${this.contact.name} for another copy`);
  }

  steer(dt) {
    if (!this.contact) return false;
    if (this.scene) {
      const scene = this.scene;
      scene.t += dt;
      this.handoff.pose();
      if (scene.ended && scene.line + 1 < scene.lines.length) this.next();
      return true;
    }
    return this.intercept.dive(dt);
  }

  update(dt) {
    if (this.scene || this.pigeon.wait > 0 || this.pigeon.busy() || this.pigeon.gps.inside?.on) return;
    if (this.ignore && distance(this.ignore, bird.pos) > 8) this.ignore = null;
    const ready = bird.mode !== 'hit' && !this.flight.strike;
    if (ready && this.nearby) this.start();
    if (!this.contact) return;
    if (this.queue?.next) return this.queue.update();
    if (this.sample) {
      if (ready && this.inside(this.sample)) {
        this.game.card.shout(this.sample.name, this.sample.clue);
        this.game.noise('coo', bird.pos.x, bird.pos.z);
        this.sampleIndex++;
      }
      return this.intercept.update(dt);
    }
    const entered = ready && this.inside(this.contact);
    const p = this.actor(this.contact);
    if (p && !p.fallen && (entered || ready && this.inside(p))) return this.meet();
    if (p && !this.carrying && !(this.game.t < this.contact.feed)) {
      this.contact.feed = this.game.t + 4;
      this.game.bodies.gest(p, 'point', 1.1);
      this.game.food.toss('seeds', p.x + Math.sin(p.yaw), p.z - Math.cos(p.yaw));
    }
    if (this.carrying) this.intercept.update(dt);
  }
}
