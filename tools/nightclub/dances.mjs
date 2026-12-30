// Bakes the dances of the nightclub (docs/NIGHTCLUB.md): recorded people of the Microsoft Rocketbox library, cut into loops of whole beats and written as the aims src/nightclub/dances.js hands to the bodies of the crowd and the rider.
//   node tools/nightclub/dances.mjs <avatar.fbx> <folder of clips> [--look]
// A clip is a small file: 4 bytes with the length of a JSON head { duration, fps, frames, tracks: [{ name, type }] }, the head, then Int16 rows, one track after the other: turns times 32767, places in tenths of a centimetre.
import fs from 'node:fs'; import path from 'node:path'; import * as THREE from 'three';
globalThis.window = globalThis.self = globalThis;
globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, style: {} }) }; // the reader of FBX wants to load pictures
const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');

const [avatar, folder] = process.argv.slice(2), look = process.argv.includes('--look');
/** The recordings. One up-and-down of each becomes two beats, so eight of them fill a loop. */
const DANCES = ['m_dancing_neutral', 'f_dancing_neutral', 'm_dancing_cool', 'f_dancing_cool', 'f_dancing_affective', 'm_dancing_aggressive'];
/** Beats in a loop, rows a beat, and how many beats the end takes to melt into the beginning. */
const BEATS = 16, ROWS = 8, MELT = 2;

const bytes = fs.readFileSync(avatar), body = new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
const bone = n => body.getObjectByName('Bip01' + n), V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const TURNED = ['_Pelvis', '_Spine2', '_Head', '_L_Foot', '_R_Foot', '_L_Hand', '_R_Hand'], rest = {};
body.updateMatrixWorld(true);
for (const n of TURNED) rest[n] = bone(n).getWorldQuaternion(Q()).invert();
const at = n => bone(n).getWorldPosition(V()), fingers = {}, palms = {};
for (const s of ['L', 'R']) {
  const f = fingers[s] = at(`_${s}_Finger3`).sub(at(`_${s}_Hand`)).normalize(), t = at(`_${s}_Finger0`).sub(at(`_${s}_Hand`));
  palms[s] = s === 'L' ? f.clone().cross(t).normalize() : t.clone().cross(f).normalize();
}

function read(name) {
  const b = fs.readFileSync(path.join(folder, name + '.anim')), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n)), start = 4 + n + n % 2;
  const data = new Int16Array(b.buffer.slice(b.byteOffset + start)), tracks = []; let o = 0;
  for (const t of head.tracks) { const w = t.type === 'q' ? 4 : 3; tracks.push({ ...t, w, o }); o += w * head.frames; }
  return { ...head, data, tracks };
}
/** Puts the skeleton into frame f of a clip. */
function pose(clip, f) {
  for (const t of clip.tracks) {
    const o = body.getObjectByName(t.name.split('.')[0]), p = t.o + f * t.w, d = clip.data; if (!o || t.name.startsWith('Motion')) continue;
    if (t.type === 'q') o.quaternion.fromArray(d, p).normalize(); else o.position.fromArray(d, p).divideScalar(10);
  }
  body.updateMatrixWorld(true);
}
const BACK = Q().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI); // Rocketbox looks along +z, people here along -z
const e = new THREE.Euler(), angles = q => { e.setFromQuaternion(q, 'YXZ'); return [e.x, e.y, e.z]; };
const turnOf = n => BACK.clone().multiply(bone(n).getWorldQuaternion(Q()).multiply(rest[n])).multiply(BACK), place = n => at(n).divideScalar(100).applyQuaternion(BACK);
/** One row: hips (place, turn), chest against hips, head against chest, then for the left and the right foot { ankle, knee, sole } and hand { wrist, elbow, palm, fingers }. */
function row() {
  const hips = turnOf('_Pelvis'), chest = turnOf('_Spine2'), head = turnOf('_Head'), out = [...place('').toArray(), ...angles(hips), ...angles(hips.clone().invert().multiply(chest)), ...angles(chest.clone().invert().multiply(head))];
  const aside = (a, m, b) => { const A = place(a), M = place(m), B = place(b), d = B.clone().sub(A).normalize(); M.sub(A); return M.addScaledVector(d, -M.dot(d)).normalize().toArray(); };
  for (const s of ['L', 'R']) { const t = angles(turnOf(`_${s}_Foot`)); out.push(...place(`_${s}_Foot`).toArray(), ...aside(`_${s}_Thigh`, `_${s}_Calf`, `_${s}_Foot`), t[0], t[1]); }
  for (const s of ['L', 'R']) { const q = turnOf(`_${s}_Hand`), v = d => d.clone().applyQuaternion(BACK).applyQuaternion(q).toArray(); out.push(...place(`_${s}_Hand`).toArray(), ...aside(`_${s}_UpperArm`, `_${s}_Forearm`, `_${s}_Hand`), ...v(palms[s]), ...v(fingers[s])); }
  return out;
}
const WIDTH = 12 + 16 + 24, SCALE = 8000, ANKLE = .102;

/** The strongest up-and-down of the hips, in seconds, from how well the recording matches itself a little later. */
function bounce(h, fps) {
  const n = h.length, m = h.map((v, i) => { let s = 0, c = 0; for (let k = -12; k <= 12; k++) if (h[i + k] !== undefined) { s += h[i + k]; c++; } return v - s / c; }), score = [];
  for (let lag = 8; lag < 45; lag++) { let a = 0, b = 0; for (let i = 0; i + lag < n; i++) { a += m[i] * m[i + lag]; b += m[i] * m[i]; } score.push([a / b, lag / fps]); }
  return score.filter((s, i) => i && i < score.length - 1 && s[0] > score[i - 1][0] && s[0] > score[i + 1][0]).sort((a, b) => b[0] - a[0]).slice(0, 4);
}
/** The numbers of a row that are places (x, y, z after one another), from which the ground and the middle of the dance are taken. */
const PLACES = [0, 12, 20, 28, 40], TURN = 4;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/** The whole row turned by an angle about the upright through the middle. */
function spun(r, w) {
  const o = r.slice(), c = Math.cos(w), s = Math.sin(w), t = i => { o[i] = r[i] * c + r[i + 2] * s; o[i + 2] = r[i + 2] * c - r[i] * s; };
  t(0); o[TURN] += w; for (const f of [12, 20]) { t(f); t(f + 3); o[f + 7] += w; } for (const h of [28, 40]) for (const k of [0, 3, 6, 9]) t(h + k); return o;
}

const made = [];
for (const name of DANCES) {
  const clip = read(name), all = [];
  for (let f = 0; f < clip.frames; f++) { pose(clip, f); all.push(row()); }
  const found = bounce(all.map(r => r[1]), clip.fps);
  if (look) { console.log(name, clip.duration.toFixed(1) + ' s', found.map(b => `${b[1].toFixed(2)} s ${b[0].toFixed(2)}`).join(', ')); continue; }
  const N = BEATS * ROWS, step = found[0][1] * clip.fps / 2 / ROWS /* rows of the recording for one of ours */, lead = Math.ceil(MELT * ROWS * step);
  const from = f => { const i = Math.floor(f); return mix(all[i], all[Math.min(all.length - 1, i + 1)], f - i); };
  // where the end looks most like the beginning
  let best = null; for (let s = lead; s + N * step < all.length - 1; s++) { let d = 0; for (const back of [0, ROWS, ROWS * 2]) { const a = from(s - back * step), b = from(s + (N - back) * step); for (const p of PLACES) for (let k = 0; k < 3; k++) d += (a[p + k] - b[p + k]) ** 2; d += (a[TURN] - b[TURN]) ** 2; } if (!best || d < best.d) best = { d, s }; }
  let rows = Array.from({ length: N }, (_, i) => { const u = (i - (N - MELT * ROWS)) / (MELT * ROWS), r = from(best.s + i * step); return u > 0 ? mix(r, from(best.s + (i - N) * step), u * u * (3 - 2 * u)) : r; });
  // on the spot, facing ahead, on the ground
  const mean = i => rows.reduce((a, r) => a + r[i], 0) / N, [x, z, w] = [mean(0), mean(2), mean(TURN)], floor = rows.flatMap(r => [r[13], r[21]]).sort((a, b) => a - b)[Math.floor(N * .1)];
  rows = rows.map(r => { const o = r.slice(); for (const p of PLACES) { o[p] -= x; o[p + 1] -= floor - ANKLE; o[p + 2] -= z; } return spun(o, -w); });
  // down on the beat
  const beat = Array.from({ length: ROWS * 2 }, (_, k) => rows.reduce((a, r, i) => a + (i % (ROWS * 2) === k ? r[1] : 0), 0)), low = beat.indexOf(Math.min(...beat)); rows = rows.map((_, i) => rows[(i + low) % N]);
  made.push(rows); console.log(name, `${(best.s / clip.fps).toFixed(1)} s on, bounce ${found[0][1].toFixed(2)} s, seam ${Math.sqrt(best.d / 45).toFixed(3)} m, hips ${mean(1).toFixed(2)} m, strays ${Math.max(...rows.map(r => Math.hypot(r[0], r[2]))).toFixed(2)} m, turns ${Math.max(...rows.map(r => Math.abs(r[TURN]))).toFixed(2)}`);
}
if (!look) {
  const out = Int16Array.from(made.flat(2), v => Math.max(-32767, Math.min(32767, Math.round(v * SCALE))));
  fs.writeFileSync('public/data/dances.json', JSON.stringify({ from: 'Microsoft Rocketbox, MIT, (c) 2020 Microsoft', names: DANCES, beats: BEATS, rows: made[0].length, width: WIDTH, scale: SCALE, data: Buffer.from(out.buffer).toString('base64') }));
  console.log(made.length, 'dances,', made[0].length, 'rows of', WIDTH);
}
