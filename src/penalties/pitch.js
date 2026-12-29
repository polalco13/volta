import * as THREE from 'three';
import * as kit from '../kit.js';
import { bowl, seat, tiers } from '../models/camp_nou.js';
import { keeper } from './keeper.js';
import { post, bar, spot, radius, depth } from './kick.js';

const white = 0xfffdf4, { clamp, lerp } = THREE.MathUtils;
function texture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

function mesh(scene, geometry, material) {
  const m = new THREE.Mesh(geometry, material); scene.add(m); return m;
}

function supporters(scene) {
  const crowd = texture(1024, 512, g => {
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const shirts = ['#9d2147', '#133970', '#b62a46', '#282c42', '#254c9a', '#0a2856', '#244178', '#171828', '#fee07a', '#bec7d7'];
    function circle(x, y, r, color) {
      g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 64; i++) {
      g.save(); g.translate((i % 16 + .5) * 64, Math.floor(i / 16) * 128 + 126);
      const skin = pick(['#be7854', '#91543c', '#ecc1a5', '#d99974', '#825240']), shirt = pick(shirts);
      g.scale(.87 + Math.random() * .23, .79 + Math.random() * .21);
      const raised = Math.random() < .24;
      if (raised) {
        g.strokeStyle = skin; g.lineWidth = 8; g.beginPath(); g.moveTo(-26, -104); g.lineTo(-16, -48); g.lineTo(16, -48); g.lineTo(26, -104); g.stroke();
        g.fillStyle = pick(['#e8425e', '#e4a927', '#3e72db']); g.fillRect(-31, -111, 62, 10);
      }
      g.fillStyle = shirt; g.fillRect(-20, -45, 40, 45); circle(0, -44, 21, shirt);
      g.fillStyle = skin; g.fillRect(-7, -78, 14, 21); circle(0, -74, 12, skin);
      circle(0, -81, 12, pick(['#251d1f', '#3c2326', '#936843', '#603c30']));
      if (i % 3) { g.fillStyle = i % 2 ? '#213d8c' : '#9a2242'; g.fillRect(-12, -60, 8, 60); g.fillRect(4, -60, 8, 60); }
      g.fillStyle = '#0003'; g.fillRect(-20, -24, 40, 24);
      g.restore();
    }
  });
  const xyz = [], uv = [], indices = [];
  for (const [front, back, count] of tiers) for (let i = 0; i < count; i++) {
    const row = front.map((a, j) => lerp(a, back[j], (i + .65) / count));
    let u = Math.random();
    for (let j = -17; j < 17; j++) {
      if ((j + 15) % 6 === 0) continue;
      const a = seat(row, (j - 30) * Math.PI / 60), b = seat(row, (j - 29) * Math.PI / 60);
      const n = xyz.length / 3, v = Math.floor(Math.random() * 4) / 4, next = u + Math.hypot(a[0] - b[0], a[2] - b[2]) / 9;
      for (const dy of [.1, 1.48]) for (const [x, y, z] of [a, b]) xyz.push(x, y + dy, z + 52.5);
      uv.push(u, v + .005, next, v + .005, u, v + .246, next, v + .246);
      indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); u = next;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(indices);
  return mesh(scene, g, new THREE.MeshBasicMaterial({ map: crowd, alphaTest: .39, color: 0xa2adbc }));
}

function boards(scene) {
  const map = texture(2048, 128, (g, w, h) => {
    for (let j = 0; j < 4; j++) {
      g.fillStyle = j % 2 === 0 ? '#103d8b' : '#9e1642'; g.fillRect(j * 512, 0, 512, h);
      g.fillStyle = j === 0 ? '#ffdb55' : '#fffcf6'; g.textAlign = 'center'; g.font = '900 64px Helvetica, sans-serif';
      g.fillText(['MÉS QUE UN CLUB', 'FC BARCELONA', 'Spotify Camp Nou', 'FORÇA BARÇA'][j], j * 512 + 256, 87, 448);
    }
  });
  map.repeat.x = 2; map.offset.x = .25;
  const screen = new THREE.MeshBasicMaterial({ map });
  mesh(scene, new THREE.PlaneGeometry(61, .99), screen).position.set(0, .51, -5.9);
  mesh(scene, new THREE.PlaneGeometry(80, 1.45), screen).position.set(0, 13.75, -34.2);
  const rails = [];
  for (let i = -30; i <= 30; i += 2) rails.push(kit.box(.04, .91, .05, 0xa2b4c6, i, 1.78, -8.24));
  rails.push(kit.box(62, .05, .06, white, 0, 2.26, -8.24));
  mesh(scene, kit.merge(rails), new THREE.MeshLambertMaterial({ vertexColors: true }));
  const flags = texture(1024, 128, (g, w, h) => {
    g.fillStyle = '#172d56'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 2 ? '#c72b35' : '#f6bc36'; g.fillRect(24, i * h / 9, 184, h / 9 + 1);
      g.fillStyle = i % 2 ? '#831338' : '#17438e'; g.fillRect(728 + i * 30, 0, 30, h);
    }
    g.fillStyle = '#fff6db'; g.textAlign = 'center'; g.font = 'bold 76px sans-serif'; g.fillText('BARCELONA', 466, 91, 416);
    for (let i = 0; i < w; i++) { g.fillStyle = `rgba(0,0,20,${.16 + .14 * Math.sin(i / 11)})`; g.fillRect(i, 0, 1, h); }
  });
  for (const x of [-7.4, 7.4]) mesh(scene, new THREE.PlaneGeometry(7.5, 1.03), new THREE.MeshBasicMaterial({ map: flags })).position.set(x, 1.74, -8.13);
}

function turf(scene) {
  const grass = texture(768, 768, (g, w, h) => {
    g.fillStyle = '#508635'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 135000; i++) {
      g.fillStyle = Math.random() < .52 ? '#1f4a1f48' : '#9dbf503f';
      g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random(), 1 + Math.random() * 5);
    }
    g.fillStyle = '#0a421733'; g.fillRect(0, 0, w, h / 2);
  });
  grass.repeat.set(16, 14); grass.offset.y = .5;
  const lawn = mesh(scene, new THREE.PlaneGeometry(88, 112), new THREE.MeshLambertMaterial({ map: grass, color: 0xc3ebd8 }));
  lawn.rotation.x = -Math.PI / 2; lawn.position.z = 46; lawn.receiveShadow = true;
  const chalk = [];
  for (const [w, z] of [[68, 0], [18.32, 5.5], [40.32, 16.5]]) {
    chalk.push(kit.box(w, .004, .12, white, 0, .002, z));
    if (z) for (const s of [-1, 1]) chalk.push(kit.box(.12, .004, z, white, s * w / 2, .002, z / 2));
  }
  chalk.push(kit.cyl(.11, .11, .006, white, 32, 0, .003, spot));
  mesh(scene, kit.merge(chalk), new THREE.MeshLambertMaterial({ vertexColors: true })).receiveShadow = true;
}

function goal(scene) {
  const frame = [kit.rod([-post - .06, bar, 0], [post + .06, bar, 0], .06, white, .06, 20)];
  for (const s of [-1, 1]) {
    frame.push(kit.cyl(.06, .06, bar, white, 20, post * s, bar / 2, 0), kit.cyl(.034, .034, 3, 0x778497, 10, 4 * s, 1.5, -2.55));
    frame.push(kit.rod([post * s, bar, -depth], [4 * s, 3, -2.55], .012, white));
  }
  const posts = mesh(scene, kit.merge(frame), new THREE.MeshLambertMaterial({ vertexColors: true })); posts.castShadow = true;
  const nets = [], cord = texture(64, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 3, 64); g.fillRect(0, 0, 64, 3); });
  const twine = new THREE.MeshBasicMaterial({ map: cord, transparent: true, opacity: .73, depthWrite: false, side: THREE.DoubleSide });
  const panel = (width, height, x, y, z, rx, ry) => {
    const g = new THREE.PlaneGeometry(width, height, Math.round(width * 6), Math.round(height * 6));
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round(width * 8), uv.getY(i) * Math.round(height * 8));
    g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z);
    mesh(scene, g, twine); nets.push([g.attributes.position, g.attributes.position.array.slice()]);
  };
  panel(post * 2, bar, 0, bar / 2, -depth, 0, 0);
  panel(post * 2, depth, 0, bar, -depth / 2, Math.PI / 2, 0);
  for (const s of [-1, 1]) panel(depth, bar, post * s, bar / 2, -depth / 2, 0, s * Math.PI / 2);
  let moving = false;
  return shot => {
    const impact = shot?.net, t = impact && shot.t - impact.t, active = impact && t < .65;
    if (!active && !moving) return;
    for (const [p, base] of nets) {
      p.array.set(base); p.needsUpdate = true;
      if (active) for (let i = 0; i < p.count; i++) {
        const d = Math.hypot(p.getX(i) - impact.at.x, p.getY(i) - impact.at.y, p.getZ(i) - impact.at.z);
        p.setZ(i, p.getZ(i) - .88 * Math.sin(t * 19) * Math.exp(-d * d * .8 - t * 5.5) * clamp(-p.getZ(i), 0, 1));
      }
    }
    moving = active;
  };
}

function football(scene) {
  const normals = [];
  for (const geometry of [new THREE.IcosahedronGeometry(1), new THREE.DodecahedronGeometry(1)]) {
    const p = geometry.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, j);
      if (!normals.some(n => n.distanceToSquared(v) < .001)) normals.push(v);
    }
    geometry.dispose();
  }
  const map = texture(512, 256, (g, w, h) => {
    const v = new THREE.Vector3();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      v.setFromSphericalCoords(1, Math.PI * y / h, x * Math.PI * 2 / w - Math.PI / 2);
      let best = -2, next = -2, face = 0;
      for (let i = 0; i < normals.length; i++) {
        const d = v.dot(normals[i]) - (i < 12 ? .016 : 0);
        if (d > best) { next = best; best = d; face = i; } else if (d > next) next = d;
      }
      g.fillStyle = face < 12 ? '#0c1625' : best - next < .006 ? '#9197a2' : '#fffdf5'; g.fillRect(x, y, 1, 1);
    }
  });
  const ball = mesh(scene, new THREE.SphereGeometry(radius, 36, 24), new THREE.MeshLambertMaterial({ map }));
  ball.castShadow = true; return ball;
}

export function pitch() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .05, 240);
  scene.background = new THREE.Color(0x9ec8e3);
  const stands = kit.merge(Object.values(bowl(kit, false)).flat());
  mesh(scene, stands, new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x7d8ba5 })).position.z = 52.5;
  const crowd = supporters(scene);
  boards(scene); turf(scene);
  const net = goal(scene), ball = football(scene), player = keeper(); scene.add(player.root);
  const light = new THREE.DirectionalLight(0xfff5e1, 2.25);
  light.position.set(-6, 14, 9); light.castShadow = true; light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: .5, far: 40 });
  light.shadow.camera.updateProjectionMatrix(); light.shadow.normalBias = .008;
  scene.add(new THREE.HemisphereLight(0xeaf4ff, 0xffe6c6, 1.55), light);
  const patch = texture(64, 64, g => {
    const f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, '#061509'); f.addColorStop(1, '#06150900');
    g.fillStyle = f; g.fillRect(0, 0, 64, 64);
  });
  const shadow = width => {
    const m = mesh(scene, new THREE.PlaneGeometry(width, width * .7), new THREE.MeshBasicMaterial({ map: patch, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; return m;
  };
  const underBall = shadow(.52), underKeeper = shadow(2);
  function update(shot, dt, clock, still) {
    const t = shot?.t ?? 0;
    if (shot) {
      ball.position.copy(shot.position); ball.rotation.x -= dt * Math.min(42, shot.velocity.length() * 2);
    } else {
      player.pose(clock, null, 0); ball.position.set(0, radius + .006, spot); ball.rotation.set(.5, .82, -.32);
    }
    crowd.position.y = still ? 0 : (shot?.result === 'Goal' ? .16 : .026) * Math.sin(clock * 10);
    net(shot);
    underBall.position.set(ball.position.x, .009, ball.position.z); underBall.material.opacity = .8 / (1 + 3 * ball.position.y);
    underKeeper.position.set(player.torso.position.x, .008, player.torso.position.z); underKeeper.material.opacity = .46;
    const zoom = still ? 0 : THREE.MathUtils.smoothstep(t, 0, .81) * (1 - THREE.MathUtils.smoothstep(t, 1.3, 1.95));
    camera.aspect = innerWidth / innerHeight;
    camera.fov = Math.max(29, 2 * Math.atan(.38 / camera.aspect) * 180 / Math.PI) - 4 * zoom;
    camera.position.set(0, 1.04 + .36 * zoom, 16 - zoom * 2.75);
    camera.lookAt(clamp(ball.position.x, -3, 3) * .32 * zoom, .37 + .62 * zoom, 0);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  function dispose() {
    const materials = new Set();
    scene.traverse(m => { if (m.isMesh) { m.geometry.dispose(); materials.add(m.material); } });
    for (const m of materials) { m.map?.dispose(); m.dispose(); }
    light.shadow.dispose();
  }
  return { scene, camera, update, player, dispose };
}
