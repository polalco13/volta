// Six dances of recorded people (Microsoft Rocketbox, MIT), cut by tools/nightclub/dances.mjs into loops of sixteen beats: as aims for a body of the crowd (src/people/pose.js) and for the rider (src/hero/body.js).
import * as T from 'three';
import { gait } from '../play/gait.js';

/** Of whoever was recorded, 1.75 m tall: heights of hips, ankles and shoulders, and half the width of the shoulders. */
const HIP = .895, ANKLE = .102, ARM = 1.428, HALF = .21;
export const NAMES = ['The two-step', 'The sway', 'The cool one', 'The bounce', 'The wave', 'The stomper'];
let loaded;
export const dances = () => loaded ??= fetch('./data/dances.json').then(r => { if (!r.ok) throw new Error('dances ' + r.status); return r.json(); }).then(d => new Dances(d)).catch(e => { loaded = null; throw e; });

const E = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ')), three = () => [0, 0, 0];
class Dances {
  constructor({ data, names, rows, width, beats, scale }) {
    const raw = Uint8Array.from(atob(data), c => c.charCodeAt(0)), v = new Int16Array(raw.buffer); Object.assign(this, { n: names.length, rows, width, beats, v: Float32Array.from(v, x => x / scale), row: new Float32Array(width) });
    this.mean = names.map((_, i) => { const m = new Float32Array(width); for (let r = 0; r < rows; r++) for (let k = 0; k < width; k++) m[k] += this.v[(i * rows + r) * width + k] / rows; return m; });
    this.q = { hip: three(), turn: three(), bend: Array.from({ length: 5 }, three), foot: [0, 1].map(() => ({ at: three(), knee: three(), sole: three() })), hand: [0, 1].map(() => ({ at: three(), elbow: three(), palm: three(), way: three(), grip: [.25, .4] })) };
  }
  /** The numbers of dance i on a beat. big: how far the dancer goes with it, 0 stands, 1 as recorded. */
  at(i, beat, big = 1) {
    const { rows, width: w, v, row, mean } = this, f = (beat / this.beats % 1 + 1) % 1 * rows, a = Math.floor(f) % rows, b = (a + 1) % rows, k = f - Math.floor(f), A = (i * rows + a) * w, B = (i * rows + b) * w, m = mean[i];
    for (let j = 0; j < w; j++) { const x = v[A + j]; row[j] = m[j] + (x + (v[B + j] - x) * k - m[j]) * big; } return row;
  }
  /** For somebody of the crowd: what shape() asks for. up 0..1: hands in the air. */
  crowd(body, i, beat, big, up = 0) {
    const r = this.at(i, beat, big), { q } = this, J = body.J, K = body.H / 1.75, put = (o, at, x = 0, y = 0) => { o[0] = r[at] + x; o[1] = r[at + 1] + y; o[2] = r[at + 2]; };
    put(q.hip, 0, 0, J[0][1] / K - HIP - .006); put(q.turn, 3); for (let n = 0; n < 5; n++) for (let a = 0; a < 3; a++) q.bend[n][a] = n < 3 ? r[6 + a] / 3 : r[9 + a] / 2;
    for (let k = 0; k < 2; k++) {
      const f = 12 + k * 8, h = 28 + k * 12, sg = k ? 1 : -1, hand = q.hand[k]; put(q.foot[k].at, f, 0, J[16][1] / K - ANKLE); put(q.foot[k].knee, f + 3); q.foot[k].sole[0] = r[f + 6]; q.foot[k].sole[1] = r[f + 7];
      put(hand.at, h, sg * (Math.abs(J[11][0]) / K - HALF), J[11][1] / K - ARM); put(hand.elbow, h + 3); put(hand.palm, h + 6); put(hand.way, h + 9);
      if (up) { const swing = Math.sin(beat * Math.PI + k) * .05, to = [sg * .24 + swing, 1.93 + Math.abs(Math.sin(beat * Math.PI)) * .06, -.16]; for (let a = 0; a < 3; a++) { hand.at[a] += (to[a] - hand.at[a]) * up; hand.elbow[a] += ([sg, -.2, -.5][a] - hand.elbow[a]) * up; hand.palm[a] += ([0, 0, -1][a] - hand.palm[a]) * up; hand.way[a] += ([0, 1, 0][a] - hand.way[a]) * up; } }
    }
    return q;
  }
  /** For the rider: a pose as src/play/moves.js makes them. t: seconds, for her breath and eyes. */
  rider(i, beat, t) {
    const r = this.at(i, beat), P = gait({ t }), low = P.hip.y - HIP, ankle = P.footL.p.y - ANKLE, V = (n, x = 0, y = 0) => new T.Vector3(r[n] + x, r[n + 1] + y, r[n + 2]);
    P.hips = E(r[3], r[4], r[5]); P.chest = P.hips.clone().multiply(E(r[6], r[7], r[8])); P.head = P.chest.clone().multiply(E(r[9], r[10], r[11])); P.hip = V(0, 0, low - .012);
    for (const [k, s] of ['L', 'R'].entries()) { const f = 12 + k * 8, h = 28 + k * 12; P['foot' + s] = { ...P['foot' + s], p: V(f, 0, ankle), q: E(r[f + 6], r[f + 7], 0), toe: 0, pole: V(f + 3) }; P['hand' + s] = { ...P['hand' + s], p: V(h, (k ? -1 : 1) * .03, low), q: null, pole: V(h + 3) }; }
    P.face.smile = .85; return P;
  }
}
