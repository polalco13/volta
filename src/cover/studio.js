import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { aloof } from '../land.js';
import { joints, loadCar } from '../drive/car-mesh.js';
import { DOORS, Doors } from '../drive/doors.js';
import { MODELS } from '../drive/models.js';
import { finishes } from './finish.js';
import { mine } from '../hire/brands.js';
import { model } from '../world.js';
import { single } from '../kit.js';
import { Hero } from '../hero.js';
import { fabric } from '../hero/skin.js';
import { solve, walk } from '../hero/acts.js';
import { lookOf, me } from '../together/me.js';

function shadow({ data, nx, nz, x, z }, hubs) {
  const pixels = new Uint8Array(4 * nx * nz);
  for (let i = 0; i < data.length; i++) {
    const u = i % nx, v = Math.floor(i / nx), edge = Math.min(u, nx - 1 - u, v, nz - 1 - v);
    let dark = (255 - data[i]) * Math.min(.95, edge / 5);
    for (const { position: wheel } of hubs) {
      const dx = (u + .5) / nx * x - x / 2 - wheel.x, dz = (v + .5) / nz * z - z / 2 - wheel.z;
      dark = Math.max(dark, 255 * Math.exp(-44 * dx * dx - 26 * dz * dz));
    }
    pixels[i * 4 + 3] = dark;
  }
  const map = new THREE.DataTexture(pixels, nx, nz);
  map.flipY = map.needsUpdate = true;
  map.minFilter = map.magFilter = THREE.LinearFilter;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(x, z), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  aloof(floor.material);
  floor.rotation.x = -Math.PI / 2;
  floor.renderOrder = -2;
  return floor;
}

/** Assemble a stationary car from the body and cabin packs. The caller owns the finishes. */
export function assembleCar(files, materials, eye) {
  const root = new THREE.Group(), J = joints(root, { ...files[1].parts, ...files[0].parts });
  for (const file of files) for (const { name, part, geometry } of file.meshes) {
    if (name === 'shade' || name === 'swept') continue;
    const back = materials[name + '_back'];
    if (back) {
      const inside = new THREE.Mesh(geometry, back);
      inside.renderOrder = -1;
      J[part].add(inside);
    }
    const mesh = new THREE.Mesh(geometry, materials[name] || materials.solid);
    if (name === 'lamp_cover') mesh.renderOrder = 1;
    J[part].add(mesh);
  }
  const floor = shadow(files[0].laid, DOORS.map(k => J['hub_' + k]));
  root.add(floor);
  return {
    root, eye, doors: new Doors(J),
    dispose() {
      root.removeFromParent();
      for (const file of files) for (const { geometry } of file.meshes) geometry.dispose();
      floor.geometry.dispose();
      floor.material.map.dispose();
      floor.material.dispose();
    },
  };
}

async function previewBike(id) {
  const bike = await model(id, 0, false);
  if (!bike?.list) throw new Error(`Could not load ${id}`);
  const root = single(bike);
  for (const mesh of root.meshes) {
    const { map, side, color, vertexColors, transparent, opacity, alphaTest, polygonOffset, polygonOffsetFactor, polygonOffsetUnits } = mesh.material;
    mesh.material = new THREE.MeshStandardMaterial({ map, side, color, vertexColors, transparent, opacity, alphaTest, polygonOffset, polygonOffsetFactor, polygonOffsetUnits });
    aloof(mesh.material);
  }
  return { root, dispose() { root.removeFromParent(); for (const mesh of root.meshes) mesh.material.dispose(); } };
}

function backdrop() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d'), glow = ctx.createRadialGradient(128, 234, 0, 128, 234, 270);
  glow.addColorStop(0, '#9baec4');
  glow.addColorStop(.48, '#4b617c');
  glow.addColorStop(1, '#1c2b43');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

async function previewCharacter() {
  const hero = await new Hero(null, lookOf(me), fabric()).load();
  const pose = walk(0, () => [0, 0, 0], .52, { face: { smile: .4 } });
  let disposed = false;
  return {
    root: hero.root,
    async dress() {
      await hero.become(lookOf(me));
      if (disposed) return;
      hero.root.traverse(o => { if (o.material && !o.material.landKind) aloof(o.material); });
      solve(hero.body, pose);
    },
    dispose() {
      disposed = true;
      hero.coming = null;
      hero.root.removeFromParent();
      hero.face.dispose();
      for (const mesh of Object.values(hero.L).flat()) mesh.geometry.dispose();
      hero.hat.geometry.dispose();
      hero.helm.shell.dispose();
      hero.hat.material.dispose();
      const body = hero.fabric.body;
      body.map.dispose(); body.normalMap.dispose(); body.dispose(); hero.skel.dispose();
    },
  };
}

export function miniature(cover) {
  const stage = cover.querySelector('.loadout .miniature'), dialog = cover.querySelector('.setup');
  if (!stage || cover.querySelector('.loadout').inert) return;
  const portrait = dialog.querySelector('.miniature'), canvas = stage.querySelector('canvas');
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true });
  if (!context) { stage.hidden = portrait.hidden = true; return; }
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .05, 32);
  scene.background = backdrop();
  const controls = new OrbitControls(camera, canvas), finish = finishes();
  controls.enablePan = controls.enableZoom = false;
  controls.minPolarAngle = Math.PI * .34;
  controls.maxPolarAngle = Math.PI * .49;
  controls.rotateSpeed = .45;
  const light = new THREE.DirectionalLight(0xfff6e8, 2.4);
  light.position.set(-3, 5, -2);
  scene.add(light, new THREE.HemisphereLight(0xffffff, 0xd4e1ff, 1.8));
  let subject, selected, request = 0;
  const draw = () => { if (subject) renderer.render(scene, camera); };
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setDrawingBufferSize(w, h, Math.min(2, Math.max(1.5, devicePixelRatio)));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  };
  const select = async () => {
    const character = dialog.open, car = !character && cover.querySelector('input[value=car]').checked;
    const id = character ? 'character' : car ? self.FLOOR.carModel : mine().bike;
    const parent = character ? portrait : stage, hint = parent.querySelector('span');
    if (car) finish.paint(self.FLOOR.carColour);
    if (selected === id && (!character || !subject)) return draw();
    const version = ++request;
    try {
      if (selected !== id) {
        selected = id;
        subject?.dispose();
        subject = null;
        canvas.style.visibility = 'hidden';
        if (canvas.parentNode !== parent) parent.prepend(canvas);
        hint.textContent = 'Loading preview…';
        const spec = MODELS[id];
        const next = character ? await previewCharacter() : car ? assembleCar(await loadCar(id, true), finish.materials, new THREE.Vector3(...spec.eye)) : await previewBike(id);
        if (version !== request) { next.dispose(); return; }
        subject = next;
        scene.add(subject.root);
        if (character) {
          controls.target.set(0, .87, 0);
          camera.position.set(-1.35, 1.15, -4.25);
        } else {
          controls.target.set(0, car ? spec.eye[1] * .65 : .58, 0);
          camera.position.set(-1, .23, car ? -.72 : -.36).setLength(car ? spec.spec.hl * 2.85 : 3.1).add(controls.target);
        }
        const name = character ? 'Your character' : car ? spec.name : mine().name + ' bike';
        canvas.setAttribute('aria-label', `${name}. Drag or use the arrow keys to rotate.`);
      }
      if (character) await subject.dress();
      if (version !== request) return;
      controls.update();
      fit();
      canvas.style.visibility = '';
      hint.textContent = 'Drag to rotate';
    } catch (error) {
      if (version !== request) return;
      selected = null;
      hint.textContent = 'Preview unavailable';
      console.warn(error);
    }
  };
  canvas.onkeydown = event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    controls.rotateLeft(event.key === 'ArrowLeft' ? .3 : -.3);
  };
  controls.addEventListener('change', draw);
  const resize = new ResizeObserver(fit);
  resize.observe(canvas);
  const loadout = cover.querySelector('.loadout');
  loadout.addEventListener('change', select);
  dialog.addEventListener('toggle', select);
  addEventListener('me', select);
  addEventListener('brand', select);
  select();
  return { dispose() {
    request++;
    loadout.removeEventListener('change', select);
    dialog.removeEventListener('toggle', select);
    removeEventListener('me', select);
    removeEventListener('brand', select);
    resize.disconnect();
    canvas.onkeydown = null;
    controls.dispose();
    subject?.dispose();
    scene.background.dispose();
    finish.dispose();
    renderer.dispose();
  } };
}

export function showroom(stage) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }), canvas = renderer.domElement;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, .012, 50), controls = new OrbitControls(camera, canvas), finish = finishes();
  controls.enablePan = false;
  controls.enableDamping = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.dampingFactor = .15;
  canvas.tabIndex = 0;
  const panel = document.createElement('div');
  panel.className = 'inspection';
  panel.innerHTML = `<h2 aria-live="polite"></h2><p></p><div class="tools">
    <button class="pill cabin">Look inside</button>
    <div class="doors" role="group" aria-label="Doors">Doors</div>
    <button class="pill reset" title="Reset view and close doors"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10a8.3 8.3 0 1 1 1.8 7M4 4v6h6"/></svg>Reset</button>
  </div>`;
  const heading = panel.querySelector('h2'), stats = panel.querySelector('p'), cabin = panel.querySelector('.cabin'), doors = panel.querySelector('.doors');
  const hint = document.createElement('span');
  hint.className = 'gesture';
  stage.append(canvas, hint, panel);
  let car, selected, inside = false, frame = 0, last;
  const render = time => {
    frame = 0;
    const moving = car.doors.step(THREE.MathUtils.clamp((time - last) / 1000, 0, .1));
    last = time;
    controls.update();
    renderer.render(scene, camera);
    if (moving) draw();
  };
  function draw() {
    if (!selected || !car || frame) return;
    frame = requestAnimationFrame(render);
  }
  const buttons = DOORS.map(key => {
    const button = document.createElement('button');
    button.textContent = key.toUpperCase();
    button.title = (key[0] === 'f' ? 'Front' : 'Rear') + (key[1] === 'l' ? ' left' : ' right') + ' door';
    button.setAttribute('aria-label', button.title);
    button.onclick = () => {
      car.doors.toggle(key);
      button.setAttribute('aria-pressed', car.doors.open(key));
      last = performance.now();
      draw();
    };
    doors.append(button);
    return button;
  });
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || !selected || !car) return;
    renderer.setDrawingBufferSize(w, h, Math.min(2, Math.max(1.25, devicePixelRatio)));
    camera.aspect = w / h;
    camera.fov = inside ? Math.min(90, 112 / camera.aspect) : THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(.183, .346 / camera.aspect)));
    camera.updateProjectionMatrix();
    draw();
  };
  const view = (inCar, reset = false) => {
    if (inCar) controls.saveState();
    inside = inCar;
    stage.classList.toggle('inside', inside);
    finish.inside(inside);
    cabin.textContent = inside ? 'Look outside' : 'Look inside';
    hint.textContent = inside ? 'Drag to look around' : 'Drag to rotate · Scroll or pinch to zoom';
    canvas.setAttribute('aria-label', `${heading.textContent}. ${hint.textContent}. Use the arrow keys to turn.`);
    const distance = selected.spec.hl * 3.25;
    controls.rotateSpeed = inside ? -.38 : .68;
    controls.enableZoom = !inside;
    controls.maxPolarAngle = inside ? Math.PI - .08 : Math.PI / 2 + .03;
    controls.minDistance = inside ? .01 : .5;
    controls.maxDistance = inside ? .01 : distance * 1.9;
    controls.reset();
    if (inside) {
      controls.target.copy(car.eye);
      camera.position.copy(car.eye).add(new THREE.Vector3(-.003, .0028, .009));
    } else if (reset) {
      controls.target.set(.105, car.eye.y * .58, -.12);
      camera.position.set(-.77, .19, -.63).setLength(distance).add(controls.target);
      car.doors.close();
      buttons.forEach(b => b.setAttribute('aria-pressed', false));
    }
    controls.update();
    fit();
  };
  cabin.onclick = () => view(!inside);
  panel.querySelector('.reset').onclick = () => view(false, true);
  canvas.onkeydown = e => {
    const turn = .24;
    switch (e.key) {
      case 'ArrowLeft': controls.rotateLeft(turn); break;
      case 'ArrowRight': controls.rotateLeft(-turn); break;
      case 'ArrowUp': controls.rotateUp(turn); break;
      case 'ArrowDown': controls.rotateUp(-turn); break;
      case '+': case '=': controls.dollyIn(.84); break;
      case '-': controls.dollyOut(.84); break;
      case 'Home': view(false, true); break;
      default: return;
    }
    e.preventDefault();
  };
  controls.addEventListener('change', draw);
  const resize = new ResizeObserver(fit);
  resize.observe(canvas);
  const hide = () => {
    selected = null;
    cancelAnimationFrame(frame);
    frame = 0;
  };
  return {
    load(id) { return loadCar(id, true); },
    show(id, files) {
      selected = MODELS[id];
      const { name, mph60, spec } = selected;
      heading.textContent = name;
      stats.textContent = `0–60 mph in ${mph60} s  ·  ${Math.round(spec.top * 3.6)} km/h  ·  ${spec.mass.toLocaleString('en-GB')} kg`;
      car?.dispose();
      car = assembleCar(files, finish.materials, new THREE.Vector3(...selected.eye));
      doors.hidden = !car.doors.available;
      scene.add(car.root);
      last = performance.now();
      view(false, true);
    },
    paint(i) { finish.paint(i); draw(); },
    hide,
    dispose() {
      hide();
      resize.disconnect();
      controls.dispose();
      car?.dispose();
      finish.dispose();
      renderer.dispose();
    },
  };
}
