// The town buses of Vilafranca. Where they are, how they drive and how she rides one is Barcelona's (src/transit/buses.js); the lines come from tools/town_bus.py. Here is what is the town's own: the bus, the ticket out of her purse and the plan at the stops.
// MEASURED: the way of L1 and L2, their stops, order and names (OpenStreetMap). INVENTED: the hours, the fare, the ticket.
import * as THREE from 'three';
import { SPEC } from '../transit/bus/real.js';
import { buses } from '../transit/buses.js';
import { T as NET, departures, runs } from '../transit/timetable.js';
import { now } from '../transit/clock.js';
import { spec } from '../models/vila_bus.js';
import { on } from '../play/bus.js';
import { euro } from './purse.js';

export const FARE = 1.5;

/** Once, by src/transit/index.js. G: window.LDN */
export async function townBus(G) {
  SPEC.vila_bus = spec; const B = await buses(G); B.ride.plastic = ticket(); on('tap', d => { if (d.op === 'urba') pay(G, B, d.line); });
  const reset = B.reset.bind(B); B.reset = (p, run) => { const R = B.ride; if (!run && R.blink && R.at) { const d = departures(R.at, now(), 1)[0]; run = d && runs(now(), { kind: ['bus'] }).find(r => r.id === d.run); } reset(p, run); }; /* she skipped the wait: the bus she waits for must be there, also at the first stop, where it already stands */
  const R = B.ride, before = R.before.bind(R); R.before = dt => { before(dt); back(G, B, dt); patient(R); if (R.v && !R.tapped && R.v.run && R.v.at === undefined && R.v.v > 1.5) { R.tapped = true; pay(G, B, R.v.run.line.id); } }; /* she walked past the driver: he asks for the money when he drives off */
  const S = B.stops, was = S.facts.bind(S); S.facts = p => { const f = was(p); f.plan ??= plan(G, p); return f; }; return B;
}
/** The first ride costs nothing if she has nothing. Later the driver takes her as far as the next stop, so that she is never stuck. */
function pay(G, B, line) {
  const P = G.vila.purse, S = P.saved; if (P.money >= FARE) { P.change(-FARE, 'Bus ticket'); return; }
  if (!S.bus) { S.bus = 1; G.ui.save(); G.ui.toast('This one is on the driver', `A ticket for the ${line} is ${euro(FARE)}, but the first ride is free.`, '', 4600); return; }
  G.ui.toast('No money for the ticket', `It is ${euro(FARE)}. The driver takes you to the next stop.`, '', 4600); B.ride.press();
}
/** A bus never drives closer than half a metre past her, so one who waits on the very kerb would keep it away for ever: she steps back a little when it comes. */
function back(G, B, dt) {
  const R = B.ride, F = G.foot, v = R.coming; if (R.v || !R.at || !F.on || !v || v.at !== undefined || v.halt > 22 || F.v > .3) return; const p = B.stops.of(R.at); if (!p) return;
  const nx = -Math.sin(p.yaw), nz = Math.cos(p.yaw), d = (F.pos.x - p.x) * nx + (F.pos.z - p.z) * nz; if (d < .05 && d > -1.6) { F.pos.x += nx * .9 * dt; F.pos.z += nz * .9 * dt; }
}
/** Whoever has raised her hand is waited for: up to twenty seconds, while she stays at the stop. */
function patient(R) { const v = R.coming; if (!v?.run || R.v) return; if (R.hand > 0) R.seen = v.run.id; if (R.at && v.at !== undefined && R.seen === v.run.id && v.dwell < 20) v.hold = true; }
/** A strip of paper in place of Barcelona's card. */
function ticket() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f3efe2'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#6d1a30'; g.fillRect(0, 0, 256, 34); g.fillStyle = '#f3efe2'; g.font = "700 22px 'Cabin', sans-serif"; g.fillText('Autobús urbà', 12, 25); g.fillStyle = '#2b2d30'; g.font = "700 40px 'Cabin', sans-serif"; g.fillText('1,50 €', 12, 84); g.font = "500 17px 'Cabin', sans-serif"; g.fillText('Bitllet senzill', 12, 112); for (let i = 0; i < 22; i++) g.fillRect(150 + i * 4.4, 54, i % 3 ? 2 : 3.4, 56);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const card = new THREE.Mesh(new THREE.BoxGeometry(.086, .043, .0006), new THREE.MeshStandardMaterial({ map: t, roughness: .8 })); card.rotation.set(-.25, 0, 0); card.name = 'ticket';
  return { card, lamp: new THREE.Mesh(new THREE.PlaneGeometry(.1, .055), new THREE.MeshStandardMaterial({ color: 0x06140b, emissive: 0x2fd873, emissiveIntensity: 1.6 })) };
}
/** The plan in the shelter: the streets of the town with both lines over them, north up. p: the place where it hangs. */
function plan(G, p) {
  return (c, w, h, t) => {
    const S = G.streets, L = NET.lines.filter(l => l.op === 'urba'), k = (w - 30) / 1750, X = x => w / 2 + (x + 170) * k, Y = z => 56 + (h - 100) / 2 + (z + 60) * k; c.fillStyle = '#efece3'; c.fillRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath();
    for (let e = 0; e < S.n; e++) { if (S.rank[e] > 7) continue; const a = S.at(e, 0, {}), b = S.at(e, S.len[e], {}); c.moveTo(X(a.x), Y(a.z)); c.lineTo(X(b.x), Y(b.z)); } c.strokeStyle = '#cfc9ba'; c.lineWidth = 2; c.stroke();
    L.forEach((l, i) => { const W = G.buses.ways.all.find(q => q.line === l.id), o = {}; c.strokeStyle = l.color; c.lineWidth = 6; c.globalAlpha = .85; c.beginPath(); for (let m = 0; m < W.long; m += 12) { W.at(m, o); const x = X(o.x) + i * 4 - 2, y = Y(o.z) + i * 4 - 2; m ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.globalAlpha = 1; });
    c.fillStyle = '#fff'; c.strokeStyle = '#2b2d30'; c.lineWidth = 2; for (const s of NET.stops) if (s.id.startsWith('urba:')) { c.beginPath(); c.arc(X(s.x), Y(s.z), 4, 0, 7); c.fill(); c.stroke(); }
    c.fillStyle = '#6d1a30'; c.beginPath(); c.arc(X(p.x), Y(p.z), 11, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(X(p.x), Y(p.z), 4, 0, 7); c.fill(); c.fillStyle = '#6d1a30'; c.fillRect(0, 0, w, 52); t('Ets aquí · L1 i L2', 14, 36, 27, '#fff', 700, 'left', w - 28); t('© OpenStreetMap', w - 10, h - 10, 15, '#6b6e70', 500, 'right');
  };
}
