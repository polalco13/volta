// The sign on each door that keeps hours (src/vila/hours.js): OBERT or TANCAT, with today's hours or the moment it opens, and in the dark the light that falls out of an open door. Boards, lettering and light are INVENTED, plain on purpose: every shop has its own.
import * as THREE from 'three';
import { U } from '../data.js'; import { lies, H as land } from '../land.js'; import { now, weekday, dayAfter, text } from '../transit/clock.js'; import { MARKET } from '../cities/vilafranca-missions.js';
const COLS = 4, ROWS = 4, CW = 256, CH = 192, W = .4, H = .3, DIES = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte'], SANS = "'Cabin', 'Helvetica Neue', Arial, sans-serif";
/** Where a sign hangs: metres to the right of the middle of the door, out of the wall, height of its middle; foot: it stands on a post instead. light: how wide the light on the pavement is. */
const HANG = { grill: { r: 1.62 }, figarot: { r: 1.5 }, celler: { r: 2.7, out: .9, y: 1.2, foot: true }, casino: { r: 1.75, out: .16 }, cinema: { r: -2.3, out: 1.1, y: 1.2, foot: true }, shop_hill: { r: 0, y: 1.42 } };
/** The board at the end of the Rambla that says when the market stands. */
export const BOARD = { id: 'market', x: MARKET.to[0] - 3, z: MARKET.to[1] + 3.2 };

export class Signs {
  constructor(hours) { this.h = hours; this.G = hours.G; this.said = {}; }
  async start() {
    const V = this.G.vila, S = this.G.streets, L = this.list = [V.casino, V.cinema, V.grill, V.figarot, V.cellar, ...V.shops.list].map(R => { const [x, z, yaw] = R.o.door, q = { r: .98, out: .05, y: 1.58, ...HANG[R.o.id] }; return { id: R.o.id, x, z, yaw, ...q }; }); L.push({ ...BOARD, yaw: Math.atan2(MARKET.from[0] - MARKET.to[0], MARKET.to[1] - MARKET.from[1]), r: 0, out: 0, y: 1.5, foot: true, big: 1.7 });
    const c = this.c = document.createElement('canvas'); c.width = CW * COLS; c.height = CH * ROWS; const map = this.map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const P = [], T = [], I = [], bars = [], LP = [], LT = [], LI = [];
    L.forEach((q, i) => {
      const s = Math.sin(q.yaw), k = Math.cos(q.yaw), g = q.big || 1, at = (r, out, y) => [q.x + k * (q.r + r) - s * (q.out + out), y, q.z + s * (q.r + r) + k * (q.out + out)], [cx, , cz] = at(0, 0, 0), y = S.height(cx, cz) + q.y, w = W * g / 2, h = H * g / 2, n = P.length / 3; q.at = [cx, cz];
      for (const [r, u] of [[-w, -h], [w, -h], [w, h], [-w, h]]) P.push(...at(r, .012, y + u)); const u0 = (i % COLS) / COLS, v1 = 1 - Math.floor(i / COLS) / ROWS; T.push(u0, v1 - 1 / ROWS, u0 + 1 / COLS, v1 - 1 / ROWS, u0 + 1 / COLS, v1, u0, v1); I.push(n, n + 1, n + 2, n, n + 2, n + 3);
      const bar = (r, out, yy, sx, sy, sz, roll = 0) => bars.push([at(r, out, yy), [sx, sy, sz], q.yaw, roll]); bar(0, 0, y, W * g + .02, H * g + .02, .02);
      if (q.foot) { bar(0, -.03, y - q.y / 2, .035, q.y, .035); bar(0, -.03, y - q.y + .02, .34, .04, .3); S.post(cx, cz, .16); } else { const a = Math.atan2(.1, w * .8), l = Math.hypot(.1, w * .8); for (const e of [-1, 1]) bar(e * w * .4, .004, y + h + .05, l, .007, .007, -e * a); bar(0, .004, y + h + .1, .018, .018, .03); }
      if (!q.big) { const m = LP.length / 3, N = 4, wide = 1.7, far = 2.6; for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) { const r = (a / N * 2 - 1) * wide * (.55 + .45 * b / N), o = b / N * far - .15, x = q.x + k * r - s * o, z = q.z + s * r + k * o; LP.push(x, land(x, z) + S.height(x, z) + .03, z); LT.push(a / N, b / N, i); if (a < N && b < N) { const j = m + a * (N + 1) + b; LI.push(j, j + 1, j + N + 1, j + 1, j + N + 2, j + N + 1); } } }
    });
    const F = new THREE.BufferGeometry(); F.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); F.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); F.setIndex(I); F.computeVertexNormals(); this.face = new THREE.Mesh(F, lies(new THREE.MeshBasicMaterial({ map })));
    const M = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: .6 }), bars.length), A = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); bars.forEach(([p, s, yaw, roll], i) => { M.setMatrixAt(i, A.compose(new THREE.Vector3(...p), Q.setFromEuler(E.set(0, -yaw, roll, 'YXZ')), new THREE.Vector3(...s))); }); M.castShadow = true;
    // the light out of an open door: a warm sheet on the pavement that only exists after dark
    const B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.Float32BufferAttribute(LP, 3)); B.setAttribute('t', new THREE.Float32BufferAttribute(LT, 3)); B.setIndex(LI); this.on = Array(16).fill(0);
    this.pool = new THREE.Mesh(B, Object.assign(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { k: { value: this.on }, n: U.uNight }, vertexShader: 'attribute vec3 t; uniform float k[16]; varying vec3 v; void main() { v = vec3(t.xy, k[int(t.z + .5)]); vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition; }', fragmentShader: 'uniform float n; varying vec3 v; void main() { float a = smoothstep(0., .3, v.x) * smoothstep(1., .7, v.x) * smoothstep(0., .06, v.y) * pow(1. - v.y, 1.6); gl_FragColor = vec4(vec3(1., .62, .3) * a * v.z * n * .34, 1.); }' }), { landKind: 3 }));
    this.pool.renderOrder = 3; const W3 = this.G.world.scene; for (const m of [this.face, M, this.pool]) { m.frustumCulled = false; await this.G.firsts.ready(m, W3); W3.add(m); } this.ready = true;
  }
  /** Called by the hours about once a second: writes anew the signs whose words have changed. */
  write() {
    if (!this.ready) return; const t = now(), w = weekday(t.day); let any = false; this.face.material.color.setScalar(.7 - .34 * (U.uNight?.value || 0));
    this.list.forEach((q, i) => { const o = this.h.span(q.id, t), n = !o && this.h.next(q.id, t), sub = q.big ? 'Mercat del dissabte' : o ? `fins a les ${text(o[1])}` : n ? n.day === t.day ? `obrim a les ${text(n.s)}` : n.day === dayAfter(t.day) ? `obrim demà a les ${text(n.s)}` : `obrim ${DIES[weekday(n.day)]} a les ${text(n.s)}` : '', k = `${!!o}|${sub}|${w === 6}`; this.on[i] += ((o ? 1 : 0) - this.on[i]) * .7; if (this.said[q.id] === k) return; this.said[q.id] = k; any = true; this.draw(i, !!o, sub, q.big); });
    if (any) this.map.needsUpdate = true;
  }
  draw(i, open, sub, big) {
    const g = this.c.getContext('2d'), x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH, [paper, ink] = big ? ['#20406b', '#f6f1e2'] : open ? ['#f3ecd8', '#1f5a3c'] : ['#8e2420', '#f6eddb']; g.save(); g.beginPath(); g.rect(x, y, CW, CH); g.clip(); g.fillStyle = paper; g.fillRect(x, y, CW, CH); g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(x + 11, y + 11, CW - 22, CH - 22); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (big) { g.font = `700 25px ${SANS}`; g.fillText('MERCAT DEL', x + CW / 2, y + 42, CW - 44); g.font = `700 47px ${SANS}`; g.fillText('DISSABTE', x + CW / 2, y + 80, CW - 44); g.font = `600 31px ${SANS}`; g.fillText('de 8 a 14 h', x + CW / 2, y + 122, CW - 44); g.font = `600 21px ${SANS}`; g.fillStyle = open ? '#ffd76a' : ink; g.fillText(open ? 'avui' : 'fins dissabte', x + CW / 2, y + 155, CW - 44); }
    else { g.font = `700 57px ${SANS}`; g.fillText(open ? 'OBERT' : 'TANCAT', x + CW / 2, y + 76, CW - 44); g.font = `600 26px ${SANS}`; g.fillText(sub, x + CW / 2, y + 133, CW - 40); } g.restore();
  }
}
