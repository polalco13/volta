// The lights of the hall, all in time with the music: moving heads whose beams stand in the haze, their pools on the floor, the mirror ball and its spots, and the screens. Nothing flashes: brightness swells once a beat at most, twice a second, and never over the whole picture. Whoever asks the system for less motion gets slow sweeps and no beat.
import * as T from 'three';
import { aloof } from '../land.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const PALETTES = [[0x2a5bff, 0xff2ad4], [0xff5a1e, 0x8a2bff], [0x8a2bff, 0xff2a6a], [0x18c98a, 0x2a5bff], [0xff2a4a, 0xffa21e]].map(p => p.map(c => new T.Color(c)));
const soft = o => aloof(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, ...o }));
const PLACE = 'vec4 p = vec4(position, 1.);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\n#ifdef USE_INSTANCING_COLOR\nvC = instanceColor;\n#endif\nvec4 eye = modelViewMatrix * p; gl_Position = projectionMatrix * eye;';
const beamMat = () => soft({ // a cone that thins out along its way, towards its edges and close to the eye, so that standing in one does not dye the picture
  vertexShader: `varying vec3 vC, vN, vE; varying float vL, vD; void main() { vC = vec3(1.); vL = -position.y; ${PLACE} vN = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * vec3(normal.x, 0., normal.z)); vE = normalize(-eye.xyz); vD = length(eye.xyz); }`,
  fragmentShader: 'varying vec3 vC, vN, vE; varying float vL, vD; void main() { float rim = pow(abs(dot(normalize(vN), normalize(vE))), 1.7), way = pow(1. - clamp(vL, 0., 1.), 1.5) * smoothstep(0., .015, vL) * smoothstep(1.5, 7., vD); gl_FragColor = vec4(vC * rim * way, 1.); }',
});
const spotMat = () => soft({ polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: `varying vec3 vC; varying vec2 vP; void main() { vC = vec3(1.); vP = uv * 2. - 1.; ${PLACE} }`, fragmentShader: 'varying vec3 vC; varying vec2 vP; void main() { float d = 1. - min(1., dot(vP, vP)); gl_FragColor = vec4(vC * d * d, 1.); }' });
/** The screens: waves, bars, rings or slow rays, on a grid of lamps. */
const screenMat = () => aloof(new T.ShaderMaterial({
  uniforms: { beat: { value: 0 }, power: { value: 1 }, pulse: { value: 0 }, mode: { value: 0 }, wide: { value: 2.4 }, A: { value: new T.Color() }, B: { value: new T.Color() } },
  vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 u; uniform float beat, power, pulse, wide; uniform int mode; uniform vec3 A, B;
    float hash(float n) { return fract(sin(n) * 43758.5453); }
    void main() {
      vec2 n = vec2(72. * wide, 72.), g = fract(u * n), w = fwidth(u * n), q = (u - .5) * vec2(wide, 1.); float lamp = mix(smoothstep(0., .3, g.x) * smoothstep(1., .7, g.x) * smoothstep(0., .3, g.y) * smoothstep(1., .7, g.y), .5, smoothstep(.25, .8, max(w.x, w.y))), k = 0., m = u.x;
      if (mode == 0) { float y = u.y - .5 - sin(u.x * 8. + beat * .5) * .17 - sin(u.x * 21. - beat * .8) * .05; k = smoothstep(.07, 0., abs(y)) + .3 * smoothstep(.34, 0., abs(y)); }
      else if (mode == 1) { float b = floor(u.x * 28.), t = floor(beat), f = fract(beat), h = .12 + .75 * mix(hash(b + t), hash(b + t + 1.), f * f * (3. - 2. * f)); k = step(u.y, h) * step(.2, fract(u.x * 28.)); m = u.y; }
      else if (mode == 2) { float r = length(q); k = smoothstep(.2, .0, abs(fract(r * 3. - beat * .25) - .5)); m = r; }
      else { float a = atan(q.y, q.x), r = length(q); k = smoothstep(.2, 1., sin(a * 9. + beat * .4)) * smoothstep(.02, .4, r); m = r; }
      gl_FragColor = vec4(mix(A, B, clamp(m, 0., 1.)) * k * lamp * power * (.9 + .2 * pulse) * 1.3 + mix(A, B, u.y) * .02, 1.);
    }`,
}));

/** heads: [x, y, z]; ball: [x, y, z]; box: half width, half depth and height; screens: [x, y, z, w, h]; tint: a material that takes the colour of the moment; floors: the frame of the hall. */
export class Lights {
  constructor(root, { heads, ball, box, screens, tint, stage, floors }) {
    Object.assign(this, { root, heads, ball, box, tint, stage, floors }); this.t = 0; this.turn = 0; this.A = PALETTES[0][0].clone(); this.B = PALETTES[0][1].clone();
    const many = (g, m, n) => { const o = new T.InstancedMesh(g, m, n); o.setColorAt(0, new T.Color(1, 1, 1)); o.frustumCulled = false; root.add(o); return o; };
    const cone = new T.CylinderGeometry(.06, 1, 1, 28, 1, true).translate(0, -.5, 0), flat = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.beams = many(cone, beamMat(), heads.length); this.pools = many(flat, spotMat(), heads.length + 2); this.beams.renderOrder = 6; this.pools.renderOrder = 5;
    this.dirs = Array.from({ length: 170 }, (_, i) => { const y = 1 - 2 * (i + .5) / 170, a = i * 2.39996, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y * .92 - .08, Math.sin(a) * r]; }); this.spots = many(new T.PlaneGeometry(.34, .34), spotMat(), this.dirs.length); this.spots.renderOrder = 5;
    this.mat = screenMat(); for (const [x, y, z, w, h] of screens) { const m = new T.Mesh(new T.PlaneGeometry(w, h), this.mat); m.position.set(x, y, z); root.add(m); }
    this.M = new T.Matrix4(); this.Q = new T.Quaternion(); this.D = new T.Vector3(); this.S = new T.Vector3(); this.P = new T.Vector3(); this.C = new T.Color(); this.down = new T.Vector3(0, -1, 0); this.up = new T.Vector3(0, 0, 1);
  }
  /** now: moment() of music.js. */
  update(dt, now) {
    const calm = still.matches, { M, Q, D, S, P, C, A, B, box: [W, L, H] } = this, pair = PALETTES[(now.bar >> 2) % PALETTES.length], k = 1 - Math.exp(-dt * 2.2), pulse = calm ? 0 : now.pulse; A.lerp(pair[0], k); B.lerp(pair[1], k);
    this.power = (this.power ?? now.energy) + (now.energy - (this.power ?? now.energy)) * (1 - Math.exp(-dt * 1.8)); const e = this.power, speed = calm ? .12 : .35 + .55 * e; this.turn += dt * speed; this.t += dt * (calm ? .3 : 1);
    this.heads.forEach(([x, y, z], i) => {
      const a = this.turn * 1.5 + i * .8, side = i % 2 ? -1 : 1, yaw = Math.sin(a) * .9 * side + (i % 3 - 1) * .5, tilt = .28 + .34 * (1 + Math.sin(a * .53 + i)) / 2 + .1; D.set(Math.sin(yaw) * Math.sin(tilt), -Math.cos(tilt), Math.cos(yaw) * Math.sin(tilt) * (z < -8 || i % 4 < 2 ? 1 : -1)); const far = y / -D.y, len = Math.min(far, 17), c = i % 2 ? B : A, bright = (.35 + .65 * e) * (.8 + .2 * pulse);
      Q.setFromUnitVectors(this.down, D); P.set(x, y, z); this.beams.setMatrixAt(i, M.compose(P, Q, S.set(len * .085, len, len * .085))); this.beams.setColorAt(i, C.copy(c).multiplyScalar(.24 * bright));
      P.addScaledVector(D, far); const r = far * .1, inside = Math.abs(P.x) < W - 4 && P.z < L - 4 && P.z > -L + 6.8 ? 1 : 0; P.y = .02; Q.setFromAxisAngle(D.set(0, 1, 0), -yaw); this.pools.setMatrixAt(i, M.compose(P, Q, S.set(r, 1, r * 1.35))); this.pools.setColorAt(i, C.copy(c).multiplyScalar(.42 * bright * inside));
    });
    const n = this.heads.length; Q.identity(); for (const [j, x, z, a, b] of [[0, 15.4, 1.6, 2.2, 7.5], [1, 0, 12.6, 4, 2.4]]) { this.pools.setMatrixAt(n + j, M.compose(P.set(x, .018, z), Q, S.set(a, 1, b))); this.pools.setColorAt(n + j, C.set(j ? 0x2a3f8a : 0xb01410).multiplyScalar(.3)); }
    const w = this.t * .16, cw = Math.cos(w), sw = Math.sin(w), [bx, by, bz] = this.ball, shine = .1 + .12 * (1 - e); // brightest when the rest calms down
    this.dirs.forEach(([x, y, z], i) => { const dx = x * cw - z * sw, dz = x * sw + z * cw, tx = ((dx > 0 ? W : -W) - bx) / dx, ty = ((y > 0 ? H : .03) - by) / y, tz = ((dz > 0 ? L : -L) - bz) / dz, d = Math.min(tx, ty, tz); D.set(d === tx ? -Math.sign(dx) : 0, d === ty ? -Math.sign(y) : 0, d === tz ? -Math.sign(dz) : 0); Q.setFromUnitVectors(this.up, D); const f = d * .997; this.spots.setMatrixAt(i, M.compose(P.set(bx + dx * f, by + y * f, bz + dz * f), Q, S.setScalar(.42 + d * .045))); this.spots.setColorAt(i, C.setRGB(.8, .86, 1).multiplyScalar(shine)); });
    for (const o of [this.beams, this.pools, this.spots]) { o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; }
    const u = this.mat.uniforms; u.beat.value = calm ? this.t : now.beat; u.power.value = .45 + .55 * e; u.pulse.value = pulse; u.mode.value = { groove: 1, break: 0, build: 2, drop: 3 }[now.part]; u.A.value.copy(A); u.B.value.copy(B);
    this.tint.color.copy(A).lerp(B, .5 + .5 * Math.sin(this.t * .4)).multiplyScalar(.95 + .2 * pulse);
    // the few real lamps of the stage: washes over the floor, warm red at the bar, the DJ and the way out
    const wash = [[-6, 5.2, -1, A, 260, 17], [6, 5.2, 3, B, 260, 17], [16.2, 2.9, 1.5, 0xff3a26, 30, 9], [0, 4.9, -8.6, 0xffe0c8, 26, 9], [0, 3.6, 12.6, 0x5a78ff, 20, 9], [-16.5, 3.3, 3, 0x3a50ff, 22, 9]];
    this.stage.lamps.forEach((lamp, i) => { const q = wash[i]; if (!q) { lamp.intensity = 0; return; } const [x, z] = this.floors.out(q[0], q[2]); lamp.position.set(x, this.floors.fy + q[1], z); lamp.color.set(q[3]); lamp.distance = q[5] * 1.6; lamp.decay = 1.6; lamp.intensity = q[4] * (q[3].isColor ? (.55 + .45 * e) * (.85 + .15 * pulse) : 1); });
  }
}
