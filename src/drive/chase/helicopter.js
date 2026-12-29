import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { CELL, cellOf } from '../../pack.js';
import { lies } from '../../land.js';

const FUEL = 25, HEIGHT = 31, RANGE = 120;

function roof(cells, x, z) {
  const cx = cellOf(x), cz = cellOf(z), map = cells.live.get(cx + '_' + cz)?.above;
  if (!map) return 0;
  const n = Math.sqrt(map.length / 4), i = Math.floor((x / CELL - cx) * n), j = Math.floor((z / CELL - cz) * n);
  return (map[(j * n + i) * 4 + 3] / 255) ** 2 * cells.light.top;
}

function exposed(chase, target, air) {
  const { x, z } = target, dx = air.x - x, dz = air.z - z, d = Math.hypot(dx, dz);
  if (d > RANGE) return false;
  for (const [ax, az, bx, bz, cx, cz] of chase.sound.world.map.tri.near(x, z, 1)) {
    const a = (bx - ax) * (z - az) - (bz - az) * (x - ax), b = (cx - bx) * (z - bz) - (cz - bz) * (x - bx), c = (ax - cx) * (z - cz) - (az - cz) * (x - cx);
    if (Math.min(a, b, c) >= 0 || Math.max(a, b, c) <= 0) return false;
  }
  const steps = Math.ceil(d / 1.25);
  for (let i = 0; i <= steps; i++) {
    const f = i / (steps || 1);
    if (roof(chase.drive.cells, x + f * dx, z + f * dz) > 2 + f * (air.y - 2)) return false;
  }
  return true;
}

/** Prepare every material off camera. The chase that requests the model owns it, even if it ends before takeoff. */
export async function loadHelicopter(drive) {
  let scene;
  try {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    scene = (await loader.loadAsync('./data/m/h135.glb')).scene;
    await drive.bike.ready(scene);
    return scene;
  } catch (error) {
    freeHelicopter(scene);
    console.warn('Could not load the police helicopter', error);
    return null;
  }
}

export function freeHelicopter(root) {
  if (!root) return;
  const materials = new Set();
  root.traverse(m => { if (m.isMesh) { m.geometry.dispose(); materials.add(m.material); } });
  for (const m of materials) { m.map?.image?.close?.(); m.map?.dispose(); m.dispose(); }
}

function spotlight() {
  const light = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: new THREE.Color(1.7, 1.58, 1.15) };
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(.28, 4.8, 1, 24, 1, true).translate(0, .5, 0), lies(new THREE.MeshBasicMaterial({ ...light, side: THREE.DoubleSide, opacity: .065 })));
  cone.matrixAutoUpdate = false; cone.frustumCulled = false; cone.material.forceSinglePass = true;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d'), glow = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, '#fff'); glow.addColorStop(.8, '#ffffffb0'); glow.addColorStop(.88, '#ffffffdc'); glow.addColorStop(1, '#fff0');
  g.fillStyle = glow; g.fillRect(0, 0, 128, 128);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 10.8, 10, 10).rotateX(-Math.PI / 2), lies(new THREE.MeshBasicMaterial({ ...light, map: new THREE.CanvasTexture(canvas), opacity: .49 })));
  pool.renderOrder = cone.renderOrder = 7;
  return { cone, pool };
}

export class Helicopter {
  constructor(chase, c, model) {
    this.chase = chase; this.left = FUEL; this.sees = false; this.check = 0;
    this.body = new THREE.Group(); this.body.rotation.order = 'YXZ'; this.body.rotation.y = -c.yaw;
    this.lamp = new THREE.Vector3();
    Object.assign(this, spotlight());
    model.then(scene => {
      if (!scene || !this.home.parent) return freeHelicopter(scene);
      this.rotor = scene.getObjectByName('Rotor'); this.fan = scene.getObjectByName('Fenestron');
      this.body.add(scene);
    });
    const home = this.home = new THREE.Group(); home.name = 'police helicopter';
    home.add(this.body, this.cone, this.pool); chase.drive.scene.add(home);
    this.body.position.set(c.x + c.fx * 100, HEIGHT, c.z + c.fz * 100);
  }
  step(dt, c) {
    const { chase, body, cone, pool } = this, air = body.position;
    this.left = Math.max(0, this.left - dt);
    if (this.left < 1e-8) { this.left = 0; this.sees = false; this.stop(); return; }
    const age = FUEL - this.left, angle = age * .44;
    const target = this.sees || chase.seen ? c : chase.last;
    const dx = target.x + (target.vx || 0) * .32 + Math.sin(angle) * 10 - air.x;
    const dz = target.z + (target.vz || 0) * .32 - Math.cos(angle) * 10 - air.z;
    const move = Math.min(1 - Math.exp(-dt * 3.2), 46 * dt / (Math.hypot(dx, dz) || 1));
    air.x += dx * move; air.z += dz * move; air.y = HEIGHT + Math.sin(angle * 2);
    const heading = Math.atan2(-(target.vx || 0) - dx * .32, -(target.vz || 0) - dz * .32) - body.rotation.y;
    const turn = Math.atan2(Math.sin(heading), Math.cos(heading)), ease = 1 - Math.exp(-dt * 2.6);
    body.rotation.y += turn * ease;
    body.rotation.x += (-Math.min(.15, Math.hypot(dx, dz) * .012) - body.rotation.x) * ease;
    body.rotation.z += (THREE.MathUtils.clamp(turn, -.32, .32) - body.rotation.z) * ease;
    if (this.rotor) { this.rotor.rotation.y += dt * 41.4; this.fan.rotation.x += dt * 372; }
    if (chase.hidden || chase.away || !chase.drive.on) { this.sees = false; this.check = 0; }
    else if ((this.check -= dt) <= 0) { this.check = .075; this.sees = exposed(chase, c, air); }
    cone.visible = pool.visible = this.sees;
    if (!this.sees) return;
    const y = chase.streets.height(c.x, c.z) + .08;
    pool.position.set(c.x, y, c.z);
    const lamp = this.lamp.set(-.393, -1.247, -2.596).applyQuaternion(body.quaternion).add(air);
    cone.matrix.set(1, lamp.x - c.x, 0, c.x, 0, lamp.y - y, 0, y, 0, lamp.z - c.z, 1, c.z, 0, 0, 0, 1);
    cone.matrixWorldNeedsUpdate = true;
  }
  stop() {
    if (!this.home.parent) return;
    this.home.removeFromParent();
    freeHelicopter(this.home);
    this.body.clear(); this.rotor = this.fan = null; this.sees = false;
  }
}
