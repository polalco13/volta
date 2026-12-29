import * as THREE from 'three';
import { H, HEIGHT_KIND, kind } from '../land.js';
import { L } from './chunks.js';

const SHIFT = 14, SPIN = 15, WAS = Symbol('where it was'), FORGET = 240;
const FASTEST = 4, TWIST = .6, SETTLED = 3;

/**
 * Lets every fragment shader fill the whole set of pictures that the town is drawn into: `pc_face` (which way a surface faces, how rough it is, how strongly it mirrors) and `pc_go` (how far it has moved by itself since the last picture).
 * Works on the text that goes to the graphics card, so no material has to know. A shader that says nothing writes noughts, which means: no mirror, stands still.
 * Must be called before the first shader is made.
 */
export function manyOutputs(gl) {
  const source = gl.shaderSource, link = gl.linkProgram, first = 'layout(location = 0) out highp vec4 pc_fragColor;';
  gl.shaderSource = (shader, text) => source.call(gl, shader, text.includes(first) ? text.replace(first, `${first}\nlayout(location = 1) out highp vec4 pc_face;\nlayout(location = 2) out highp vec4 pc_go;\n#define MANY_OUT`).replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, '$& pc_face = vec4(0.); pc_go = vec4(0.);') : text);
  gl.linkProgram = program => { gl.bindAttribLocation(program, SHIFT, 'lGoA'); gl.bindAttribLocation(program, SPIN, 'lGoB'); link.call(gl, program); };
}

const same = (a, b) => { for (let i = 0; i < 16; i++) if (a[i] !== b[i]) return false; return true; };

/**
 * The step from matrix `was` to matrix `now` (sixteen numbers each, from `i` and `j` on): a shift in out[0..2] and a small turn about the matrix's own origin in out[3..5].
 * Answers false, and leaves noughts, if nothing moved or if the step is too long to be one: something else then has taken this place in a list.
 */
function step(was, i, now, j, onLand, out) {
  out.fill(0);
  let x = now[j + 12] - was[i + 12], y = now[j + 13] - was[i + 13], z = now[j + 14] - was[i + 14];
  if (onLand && (x || z)) y += H(now[j + 12], now[j + 14]) - H(was[i + 12], was[i + 14]);
  if (Math.abs(x) + Math.abs(y) + Math.abs(z) > FASTEST) return false;
  let u = 0, v = 0, w = 0;
  for (let c = 0; c < 12; c += 4) {
    const a = was[i + c], b = was[i + c + 1], d = was[i + c + 2], e = now[j + c], f = now[j + c + 1], g = now[j + c + 2], size = Math.sqrt((a * a + b * b + d * d) * (e * e + f * f + g * g));
    if (size < 1e-9) return false;
    u += (b * g - d * f) / size; v += (d * e - a * g) / size; w += (a * f - b * e) / size;
  }
  if (Math.abs(u) + Math.abs(v) + Math.abs(w) > TWIST * 2) u = v = w = 0;
  out[0] = x; out[1] = y; out[2] = z; out[3] = u / 2; out[4] = v / 2; out[5] = w / 2;
  return x !== 0 || y !== 0 || z !== 0 || u !== 0 || v !== 0 || w !== 0;
}

const four = n => new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
const sent = (q, n) => { q.clearUpdateRanges(); q.addUpdateRange(0, n * 4); q.needsUpdate = true; };

/** Knows where the eye and everything that is drawn stood in the last picture, and tells the shaders how each thing has moved. */
export class Motion {
  constructor(renderer) {
    this.r = renderer; this.gl = renderer.getContext(); this.frame = 0; this.on = false; this.crowds = new Map(); this.owners = new WeakMap(); this.skins = new Set(); this.move = new Float64Array(6);
    this.before = new THREE.Matrix4(); this.now = new THREE.Matrix4(); this.eye = new THREE.Vector3(); this.was = new THREE.Matrix4(); this.home = new THREE.Matrix4(); this.jump = true;
    const draw = renderer.renderBufferDirect;
    renderer.renderBufferDirect = (camera, scene, geometry, material, object, group) => {
      const told = this.on && scene !== null && !material.transparent && this.tell(object, material);
      draw.call(renderer, camera, scene, geometry, material, object, group);
      if (told) { this.gl.vertexAttrib4f(SHIFT, 0, 0, 0, 1); this.gl.vertexAttrib4f(SPIN, 0, 0, 0, 1); }
    };
  }

  /** Before the picture, with the camera where it will be drawn from. Sets `was` (from the present picture's coordinates to the last one's) and `jump` (the eye has gone somewhere else, or the world was changed: nothing of the last picture can be used). */
  begin(camera, world) {
    this.frame++; this.on = true; const { now, before, eye } = this, e = camera.matrixWorld.elements;
    now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.jump = this.frame === 1 || world !== this.world || camera.userData.cut || Math.hypot(e[12] - eye.x, e[13] - eye.y, e[14] - eye.z) > 12; this.world = world; camera.userData.cut = false;
    if (this.jump) before.copy(now);
    this.was.copy(now).invert().premultiply(before); eye.set(e[12], e[13], e[14]);
    L.lWas.value.copy(before).multiply(this.home.makeTranslation(eye.x, eye.y, eye.z));
    for (const [mesh, state] of this.crowds) if (this.frame - state.seen > FORGET) this.crowds.delete(mesh); else this.follow(mesh, state);
  }

  /** After the picture. */
  end() {
    this.on = false; this.before.copy(this.now);
    for (const mesh of this.skins) this.keep(mesh);
    this.skins.clear();
  }

  /** Hands one object's step to the shader that is about to draw it; false if it stands still. */
  tell(object, material) {
    if (object.isInstancedMesh) { const q = this.crowds.get(object); if (q) q.seen = this.frame; else this.crowds.set(object, { seen: this.frame, version: object.instanceMatrix.version, run: 0, count: 0, was: null, shift: null, spin: null, live: false }); return false; }
    if (object.isBatchedMesh) return false;
    const e = object.matrixWorld.elements; let state = object[WAS];
    if (!state) { object[WAS] = { at: e.slice(), frame: this.frame, moved: false, step: new Float64Array(6) }; if (object.isSkinnedMesh) this.skins.add(object); return false; }
    if (state.frame !== this.frame) {
      state.moved = state.frame === this.frame - 1 && !this.jump && !same(state.at, e) && step(state.at, 0, e, 0, kind(material) === HEIGHT_KIND.origin, state.step);
      if (!state.moved) state.step.fill(0);
      for (let i = 0; i < 16; i++) state.at[i] = e[i]; state.frame = this.frame;
    }
    let bones = 1;
    if (object.isSkinnedMesh) { this.skins.add(object); const k = object.skeleton[WAS]; if (k && k.frame === this.frame - 1 && !this.jump && object.bindMatrixInverse.equals(k.owner.bindMatrixInverse)) bones = k.from; }
    if (!state.moved && bones === 1) return false;
    const [x, y, z, u, v, w] = state.step; this.gl.vertexAttrib4f(SHIFT, x, y, z, bones); this.gl.vertexAttrib4f(SPIN, u, v, w, 1); return true;
  }

  /** Copies that are drawn in one go carry their steps in two attributes of the shape, which begin() fills in. A shape that several of them share only serves the first. */
  follow(mesh, state) {
    const order = mesh.crowd?.shown === undefined ? undefined : mesh.crowd.items;
    const M = mesh.instanceMatrix, now = M.array, n = Math.min(mesh.count, M.count), changed = M.version !== state.version && order === state.order; state.version = M.version; state.order = order; state.run = changed ? state.run + 1 : 0;
    if (!changed || this.jump) { if (state.live) this.rest(state); if (!changed) return; }
    const { geometry } = mesh, owner = this.owners.get(geometry), size = n * 16; if (!state.was || state.was.length < now.length) state.was = new Float32Array(now.length);
    if (state.run >= SETTLED && !this.jump && (!owner || owner === mesh || !this.crowds.has(owner))) {
      this.owners.set(geometry, mesh); state.shift ??= four(M.count); state.spin ??= four(M.count);
      const A = state.shift.array, B = state.spin.array, onLand = kind(mesh.material) === HEIGHT_KIND.origin, m = this.move, drawn = mesh.crowd?.drawn;
      for (let i = 0; i < n; i++) {
        const j = drawn && state.drawn && state.drawn[i] !== drawn[i] ? state.drawn.indexOf(drawn[i]) : i;
        if (j >= 0 && j < state.count) step(state.was, j * 16, now, i * 16, onLand, m); else m.fill(0);
        const o = i * 4; A[o] = m[0]; A[o + 1] = m[1]; A[o + 2] = m[2]; B[o] = m[3]; B[o + 1] = m[4]; B[o + 2] = m[5];
      }
      sent(state.shift, n); sent(state.spin, n); state.live = true;
      if (geometry.attributes.lGoA !== state.shift) { geometry.setAttribute('lGoA', state.shift); geometry.setAttribute('lGoB', state.spin); }
    }
    state.was.set(size === now.length ? now : now.subarray(0, size)); state.count = n; state.drawn = mesh.crowd?.drawn;
  }
  rest(state) { for (const q of [state.shift, state.spin]) { q.array.fill(0); sent(q, q.count); } state.live = false; }

  /** Writes a body's bones as they stood in this picture behind the ones that the next picture will use, in the same texture. */
  keep(mesh) {
    const S = mesh.skeleton, n = S.bones.length; if (S[WAS]?.frame === this.frame) return;
    if (!S.boneTexture) return;
    if (S.boneMatrices.length < n * 32) {
      const side = Math.ceil(Math.sqrt(n * 8) / 4) * 4, all = new Float32Array(side * side * 4); all.set(S.boneMatrices.subarray(0, n * 16)); S.boneTexture.dispose();
      S.boneTexture = new THREE.DataTexture(all, side, side, THREE.RGBAFormat, THREE.FloatType); S.boneMatrices = all;
    }
    const m = this.bone ??= new THREE.Matrix4(), all = S.boneMatrices; for (let i = 0; i < n; i++) m.fromArray(all, i * 16).premultiply(mesh.bindMatrixInverse).toArray(all, (n + i) * 16);
    S.boneTexture.needsUpdate = true; S[WAS] = { owner: mesh, from: n, frame: this.frame };
  }
}
