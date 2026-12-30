// Everything of the cable car that is seen and stood on: cables, two cabins, three landings, three ways in. Built when somebody comes near the line, and gone again when they leave.
import * as THREE from 'three';
import { compile, single } from '../kit.js';
import { project, clamp } from '../data.js';
import { H, whole, aloof } from '../land.js';
import { KERB } from '../ground.js';
import { fell } from '../green/woods.js';
import { Floors } from '../transit/floor.js';
import { Line, STOPS, SIDE, DROP } from './line.js';
import { SPEED, PUSH, Timetable } from './rules.js';
import { cabin, HALF, CUT } from './cabin.js';
import { station, portal, PLANS, DECK, HOUSE } from './stations.js';

const RAD = Math.PI / 180, breath = () => new Promise(r => setTimeout(r)), TRACK = c => c ? -1 : 1; // cabin 0 hangs on the right track, seen towards Miramar

/** The ropes as one mesh in true height: for each track the one that carries and, under it, the one that pulls. The shader never lets them grow thinner than a line of the picture, or they would break into dots. */
function ropes(line) {
  const P = [], N = [], I = [], S = [], [, mid] = line.stops; for (let s = line.start; s < line.end; s += Math.abs(s - mid) < 14 ? 1 : 12) S.push(s); S.push(line.end); const o = line.at(mid);
  for (const side of [-SIDE, SIDE]) for (const low of [0, .42]) {
    const at = P.length / 3; S.forEach((s, j) => { const [x, y, z] = line.at(s, side), [dx, dz] = line.D[s < mid ? 0 : 1], hang = low * clamp(Math.min(s - line.start, line.end - s, Math.abs(s - mid)) / 12, .3, 1);
      for (let k = 0; k < 5; k++) { const a = k / 5 * 2 * Math.PI, c = Math.cos(a); P.push(x - o[0], y - hang - o[1], z - o[2]); N.push(-dz * c, Math.sin(a), dx * c); if (j) { const p = at + j * 5 + k, q = at + j * 5 + (k + 1) % 5; I.push(p - 5, q - 5, p, q - 5, q, p); } } });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const m = aloof(new THREE.MeshStandardMaterial({ color: 0x24282a, roughness: .5, metalness: .5, side: THREE.DoubleSide })), before = m.onBeforeCompile; m.name = 'ropes';
  m.onBeforeCompile = (s, r) => { before.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * max(.028, distance(cameraPosition, (modelMatrix * vec4(position, 1.)).xyz) * .0011);'); }; m.customProgramCacheKey = () => 'ropes';
  const mesh = new THREE.Mesh(g, m); mesh.position.set(...o); return mesh;
}

/** The floor of a cabin, with walls all round: src/cablecar/index.js takes her over the threshold. */
function cabinFloor() { const f = new Floors(), [W, L] = HALF; f.flat(-W, -L, W, L, 0, { sound: 'rubber', top: 2.27 }); const w = W - .12, l = L - .12; f.block(-w, -l, w, l, -1, 2.2); for (const x of [-1, 1]) for (const z of [-1, 1]) f.wall([x * w, z * (l - CUT)], [x * (w - CUT), z * l], -1, 2.2); return f; }
function deckFloor(i) { const f = new Floors(), { z0, z1, door, looks, box } = PLANS[i], w = box ? 1 : 2; f.flat(-DECK, z0, DECK, z1, 0, { sound: 'metal', top: i === 1 ? 4.9 : 30 }); f.block(-DECK + .08, (looks < 0 ? z0 : door) + .06, DECK - .08, (looks < 0 ? door : z1) - .06, -1, 1.1); f.wall([-w, door], [w, door], 1.1, box ? 3 : 6); return f; }

export class Stage {
  constructor(scene, streets) { this.scene = scene; this.streets = streets; this.line = new Line(); this.times = new Timetable(this.line.stops); this.group = new THREE.Group(); this.group.name = 'cablecar'; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.V = new THREE.Vector3(); this.E = new THREE.Euler(); }
  async build(prepare) {
    const make = async mod => { const o = whole(single(await compile(mod, 0, breath))); this.group.add(o); await breath(); return o; }, L = this.line, car = o => ({ matrix: new THREE.Matrix4(), outside: true, nearest: .14, cablecar: true, doors: [], ...o });
    this.group.add(this.ropes = ropes(L)); this.cabins = []; this.landings = [];
    for (const c of [0, 1]) this.cabins.push({ c, side: TRACK(c), root: await make(cabin(TRACK(c))), state: null, s: {}, car: car({ floor: cabinFloor(), cabin: c }) });
    for (const i of [0, 1, 2]) {
      const root = await make(station(i)), s = L.stops[i], [x, , z] = L.at(s), y = L.floors[i], yaw = L.yaw(s), { door, looks } = PLANS[i]; root.position.set(x, y - H(x, z), z); root.rotation.y = -yaw;
      const l = { i, root, s: {}, out: [0, door + looks * .62], looks, car: car({ floor: deckFloor(i), landing: i }) }; l.car.matrix.makeRotationY(-yaw).setPosition(x, y, z); this.landings.push(l);
      const p = await make(portal(i)), [u, v] = project(...STOPS[i].foot.at); p.position.set(u, KERB, v); p.rotation.y = -STOPS[i].foot.yaw * RAD;
    }
    await prepare(this.group); this.scene.add(this.group); this.settle(); return this;
  }
  /** Walls for those in the street, and no trees where the cabins glide in at Miramar. */
  settle() {
    const S = this.streets, own = S.own, box = (x, z, yaw, x0, z0, x1, z1) => { const c = Math.cos(yaw), s = Math.sin(yaw), q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]); q.forEach((a, i) => this.walls.push(S.wall(...a, ...q[(i + 1) % 4]))); };
    S.own = null; /* they belong to no square of the city that may just be under construction */ this.walls = []; for (const { foot } of STOPS) box(...project(...foot.at), foot.yaw * RAD, -1.75, -.3, 1.75, .3);
    const L = this.line, s = L.stops[2], [x, , z] = L.at(s), [u, v] = L.D[1]; box(x, z, L.yaw(s), ...HOUSE); S.own = own; this.regrow = fell([-26, -18, -10, -2, 6, 14, 22].map(d => [x + u * d, z + v * d, 9]));
  }
  /** Puts everything where it stands at second s of the day. */
  place(s) {
    const L = this.line, { M, Q, V, E } = this;
    for (const q of this.cabins) {
      const w = q.state = this.times.state(q.c, s), [x, y, z] = L.at(w.m, q.side * SIDE), yaw = L.yaw(w.m), way = Math.abs(w.m - L.stops[1]), going = Math.min(1, Math.abs(w.v) / SPEED);
      // it hangs from the cable as from a hinge: a breath of wind, a nod when it starts and brakes, a bigger one over the saddle of the tower
      const roll = .006 * Math.sin(s * .83 + q.c * 2) + .004 * going * Math.sin(s * 2.1), nod = .005 * Math.sin(s * .61 + q.c) * going - .016 * w.a / PUSH + (way > 5 && way < 24 ? .022 * going * Math.sin((way - 5) / 19 * 2 * Math.PI) : 0);
      Q.setFromEuler(E.set(nod, -yaw, roll, 'YXZ')); V.set(0, -DROP, 0).applyQuaternion(Q); q.car.matrix.copy(M.makeRotationFromQuaternion(Q).setPosition(x + V.x, y + V.y, z + V.z));
      q.root.position.set(x + V.x, y + V.y - H(x + V.x, z + V.z), z + V.z); q.root.quaternion.copy(Q); q.s.doors = w.doors; q.s.slope = Math.atan(L.slope(w.m)) - nod; q.root.tick(s, q.s);
    }
    for (const l of this.landings) { l.s.g1 = l.s['g-1'] = 0; for (const q of this.cabins) if (q.state.at === l.i) l.s['g' + q.side] = q.state.doors; l.root.tick(s, l.s); }
  }
  dispose() {
    for (const i of this.walls) this.streets.removeWall(i); this.regrow(); this.scene.remove(this.group); this.group.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); if (o.material.map?.isCanvasTexture) o.material.map.dispose(); /* the kit keeps the drawing for next time */ }); this.ropes.material.dispose();
  }
}
