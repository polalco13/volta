import * as THREE from 'three';
import { joints, loadCar } from './car-mesh.js';
import { H } from '../land.js';
import * as kit from '../kit.js';
import { plates } from '../models/_car.js';
import { Doors } from './doors.js';
import { cabinMaterial } from './cabin.js';
import { shared, finishes } from './paint.js';
import { Surroundings } from './reflect.js';
import { writeDents } from './dents.js';
import { MODELS } from './models.js';

const CORNERS = ['fl', 'fr', 'rl', 'rr'];

function shadow(data, w, h, x, z) {
  const pixels = new Uint8Array(4 * data.length);
  for (const [i, s] of data.entries()) { pixels.fill(s, i * 4, i * 4 + 3); pixels[4 * i + 3] = 255; }
  const map = new THREE.DataTexture(pixels, w, h); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ map, fog: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n#ifdef MANY_OUT\npc_face = pc_go = vec4(1.);\n#endif'); }; mat.customProgramCacheKey = () => 'car-contact';
  const o = new THREE.Mesh(new THREE.PlaneGeometry(x, z).rotateX(-Math.PI / 2), mat); o.renderOrder = -2; o.position.y = .008; return o;
}

function contact(m, { data, nx, nz, x, z }) {
  const body = shadow(data.map((s, i) => {
    const edge = Math.min(i % nx, nx - 1 - i % nx, Math.floor(i / nx), nz - 1 - Math.floor(i / nx));
    return 255 - (255 - s) * .81 * Math.min(1, edge / 6);
  }), nx, nz, x, z); body.material.map.flipY = true; m.add(body);
  const dark = Uint8Array.from({ length: 1024 }, (_, i) => 255 - 225 * Math.exp(-4.3 * (((i % 32 - 15.5) / 16) ** 2 + ((Math.floor(i / 32) - 15.5) / 16) ** 2)));
  const shoe = shadow(dark, 32, 32, .55, .77);
  const hubs = CORNERS.map(n => m.J['hub_' + n]), corners = body.geometry.attributes.position;
  const radii = hubs.map(hub => hub.position.y);
  for (const hub of hubs) { const o = shoe.clone(); o.position.y -= hub.position.y; hub.add(o); }
  return heave => {
    body.scale.set(1 + .3 * heave, 1, 1 + .1 * heave);
    for (let i = 0; i < hubs.length; i++) corners.setY(i, hubs[i].position.y - radii[i]);
    corners.needsUpdate = true;
  };
}

export function assemble(body, mid, cabin, materials, dents) {
  const m = new THREE.Group(), J = joints(m, { ...cabin.parts, ...body.parts }), near = [], far = [], rims = [], mirrors = {};
  { const was = plates(kit), own = materials.plate = was.clone(); own.name = 'own plate'; own.userData = { noShadow: true }; own.onBeforeCompile = (s, r) => { writeDents(s, { own: true, share: .35 }); Object.assign(s.uniforms, dents.u); was.onBeforeCompile(s, r); }; own.customProgramCacheKey = () => 'own plate'; }
  const shade = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); shade.shadowSide = THREE.DoubleSide;
  for (const file of [body, cabin, mid]) for (const { part, name, geometry } of file.meshes) {
    const pane = materials.panes[name];
    const cabinFinish = file !== mid && cabinMaterial(name);
    let mat = cabinFinish || pane || materials[name] || materials.solid;
    if (name === 'shade') mat = shade;
    if (name === 'solid' && (part.startsWith('spin_') || part.startsWith('hub_'))) mat = materials.wheel;
    const o = new THREE.Mesh(geometry, mat); o.name = name; J[part].add(o); o.receiveShadow = true;
    if (name === 'shade') { o.castShadow = true; continue; }
    if (name === 'swept') { rims.push([o, CORNERS.indexOf(part.slice(5))]); continue; }
    if (name.startsWith('mirror_glass_') && file !== mid) mirrors[name] = o;
    const group = file === mid ? far : near; group.push(o);
    if (name === 'lens_red') { const stain = new THREE.Mesh(geometry, materials.stain); J[part].add(stain); group.push(stain); stain.renderOrder = 1; }
    if (pane) o.renderOrder = name === 'lamp_cover' ? 3 : 2;
  }
  const floor = contact(m, body.laid); let middle;
  const lod = d => {
    const next = d > (middle ? 14 : 16); if (next === middle) return; middle = next;
    for (const o of near) o.visible = !middle; for (const o of far) o.visible = middle;
  };
  lod(0); return { m, mirrors, floor, lod, rims };
}

/** Called once, after the stand-in is on the road. Nothing is replaced until all three files and their shaders are ready. */
export async function equip(look, G, prepare) {
  const { drive } = G, files = await loadCar(look.id), S = shared(MODELS[look.id].spec), materials = finishes(S);
  const { m, mirrors, floor, lod, rims } = assemble(...files, materials, S.dents); materials.wear(look.colour);
  await prepare(m);
  const around = drive.tesla.own?.around ?? new Surroundings(G);
  if (!drive.tesla.own) await around.ready();
  const J = m.J, doors = new Doors(J); let blink = 0;
  const step = (dt, car, brake, night) => {
    const { x, z, fx, fz, wheels, steer, v } = car, y = look.root.position.y, d = Math.hypot(G.camera.position.x - x, G.camera.position.z - z);
    lod(doors.movingOrOpen && d < 28 ? 0 : d); if (d > 100) return;
    for (const [o, i] of rims) {
      const f = d < 14 ? THREE.MathUtils.smoothstep(Math.abs(wheels[i].rate), 22, 68) : 0; S.spin.value[i] = f; o.visible = f > 0;
    }
    floor(car.heave);
    const turning = Math.abs(steer) > .18 && Math.abs(v) > .4;
    blink = turning ? (blink + dt) % .74 : 0;
    const signal = turning && blink < .37, lit = S.lit.value;
    if (drive.car || !drive.on && !v) lit.fill(0);
    else lit.set([1, night, Math.min(1, night), +!!brake, +(signal && steer < 0), +(signal && steer > 0), +(v < -.25)]);
    S.dents.set(car.damage?.dents, look.root); S.run.value += dt; S.at.value.set(x, y + H(x, z), z); S.ahead.value.set(fx, fz);
    if (d < 22) around.step(dt, x, y + 1.15, z);
  };
  look.root.remove(look.model); look.root.add(m); look.model = m; look.shell = J.body; look.shaft = null; look.fit(m);
  if (look.lamp) J.body.add(look.lamp, look.lamp.target);
  materials.wear(look.colour, look.racePaint);
  look.own = { step, around, materials, mirrors, J, S, doors };
}
