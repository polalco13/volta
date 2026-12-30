import * as THREE from 'three';
import { U } from '../data.js';
import { H } from '../land.js';
import { COLOURS } from '../drive/colours.js';
import { MODELS } from '../drive/models.js';
import { SITE, HALL, DOOR, DESK, COLUMNS, TOTEM, inHall, point } from './site.js';
import { STANDS, TABLE } from './stands.js';
import { roomLight } from './kit.js';
import { building, LOUNGE, PLANTS, STRIPS } from './building.js';
import { Display } from './display.js';
import { hand } from './trade.js';

const CARS = 90, REACH = 2.4, use = '<kbd class="tap">E</kbd> ';

/** Builds the hall, has its shaders made in the background and only then shows it. */
export async function open(drive, o) {
  const middle = point(0, (HALL.front + HALL.back) / 2), eye = new THREE.Vector3(middle.x, H(middle.x, middle.z) + 1.62, middle.z);
  const light = roomLight(window.LDN.renderer, { x: eye.x, y: eye.y, z: eye.z, yaw: SITE.yaw, half: HALL.half, high: HALL.high, deep: HALL.back - HALL.front, strips: STRIPS });
  const house = building(light); house.night(); await o.prepare(house.group); return new Hall(drive, o, light, house, eye);
}

class Hall {
  constructor(drive, o, light, house, eye) {
    this.drive = drive; this.o = o; this.light = light; this.house = house; this.display = new Display(light, eye); this.walls = []; this.posts = []; this.quiet = [];
    o.scene.add(house.group, this.display.group); this.block(); this.empty();
  }
  /** To the city this is an open square where people wait and chat. Their places are closed, and whoever is there when the walls come up leaves. Those who come to see the sights (src/people/tourists.js) are welcome: they walk about and film the cars. */
  empty() {
    const P = this.drive.traffic.people, m = point(0, (HALL.front + HALL.back) / 2);
    for (const s of P.spots.near(m.x, m.z, 20)) if (s.p !== -1 && inHall(s.x, s.z, .6)) { this.quiet.push([s, s.p]); s.p = -1; }
    for (const p of P.p) if (p.ambient && !p.ctl && inHall(p.x, p.z, .6)) p.gone = 1;
  }
  /** What one walks and drives against. Low things are posts, over which the camera of a car can see. */
  block() {
    const S = this.o.streets, own = S.own; S.own = null; // a part of the city may be loading at this moment, and would take these with it when it goes
    const wall = (u0, w0, u1, w1) => { const a = point(u0, w0), b = point(u1, w1); this.walls.push(S.wall(a.x, a.z, b.x, b.z)); }, post = (u, w, r) => { const p = point(u, w); this.posts.push(S.post(p.x, p.z, r)); };
    const { half: W, front: F, back: B } = HALL;
    for (const s of [-1, 1]) { wall(s * W, F, s * (DOOR + .3), F); wall(s * W, F, s * W, B); wall(s * (DOOR + .02), F - .75, s * (DOOR + .02), F + .75); }
    wall(-W, B - .1, W, B - .1); post(TOTEM.u - .5, TOTEM.w, .45); post(TOTEM.u + .5, TOTEM.w, .45);
    for (const [u, w] of COLUMNS) post(u, w, .17); for (const [u, w] of PLANTS) post(u, w, .3); post(11.4, 29.6, .5);
    for (let i = -2; i <= 2; i++) post(DESK.u + i * .95, DESK.w, .42); for (const s of [-1, 1]) wall(DESK.u + s * 2.06, DESK.w, DESK.u + s * 2.06, B);
    for (const [u, w, long, turn] of LOUNGE) for (const k of [-1, 0, 1]) post(u + Math.cos(turn) * k * (long / 2 - .3), w + Math.sin(turn) * k * (long / 2 - .3), .46);
    for (const st of STANDS) { if (st.table) post(st.u, st.w, TABLE.r); else { const { hl, hw } = MODELS[st.id].spec, du = Math.sin(st.turn), dw = Math.cos(st.turn); for (const k of [-1, -1 / 3, 1 / 3, 1]) post(st.u + du * k * (hl - hw), st.w + dw * k * (hl - hw), hw); } post(st.board.u, st.board.w, .16); }
    S.own = own;
  }
  get free() { const f = this.o.foot; return f.active && !f.away && !f.air && !f.sat && !f.shot && !f.act && !this.taking; }
  /** What E does here: a car on its stand. The player's own car goes first. */
  get place() {
    if (!this.free) return null; const p = this.o.foot.pos, D = this.drive; if (!inHall(p.x, p.z)) return null;
    if (D.out && !D.mine.damage?.dead && Math.hypot(D.mine.x - p.x, D.mine.z - p.z) < 2.6) return null;
    return this.display.near(p.x, p.z, REACH);
  }
  hint() { const q = this.place; return q ? `${use}See the ${q.car.name}` : ''; }
  use() { const q = this.place; if (!q) return false; this.card(q); return true; }
  card(shown) {
    const { car, stand } = shown, { spec } = car, next = (shown.colour + 1) % COLOURS.length, foot = this.o.foot; foot.v = 0;
    foot.ask.show({ chat: true, who: 'Saló Motors', title: car.name, text: stand.text,
      rows: [['Top speed', `${Math.round(spec.top * 3.6)} km/h`], ['0 to 60 mph', `${car.mph60} s`], ['Weight', `${spec.mass.toLocaleString('en-GB')} kg`], ['Paint', COLOURS[shown.colour].name]],
      options: [{ text: 'Take it for a drive', go: () => this.take(car, shown.colour) }, { text: 'Another paint', note: COLOURS[next].name, go: () => { shown.paint(next); this.card(shown); } }, { text: 'Just looking', quit: true }] });
  }
  take(car, colour) { if (this.taking) return; this.taking = hand(this.drive, this.o, car, colour).finally(() => { this.taking = null; }); }
  step(dt) {
    const cam = window.LDN.camera.position, d = Math.hypot(cam.x - SITE.x, cam.z - SITE.z), night = U.uNight.value; this.house.night();
    if ((this.look = (this.look || 0) - dt) < 0) { this.look = 1; const p = this.o.foot.pos; if (!inHall(p.x, p.z, 6)) this.empty(); } // nobody goes while the player looks on from inside
    if (d < CARS) this.display.load(this.o.prepare); this.display.step(dt, cam, night);
    const dry = cam.y < HALL.high + 6 && inHall(cam.x, cam.z), rain = window.LDN.sky.rain; rain.layers.mask = dry ? 0 : 1;
  }
  dispose() {
    const S = this.o.streets; for (const i of this.walls) S.removeWall(i); for (const q of this.posts) S.removePost(q);
    for (const [s, p] of this.quiet) s.p = p; window.LDN.sky.rain.layers.mask = 1; this.display.dispose(); this.house.dispose(); this.light.dispose();
  }
}
