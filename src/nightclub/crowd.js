// Who is in the club: grown-ups of the street crowd, borrowed while she is inside and handed back at the door, as the offices of Poblenou do. Here they dance, each to a recorded dance of their own and all on the beat. And who stands in the street before it.
import { H } from '../land.js';
import { shape } from '../people/pose.js';
import { BAR, RIM, UP } from './hall.js';
import { toWorld, wall } from './site.js';

const CAST = ['office_woman', 'chore_man', 'biker_woman', 'polo_man', 'dress_woman', 'skater', 'linen_woman', 'student_m', 'office_man', 'student_f', 'shopper_woman'];
const some = i => { const q = Math.sin(i * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q); };
const bare = (p, hands = null) => { p.has = []; p.L = p.R = p.s0.L = p.s0.R = hands; return p; };

/** The bouncer, and after dark the queue. Null while the street crowd is lent out. */
export function street(people, y, queue) {
  if (!people.crowd || people.lent) return null; const mine = [];
  const put = (id, x, z, yaw, hands) => { if (people.free.length <= 40) return; const [u, v] = toWorld(x, z), a = wall.yaw + yaw, p = people.make({ id, x: u, z: v, y: y - H(u, v), yaw: a, mode: 'stand', home: [u, v, a] }); if (p) mine.push(bare(p, hands)); };
  put('suit_man', -2.5, 1, Math.PI, 'folded'); if (queue) for (let i = 0; i < 8; i++) put(CAST[(i * 5 + 1) % CAST.length], 2.7 + i * 1.12 + some(i) * .25, 1.35 + (some(i + 9) - .5) * .5, -Math.PI / 2 + (some(i + 3) - .5) * .9, i % 3 === 1 ? 'folded' : i % 3 ? 'pocket' : null);
  return { queue, get gone() { return !mine.length || mine[0].gone || people.lent; }, leave() { for (let i = people.p.length - 1; i >= 0; i--) if (mine.includes(people.p[i])) { const [p] = people.p.splice(i, 1); p.gone = true; people.free.push(p.row); } } };
}

export class Crowd {
  constructor(visit, dances) {
    const people = visit.G.traffic.people, C = people.crowd, { room, stage } = visit; Object.assign(this, { visit, dances, people, C, big: 1, n: 0, tick: 0 }); if (!C || people.lent) return;
    const { p, last, k, cam } = people, { parent, visible } = C; this.back = () => { for (const q of people.p) people.free.push(q.row); Object.assign(people, { p, last, k, cam, lent: false }); parent.add(C); C.visible = visible; }; people.p = []; people.lent = true; stage.scene.add(C); C.visible = true;
    const F = room.floors, put = (id, x, z, yaw, o = {}, y = 0) => { if (people.free.length <= 8) return; const [u, v] = F.out(x, z), q = people.make({ id, x: u, z: v, y: 0, yaw: F.fa + yaw, mode: 'stand', how: 'inside', home: [u, v, 0] }); if (!q) return; const n = this.n++; Object.assign(bare(q), { true: F.fy + y, dance: Math.floor(some(n + 5) * dances.n), shift: Math.floor(some(n + 40) * 4) * 4, big: .75 + some(n + 60) * .35, arms: some(n + 80) < .3, lod: 2 }, o); };
    // the floor: closest before the stage, looser towards the door, with a way through and a free spot in the middle
    let i = 0; for (let z = -7.1; z < 9.6; z += 1.75) for (let x = -13; x <= 13.1; x += 1.75) { i++; if (some(i) < .3 + Math.max(0, z) * .035 || z > 3 && Math.abs(x) < 1.7 || Math.hypot(x, z - 1.5) < 1.9) continue; put(CAST[Math.floor(some(i + 200) * CAST.length)], x + (some(i + 300) - .5) * .9, z + (some(i + 400) - .5) * .9, (some(i + 500) - .5) * (z < -3 ? .7 : 2)); }
    for (const [z, a] of [[-3.8, .5], [-2.5, -.75], [3.6, .9], [5.1, -.5], [6.6, .25]]) put(CAST[(i++ * 7) % CAST.length], BAR.x - 1.15, z, Math.PI / 2 + a, { drink: true, big: .22, arms: false });
    for (const [x, z, a] of [[-RIM - .5, -3, Math.PI / 2], [-RIM - .5, .4, Math.PI / 2], [-RIM - .55, 1.4, Math.PI / 2 + .5], [RIM + .5, -2, -Math.PI / 2], [RIM + .5, 5, -Math.PI / 2 + .3], [-7, 11.5, 0], [-5.9, 11.6, .4], [2.4, 11.5, 0], [8.4, 11.5, -.3]]) put(CAST[(i++ * 5) % CAST.length], x, z, a, { drink: some(i) < .6, big: .4, arms: false }, UP);
    for (const z of [-1.4, 4.4]) put('waiter', BAR.x + 1.1, z, -Math.PI / 2, { big: .16, arms: false, serve: true }); put('biker_woman', 0, -11.35, Math.PI, { dj: true, big: .5, arms: false, dance: 0 }, 1.29);
  }
  draw(camera, dt, now) {
    if (!this.back) return; const { people, C, dances } = this, me = this.visit.foot, e = camera.matrixWorld.elements, ex = e[12], ez = e[14], fx = -e[8], fz = -e[10], want = now.part === 'break' ? .45 : now.part === 'build' ? .75 : 1; this.big += (want - this.big) * (1 - Math.exp(-dt)); this.tick++; C.eye.x = ex; C.eye.y = e[13]; C.eye.z = ez; C.begin();
    const near = people.p; for (const p of near) p.d = Math.hypot(p.x - ex, p.z - ez); near.sort((a, b) => a.d - b.d); let fine = 0; const up = Math.max(0, Math.min(1, now.part === 'drop' ? 1 - Math.max(0, now.bar - now.first - 7) : now.part === 'build' ? now.k * 2 - 1 : 0));
    for (const p of near) {
      const { d } = p, b = C.wardrobe.wear(p, p.body); if (Math.abs(p.true - me.y) < 1 && !p.serve) this.room(p, me.pos, dt); else [p.x, p.z] = p.home; if (d > 2 && (p.x - ex) * fx + (p.z - ez) * fz < -1) continue;
      const lod = d < (p.lod === 0 ? 8.6 : 7.8) && fine < 8 ? 0 : d < (p.lod === 1 ? 23 : 21) ? 1 : 2; if (!lod) fine++; p.lod = lod;
      if (p.fresh || lod < 2 || (this.tick + p.n) % 2 === 0) { const q = dances.crowd(b, p.dance, now.beat + p.shift, p.big * this.big, p.arms ? up : 0); if (p.drink || p.dj || p.serve) this.hands(p, q.hand, now); const out = C.bonesOf(p.row); shape(b, q, out); if (p.drink) this.cup(b, q.hand[1].at, out); p.fresh = 0; }
      C.place(p.row, p.x, p.true - H(p.x, p.z), p.z, p.yaw, p.scale, p.wide, b.layer); C.add(C.main, b.lods[lod], p.row); if (p.drink && d < 20) C.add(C.main, C.items.coffee, p.row); if (d < 7) C.add(C.dark, b.lods[1], p.row); if (d < 22) C.stand(p.row, b, Math.min(1, (22 - d) / 8));
    }
    C.end();
  }
  /** Dancers step aside for her and drift back. */
  room(p, me, dt) {
    const [hx, hz] = p.home, dx = p.x - me.x, dz = p.z - me.z;
    if (p.x === hx && p.z === hz && (Math.abs(dx) >= .85 || Math.abs(dz) >= .85)) return;
    const d = Math.hypot(dx, dz) || .01, k = 1 - Math.exp(-dt * (d < .85 ? 9 : 1.2));
    let x = hx, z = hz;
    if (d < .85) { x = me.x + dx / d * .85; z = me.z + dz / d * .85; }
    else { const a = hx - me.x, b = hz - me.z, r = Math.hypot(a, b) || .01; if (r < .85) { x = me.x + a / r * .87; z = me.z + b / r * .87; } }
    p.x += (x - p.x) * k; p.z += (z - p.z) * k;
  }
  /** A cup in the right hand, both hands on the decks, or both on the counter. */
  hands(p, [l, r], { beat }) {
    const set = (h, at, elbow, palm, way) => { for (let a = 0; a < 3; a++) { h.at[a] = at[a]; h.elbow[a] = elbow[a]; h.palm[a] = palm[a]; h.way[a] = way[a]; } }, w = Math.sin(beat * Math.PI / 2 + p.n), sip = p.drink ? Math.max(0, Math.sin(beat * Math.PI / 16 + p.n * 2) - .72) * 3.5 : 0;
    if (p.drink) { set(r, [.19 - .1 * sip, 1.13 + .34 * sip + w * .008, -.32 + .1 * sip], [.6, -1, .3], [-1, 0, 0], [-.2, .1, -1]); set(l, [-.24, .86 + w * .01, -.06], [-.6, -.2, 1], [1, 0, 0], [0, -1, -.2]); }
    else { const y = p.dj ? 1.19 : 1.12, z = p.dj ? -.52 : -.44; set(r, [.24 + w * .05, y, z], [.7, -.8, .3], [0, -1, 0], [-.2, -.1, -1]); set(l, [-.24 - .04 * w, y, z], [-.7, -.8, .3], [0, -1, 0], [.2, -.1, -1]); }
  }
  /** The cup stays upright whatever the hand does. */
  cup(b, at, out) { const K = b.H / 1.75, o = 22 * 12; out.fill(0, o, o + 12); out[o] = out[o + 5] = out[o + 10] = 1; out[o + 3] = (at[0] - .035) * K; out[o + 7] = (at[1] + .01) * K; out[o + 11] = (at[2] - .085) * K; }
  leave() { this.back?.(); this.back = null; }
}
