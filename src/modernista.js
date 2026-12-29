// The tour of the modernista houses: sixteen real houses in riding order, from the Raval to Gràcia, or the 33 stops of Vilafranca's own route. Positions from OpenStreetMap, December 2026; the lines are ours.
// Each has a red paving plate in the pavement before the door, as the city's own route has, and nothing is hung on the houses.
import * as town from './cities/vilafranca-places.js'; import { BCN } from './city.js';
import * as THREE from 'three';
import { project } from './data.js';
import { lies } from './land.js';
import { KERB } from './ground.js';
import { cellOf } from './pack.js';
/** What the stops are called: in Vilafranca lamps, a crypt and a railway station are on the list too. */
export const STOPS = BCN ? 'houses' : 'stops';
/** The least of the streets one is led along (Streets.rank): in Barcelona 6, a street for cars; the old town of Vilafranca is for people on foot, and one rides through it at their pace. */
export const RIDE = BCN ? 6 : 8;
export const HOUSES = !BCN ? town.HOUSES : [ // name, lat, lon, address, line
  ['Palau Güell', 41.37877, 2.17424, 'Carrer Nou de la Rambla, 3', 'Gaudí, 1888. Twenty chimneys on the roof, and no two the same.'],
  ['Casa Martí', 41.38581, 2.17351, 'Carrer de Montsió, 3', 'Puig i Cadafalch, 1896. Downstairs is Els Quatre Gats, where the young Picasso hung his first show.'],
  ['Casa Calvet', 41.39083, 2.1731, 'Carrer de Casp, 48', 'Gaudí on his best behaviour. It won the city’s first prize for a building, in 1900.'],
  ['Casa Lleó Morera', 41.3911, 2.16523, 'Passeig de Gràcia, 35', 'Domènech i Montaner made it over from 1902. Morera means mulberry tree: look for the leaves.'],
  ['Casa Amatller', 41.39146, 2.16492, 'Passeig de Gràcia, 41', 'Puig i Cadafalch, 1900, for a maker of chocolate. The gable has steps, like a house in Flanders.'],
  ['Casa Batlló', 41.39155, 2.16477, 'Passeig de Gràcia, 43', 'Gaudí, 1906. An ordinary house until he gave it bones, scales and a dragon’s back.'],
  ['Casa Milà', 41.39535, 2.16188, 'Passeig de Gràcia, 92', 'Gaudí, 1912. The neighbours called it la Pedrera, the stone quarry. They did not mean it kindly.'],
  ['Palau Montaner', 41.3954, 2.1651, 'Carrer de Mallorca, 278', 'Finished by Domènech i Montaner in 1896 for a publisher. The mosaics under the eaves show the printing of books.'],
  ['Casa Thomas', 41.39653, 2.16553, 'Carrer de Mallorca, 291', 'Domènech i Montaner, 1898. The presses of an engraver used to rattle on the ground floor.'],
  ['Palau Macaya', 41.39992, 2.16954, 'Passeig de Sant Joan, 108', 'Puig i Cadafalch, 1901. By the door is a carved cyclist: the architect, off to his other building site.'],
  ['Casa Planells', 41.40059, 2.17455, 'Avinguda Diagonal, 332', 'Josep Maria Jujol, 1924. A whole house poured into a corner hardly wide enough for a stair.'],
  ['Casa de les Punxes', 41.39802, 2.16403, 'Avinguda Diagonal, 420', 'Puig i Cadafalch, 1905. Three houses for three sisters, under six pointed towers.'],
  ['Palau del Baró de Quadras', 41.39667, 2.16139, 'Avinguda Diagonal, 373', 'Puig i Cadafalch, 1906. A palace towards the Diagonal, and plain flats at the back.'],
  ['Casa Comalat', 41.39718, 2.16066, 'Avinguda Diagonal, 442', 'Salvador Valeri, 1911. Ride round to Carrer de Còrsega: the back is the wilder side.'],
  ['Casa Fuster', 41.39812, 2.15813, 'Passeig de Gràcia, 132', 'Domènech i Montaner, 1911. His last house in the city.'],
  ['Casa Vicens', 41.40353, 2.15058, 'Carrer de les Carolines, 20', 'Gaudí’s first house, 1885. The tiles have marigolds on them because marigolds were growing here.'],
];
const NEAR = BCN ? [14, 18] : [9, 13], REST = BCN ? 0 : 4500; // metres from the stop in the road, from the house; ms before the next one may speak, for in a small town they stand door to door
const SIZE = .42, PX = 512; // side of the plate in metres, and of its picture
/** The plate: a terracotta paving stone with a flower in the middle and the name of the route round it. */
function plate() {
  const c = document.createElement('canvas'); c.width = c.height = PX; const g = c.getContext('2d'), m = PX / 2; g.fillStyle = '#74382b'; g.fillRect(0, 0, PX, PX); for (let i = 0; i < 2600; i++) { const a = Math.sin(i * 12.9898) * 43758.5453, b = Math.sin(i * 78.233) * 12543.123; g.fillStyle = i & 1 ? 'rgba(255,220,190,.05)' : 'rgba(30,5,0,.07)'; g.fillRect((a - Math.floor(a)) * PX, (b - Math.floor(b)) * PX, 5, 5); }
  g.strokeStyle = '#4a2219'; g.lineWidth = 9; g.strokeRect(9, 9, PX - 18, PX - 18); g.lineWidth = 6; for (const r of [226, 158]) { g.beginPath(); g.arc(m, m, r, 0, 7); g.stroke(); }
  g.save(); g.translate(m, m); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillStyle = '#85453a'; g.beginPath(); g.ellipse(0, -78, 50, 62, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, -34); g.lineTo(0, -108); g.stroke(); } g.fillStyle = '#85453a'; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill(); g.stroke();
  const T = BCN ? 'RUTA DEL MODERNISME · BARCELONA · ' : 'RUTA MODERNISTA · VILAFRANCA · '; g.fillStyle = '#cfb3a0'; g.font = '700 40px Cabin, Gill Sans, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < T.length; i++) { g.save(); g.rotate(i / T.length * Math.PI * 2); g.fillText(T[i], 0, -192); g.restore(); } g.restore(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export class Modernista {
  constructor(scene, props, streets) {
    this.list = HOUSES.map(([name, lat, lon, address, line], i) => { const [x, z] = project(lat, lon), stop = streets.nearest(x, z, 160, RIDE) || { x, z }; return { i, name, address, line, x, z, stop }; }); this.s = streets;
    const g = new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2); this.mat = new THREE.MeshStandardMaterial({ map: plate(), roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); lies(this.mat); this.mesh = new THREE.InstancedMesh(g, this.mat, this.list.length); this.mesh.name = 'modernista-plates'; this.mesh.receiveShadow = true;
    this.quiet = 0; this.mesh.frustumCulled = false; const M = new THREE.Matrix4().setPosition(0, -900, 0); for (const o of this.list) this.mesh.setMatrixAt(o.i, M); scene.add(this.mesh);
  }
  /** A plate is laid when its cell comes: only then is it known where the pavement runs. */
  *add(c) { const M = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0); for (const o of this.list) { if (cellOf(o.x) !== c.cx || cellOf(o.z) !== c.cz) continue; o.at = this.pavement(this.s, o.stop, o.x, o.z); M.makeRotationAxis(Y, Math.atan2(o.x - o.at.x, o.z - o.at.z) + Math.PI).setPosition(o.at.x, KERB + .012, o.at.z); this.mesh.setMatrixAt(o.i, M); this.mesh.instanceMatrix.needsUpdate = true; } }
  /** Where the plate lies: on the pavement between the road and the house, a step in from the kerb. */
  pavement(S, r, x, z) { const dx = x - r.x, dz = z - r.z, l = Math.hypot(dx, dz) || 1, w = r.e === undefined ? 0 : S.w[r.e] / 2; let q = { x: r.x + dx / l * (w + 1.4), z: r.z + dz / l * (w + 1.4) }; for (let d = w + .8; d < l - .5; d += .4) { const p = { x: r.x + dx / l * d, z: r.z + dz / l * d }; if (S.surface(p.x, p.z) >= 1 && !S.resolve({ ...p }, .45)) { q = p; if (d > w + 1.3) break; } } return q; }
  /** The house the rider has just reached, if any. */
  at(x, z) { if (REST && performance.now() < this.quiet) return null; let best = null, near = 1e9; for (const o of this.list) { const s = Math.hypot(o.stop.x - x, o.stop.z - z), h = Math.hypot(o.x - x, o.z - z); if ((s < NEAR[0] || h < NEAR[1]) && Math.min(s, h) < near && !this.got(o)) { best = o; near = Math.min(s, h); } } if (best) this.quiet = performance.now() + REST; return best; }
  got(o) { return this.saved.includes(o.name); }
  next() { return this.list.find(o => !this.got(o)) || null; }
}
