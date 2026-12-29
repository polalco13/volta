import * as THREE from 'three';
import { clamp, damp, U } from '../data.js';
import { lift, lower } from '../land.js';
import { screen } from './screen.js';

const CROPS = { mirror_glass_in: [.5, .52, .56, .57], mirror_glass_l: [.782, .48, .355, .89], mirror_glass_r: [.218, .48, .355, .89] };
const mirrors = new Map(), picture = { value: null }, live = { value: 0 };

/** Assign before prepare(). Keep each mirror separate. Glass without UVs uses its local x/y bounds. Other finishes belong to paint.js. */
export function cabinMaterial(name) {
  if (name === 'screen') return screen({ THREE, U }).panel;
  if (!CROPS[name]) return null;
  if (mirrors.has(name)) return mirrors.get(name);
  const m = new THREE.MeshStandardMaterial({ color: 0xc3cdd2, metalness: 1, roughness: .12 }); m.name = name; m.userData.noShadow = true;
  const crop = { value: new THREE.Vector4(...CROPS[name]) }, box = { value: new THREE.Vector4() };
  let glass;
  m.onBeforeRender = (renderer, scene, camera, geometry) => {
    if (geometry === glass) return;
    glass = geometry;
    if (glass.attributes.uv) { box.value.set(0, 0, 0, 0); return; }
    const { min, max } = new THREE.Box3().setFromBufferAttribute(glass.attributes.position);
    box.value.set(min.x, max.y, 1 / (max.x - min.x), 1 / (min.y - max.y));
  };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { rear: picture, rearCrop: crop, rearLive: live, rearBox: box });
    s.vertexShader = 'varying vec2 rearUv; uniform vec4 rearBox;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nrearUv = rearBox.z == 0. ? uv : (position.xy - rearBox.xy) * rearBox.zw;');
    s.fragmentShader = 'varying vec2 rearUv; uniform vec4 rearCrop; uniform float rearLive; uniform sampler2D rear;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      if (rearLive > .5) {
        vec2 p = rearCrop.xy + (.5 - rearUv) * rearCrop.zw;
        outgoingLight = texture2D(rear, p).rgb * vec3(.69, .76, .79);
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'rear-view'; mirrors.set(name, m); return m;
}

class RearView {
  camera = new THREE.PerspectiveCamera(29, 4, .25, 8000);
  delay = 0;
  objects = [];

  /** A flat list for this render only. Keep the street lights, including the borrowed headlamp, so Three uses the same programs as the main view. */
  street({ scene, cells, sky, traffic, bike, clock }, { x, z, fx, fz }) {
    const list = this.objects; list.length = 0;
    for (const o of scene.children) if (o.isLight || o === sky.dome || !o.crowd && o.name.startsWith('green:') && !o.name.endsWith(':shade')) list.push(o);
    if (bike.lampL.parent !== scene) list.push(bike.lampL);
    for (const c of cells.live.values()) {
      if (c.state !== 'ready' || !c.group?.visible || Math.abs(c.x - x) > 400 || Math.abs(c.z - z) > 400) continue;
      for (const o of c.group.children) if (o.visible && o.isMesh && !o.crowd && (o.material.name === 'walls' || o.material.isMeshStandardMaterial && !o.material.transparent || o === c.halo)) list.push(o);
    }
    for (const type of traffic.types) {
      const near = type.fleet?.a;
      if (!near?.items.length) continue;
      let distance = Infinity;
      for (const p of near.items) {
        const dx = p.x - x, dz = p.z - z, back = -dx * fx - dz * fz;
        if (back > 0 && Math.abs(dx * fz - dz * fx) < 1.04 * back + type.L * .5) distance = Math.min(distance, back);
      }
      if (distance > 26) continue;
      near.pose(clock, true);
      for (const o of near.meshes) if (o.visible && o.count && (distance < 12 || o.joint === near.root)) list.push(o);
    }
    return list;
  }

  step(dt, drive, game) {
    if (!drive.on || !drive.view.inside || drive.shots.on || !mirrors.size || drive.races.state === 'coming') { live.value = this.delay = 0; return; }
    if (drive.busy()) { this.delay = .16; return; }
    if (game.sky.sun.shadow.needsUpdate || (this.delay -= dt) > 0) return;
    const { renderer, finish, scene } = game;
    this.delay = finish.level === 0 ? .25 : drive.body.speed > 2 ? .066 : .12;
    const cam = this.camera, root = drive.looks.root;
    cam.position.set(0, root.userData.eye[1] + .033, drive.body.hl - .51).applyQuaternion(root.quaternion).add(root.position);
    cam.rotation.set(-.065, Math.PI, 0, 'YXZ'); cam.quaternion.premultiply(root.quaternion);
    const target = renderer.getRenderTarget(), shade = renderer.shadowMap, auto = shade.autoUpdate, update = shade.needsUpdate, world = scene.matrixWorldAutoUpdate, all = scene.children;
    this.rt ??= finish.alike(384, 96); const h = lift(cam);
    try {
      scene.children = this.street(game, drive.body);
      shade.autoUpdate = shade.needsUpdate = scene.matrixWorldAutoUpdate = false;
      renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, cam);
      picture.value = this.rt.texture; live.value = 1;
    } finally {
      scene.children = all; this.objects.length = 0; scene.matrixWorldAutoUpdate = world; shade.autoUpdate = auto; shade.needsUpdate = update;
      renderer.setRenderTarget(target); lower(cam, h);
    }
  }
}

const rear = new RearView();
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let helm, charm, turn = 0, sway = 0, swing = 0;

/** Call once per frame after pose, and once with dt = 0 when leaving. The loader can replace the temporary car while driving. */
export function stepCabin(drive, dt) {
  rear.step(dt, drive, window.LDN);
  if (!drive.on) { turn = sway = swing = 0; if (helm) helm.rotation.z = 0; if (charm) charm.rotation.set(0, 0, 0); return; }
  const car = drive.body;
  if (!drive.looks.own) return;
  ({ helm, charm } = drive.looks.own.J);
  if (helm) {
    const steer = (car.wheels[0].steer + car.wheels[1].steer) / 2;
    turn = damp(turn, -steer * 11.5, 23, dt); helm.rotation.z = turn;
  }
  if (!charm) return;
  const h = Math.min(dt, .04), k = calm.matches ? 0 : .045;
  sway += ((clamp(-car.side2 * k, -.52, .52) - charm.rotation.z) * 114 - 6 * sway) * h;
  swing += ((clamp(-car.push2 * k, -.48, .48) - charm.rotation.x) * 114 - 6 * swing) * h;
  charm.rotation.z += sway * h; charm.rotation.x += swing * h;
}
