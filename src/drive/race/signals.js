import * as THREE from 'three';
import { lies } from '../../land.js';

export function radar() {
  const root = new THREE.Group(), canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#e21c29'; g.lineWidth = 22; g.beginPath(); g.arc(128, 128, 110, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#101419'; g.font = '900 99px sans-serif'; g.textAlign = 'center'; g.fillText('120', 128, 163);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  const limit = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map, alphaTest: .5, fog: false }));
  limit.position.set(0, 3.05, 0);
  const fan = new THREE.RingGeometry(1, 13, 30, 8, 0, .8).rotateX(-Math.PI / 2);
  const colors = [], p = fan.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const brightness = Math.pow(Math.atan2(-p.getZ(i), p.getX(i)) / .8, 3);
    colors.push(.02, .16 + brightness * 1.4, .45 + brightness * 3);
  }
  fan.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const sweep = new THREE.Mesh(fan, lies(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
  sweep.position.y = .12; root.name = 'Guàrdia Urbana radar'; root.add(limit, sweep);
  return { root, step(t) { sweep.rotation.y = Math.PI + Math.sin(t * 3) * .55; } };
}

export function indicator() {
  const root = new THREE.Group(), amber = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.2, .02), fog: false });
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(.24, .24, .12), amber);
  lamp.position.set(1.03, 1.36, 6.03); root.add(lamp);
  for (const x of [-.55, .05, .65]) for (const s of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(.56, .15, .08), amber);
    bar.position.set(x, 2.26 + s * .16, 6.04); bar.rotation.z = -s * .72; root.add(bar);
  }
  root.name = 'Bus right indicator';
  return { root, step(t) { root.visible = t % .78 < .48; } };
}
