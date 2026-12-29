import * as THREE from 'three';
import { LAND, landUniforms } from '../../land.js';

const AHEAD = 210, BEND = .28, GAP = 32;
const vertexShader = LAND + `
attribute vec3 panel;
varying vec3 signUV;
void main() {
  signUV = panel;
  vec4 p = modelViewMatrix * vec4(position, 1.);
  p.xyz += viewMatrix[1].xyz * landAt(position.xz);
  gl_Position = projectionMatrix * p;
}`;
const fragmentShader = `
varying vec3 signUV;
uniform float light;
void main() {
  vec2 p = signUV.xy;
  float rim = max(abs(p.x), abs(p.y));
  float d = signUV.z > .5 ? abs(fract((p.y - p.x * .27) * 1.65) - .5) - .25
                          : abs(abs(p.x + abs(p.y) * .52 - .23) - .40) - .18;
  float aa = max(.004, fwidth(d));
  vec3 ink = vec3(.005, .008, .016), yellow = vec3(1., .68, .035);
  vec3 color = mix(yellow, ink, smoothstep(-aa, aa, d));
  if (rim > .82) color = rim > .88 && rim < .96 ? vec3(1., .98, .83) : ink;
  gl_FragColor = vec4(color * light, 1.);
}`;

function bends(line, turns, finish) {
  const list = turns.map(s => ({ m: s.m, turn: s.turn }));
  for (let i = 3; i < line.length - 3 && line[i].way < finish; i++) {
    const a = line[i - 3], b = line[i + 3], m = line[i].way;
    const turn = Math.atan2(a.dx * b.dz - a.dz * b.dx, a.dx * b.dx + a.dz * b.dz);
    if (Math.abs(turn) < BEND || turns.some(s => Math.abs(s.m - m) < GAP)) continue;
    const last = list.at(-1);
    if (last && m >= last.m && m - last.m < GAP && turn * last.turn > 0) {
      if (Math.abs(turn) > Math.abs(last.turn)) Object.assign(last, { m, turn });
    } else list.push({ m, turn });
  }
  return list.sort((a, b) => a.m - b.m);
}

export class Ribbon {
  constructor(scene, streets) {
    this.scene = scene; this.streets = streets;
    const material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { light: { value: 1 }, ...landUniforms }, vertexShader, fragmentShader });
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    this.mesh.name = material.name = 'race bend signs'; this.mesh.visible = false; this.mesh.frustumCulled = false;
  }
  place(line, turns, finish) {
    if (!this.mesh.parent) this.scene.add(this.mesh);
    const signs = [], add = (m, side, exit) => {
      if (m < 0 || m > finish) return;
      const q = line.find(p => p.way >= m); if (!q) return;
      const edge = exit ? 2 : 3.1, offset = side > 0 ? q.right + edge : -q.left - edge;
      const x = q.x - q.dz * offset, z = q.z + q.dx * offset;
      signs.push({ m, q, x, z, side, exit });
    };
    const corners = bends(line, turns, finish);
    for (const [i, bend] of corners.entries()) {
      const outside = -Math.sign(bend.turn);
      add(bend.m - 19, outside, false); add(bend.m - 7, outside, false);
      if (corners[i + 1]?.m - bend.m < GAP) continue;
      add(bend.m + 13, -1, true); add(bend.m + 13, 1, true);
    }
    this.signs = signs.sort((a, b) => a.m - b.m);
    const positions = [], panels = [], indices = [];
    for (const { q, x, z, side, exit } of signs) {
      const base = positions.length / 3, w = exit ? .43 : 1.55, h = exit ? 1.15 : .88, y = this.streets.height(x, z) + (exit ? 1.5 : 2.45);
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        positions.push(x - u * q.dz * w, y + v * h, z + u * q.dx * w);
        panels.push(-u * side, v, +exit);
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    this.mesh.geometry.dispose();
    const g = this.mesh.geometry = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('panel', new THREE.Float32BufferAttribute(panels, 3)); g.setIndex(indices); this.hide();
  }
  hide() { this.mesh.visible = false; }
  draw(at, night) {
    let first = 0; while (this.signs[first]?.m < at - 5) first++;
    let end = first; while (this.signs[end]?.m < at + AHEAD) end++;
    this.mesh.material.uniforms.light.value = night ? 1 : 1.7;
    this.mesh.geometry.setDrawRange(first * 6, (end - first) * 6); this.mesh.visible = end > first;
  }
}
