import { BCN } from '../city.js';
import { section, span } from './map-section.js';
import { project } from '../city.js';
import { meta } from '../models/xemeneies.js';
import { density } from '../screen.js';

const places = [
  ['Les Tres Xemeneies', ...project(...meta.at), 'Three heritage markers gave us the positions. Laser scans put the chimney tops about 72 m above the street.'],
  ['Mercat de Sant Antoni', ...project(41.37863, 2.16205), 'The building record gives the market a low, flat roof. In the game a separate model adds the eight gables and octagonal lantern.'],
  ['L’Auditori', 1325, -1246, 'The map estimated one roof at 4.5 m. We measured 24.4 m across 2,088 square metres of laser returns.'],
  ['Teatre Nacional', 1294, -1460, 'The stage tower rises well above the hall. A roof survey changed its estimate from 20.4 m to 37.4 m.'],
];
const layers = [
  ['land', 'Terrain', '#bb8741'], ['rail', 'Rail', '#855dcc'], ['network', 'Network', '#247bd5'],
  ['surfaces', 'Surfaces', '#597990'], ['plans', 'Footprints', '#da6670'], ['trees', 'Trees', '#22865c'],
  ['houses', 'Buildings', '#d67132'], ['roofs', 'Laser scan', '#008f96'],
];

function notes(data) {
  const { land, trees, houses, roofs, trains, chimneys } = data;
  const n = houses.filter(h => h.year).length;
  return {
    all: 'Press Assemble to build the block. Drag sideways to turn, up or down to tilt. Select a layer to stop there.',
    rail: !trains ? 'Rail data is unavailable.' : trains.lines.length ? `${trains.lines.join(' · ')}. These are the paths trains follow. We draw the tracks on a separate sheet, not at their actual depths.` : 'No rail lines cross this square. Try Sant Antoni to see the tracks under the streets.',
    land: `The ground rises from ${Math.round(land.low)} to ${Math.round(land.high)} m above sea level. Contours are ${land.interval} m apart in height. We fit the ICGC terrain to an 8 m grid and level streets from kerb to kerb.`,
    network: 'Lines connect the nodes of the street network. Routing follows these connections, not the painted road surface.',
    surfaces: 'We turn OpenStreetMap lines and polygons into roads, pavements, paths and planted ground. These are the surfaces under the wheels.',
    plans: `The outlines of ${houses.length.toLocaleString()} building parts give us wall positions and the open courtyards inside each block.`,
    trees: `${trees.length.toLocaleString()} tree positions. ${BCN ? 'We use Barcelona’s inventory for street trees and place woodland and garden trees by rule.' : 'A few hundred are on OpenStreetMap. The others are placed by rule.'} The crowns are symbols, not measured sizes.`,
    houses: `${houses.length.toLocaleString()} building parts, ${n.toLocaleString()} with a year. Warm roofs are older, cool roofs newer and grey undated. We estimate heights from floors and check them against scans. Landmark models replace some blocks in the game.` + (chimneys.length ? ' The three red shafts use measured positions and heights.' : ''),
    roofs: !roofs ? 'The roof survey could not be loaded.' : roofs.length ? `${roofs.length.toLocaleString()} samples from ICGC Territorial LiDAR. Each dot is a roof return above the terrain, sampled every 4 m. Slide the layers together to compare. Gaps can mean no coverage, not an empty plot.` : 'No classified roof returns here. Our survey covers only part of Barcelona. Try L’Auditori.',
  };
}

function visibleLayers(data, selected, solo) {
  const last = layers.findIndex(([key]) => key === selected);
  return layers.filter(([key], i) => {
    if (i === last) return true;
    if (last >= 0 && (solo || i > last)) return false;
    if (key === 'rail') return data.trains?.lines.length;
    if (key === 'roofs') return data.roofs?.length;
    return true;
  });
}

function projection(w, h, height, steps, spread, { stairs, tilt }) {
  const small = w < 600, open = steps ? spread : 0;
  const remaining = steps * open;
  const elevation = .68 + tilt - (stairs ? .21 * open : .42 * Math.min(1, remaining / 3));
  const angle = Math.max(.12, Math.min(1.23, elevation));
  const pitch = Math.sin(angle), lift = Math.cos(angle);
  const width = w - (small ? 24 : 64), depth = Math.max(1, h - 38);
  const diagonal = span * Math.SQRT2, block = diagonal * pitch + height * lift;
  if (!stairs) {
    const labels = Math.min(1, remaining) * (small ? 82 : 318);
    const gap = 82 * lift;
    const scale = Math.min((width - labels) / diagonal, depth / (block + remaining * gap));
    const dy = gap * scale, x = (w + (small ? labels : 0)) / 2;
    const y = (h + (height * lift + remaining * gap) * scale) / 2;
    return { x, y, scale, pitch, lift, dx: 0, dy, landed: steps - remaining, labelled: dy > 24 && remaining >= 1 };
  }
  const labels = h < 340 || w < 345 ? 0 : w < 700 ? 60 : 98;
  const closed = Math.min(width / diagonal, depth / block);
  const expanded = Math.min((width - labels) / (diagonal + steps * 58), depth / (block + steps * 80));
  const scale = closed + (expanded - closed) * open;
  const run = Math.min(width - labels - expanded * diagonal, steps * 245 * expanded) * open;
  const rise = Math.min(depth - expanded * block, steps * 164 * expanded) * open;
  const dx = run / (steps || 1), dy = rise / (steps || 1);
  const x = (w + labels * open - run) / 2, y = (h + rise + height * lift * scale) / 2;
  return { x, y, scale, pitch, lift, dx, dy, landed: 0, labelled: labels && dy > 27 && open > .55 };
}

function draw(canvas, data, view, spread, stack, hover) {
  const { angle, stairs } = view;
  const w = canvas.clientWidth, h = canvas.clientHeight, d = density(2);
  if (!w || !h) return [];
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
    canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
  }
  const g = canvas.getContext('2d'), c = Math.cos(angle), s = Math.sin(angle), half = span / 2;
  const height = stack.some(([key]) => key === 'houses' || key === 'roofs') ? data.height : 0;
  const { x, y, scale, pitch, lift, dx, dy, landed, labelled } = projection(w, h, height, stack.length - 1, spread, view);
  const sheets = [];
  const focus = spread > .05 ? stack.findIndex(([key]) => key === hover) : -1;
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
  const depth = (x, z) => s * x + c * z;
  const point = (x, z, y = 0) => [c * x - s * z, pitch * depth(x, z) - lift * y];
  const rim = [[-half, -half], [half, -half], [half, half], [-half, half]].map(([x, z]) => point(x, z));
  function path(points) {
    g.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
    g.closePath();
  }
  if (!stairs && spread > 0) {
    const rise = (stack.length - 1 - landed) * dy;
    g.save(); g.translate(x, y); g.setLineDash([3, 5]);
    g.beginPath();
    for (const [u, v] of rim) {
      g.moveTo(u * scale, v * scale); g.lineTo(u * scale, v * scale - rise);
    }
    g.strokeStyle = '#40678880'; g.stroke(); g.restore();
  }
  const images = { land: data.land.image, rail: data.trains?.image, network: data.network, surfaces: data.surfaces };
  for (const [index, [key, label, color]] of stack.entries()) {
    const level = Math.max(0, index - landed);
    const cx = x + index * dx, cy = y - level * dy;
    const corners = rim.map(([u, v]) => [cx + u * scale, cy + v * scale]);
    const labelVisible = stairs || level > .6 || index === Math.round(landed);
    sheets.push({ key, label, color, corners, cx, cy, labelVisible });
    const active = focus === index, alpha = !index ? 1 : stairs ? Math.min(1, spread * 2.5) : Math.min(1, level);
    g.save();
    if (focus !== -1 && index > focus) g.globalAlpha = .12;
    g.translate(cx, cy); g.scale(scale, scale);
    if (alpha) {
      g.save(); g.globalAlpha *= alpha;
      const thickness = Math.min(8, 5 / scale) * lift;
      for (let i = 0; i < rim.length; i++) {
        const a = rim[i], b = rim[(i + 1) % rim.length];
        if (b[0] > a[0]) continue;
        g.beginPath(); path([a, b, [b[0], b[1] + thickness], [a[0], a[1] + thickness]]);
        g.fillStyle = color; g.fill();
      }
      if (!index || stairs) {
        g.shadowColor = '#1c385b42'; g.shadowOffsetY = 10 * d; g.shadowBlur = 16 * d;
      } else if (!active) g.globalAlpha *= key === 'roofs' ? .28 : .68;
      g.beginPath(); path(rim); g.fillStyle = '#fbfdff'; g.fill();
      g.fillStyle = color + '10'; g.fill(); g.restore();
    }
    g.save(); g.transform(c, s * pitch, -s, c * pitch, 0, 0);
    if (key !== 'land' && key !== 'surfaces') {
      g.save(); g.globalAlpha *= .14 * alpha;
      g.drawImage(data.surfaces, -half, -half, span, span);
      g.restore();
    }
    if (images[key]) g.drawImage(images[key], -half, -half, span, span);
    g.restore();
    g.beginPath(); path(rim);
    g.lineWidth = (active ? 2.5 : 1) / scale;
    g.strokeStyle = active ? color : color + '6b';
    if (alpha) g.stroke();
    if (key === 'plans') {
      g.clip();
      g.fillStyle = '#f4aca4';
      g.strokeStyle = '#ae4653'; g.lineWidth = .8 / scale;
      for (const b of data.houses) {
        g.beginPath();
        for (const loop of b.loops) path(loop.map(([x, z]) => point(x, z)));
        g.fill('evenodd'); g.stroke();
      }
    }
    if (key === 'trees') {
      const crowns = data.trees.map(([u, v]) => point(u, v, 6)).sort((a, b) => a[1] - b[1]);
      const size = Math.max(3.8, 1.4 / scale);
      for (const [u, v] of crowns) {
        g.fillStyle = '#694930'; g.fillRect(u - .9, v, 1.8, 6 * lift);
        g.fillStyle = '#19694c'; g.beginPath(); g.arc(u, v, size, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#76bc62'; g.beginPath(); g.arc(u - size * .2, v - size * .25, size * .7, 0, Math.PI * 2); g.fill();
      }
    }
    if (key === 'houses') {
      const sorted = data.houses.slice().sort((a, b) => depth(a.u, a.v) - depth(b.u, b.v));
      g.save(); g.clip();
      g.fillStyle = '#28467536';
      for (const b of sorted) {
        g.beginPath();
        for (const loop of b.loops) path(loop.map(([u, v]) => point(u + b.h * .48, v + b.h * .36)));
        g.fill('evenodd');
      }
      g.restore();
      for (const b of sorted) {
        const bottom = b.loops[0].map(([x, z]) => point(x, z));
        const roof = bottom.map(([x, y]) => [x, y - b.h * lift]);
        for (let i = 0; i < roof.length; i++) {
          const j = (i + 1) % roof.length;
          g.beginPath(); path([bottom[i], bottom[j], roof[j], roof[i]]);
          g.fillStyle = (bottom[i][0] - bottom[j][0]) * (bottom[i][1] - bottom[j][1]) < 0 ? '#8596a7' : '#acb9c1'; g.fill();
        }
        g.beginPath(); path(roof);
        for (let j = 1; j < b.loops.length; j++) path(b.loops[j].map(([x, z]) => point(x, z, b.h)));
        g.fillStyle = !b.year ? '#dee5ea' : b.year < 1900 ? '#df875c' : b.year < 1940 ? '#f5b781' : b.year < 1980 ? '#f6dfb4' : '#b5d7ed';
        g.fill('evenodd'); g.lineWidth = .55 / scale; g.strokeStyle = '#34415355'; g.stroke();
      }
      for (const [u, v, height] of data.chimneys) {
        const [x, y] = point(u, v), top = y - height * lift;
        g.beginPath(); path([[x - 3.8, y], [x - 2, top], [x + 2, top], [x + 3.8, y]]); g.fillStyle = '#b43c28'; g.fill();
      }
    }
    if (key === 'roofs' && data.roofs) {
      const dot = Math.max(1.25 / scale, 1.9);
      g.fillStyle = '#008b92';
      for (const [u, v, height] of data.roofs) {
        const [x, y] = point(u, v, height);
        g.fillRect(x - dot / 2, y - dot / 2, dot, dot);
      }
    }
    g.restore();
  }
  if (labelled && !stairs) {
    const small = w < 600;
    g.textBaseline = 'middle';
    g.font = `700 ${small ? 11 : 16}px ${getComputedStyle(canvas).fontFamily}`;
    for (const [i, sheet] of sheets.entries()) {
      if (!sheet.labelVisible) continue;
      const side = small || i % 2 === 0 ? -1 : 1;
      const [edge, at] = sheet.corners.reduce((a, b) => a[0] * side > b[0] * side ? a : b);
      const tx = edge + side * (small ? 17 : 53);
      sheet.tag = [tx, at, side];
      g.strokeStyle = g.fillStyle = sheet.color; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(tx - side * 6, at); g.lineTo(edge, at); g.stroke();
      g.beginPath(); g.arc(edge, at, small ? 2.5 : 4, 0, Math.PI * 2); g.fill();
      g.textAlign = side === 1 ? 'left' : 'right';
      g.fillStyle = sheet.key === hover ? '#075cc7' : '#1a314b';
      g.fillText(sheet.label, tx, at);
    }
  } else if (labelled) {
    const small = w < 700, inset = half * scale / (Math.abs(c) + Math.abs(s));
    g.textBaseline = 'middle'; g.textAlign = 'right'; g.lineJoin = 'round';
    g.font = `650 ${small ? 11 : 14}px ${getComputedStyle(canvas).fontFamily}`;
    for (const sheet of sheets) {
      const edge = sheet.cx - inset, at = sheet.cy - inset * pitch;
      const tx = sheet.cx - Math.min(half * scale * 1.42, inset + 60) - (small ? 2 : 18), ty = at - (small ? 9 : 16);
      sheet.tag = [tx, ty, -1];
      g.beginPath(); g.moveTo(tx + 5, ty); g.lineTo(edge - 12, ty); g.lineTo(edge, at);
      g.lineWidth = 1.5; g.strokeStyle = sheet.color; g.stroke();
      g.fillStyle = sheet.color; g.beginPath(); g.arc(edge, at, small ? 2.5 : 3.5, 0, Math.PI * 2); g.fill();
      g.lineWidth = 4; g.strokeStyle = '#eff5fb'; g.strokeText(sheet.label, tx, ty);
      g.fillStyle = sheet.key === hover ? '#075cc7' : '#24374f'; g.fillText(sheet.label, tx, ty);
    }
  }
  return sheets;
}

function stepAt(sheets, x, y) {
  for (let i = sheets.length - 1; i >= 0; i--) {
    const { key, corners, tag } = sheets[i];
    if (tag && (x - tag[0]) * tag[2] >= -8 && (x - tag[0]) * tag[2] <= 90 && Math.abs(y - tag[1]) < 14) return key;
    if (corners.every(([u, v], j) => {
      const [a, b] = corners[(j + 1) % 4];
      return (a - u) * (y - v) >= (b - v) * (x - u);
    })) return key;
  }
  return null;
}

/** Pauses map motion while the section is open. Does not change the route or map centre. */
export function showMaking(map) {
  const dialog = document.createElement('dialog');
  dialog.className = 'gps-section';
  dialog.setAttribute('aria-labelledby', 'making-title');
  dialog.innerHTML = `<header><h2 id="making-title">City model</h2><select aria-label="Area to inspect"></select>
    <div class="arrangement" role="group" aria-label="Layer layout"><button aria-pressed="true">Stack</button><button aria-pressed="false">Staircase</button></div>
    <div class="split"><button data-gap="0">Assemble</button><input type="range" min="0" max="100" value="100" aria-label="Layer separation"><button data-gap="100">Expand</button></div>
    <button class="back" autofocus>Back to map</button></header>
    <div class="block"><canvas tabindex="0" aria-label="Layers of a 400 metre square. Drag or use the arrow keys to rotate and tilt."></canvas><div class="assembly" hidden></div><div class="notice" role="status"></div></div>
    <aside><div class="sheets" role="group" aria-label="Build up to a layer"></div>
    <label class="solo"><input type="checkbox">Show only this layer</label>
    <p aria-live="polite"></p><small>400 × 400 m · © OpenStreetMap contributors · Catastro · Open Data BCN · ICGC (CC BY 4.0)</small></aside>`;
  map.el.append(dialog);
  const canvas = dialog.querySelector('canvas'), notice = dialog.querySelector('.notice'), select = dialog.querySelector('select');
  const range = dialog.querySelector('[type=range]'), solo = dialog.querySelector('[type=checkbox]');
  const options = [['Map centre', map.x, map.z], ...places];
  for (const [label] of options) select.add(new Option(label));
  const view = { angle: -.6, tilt: 0, stairs: false };
  const layouts = dialog.querySelectorAll('.arrangement button'), status = dialog.querySelector('.assembly');
  const assemble = dialog.querySelector('[data-gap="0"]');
  let data, stack, selected = 'all', request = 0, frame, drag, motion, hover, sheets = [];
  const stop = () => {
    motion = null; status.hidden = true; assemble.textContent = 'Assemble';
  };
  const redraw = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(now => {
      let separation = range.valueAsNumber;
      if (motion) {
        const t = Math.max(0, Math.min(1, (now - motion.start) / motion.duration));
        const distance = t * motion.steps, part = distance % 1;
        const progress = (Math.floor(distance) + part * part * (3 - 2 * part)) / motion.steps;
        separation = motion.from + (motion.to - motion.from) * progress;
        range.value = separation;
        if (!view.stairs) {
          const stage = Math.ceil((1 - separation / 100) * (stack.length - 1)) || 1;
          const text = `${motion.to === 0 ? 'Adding' : 'Lifting'} ${stack[stage][1].toLowerCase()}`;
          if (status.textContent !== text) status.textContent = text;
          status.hidden = false;
        }
        if (t < 1) redraw(); else stop();
      }
      sheets = data ? draw(canvas, data, view, separation / 100, stack, hover) : [];
    });
  };
  const highlight = key => {
    if (hover === key) return;
    hover = key;
    canvas.style.cursor = key ? 'pointer' : '';
    for (const b of dialog.querySelectorAll('.sheets button')) b.classList.toggle('highlight', b.dataset.key === key);
    redraw();
  };
  const choose = key => {
    highlight(null);
    selected = key;
    stop();
    if (key === 'all') solo.checked = false;
    solo.disabled = key === 'all';
    stack = data ? visibleLayers(data, key, solo.checked) : [];
    for (const control of dialog.querySelectorAll('.split > *, .arrangement button')) control.disabled = stack.length < 2;
    for (const b of dialog.querySelectorAll('.sheets button')) {
      b.setAttribute('aria-pressed', b.dataset.key === key);
      b.classList.toggle('included', stack.some(([k]) => k === b.dataset.key));
    }
    const example = options[select.selectedIndex][3];
    dialog.querySelector('p').textContent = data ? key === 'all' && example ? `${example} Drag to rotate.` : notes(data)[key] : '';
    redraw();
  };
  for (const [key, text, color] of [['all', 'All layers', '#fff'], ...layers]) {
    const button = document.createElement('button');
    button.dataset.key = key; button.textContent = text; button.style.setProperty('--swatch', color);
    button.onclick = () => choose(key === selected ? 'all' : key);
    button.onpointerenter = e => { if (e.pointerType === 'mouse') highlight(key); };
    button.onpointerleave = () => highlight(null);
    dialog.querySelector('.sheets').append(button);
  }
  const load = async () => {
    const [, x, z] = options[select.selectedIndex], seq = ++request;
    data = null; canvas.hidden = true; notice.textContent = 'Drawing this block…'; choose('all');
    try {
      const block = await section(map.gps, x, z);
      if (seq !== request) return;
      if (!block) { notice.textContent = 'Outside the playable city. Choose another area.'; return; }
      data = block; canvas.hidden = false; notice.textContent = ''; choose('all');
    } catch (error) {
      if (seq !== request) return;
      notice.textContent = 'This block did not load. Choose another area or reopen the map.';
      console.error('Map section', error);
    }
  };
  select.onchange = load;
  solo.onchange = () => choose(selected);
  layouts.forEach((button, index) => {
    button.onclick = () => {
      stop(); highlight(null);
      view.stairs = index === 1;
      layouts.forEach(b => b.setAttribute('aria-pressed', b === button));
      if (!range.valueAsNumber) range.value = 100;
      redraw();
    };
  });
  range.oninput = () => { stop(); highlight(null); redraw(); };
  for (const b of dialog.querySelectorAll('[data-gap]')) b.onclick = () => {
    const to = Number(b.dataset.gap), from = range.valueAsNumber;
    if (motion && b === assemble) { stop(); return; }
    stop(); highlight(null);
    if (from === to) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) range.value = to;
    else {
      const steps = view.stairs ? 1 : Math.max(1, Math.round((stack.length - 1) * Math.abs(to - from) / 100));
      const duration = view.stairs ? 550 : steps * (to === 0 ? 900 : 340);
      motion = { from, to, steps, duration, start: performance.now() };
      assemble.textContent = 'Pause';
    }
    redraw();
  };
  const hit = e => !motion && stack.length > 1 && range.valueAsNumber > 5 ? stepAt(sheets, e.offsetX, e.offsetY) : null;
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, angle: view.angle, tilt: view.tilt, key: hit(e) };
  };
  canvas.onpointermove = e => {
    if (!e.isPrimary) return;
    if (!drag) return highlight(hit(e));
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) < 5 && drag.key) return;
    drag.key = null; highlight(null);
    view.angle = drag.angle + dx * .009;
    view.tilt = Math.min(.85, Math.max(-.55, drag.tilt - dy * .005)); redraw();
  };
  canvas.onpointerup = e => {
    if (!e.isPrimary || !drag?.key || drag.key !== hit(e)) return;
    choose(drag.key === selected ? 'all' : drag.key);
  };
  canvas.onpointerleave = () => highlight(null);
  canvas.onlostpointercapture = () => { drag = null; };
  dialog.onkeydown = e => {
    e.stopPropagation();
    if (e.code === 'KeyM') dialog.close();
    if (e.target !== canvas || !e.key.startsWith('Arrow')) return;
    e.preventDefault();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') view.angle += e.key === 'ArrowLeft' ? -.15 : .15;
    else view.tilt = Math.min(.85, Math.max(-.55, view.tilt + (e.key === 'ArrowUp' ? .08 : -.08)));
    redraw();
  };
  const resize = new ResizeObserver(redraw);
  resize.observe(canvas);
  dialog.querySelector('.back').onclick = () => dialog.close();
  dialog.onclose = () => { request++; cancelAnimationFrame(frame); resize.disconnect(); dialog.remove(); map.making = null; map.dirty = true; };
  dialog.showModal(); load();
  return dialog;
}
