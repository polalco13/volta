import { racingLine } from './route.js';

const SEA_SIDE = [[-261, -147], [-242, -157], [-212, -181], [-175, -217], [-131, -261], [-130, -280]];

export function detour(races, streets) {
  const edges = SEA_SIDE.map(([x, z]) => streets.nearest(x, z, 2, 4)?.e);
  if (edges.some((e, i) => e === undefined || i && streets.a[e] !== streets.b[edges[i - 1]])) return;
  const { way, gates } = races, points = way.pts, path = edges.map(e => streets.pts.of(e));
  const index = (x, z) => points.findIndex((v, i) => i % 4 === 0 && Math.hypot(v - x, points[i + 1] - z) < .5);
  const from = index(path[0][0], path[0][1]), to = index(path.at(-1).at(-2), path.at(-1).at(-1));
  if (from < 0 || to <= from) return;
  const fork = points[from + 3], join = points[to + 3];
  if (fork < gates[0].m || join > gates[1].m) return;
  const pts = Array.from(points.subarray(0, from + 4)); let m = fork;
  const turns = [{ m, turn: .48, name: 'Bus · Keep right' }];
  for (const road of path) {
    if (road === path.at(-1)) turns.push({ m, turn: -1.35, name: 'Passeig de Gràcia' });
    for (let i = 2; i < road.length; i += 2) {
      m += Math.hypot(road[i] - road[i - 2], road[i + 1] - road[i - 1]);
      pts.push(road[i], road[i + 1], 0, m);
    }
  }
  const extra = m - join;
  if (extra <= 0) return;
  turns.push({ m, turn: 1.03, name: 'Gran Via' });
  for (let i = to + 4; i < points.length; i += 4) pts.push(points[i], points[i + 1], points[i + 2], points[i + 3] + extra);
  const steps = way.steps.filter(s => s.m < fork).concat(turns, way.steps.filter(s => s.m > join).map(s => ({ ...s, m: s.m + extra })));
  const longer = { pts: Float32Array.from(pts), steps, len: way.len + extra, seconds: (way.len + extra) / 27 };
  const line = racingLine(longer, streets);
  return { x: points[from], z: points[from + 1], fork, take() {
    Object.assign(way, longer);
    for (const gate of gates) if (gate.m >= join) gate.m += extra;
    races.line.splice(0, races.line.length, ...line);
    const i = races.guide.pilot.i;
    races.guide.start(races.line, steps, gates.at(-1).m); races.guide.pilot.start(i);
  } };
}
