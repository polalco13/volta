// Seven real shops of Vilafranca in which she spends what she earns (src/vila/purse.js). A shop is a line in shops-list.js (what is real: name, street), a room in shop-rooms.js and its goods here. Goods, prices, rooms and the people behind the counters are INVENTED.
// What is worn, eaten or screwed to the bike is made in shop-wear.js. Things bought stay bought: purse.own; what she has on of them: purse.saved.wear; catànies left in the box: purse.saved.box.
import * as THREE from 'three';
import { project } from '../city.js'; import { U } from '../data.js'; import { lies } from '../land.js'; import { emit } from '../play/bus.js'; import { wear } from '../play/hats.js';
import { Room } from './room.js'; import { euro } from './purse.js'; import { SHOPS } from './shops-list.js'; import { ROOMS } from './shop-rooms.js'; import { stuffs, board, hang, SERIF } from './shop-kit.js'; import { Outfit } from './shop-wear.js'; import { Booklet } from './booklet.js';
export { SHOPS };
const PI = Math.PI, EYES = { fosques: 'Sunglasses, black', tortuga: 'Sunglasses, round, brown', gat: 'Sunglasses, red' }, FEET = { vermelles: 'Ribbon espardenyes, red', blaves: 'Ribbon espardenyes, blue', negres: 'Ribbon espardenyes, black' }, COAT = { mar: 'Sea green', vinya: 'Wine red', mostassa: 'Mustard', crema: 'Cream', nit: 'Night blue' };
const ICE = [['Xixona nougat', 0xd8b98c], ['Chocolate', 0x3d2015], ['Strawberry', 0xe2576b], ['Lemon', 0xf3e27a], ['Hazelnut', 0xb98a58], ['Vanilla', 0xf1d893], ['Pistachio', 0xa9bd6c], ['Mango', 0xf0a032]];
/** Goods: { id, name, price, note } and one of: eat (see Outfit.eat), hat, wear: [place, value], more: a second card, box, read. */
const GOODS = {
  cudie: { hello: 'One to taste, or a box for later?', list: [{ name: 'One catània', price: .8, eat: { food: 'catania', bites: 1, every: 2.4 } }, { name: 'A box of twelve', price: 6.5, box: 12 }, { name: 'A bar of dark chocolate', price: 3.2, eat: { food: 'bar', bites: 7, every: 2.6 } }] },
  xixona: { hello: 'Cone or cup of orxata?', list: [{ name: 'Cone, one scoop', price: 2.8, ice: 1 }, { name: 'Cone, two scoops', price: 3.9, ice: 2 }, { name: 'A cup of orxata', price: 2.6, eat: { food: 'orxata', bites: 8, every: 3 } }] },
  celis: { hello: 'It is still warm.', list: [{ name: 'Croissant', price: 1.6, eat: { food: 'croissant', bites: 7, every: 2.4 } }, { name: 'Ensaïmada', price: 1.9, eat: { food: 'ensaimada', bites: 7, every: 2.4 } }, { name: 'Coca with pine nuts', price: 2.4, eat: { food: 'coca', bites: 8, every: 2.4 } }] },
  biciclera: { hello: 'What does the bike need?', bike: true, list: [{ id: 'bell:ding', name: 'Two-tone bell', price: 12, wear: ['bell', 'ding'] }, { id: 'bell:horn', name: 'Brass horn', price: 15, wear: ['bell', 'horn'] }, { id: 'basket', name: 'Wicker basket', price: 24, wear: ['basket', 1] }, { id: 'lights', name: 'String of lights', price: 18, wear: ['lights', 1] }, { name: 'Frame in another colour', from: 30, more: 'coat' }, { name: 'A small coffee', price: 1.4, eat: { food: 'cup', bites: 4, every: 3 } }] },
  hill: { hello: 'Try them on, there is a mirror.', list: [...Object.entries(FEET).map(([v, name]) => ({ id: 'feet:' + v, name, price: 28, wear: ['feet', v] })), { id: 'straw', name: 'Straw hat for the vines', price: 22, hat: 'straw' }, { id: 'mocador', name: 'Red handkerchief, dotted', price: 9, hat: 'mocador' }] },
  roig: { hello: 'For the road, the beach or the vines?', list: Object.entries(EYES).map(([v, name]) => ({ id: 'eyes:' + v, name, price: 45, wear: ['eyes', v] })) },
  linies: { hello: 'No hurry. Mind the cat.', list: [{ id: 'booklet', name: 'A little book on Vilafranca', price: 4, read: true }, { name: 'A novel from the one-euro crate', price: 1, novel: true }] },
};
const COATS = Object.entries(COAT).map(([v, name]) => ({ id: 'coat:' + v, name, price: 30, wear: ['coat', v] }));
const ALL = [...Object.values(GOODS).flatMap(g => g.list), ...COATS].filter(q => q.id);

class Shop extends Room {
  constructor(G, o, A) { const [x, z] = project(...o.at); super(G, { id: 'shop_' + o.id, name: o.name, hood: o.street, door: [x, z, o.yaw * PI / 180], reach: 2.6, enter: 'Go into ' + o.name, leave: 'Back to the street', depth: 90, build: S => this.make(S), people: () => this.plan.who }); this.shop = o; this.all = A; this.t = 0; this.ticks.push(dt => this.live(dt)); }
  make(S) {
    const sh = board(), F = S.finishes, k = { st: stuffs(F), sh, add: (kind, color, q = {}) => F.add({ kind, color, ...q }), sun: o => { this.view = o; }, say: (r, x, y, z, w, h, yaw = 0, glow = 0) => signs.push([r, x, y, z, w, h, yaw, glow]) }, signs = [], plan = ROOMS[this.shop.id](S, k);
    S.room({ ...this.view.light, map: sh.map, glow: 1.2 }, s => { for (const q of signs) hang(s, ...q); });
    for (const [x0, z0, x1, z1] of plan.solid || []) for (const [a, b] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]]) S.floors.wall(a, b, 0, 1);
    this.keys.push({ hint: () => plan.spots.some(([x, z, r]) => this.near(x, z, r)) ? GOODS[this.shop.id].bike ? 'See what there is for the bike' : 'Ask what there is' : '', go: () => this.sell() }); return plan;
  }
  live(dt) { this.t += dt; this.view.day(1 - (U.uNight?.value || 0)); this.thanks = Math.max(0, (this.thanks || 0) - dt); }
  /** Whoever sells looks at her, and nods when something is bought. */
  stand(q) { const p = super.stand(q); if (p) { const yaw = p.yaw; p.move = o => { const w = this.F.pos, a = Math.atan2(w.x - p.x, -(w.z - p.z)) - yaw, d = Math.atan2(Math.sin(a), Math.cos(a)); this.turned = (this.turned || 0) + (Math.max(-.8, Math.min(.8, d)) - (this.turned || 0)) * .06; o.look = this.turned; o.nod = .02 + (this.thanks ? .22 * Math.sin(Math.min(1, this.thanks / 1.2) * PI) : .02 * Math.sin(this.t * .7)); o.twist = this.turned * .18; }; } return p; }

  // ---- the counter
  card(title, text, options) { this.F.ask.show({ chat: true, who: 'Behind the counter', title, text, options }); }
  sell() { const g = GOODS[this.shop.id]; this.card(this.shop.name, g.hello, [...g.list.map(q => this.line(q)), { text: 'Nothing, thanks', go: () => {} }]); }
  line(q) { const A = this.all, P = this.G.vila.purse, own = q.id && P.has(q.id), on = own && A.worn(q); return { text: q.name, note: q.more ? `from ${euro(q.from)}` : own ? q.read ? 'yours: read it' : on ? 'yours: take it off' : 'yours: put it on' : euro(q.price), go: () => q.more ? this.colours() : own ? A.use(q, this) : q.ice ? this.scoops(q) : this.buy(q) }; }
  colours() { const S = this.all.S, L = COATS.map(q => this.line(q)); this.card('Which colour?', 'Only the painted parts; the rest stays as it is.', [...L, ...(S.coat ? [{ text: 'As it was', note: 'free', go: () => { this.all.put('coat', null); this.G.ui.toast('The bike is as it was', 'The paint is kept for you.', '', 3200); } }] : []), { text: 'Something else', go: () => this.sell() }]); }
  scoops(q, had = []) { this.card(had.length ? 'And on top?' : 'Which one?', had.length ? `${ICE[had[0]][0]}, and…` : 'Eight of the twelve are ready to scoop.', ICE.map(([text], i) => ({ text, go: () => had.length + 1 < q.ice ? this.scoops(q, [...had, i]) : this.buy({ ...q, name: `Cone, ${[...had, i].map(n => ICE[n][0].toLowerCase()).join(' and ')}`, eat: { cone: [...had, i].map(n => ICE[n][1]), bites: q.ice * 9, every: 2.8 } }) }))); }
  buy(q) {
    const A = this.all, P = this.G.vila.purse; if (!P.spend(q.price, q.name)) return false; if (q.id) P.get(q.id); this.thanks = 1.2; emit('vila', { id: 'shop' });
    if (q.box) { P.saved.box = (P.saved.box || 0) + q.box; this.G.ui.save(); this.G.ui.toast('A box of twelve catànies', 'It is in her bag. The menu, under Tricks, has a button to eat one.', '', 5200); } else if (q.novel) this.G.ui.toast('A novel, somebody else’s before', 'A tram ticket marks page 112. She will never know why they stopped there.', '', 5600); else A.use(q, this); return true;
  }
}

/** All of them, what she wears of it, the plates over the doors and the rows of the menu. */
export class Shops {
  constructor(G) { this.G = G; this.S = G.vila.purse.saved.wear ||= {}; this.F = G.foot; }
  start() {
    const G = this.G; this.outfit = new Outfit(G, this.S); this.book = new Booklet(G.ui.root); this.list = SHOPS.map(o => new Shop(G, o, this)); this.F.before.add(dt => this.outfit.step(dt)); this.plates().catch(e => console.error('shop plates', e)); this.look = setInterval(() => { this.outfit.frame(); this.lit?.color.setScalar(.72 + .5 * (U.uNight?.value || 0)); }, 700); return this;
  }
  of(id) { return this.list.find(s => s.shop.id === id); }
  worn(q) { return q.hat ? this.G.play.saved.hat === q.hat : !!q.wear && this.S[q.wear[0]] === q.wear[1]; }
  put(place, v) { if (v) this.S[place] = v; else delete this.S[place]; this.outfit.apply(); this.G.ui.save(); }
  hat(id) { const S = this.G.play.saved, H = S.hats ||= []; if (id && !H.includes(id)) H.push(id); S.hat = id; wear(this.G.bike.hero, id); this.G.ui.save(); }
  /** Eats, reads, puts on or takes off. */
  use(q, shop) {
    if (q.eat) { this.outfit.eat(q.eat); return shop && this.show(q); } if (q.read) return this.book.read(); const off = this.worn(q); if (q.hat) this.hat(off ? '' : q.hat); else this.put(q.wear[0], off ? null : q.wear[1]); if (!shop) return; const bike = GOODS[shop.shop.id].bike; if (bike) { if (q.wear[0] === 'bell' && !off) this.G.sound.bell(); this.G.ui.toast(off ? `${q.name}: taken off` : `${q.name}: fitted`, off ? 'It is kept for you.' : q.wear[0] === 'bell' ? 'It is on your bike. B rings it.' : 'It is on your bike.', '', 3600); } else if (!off) this.show(q);
  }
  /** She turns round, and one sees what she has on. */
  show(q) {
    const F = this.F, low = q.wear?.[0] === 'feet', yaw0 = F.yaw; F.yaw += PI; this.G.bike.camYaw = F.yaw; const s = Math.sin(F.yaw), c = -Math.cos(F.yaw), y = F.y - F.lift, { x, z } = F.pos, side = q.eat ? -.42 : .32, d = low ? 1.25 : q.eat ? 1.1 : .95, at = low ? .14 : q.eat ? 1.5 : 1.66, up = low ? .6 : q.eat ? 1.56 : 1.64;
    F.shot = { from: [x + s * d - c * side, y + up, z + c * d + s * side], at: [x + (low ? 0 : s * .05), y + at, z + (low ? 0 : c * .05)], fov: low ? 34 : q.eat ? 42 : 36 }; const mine = F.shot, end = () => { clearTimeout(this.wait); removeEventListener('keydown', end, true); if (F.shot !== mine) return; F.shot = null; if (F.on) { F.yaw = yaw0; this.G.bike.camYaw = yaw0; } }; clearTimeout(this.wait); this.wait = setTimeout(end, q.eat ? 3800 : 3200); setTimeout(() => F.shot === mine && addEventListener('keydown', end, true), 500); /* any key, and she turns back */
  }
  /** Small plates across the doors of the two whose name the front does not carry, lettered plainly: INVENTED, the shops have signs of their own. */
  async plates() {
    const W = 512, HH = 256, c = document.createElement('canvas'); c.width = W; c.height = HH; const g = c.getContext('2d'), L = SHOPS.filter(o => o.plate), n = L.length, h = HH / n, back = { biciclera: '#2c3136', linies: '#33200f' }, ink = { biciclera: '#e8b321' };
    L.forEach((o, i) => { g.fillStyle = back[o.id]; g.fillRect(0, i * h, W, h); g.fillStyle = ink[o.id] || '#f1e4c6'; g.fillRect(12, i * h + 12, W - 24, 3); g.fillRect(12, (i + 1) * h - 15, W - 24, 3); g.font = `italic 74px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.name, W / 2, (i + .52) * h, W - 60); });
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const P = [], Uv = [], I = [], B = [], quad = (a, b, w, u, v0, v1) => { const k = P.length / 3; for (const [q, y] of [[a, b], [w, b], [w, u], [a, u]]) P.push(q[0], y, q[1]); Uv.push(0, v0, 1, v0, 1, v1, 0, v1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    L.forEach((o, i) => { const [x, z] = project(...o.at), a = o.yaw * PI / 180, fx = Math.sin(a), fz = -Math.cos(a), rx = Math.cos(a), rz = Math.sin(a), y = this.G.streets.height(x - fx * .8, z - fz * .8) + (o.id === 'linies' ? 2.42 : 2.5), p = (out, r) => [x - fx * out + rx * (r + .98), z - fz * out + rz * (r + .98)], v1 = 1 - i / n, v0 = 1 - (i + 1) / n, hh = .235; quad(p(.86, .016), y, p(.05, .016), y + hh, v0, v1); quad(p(.05, -.016), y, p(.86, -.016), y + hh, v0, v1); B.push([p(.02, 0), p(.9, 0), y + hh + .012]); });
    const G0 = new THREE.BufferGeometry(); G0.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G0.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); G0.setIndex(I); G0.computeVertexNormals(); const m = this.lit = lies(new THREE.MeshBasicMaterial({ map })), bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x1a1a1b, roughness: .5 }), B.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    B.forEach(([a, b, y], i) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); M.compose(new THREE.Vector3((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2), Q.setFromAxisAngle(Y, -Math.atan2(dz, dx)), new THREE.Vector3(l, .024, .024)); bars.setMatrixAt(i, M); }); this.signs = new THREE.Mesh(G0, m); for (const q of [this.signs, bars]) { q.frustumCulled = false; await this.G.firsts.ready(q, this.G.world.scene); this.G.world.scene.add(q); }
  }
  /** What was bought, on the page Tricks of the menu: put on, taken off, eaten, read. Hats have their own row there. */
  page(q) {
    const P = this.G.vila.purse, mine = ALL.filter(g => P.has(g.id) && !g.hat), box = P.saved.box || 0; if (!mine.length && !box) return; const row = document.createElement('div'); row.className = 'row'; const t = document.createElement('span'); t.textContent = 'Bought in town'; row.append(t); q.append(row);
    const add = (name, on, go) => { const b = document.createElement('button'); b.textContent = name; if (on !== null) b.setAttribute('aria-pressed', on); b.onclick = go; row.append(b); }; for (const g of mine) add(g.wear?.[0] === 'coat' ? `Bike, ${g.name.toLowerCase()}` : g.name, g.read ? null : this.worn(g), () => { if (g.read) { this.G.play.A.resume(); this.book.read(); } else { this.use(g); this.G.ui.open(); } });
    if (box) add(`Eat a catània (${box} left)`, null, () => { this.G.play.A.resume(); if (!this.F.on) return this.G.ui.toast('Not while riding', 'Get off the bike first: she needs a hand for it.', '', 3600); P.saved.box--; this.G.ui.save(); this.outfit.eat({ food: 'catania', bites: 1, every: 2.4 }); });
  }
}
