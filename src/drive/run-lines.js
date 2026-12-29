import * as THREE from 'three';
import { clamp } from '../data.js';
import { LAND, landUniforms } from '../land.js';
import { cellOf, KERB_Y } from '../pack.js';
import { ramp } from '../road/ride.js';

const PAIRS = 240, AHEAD = .5, STEPS = 12, REACH = 17, REFRESH = 5, RANGE = REACH + REFRESH;
const vertexShader = LAND + `
attribute vec3 stroke;
varying vec3 vStroke;
varying vec2 vClip;
void main() {
  vec3 p = position;
  p.y += landAt(p.xz);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  vClip = gl_Position.xw;
  vStroke = stroke;
}`;
const fragmentShader = `
varying vec3 vStroke;
varying vec2 vClip;
void main() {
  float alpha = vStroke.y * (1. - smoothstep(.5, 1., abs(vStroke.x)));
  if (vStroke.z > .5) alpha *= smoothstep(.60, .92, abs(vClip.x / vClip.y));
  gl_FragColor = vec4(mix(vec3(.25, 1.35, 1.65), vec3(.90, .85, .74), vStroke.z), alpha);
}`;

export class RunLines {
  constructor(drive) {
    this.drive = drive; this.sites = []; this.x = this.z = Infinity;
    const geometry = new THREE.BufferGeometry(), data = this.data = new THREE.InterleavedBuffer(new Float32Array(PAIRS * 12), 6).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', new THREE.InterleavedBufferAttribute(data, 3, 0));
    geometry.setAttribute('stroke', new THREE.InterleavedBufferAttribute(data, 3, 3));
    this.index = new THREE.BufferAttribute(new Uint16Array(PAIRS * 6), 1).setUsage(THREE.DynamicDrawUsage);
    geometry.setIndex(this.index);
    const material = new THREE.ShaderMaterial({ uniforms: landUniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    material.forceSinglePass = true;
    const mesh = this.mesh = new THREE.Mesh(geometry, material);
    mesh.name = material.name = 'run-lines'; mesh.frustumCulled = mesh.matrixAutoUpdate = false; mesh.renderOrder = 5;
  }
  pair(x, y, z, dx, dy, dz, alpha, edge, join) {
    const a = this.data.array, i = this.pairs++ * 12;
    a[i] = x - dx; a[i + 1] = y - dy; a[i + 2] = z - dz; a[i + 3] = -1; a[i + 4] = alpha; a[i + 5] = edge;
    a[i + 6] = x + dx; a[i + 7] = y + dy; a[i + 8] = z + dz; a[i + 9] = 1; a[i + 10] = alpha; a[i + 11] = edge;
    if (!join) return;
    const b = this.index.array, j = this.count, p = (this.pairs - 2) * 2;
    b[j] = p; b[j + 1] = p + 1; b[j + 2] = b[j + 3] = p + 2; b[j + 4] = p + 1; b[j + 5] = p + 3;
    this.count += 6;
  }
  project(c, grip) {
    const dt = AHEAD / STEPS, limit = 9.81 * grip * c.sideRatio / Math.max(c.v, 1);
    const turn = clamp(c.v * Math.tan(c.steer) / c.length, -limit, limit);
    for (let k = 0; k < 2; k++) {
      const w = c.wheels[k];
      let x = c.x, z = c.z, yaw = c.yaw, spin = c.spin, v = c.v, side = c.slide;
      for (let i = 0; i <= STEPS; i++) {
        const fx = Math.sin(yaw), fz = -Math.cos(yaw), px = x + fx * w.a - fz * w.b, pz = z + fz * w.a + fx * w.b;
        const height = this.drive.streets.height(px, pz), alpha = .72 * (1 - (i / STEPS) ** 3);
        this.pair(px, height + .035, pz, -fz * .105, 0, fx * .105, alpha, 0, i > 0);
        spin += (turn - spin) * dt * 6; yaw += spin * dt;
        x += (fx * v - fz * side) * dt; z += (fz * v + fx * side) * dt;
        v = Math.max(0, v + c.push2 * dt); side *= 1 - dt * 3;
      }
    }
  }
  nearby(x, z) {
    this.x = x; this.z = z; this.sites.length = 0;
    const { cells, streets } = this.drive, { tiles, tile: size } = streets.g;
    for (let i = cellOf(x - RANGE); i <= cellOf(x + RANGE); i++) for (let j = cellOf(z - RANGE); j <= cellOf(z + RANGE); j++) {
      const layout = cells.live.get(`${i}_${j}`)?.L;
      if (!layout) continue;
      for (const posts of [layout.bollard, layout.street_lamp]) for (const p of posts || []) {
        if ((p.x - x) ** 2 + (p.z - z) ** 2 < RANGE ** 2) this.sites.push({ x: p.x, z: p.z, y: p.y, height: posts === layout.bollard ? .74 : 2.8 });
      }
    }
    for (let i = Math.floor((x - RANGE) / size); i <= Math.floor((x + RANGE) / size); i++) for (let j = Math.floor((z - RANGE) / size); j <= Math.floor((z + RANGE) / size); j++) {
      const tile = tiles.get(`${i},${j}`);
      if (!tile) continue;
      for (const line of tile.kerbs) for (let k = 2; k < line.length; k += 2) {
        const a = line[k - 2], b = line[k - 1], dx = line[k] - a, dz = line[k + 1] - b, length = Math.hypot(dx, dz);
        if (!length || Math.abs((x - a) * dz - (z - b) * dx) > RANGE * length) continue;
        for (let d = Math.min(1, length / 2); d < length; d += 2.2) {
          const px = a + dx * d / length, pz = b + dz * d / length;
          if ((px - x) ** 2 + (pz - z) ** 2 < RANGE ** 2) this.sites.push({ x: px, z: pz, y: (ramp(tile, px, pz) ?? KERB_Y) - .07, height: .16 });
        }
      }
    }
  }
  stretch(c, strength) {
    if ((this.x - c.x) ** 2 + (this.z - c.z) ** 2 >= REFRESH ** 2) this.nearby(c.x, c.z);
    const time = .025 + strength * .045;
    for (const p of this.sites) {
      if (this.pairs + 2 > PAIRS) break;
      const distance = Math.hypot(p.x - c.x, p.z - c.z);
      if (distance >= REACH) continue;
      const alpha = strength * clamp((REACH - distance) / 6, 0, 1) * (p.height > .3 ? .23 : .54), y = p.y + p.height / 2;
      this.pair(p.x, y, p.z, 0, p.height / 2, 0, alpha, 1, false);
      this.pair(p.x + c.vx * time, y, p.z + c.vz * time, 0, p.height * .36, 0, 0, 1, true);
    }
  }
  draw(grip, stretch) {
    const c = this.drive.body;
    this.pairs = this.count = 0;
    if (grip && c.v > 0) this.project(c, grip);
    if (stretch) this.stretch(c, stretch);
    this.mesh.visible = this.count > 0;
    this.mesh.geometry.setDrawRange(0, this.count);
    this.data.needsUpdate = this.index.needsUpdate = true;
  }
}
