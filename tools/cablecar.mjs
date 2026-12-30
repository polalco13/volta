// The timetable of the harbour cable car over a whole day: does a cabin ever jump, and does every "next cabin" really come?
//   node tools/cablecar.mjs
import { Timetable, OPEN } from '../src/cablecar/rules.js';
globalThis.self ??= globalThis; const { Line, DROP } = await import('../src/cablecar/line.js');

const L = new Line(), T = new Timetable(L.stops); let bad = 0; const fault = s => { bad++; console.log(s); };
for (const c of [0, 1]) { let p = T.state(c, OPEN - 5); for (let s = OPEN - 5; s < T.last + 100; s += .05) { const q = T.state(c, s); if (Math.abs(q.m - p.m) > .17) fault(`cabin ${c} jumps at ${s.toFixed(1)}: ${p.m} to ${q.m}`); p = q; } }
for (const i of [0, 1, 2]) for (let s = 0; s < 86400; s += 7) { const n = T.next(i, s), q = T.state(n.c, s + n.wait + .1); if (q.at !== i || q.to !== n.to || q.rests) fault(`landing ${i} at ${s}: the cabin foretold for ${n.wait.toFixed(0)} s later is not there`); }
for (let s = L.start; s < L.end; s += .1) if (Math.abs(L.y(s + .1) - L.y(s)) > .03) fault(`the cable jumps at ${s.toFixed(1)} m`); L.stops.forEach((s, i) => { if (Math.abs(L.y(s) - L.floors[i] - DROP) > .01) fault(`landing ${i} and its cabins are not level`); });
console.log(bad ? `${bad} faults` : `all well: ${(T.round / 60).toFixed(1)} minutes there and back, last cabin in at ${new Date(T.last * 1000).toISOString().slice(11, 16)}`); process.exit(bad ? 1 : 0);
