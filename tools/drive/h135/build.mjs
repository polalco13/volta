import * as T from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { meshopt, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { fileURLToPath } from 'node:url';
import { livery, markings } from './paint.mjs';

const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene('H135 T3 Helionix');
const navy = 0x122853, white = 0xf8fafc, black = 0x141820, grey = 0x727d89, red = 0xf51b30, silver = 0xc3c9ce;
const finish = (name, rough, metal = 0) => doc.createMaterial(name).setRoughnessFactor(rough).setMetallicFactor(metal);
const texture = (name, png) => doc.createTexture(name).setImage(png).setMimeType('image/png');
const paint = finish('Mossos', .27, .12).setBaseColorTexture(texture('Doors', await livery())).setAlphaMode('MASK').setDoubleSided(true);
const registration = finish('Registration', .32, .1).setBaseColorTexture(texture('Tail', await markings()));
const enamel = finish('Enamel', .32, .14), hardware = finish('Metal', .39, .53), rubber = finish('Seals', .61);
const glass = finish('Canopy', .075, .5).setAlphaMode('BLEND').setBaseColorFactor([.025, .053, .088, .82]);
const moving = finish('Rotor sweep', .4, .18).setAlphaMode('BLEND').setDoubleSided(true);
const lights = finish('Lights', .21).setEmissiveFactor([.38, .36, .29]);
const vec = xyz => new T.Vector3(...xyz), { cos, sin, PI } = Math;
const parts = new Map();
function joint(name, center = [0, 0, 0]) {
  const node = doc.createNode(name).setTranslation(center); scene.addChild(node); parts.set(node, new Map()); return node;
}
const shell = joint('Airframe'), rotor = joint('Rotor', [0, 1.77, 0]), fan = joint('Fenestron', [0, .35, 5.99]);

function add(g, color, material, node = shell) {
  const group = parts.get(node);
  if (!group.has(material)) group.set(material, { P: [], N: [], C: [], U: [], I: [] });
  const { P, N, C, U, I } = group.get(material), offset = P.length / 3, a = g.attributes;
  if (!a.normal) g.computeVertexNormals();
  const tint = new T.Color(color);
  for (let i = 0; i < a.position.count; i++) {
    P.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i));
    N.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
    if (material.getBaseColorTexture()) U.push(a.uv.getX(i), a.uv.getY(i));
    else {
      C.push(...tint.toArray());
      if (material === moving) C.push(a.sweep?.getX(i) ?? .47);
    }
  }
  for (let i = 0; i < (g.index?.count ?? a.position.count); i++) I.push(offset + (g.index ? g.index.getX(i) : i));
}
function ball(p, radii, color, mat = enamel, n = 12, node) {
  add(new T.SphereGeometry(1, n, Math.max(6, n / 2)).scale(...radii).translate(...p), color, mat, node);
}
function tube(p, q, r, color, mat = hardware, tip = r, n = 10, node) {
  const start = vec(p), end = vec(q), axis = end.clone().sub(start), mid = start.lerp(end, .5);
  const g = new T.CylinderGeometry(tip, r, axis.length(), n);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize())).translate(...mid.toArray());
  add(g, color, mat, node);
}
function bar(p, dims, color, mat = hardware, angles = [0, 0, 0], node) {
  add(new T.BoxGeometry(...dims).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...angles))).translate(...p), color, mat, node);
}
function rail(points, radius, color, mat = hardware) {
  add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(vec)), points.length * 3, radius, 8, false), color, mat);
}
function grid(columns, rows, at, invert = false) {
  const g = new T.BufferGeometry(), p = [], uv = [], index = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
    const [x, y, z, u, v] = at(i / columns, j / rows); p.push(x, y, z); uv.push(u ?? i / columns, v ?? j / rows);
    if (i && j) { const d = j * (columns + 1) + i, a = d - columns - 2; index.push(a, a + 1, d, a, d, d - 1); }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(invert ? index.reverse() : index); return g;
}
function loft(sections, x, color, mat = enamel) {
  const curve = new T.CatmullRomCurve3(sections.map(vec));
  add(grid(20, sections.length * 2, (u, v) => {
    const { x: z, y, z: r } = curve.getPoint(v);
    return [x + r * cos(u * 2 * PI), y + r * sin(u * 2 * PI), z];
  }), color, mat);
}
function foil(side, points, width, color) {
  const shape = new T.Shape(points.map(([z, y]) => new T.Vector2(-z, y)));
  const g = new T.ExtrudeGeometry(shape, { steps: 1, depth: width - .036, bevelThickness: .018, bevelSize: .018, bevelSegments: 3 });
  add(g.rotateY(PI / 2).translate(side - width / 2 + .018, 0, 0), color, enamel);
}

const sections = [
  [-3.27, -.23, -.235, .006], [-3.22, -.105, -.39, .29], [-3.05, .09, -.58, .54], [-2.75, .31, -.81, .7],
  [-2.32, .52, -.946, .82], [-1.76, .68, -1.02, .885], [-.88, .75, -1.055, .917], [.33, .77, -1.035, .913],
  [.82, .76, -.958, .855], [1.32, .71, -.732, .721], [1.92, .63, -.336, .526], [2.41, .56, -.005, .344], [2.73, .5, .11, .234], [2.87, .41, .18, .136],
];
const profile = new T.CatmullRomCurve3(sections.map(([z, top, bottom]) => vec([z, top, bottom])));
const breadth = new T.CatmullRomCurve3(sections.map(([z, , , w]) => vec([z, w, 0])));
function hull(side, t, v, inset = 0) {
  const { x: z, y: top, z: bottom } = profile.getPoint(v), width = breadth.getPoint(v).y;
  const a = t * PI, round = n => Math.sign(n) * Math.abs(n) ** (.94 - .22 * Math.min(1, (z + 3.27) / 1.43));
  const x = side * width * round(sin(a)), y = (top + bottom + (top - bottom) * round(cos(a))) * .5;
  return [x * (1 - inset), y * (1 - inset), z * (1 - inset * .28), (z + 3.4) / 6.6, (1.68 - y) / 6.6 + (side > 0 ? .5 : 0)];
}
for (const s of [-1, 1]) {
  add(grid(28, 52, (u, v) => hull(s, u, v), s > 0), white, paint);
  add(grid(28, 42, (u, v) => hull(s, u, v * .75, .013), s > 0), white, glass);
  bar([s * .92, .133, -.125], [.021, .685, .021], black, rubber);
  bar([s * .91, -.008, -.26], [.024, .023, .87], black, rubber);
  tube([s * .898, -.52, -1.21], [s * .92, -.52, -1.04], .024, black);
  tube([s * .914, -.439, -.553], [s * .926, -.447, -.38], .02, silver);
  rail([[s * .81, .316, .85], [s * .86, .203, .85], [s * .849, -.043, .84]], .014, grey);
  const h = s * .42;
  ball([h, -.28, -1.29], [.32, .57, .225], 0x262a30, rubber);
  ball([h, -.326, -1.554], [.27, .357, .213], 0x243244, rubber);
  ball([h, .115, -1.643], [.205, .239, .231], 0x374150, hardware, 16);
  ball([h, .105, -1.743], [.204, .15, .16], 0x060c15, hardware);
  ball([h + s * .19, .092, -1.638], [.048, .096, .083], 0x18202d, rubber);
  ball([h, -.19, .43], [.282, .532, .117], 0x172637, rubber);
  ball([h, .256, .482], [.17, .157, .092], black, rubber);
  tube([h - s * .19, .174, .356], [h + s * .164, -.59, .311], .033, 0x515459, rubber);
  tube([h + s * .16, .08, -1.72], [h + s * .177, -.043, -1.85], .016, black);
  for (const arm of [-1, 1]) {
    tube([h + arm * .166, -.195, -1.641], [h + arm * .23, -.396, -1.927], .08, 0x1e2835, rubber);
    tube([h + arm * .105, -.053, -1.676], [h + arm * .19, -.46, -1.756], .037, black, rubber);
  }
  bar([s * .434, -.35, -2.175], [.714, .366, .365], 0x18202b, rubber, [-.14, 0, 0]);
  for (const z of [-1.98, .73]) {
    rail([[s * .16, -.93, z], [s * .756, -1.08, z], [s * .951, -1.274, z], [s * 1.065, -1.645, z]], .045, 0x222836);
    tube([s * 1.059, -1.635, z - .13], [s * 1.059, -1.635, z + .13], .063, 0x2d3741);
  }
  rail([[s * 1.055, -1.302, -2.873], [s * 1.055, -1.516, -2.62], [s * 1.055, -1.63, -2.38], [s * 1.055, -1.654, -1.83], [s * 1.055, -1.654, 1.525]], .055, black);
  tube([s * 1.035, -1.297, -2.15], [s * 1.035, -1.297, 1.122], .028, black);
  for (const z of [-1.84, .64]) tube([s * .84, -1.186, z], [s * 1.051, -1.306, z], .021, grey);
  tube([s * .51, -.371, -2.993], [s * .977, -.305, -3.015], .017, black);
}
rail([[0, -.217, -3.3], [0, -.008, -3.156], [0, .305, -2.788], [0, .546, -2.316], [0, .702, -1.74]], .031, 0xe9ebee);
for (const s of [-1, 1]) {
  tube([s * .052, .632, -2.061], [s * .337, .339, -2.662], .018, black);
  rail([[s * .46, .06, -2.951], [s * .407, .298, -2.674], [s * .327, .508, -2.308]], .013, black);
}
bar([0, -.699, -.56], [1.37, .1, 2.92], black, rubber);
bar([0, -.124, .695], [1.45, 1.348, .093], 0x292d32, rubber);
bar([0, -.37, -1.764], [.157, .335, 1.02], black, rubber);

loft([[-1.81, .64, .02], [-1.39, .685, .231], [-.625, .76, .405], [-.225, .924, .457], [.75, .891, .466], [1.77, .644, .325], [2.63, .368, .072]], 0, white);
for (const s of [-1, 1]) {
  const h = .387 * s;
  loft([[-.707, .756, .041], [-.476, .858, .279], [-.18, .897, .378], [.342, .891, .429], [.781, .89, .409], [1.25, .776, .367], [1.43, .734, .307]], h, white);
  loft([[1.398, .734, .311], [1.493, .716, .292], [1.87, .608, .278], [2.254, .473, .152], [2.48, .403, .012]], h, navy);
  tube([h, .738, 1.384], [h, .711, 1.462], .319, red, enamel, .305, 24);
  ball([s * .788, .904, .397], [.046, .105, .153], 0x101822, hardware);
  ball([s * .615, 1.165, .654], [.119, .091, .246], 0x2b3136, hardware);
  bar([s * .76, .764, 1.147], [.074, .465, .308], 0x17202b, rubber, [0, -.137 * s, -.17 * s]);
  for (let i = 0; i < 7; i++) bar([s * (.826 - i * .01), .573 + .061 * i, 1.135], [.044, .014, .299], grey, hardware, [0, -.137 * s, .05]);
  for (let i = 0; i < 11; i++) bar([s * .74, 1.05, -.104 + i * .042], [.057, .104, .019], 0x1c2531, rubber, [.26, 0, -.635 * s]);
  tube([h, .68, 1.701], [s * .804, .781, 2.105], .19, 0x7d695d, hardware, .155, 22);
  tube([s * .769, .771, 2.075], [s * .829, .79, 2.135], .164, silver, hardware, .161, 22);
  tube([s * .825, .79, 2.133], [s * .835, .793, 2.142], .142, 0x141621, rubber, .142, 22);
}
ball([0, .735, -1.403], [.316, .18, .472], white);
tube([0, .74, -1.51], [0, 1.169, -2.071], .026, grey, hardware, .007);
tube([0, -.924, -2.265], [0, -1.14, -2.754], .025, black, hardware, .01);
for (const z of [-.6, 1.864]) tube([0, -.832 + (z > 0 ? .52 : 0), z], [0, -1.352 + (z > 0 ? .52 : 0), z + .138], .046, black, rubber, .009);
for (const s of [-1, 1]) {
  const x = .393 * s;
  tube([x, -.76, -2.406], [x, -1.085, -2.406], .132, 0x434956);
  ball([x, -1.106, -2.406], [.213, .214, .216], 0x2b3642, hardware, 16);
  tube([x, -1.138, -2.497], [x, -1.235, -2.585], .154, black);
  tube([x, -1.235, -2.585], [x, -1.247, -2.596], .125, s > 0 ? 0x172e3b : white, s > 0 ? hardware : lights);
}

const boom = z => .308 + .008 * (z - 2.075);
loft([[1.67, .3, .344], [2.5, .313, .289], [3.87, .325, .244], [5.348, .35, .199]], 0, white);
for (let i = 0; i < 4; i++) {
  const z = 2.972 + .409 * i, r = .279 - i * .014;
  for (const s of [-1, 1]) add(grid(7, 1, (u, v) => [s * (r - v * .006) * cos(u - .5), boom(z) + (r - v * .006) * sin(u - .5), z + v * .213], s < 0), red, enamel);
}
for (const z of [2.914, 4.712]) tube([0, boom(z), z], [0, boom(z), z + .018], z < 4 ? .287 : .231, silver, hardware, undefined, 24);
tube([0, .534, 3.716], [0, .931, 3.831], .022, black, hardware, .008);
for (const s of [-1, 1]) {
  bar([s * .919, .282, 4.861], [1.65, .081, .487], white, enamel, [0, 0, s * .037]);
  foil(1.714 * s, [[4.621, .29], [4.689, .493], [5.12, .384], [5.173, .16], [4.65, .163]], .066, navy);
  ball([s * 1.756, .302, 4.707], [.048, .052, .092], s < 0 ? red : 0x0bff8e, lights);
}
const ring = [[-.096, .51], [-.162, .533], [-.177, .599], [-.131, .701], [-.063, .762], [0, .783], [.067, .76], [.151, .672], [.176, .594], [.155, .534], [.084, .51], [-.096, .51]];
for (let i = 1; i < ring.length; i++) {
  const [x, r] = ring[i - 1], [xx, rr] = ring[i];
  add(grid(48, 1, (u, v) => [v ? xx : x, .35 + (v ? rr : r) * cos(2 * PI * u), 5.99 + (v ? rr : r) * sin(2 * PI * u)]), i === 11 ? 0x3e4752 : navy, enamel);
}
foil(0, [[4.938, .495], [5.16, .773], [6.082, 2.294], [6.924, 2.234], [6.537, .838], [6.609, .636], [6.304, .954], [5.75, .981], [5.43, .689], [5.318, .196], [5.071, .229]], .193, navy);
for (const s of [-1, 1]) {
  add(grid(1, 1, (u, v) => [s * .0978, 2.074 - v * .422, 5.993 + (s > 0 ? 1 - u : u) * .783 - v * .17], true), white, registration);
  tube([s * .119, .38, 5.98], [s * .119, .13, 6.47], .029, grey);
  tube([s * .119, .38, 5.98], [s * .119, .597, 5.475], .029, grey);
}
ball([0, 2.312, 6.204], [.055, .055, .112], red, lights);
ball([0, .35, 5.99], [.224, .155, .155], navy);
for (let i = 0; i < 10; i++) {
  const a = (i + .5 + sin(i) * .106) * PI / 5;
  bar([0, .31 * cos(a), .31 * sin(a)], [.033, .408, .067], silver, moving, [a, .24, 0], fan);
}
tube([0, 1.163, 0], [0, 1.751, 0], .132, 0x242932, hardware, .089, 16);
for (const [y, r] of [[1.399, .201], [1.579, .163], [1.68, .132]]) tube([0, y, 0], [0, y + .048, 0], r, grey);
for (let i = 0; i < 4; i++) {
  const a = i * PI / 2, radial = (r, y, offset = 0) => [cos(a) * r - sin(a) * offset, y, sin(a) * r + cos(a) * offset];
  tube(radial(.064, -.308), radial(.36, 0), .017, grey, hardware, .023, 7, rotor);
  tube(radial(.037, 0), radial(.71, 0), .07, 0x393e44, hardware, .049, 9, rotor);
  for (const [from, to, color] of [[.55, 4.859, black], [4.859, 4.95, silver], [4.95, 5.2, 0x292d32]]) {
    const sweep = [];
    const blade = grid(6, 1, (u, v) => {
      const r = v ? to : from, offset = u * 6 - 3;
      sweep.push([0, .075, .21, .71, .21, .075, 0][Math.round(u * 6)]);
      return radial(r * cos(offset * .047), .019 * (r - .55), r * sin(offset * .047) + offset * .038);
    });
    blade.setAttribute('sweep', new T.Float32BufferAttribute(sweep, 1)); add(blade, color, moving, rotor);
  }
}
ball([0, .058, 0], [.345, .1, .345], white, enamel, 20, rotor);

const attr = (type, data) => doc.createAccessor().setType(type).setArray(data).setBuffer(buffer);
for (const [pivot, batches] of parts) {
  const mesh = doc.createMesh(pivot.getName()); pivot.addChild(doc.createNode().setMesh(mesh));
  for (const [material, { P, N, U, C, I }] of batches) {
    const prim = doc.createPrimitive().setMaterial(material).setAttribute('POSITION', attr('VEC3', new Float32Array(P))).setAttribute('NORMAL', attr('VEC3', new Float32Array(N))).setIndices(attr('SCALAR', new Uint16Array(I)));
    if (U.length) prim.setAttribute('TEXCOORD_0', attr('VEC2', new Float32Array(U)));
    if (C.length) prim.setAttribute('COLOR_0', attr(material === moving ? 'VEC4' : 'VEC3', new Float32Array(C)));
    mesh.addPrimitive(prim);
  }
}
await MeshoptEncoder.ready;
await doc.transform(weld(), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 15, quantizeTexcoord: 14 }));
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await io.write(fileURLToPath(new URL('../../../public/data/m/h135.glb', import.meta.url)), doc);
