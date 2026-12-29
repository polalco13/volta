import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { H } from '../land.js';
import { project } from '../city.js';
import { cellOf, CELL } from '../pack.js';
import { loadPack } from '../data.js';
import { density } from '../screen.js';
import { topics, atlasLayers } from './atlas-data.js';
import { atlasCell } from './atlas-model.js';
import './atlas.css';

const places = [
  ['Plaça de Catalunya', 41.387, 2.17], ['Sant Antoni', 41.37863, 2.16205], ['Eixample', 41.3925, 2.165],
  ['Sants', 41.3792, 2.14], ['Poblenou', 41.401, 2.202], ['Barceloneta', 41.378, 2.192], ['Besòs', 41.435, 2.205],
];
const choices = {
  heat: ['Local time', ...[8, 10, 12, 14, 16, 18, 20].map(t => [t, `${t}:00`])],
  noise: ['Noise period', ['day', 'Day · 07–21'], ['night', 'Night · 23–07']],
  walk: ['Station network', ['all', 'Nearest rail'], ['metro', 'Metro'], ['fgc', 'FGC'], ['rodalies', 'Renfe / Rodalies']],
};
const icons = {
  use: 'M3 21V8h7v13M10 21V3h10v18M1 21h22M6 12h1m-1 4h1m7-9h2m-2 4h2m-2 4h2',
  heat: 'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0M12 9v9m6-12h3m-3 4h2',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  noise: 'M2 14h4l5 4V6l-5 4H2zM15 8q4 4 0 8m3-11q7 7 0 14',
  walk: 'M5 5q0-2 7-2t7 2v10q0 3-3 3H8q-3 0-3-3zM5 11h14m-7-8v8m-4 3h1m6 0h1M8 18l-3 4m11-4 3 4',
  flood: 'M2 13q2.5-3 5 0t5 0 5 0 5 0M2 19q2.5-3 5 0t5 0 5 0 5 0M5 8l7-6 7 6',
  trees: 'M12 22v-9m0 3 4-5m-4 4-3-3m-2 5c-6 0-6-8-2-9C4 3 11 0 14 4q6-1 5 5c5 3 2 9-3 8',
};
const icon = key => `<svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${icons[key]}"/></svg>`;

function sceneView(dialog, map) {
  const canvas = dialog.querySelector('canvas'), notice = dialog.querySelector('.atlas-notice');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(density(map.gps.ui?.saved?.quality === 'ultra' ? 3 : 1.6));
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 7500);
  scene.background = new THREE.Color('#c7e0e8');
  const light = new THREE.DirectionalLight(0xfff8ea, 2.2);
  light.position.set(-2, 5, 2); scene.add(light, new THREE.HemisphereLight(0xffffff, 0xd5deff, 1.65));
  const controls = new MapControls(camera, canvas), target = controls.target;
  controls.minPolarAngle = .01; controls.maxPolarAngle = 1.06;
  controls.minZoom = .52; controls.maxZoom = 6;
  const cells = new Map(), pending = new Set(), failed = new Set(), available = map.gps.sp.head.cells;
  let frame, layer, queue = [], wanted = new Set(), stopped = false;
  const pin = dialog.querySelector('.atlas-pin'), info = dialog.querySelector('.atlas-info');
  let point, part, dot;
  function clear() { point = part = dot = null; info.hidden = pin.hidden = true; }
  function draw() {
    if (stopped || frame) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      renderer.render(scene, camera);
      if (point) {
        const p = point.clone().project(camera);
        pin.style.left = `${(1 + p.x) * 50}%`; pin.style.top = `${(1 - p.y) * 50}%`;
      }
    });
  }
  function load() {
    if (stopped || !layer) return;
    while (queue.length && pending.size < 4) {
      const { id } = queue.shift();
      pending.add(id);
      loadPack(`${map.gps.tiles.base}cells/${id}.json`).then(pack => {
        if (stopped || !wanted.has(id)) return;
        const cell = atlasCell(pack);
        cell.paint(layer); scene.add(cell.group); cells.set(id, cell); draw();
      }).catch(error => { failed.add(id); console.error('Atlas cell', id, error); }).finally(() => { pending.delete(id); load(); });
    }
    notice.textContent = pending.size ? 'Drawing streets…' : !wanted.size ? 'Outside Barcelona. Choose a place.' : [...wanted].some(id => failed.has(id)) ? 'Some blocks did not load. Reopen to retry.' : '';
  }
  function move() {
    const [west, north, east, south] = map.gps.sp.head.bounds;
    const x = THREE.MathUtils.clamp(target.x, west, east), z = THREE.MathUtils.clamp(target.z, north, south), y = H(x, z);
    camera.position.add(new THREE.Vector3(x, y, z).sub(target)); target.set(x, y, z);
    const w = camera.right / camera.zoom, h = camera.top / camera.zoom / Math.cos(controls.getPolarAngle());
    const angle = controls.getAzimuthalAngle(), c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
    const dx = w * c + h * s + 110, dz = w * s + h * c + 110;
    wanted = new Set(); queue = [];
    for (let i = 0; i < available.length; i += 2) {
      const a = available[i], b = available[i + 1];
      if (a < cellOf(x - dx) || a > cellOf(x + dx) || b < cellOf(z - dz) || b > cellOf(z + dz)) continue;
      const id = `${a}_${b}`;
      wanted.add(id);
      if (!cells.has(id) && !pending.has(id) && !failed.has(id)) queue.push({ id, d: Math.hypot((a + .5) * CELL - x, (b + .5) * CELL - z) });
    }
    for (const [id, cell] of cells) if (!wanted.has(id)) { cell.dispose(); cells.delete(id); }
    queue.sort((a, b) => a.d - b.d);
    load(); draw();
  }
  function go(x, z) {
    clear(); target.set(x, H(x, z), z);
    camera.position.copy(target).add(new THREE.Vector3(-1250, 2450, 1810));
    camera.zoom = 1; camera.updateProjectionMatrix(); controls.update(); move();
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(1150 / w, 680 / h);
    camera.right = w * scale / 2; camera.top = h * scale / 2;
    camera.left = -camera.right; camera.bottom = -camera.top;
    camera.updateProjectionMatrix(); renderer.setSize(w, h, false); move();
  }
  function inspect(px, py) {
    if (!layer || !scene.visible) return;
    const ray = new THREE.Raycaster(), rect = canvas.getBoundingClientRect();
    ray.setFromCamera({ x: (px - rect.left) / rect.width * 2 - 1, y: 1 - (py - rect.top) / rect.height * 2 }, camera);
    const [hit] = ray.intersectObjects(scene.children, true);
    if (!hit) return clear();
    point = hit.point;
    part = hit.object.userData.faces?.[hit.faceIndex];
    dot = hit.object.userData.dots?.[hit.instanceId];
    describe();
  }
  function describe() {
    const { x, z } = point;
    const place = map.gps.streets.where(x, z, 0, -1);
    const name = part?.name && map.gps.streets.names[part.name - 1];
    const i = layer.category ? layer.index(x, z) : -1;
    let value;
    if (layer.key === 'use') value = part ? layer.legend[layer.grid.values[part.id] || 0][1] : 'Tap a building to see its use';
    else if (layer.key === 'trees') value = dot?.[3] || 'Tap a coloured tree crown';
    else if (i < 0) value = 'Outside the sample area';
    else if (layer.key === 'noise' && part) value = 'No indoor data. Tap a street for outdoor noise.';
    else value = layer.describe(i);
    info.querySelector('b').textContent = value;
    info.querySelector('span').textContent = name || place.street || place.hood || 'Barcelona';
    pin.hidden = info.hidden = false; draw();
  }
  let down;
  canvas.onpointerdown = e => { down = e.isPrimary && !e.button ? [e.clientX, e.clientY] : null; };
  canvas.onpointermove = e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) down = null; };
  canvas.onpointerup = e => { if (down) inspect(e.clientX, e.clientY); down = null; };
  function zoom(factor) {
    camera.zoom = THREE.MathUtils.clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom);
    camera.updateProjectionMatrix(); move();
  }
  dialog.querySelector('.atlas-home').onclick = () => go(map.x, map.z);
  dialog.querySelector('.atlas-plus').onclick = () => zoom(1.45);
  dialog.querySelector('.atlas-minus').onclick = () => zoom(1 / 1.45);
  dialog.querySelector('.atlas-tilt').onclick = () => {
    const offset = camera.position.clone().sub(target), polar = new THREE.Spherical().setFromVector3(offset);
    polar.phi = polar.phi > .2 ? .01 : .78;
    camera.position.copy(target).add(offset.setFromSpherical(polar)); controls.update();
  };
  info.querySelector('button').onclick = clear;
  const place = dialog.querySelector('.atlas-place');
  for (const [label] of places) place.add(new Option(label));
  place.onchange = () => {
    const site = places[place.selectedIndex - 1];
    if (site) go(...project(site[1], site[2])); else go(map.x, map.z);
    place.selectedIndex = 0;
  };
  canvas.onkeydown = e => {
    if (e.key === 'Enter') { const r = canvas.getBoundingClientRect(); inspect(r.left + r.width / 2, r.top + r.height / 2); }
    if (e.key === '+' || e.key === '=') zoom(1.4);
    if (e.key === '-') zoom(1 / 1.4);
  };
  controls.listenToKeyEvents(canvas);
  controls.addEventListener('change', move);
  const observer = new ResizeObserver(resize); observer.observe(canvas);
  go(map.x, map.z); resize();
  return {
    loading() {
      scene.visible = false; info.hidden = pin.hidden = true; draw();
    },
    show(next) {
      layer = next;
      for (const cell of cells.values()) cell.paint(layer);
      scene.visible = true;
      if (point) describe();
      move();
    },
    close() {
      stopped = true; observer.disconnect(); controls.dispose(); cancelAnimationFrame(frame);
      for (const cell of cells.values()) cell.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}

export function topicButtons(container, choose) {
  for (const [key, [title]] of Object.entries(topics)) {
    const b = document.createElement('button'); b.dataset.topic = key;
    b.innerHTML = `${icon(key)}${title}`; b.onclick = () => choose(key); container.append(b);
  }
}

/** Keeps the rider, route and 2D map still while a separate camera explores the city. */
export function showAtlas(map, topic) {
  const dialog = document.createElement('dialog');
  dialog.className = 'atlas'; dialog.setAttribute('aria-label', 'Barcelona in 3D');
  dialog.innerHTML = `<canvas tabindex="0" aria-label="Drag to pan. Right-drag to rotate. Scroll to zoom. Enter inspects the centre."></canvas>
    <div class="atlas-pin" hidden></div><div class="atlas-notice" role="status"></div>
    <header><select aria-label="Jump to place" class="atlas-place"><option>Jump to…</option></select><button class="atlas-back">Back to map</button></header>
    <aside><h2></h2><select aria-label="Options" hidden></select><div class="atlas-key"></div><p></p><small></small></aside>
    <div class="atlas-nav"><button class="atlas-home" aria-label="Return to map centre" title="Map centre">◎</button><button class="atlas-tilt" aria-label="Toggle overhead view" title="Toggle overhead view">◇</button><button class="atlas-plus" aria-label="Zoom in">+</button><button class="atlas-minus" aria-label="Zoom out">−</button></div>
    <section class="atlas-info" hidden aria-live="polite"><button aria-label="Clear selection">×</button><span></span><b></b></section>
    <footer><nav aria-label="3D map layers"></nav><small>Drag to pan · Right-drag or use two fingers to turn · Scroll or pinch to zoom · Tap to inspect</small><small>© OpenStreetMap contributors · Catastro · Open Data BCN · ICGC</small></footer>`;
  map.el.append(dialog); dialog.showModal();
  const find = s => dialog.querySelector(s), get = atlasLayers(map.gps.tiles.base);
  const select = find('aside select'), settings = { heat: '14', noise: 'day', walk: 'all' };
  let view, request = 0;
  dialog.onkeydown = e => { e.stopPropagation(); if (e.code === 'KeyM') dialog.close(); };
  find('.atlas-back').onclick = () => dialog.close();
  dialog.onclose = () => { request++; view?.close(); dialog.remove(); map.making = null; map.dirty = true; };
  async function choose(key) {
    const id = ++request, choice = choices[key];
    for (const b of dialog.querySelectorAll('nav button')) b.setAttribute('aria-pressed', b.dataset.topic === key);
    find('h2').textContent = topics[key][1]; find('aside small').textContent = topics[key][2];
    select.hidden = !choice;
    if (choice) {
      select.setAttribute('aria-label', choice[0]);
      select.replaceChildren(...choice.slice(1).map(([v, text]) => new Option(text, v)));
      select.value = settings[key];
      select.onchange = () => { settings[key] = select.value; choose(key); };
    }
    view.loading();
    find('aside p').textContent = 'Loading data…'; find('.atlas-key').replaceChildren();
    try {
      const layer = await get(key, settings[key]);
      if (request !== id) return;
      view.show(layer);
      find('aside p').textContent = layer.note;
      find('.atlas-key').innerHTML = layer.legend.map(([color, text]) => `<div><i style="background:${color}"></i>${text}</div>`).join('');
    } catch (error) {
      if (request !== id) return;
      console.error('3D map layer', error);
      find('aside p').textContent = 'Layer unavailable. Select it to retry.';
    }
  }
  try { view = sceneView(dialog, map); } catch (error) {
    console.error('3D city map', error); find('.atlas-notice').textContent = 'This view needs WebGL 2.'; return dialog;
  }
  topicButtons(find('nav'), choose);
  choose(topic);
  return dialog;
}
