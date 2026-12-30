"""The town buses of Vilafranca, for a town whose buses have no open timetable: the lines L1 and L2 of OpenStreetMap, stop by stop, in the files docs/TIMETABLE.md describes. Run tools/rodalies.py first: its R4 stays as it is.
usage: CITY=vilafranca python -I tools/town_bus.py raw/cataluna-latest.osm.pbf <empty folder for what lies between>
The way each line takes, its stops, their names and their order are MEASURED (OpenStreetMap, relations 3667180 and 3667208). The timetable is INVENTED: a bus of each line every 20 minutes from 7 to 22 h, every 40 on Sundays, at 18 km/h with 20 seconds a stop.
"""
import csv, json, math, subprocess, sys, zipfile
from pathlib import Path
import osmium
sys.path.insert(0, str(Path(__file__).resolve().parent))
import city
OSM, TMP = Path(sys.argv[1]), Path(sys.argv[2]); OUT = city.DATA / 'transit'; TMP.mkdir(parents=True, exist_ok=True)
LINES = [(3667180, 'L1', '#d3222a', 0), (3667208, 'L2', '#1f8a45', 10 * 60)]   # relation, name, colour (ours: the map says red and green), seconds after the hour
HEAD, SPEED, STAND = 'Hospital - Estació', 18 / 3.6, 20
START, END, EVERY, SUNDAY = 7 * 3600, 22 * 3600, 20 * 60, 40 * 60
second = lambda v: delta(delta(v)); delta = lambda v: [v[0]] + [b - a for a, b in zip(v, v[1:])]

# ---- from the map: the ways of each line joined in driving order, and its stops
class Rel(osmium.SimpleHandler):
    def __init__(s): super().__init__(); s.r = {}
    def relation(s, r):
        if r.id in {l[0] for l in LINES}: s.r[r.id] = [(m.type, m.ref, m.role) for m in r.members]
class Geo(osmium.SimpleHandler):
    def __init__(s, w, n): super().__init__(); s.want, s.nodes, s.w, s.n = w, n, {}, {}
    def way(s, w):
        if w.id in s.want: s.w[w.id] = (dict(w.tags), [(n.ref, n.lat, n.lon) for n in w.nodes])
    def node(s, n):
        if n.id in s.nodes: s.n[n.id] = (n.tags.get('name'), n.location.lat, n.location.lon)
rel = Rel(); rel.apply_file(str(OSM)); M = [m for v in rel.r.values() for m in v]; geo = Geo({r for t, r, _ in M if t == 'w'}, {r for t, r, _ in M if t == 'n'}); geo.apply_file(str(OSM), locations=True)
def chain(ways):
    first, nxt = geo.w[ways[0]][1], geo.w[ways[1]][1]; P = list(first if first[-1][0] in (nxt[0][0], nxt[-1][0]) else first[::-1])
    for w in ways[1:]:
        L = geo.w[w][1]; e = P[-1][0]; assert e in (L[0][0], L[-1][0]), ('the ways of the line do not join', w); P += (L if e == L[0][0] else L[::-1])[1:]
    return P
xy = lambda q: city.project(q[1], q[2]); lines = []
def along(P, S):
    """Where each stop lies on the way: (metres, x, z, east, south), the last two the way the bus drives there."""
    Q = [xy(p) for p in P]; at = [0.]; [at.append(at[-1] + math.dist(a, b)) for a, b in zip(Q, Q[1:])]; m = 0; out = []
    for s in S:
        x = xy(s); j = min((j for j in range(len(Q)) if at[j] >= m), key=lambda j: math.dist(Q[j], x) + (at[j] - m) * .004); m = at[j]; a, b = Q[max(0, j - 1)], Q[min(len(Q) - 1, j + 1)]; d = math.dist(a, b); out.append((m, *Q[j], (b[0] - a[0]) / d, (b[1] - a[1]) / d))
    out[-1] = (at[-1], *out[-1][1:]); return out
for rid, name, color, late in LINES:
    P = chain([r for t, r, _ in rel.r[rid] if t == 'w']); S = []
    for t, r, role in rel.r[rid]:       # a stop is two nodes, one in the road and one on the pavement: one of them is enough, the one with a name first
        if t != 'n': continue
        q = geo.n[r]
        if S and math.dist(xy(S[-1]), xy(q)) < 14: S[-1] = S[-1] if S[-1][0] else (q[0], *S[-1][1:]); continue
        S.append(q)
    lines.append((name, color, late, P, S, along(P, S))); print(name, len(P), 'points', len(S), 'stops', [s[0] for s in S if not s[0]] or 'all named')

# ---- tools/ways.py lays them on our streets
def table(z, name, rows): import io; f = io.StringIO(); w = csv.writer(f); w.writerows(rows); z.writestr(name, f.getvalue())
ident = {}                              # one place, one stop, whichever line it is
def stop(w):
    for (_, x, z, u, v), i in ident.items():
        if math.dist((x, z), w[1:3]) < 14 and u * w[3] + v * w[4] > .3: return i   # not the one across the street
    ident[w] = i = str(len(ident) + 1); return i
ids = {l[0]: [stop(w) for w in l[5]] for l in lines}
with zipfile.ZipFile(TMP / 'town.zip', 'w') as z:
    table(z, 'routes.txt', [['route_id', 'route_short_name', 'route_type']] + [[l[0], l[0], 3] for l in lines]); table(z, 'calendar_dates.txt', [['service_id', 'date', 'exception_type'], ['all', '20261201', 1]])
    table(z, 'trips.txt', [['route_id', 'service_id', 'trip_id', 'direction_id', 'shape_id']] + [[l[0], 'all', l[0], 0, l[0]] for l in lines]); lat = {i: s for l in lines for i, s in zip(ids[l[0]], l[4])}
    table(z, 'stops.txt', [['stop_id', 'stop_lat', 'stop_lon']] + [[i, s[1], s[2]] for i, s in lat.items()]); table(z, 'stop_times.txt', [['trip_id', 'stop_sequence', 'stop_id']] + [[l[0], k, i] for l in lines for k, i in enumerate(ids[l[0]])])
    table(z, 'shapes.txt', [['shape_id', 'shape_pt_sequence', 'shape_pt_lat', 'shape_pt_lon']] + [[l[0], k, p[1], p[2]] for l in lines for k, p in enumerate(l[3])])
(TMP / 'ways.json').write_text(json.dumps([[w, {**t, 'oneway': t.get('oneway', 'no')}, [[p[2], p[1]] for p in L]] for w, (t, L) in geo.w.items()]))
subprocess.run([sys.executable, '-I', str(city.ROOT / 'tools/ways.py'), str(TMP / 'town.zip'), '--op', 'urba', '--osm', str(TMP / 'ways.json'), '--report', str(TMP / 'report.json')], check=True)

# ---- the timetable
ways = {w['l']: w for w in json.loads((OUT / 'ways.json').read_text())['ways']}; net = json.loads((OUT / 'net.json').read_text()); net['lines'] = [l for l in net['lines'] if l['kind'] != 'bus']; net['stops'] = [s for s in net['stops'] if not s[0].startswith('urba:')]; net['feeds'] = [f for f in net['feeds'] if f['op'] != 'urba']
near = {}; paths, patterns, profiles, trips = [], [], [], []
for n, (name, color, late, P, S, W) in enumerate(lines):
    Q = [xy(p) for p in P]; stops = []; metres = [w[0] for w in W]
    for i, s, (_, x, z, u, v) in zip(ids[name], S, W):
        if i not in near: near[i] = len(net['stops']); net['stops'].append([f'urba:{i}', s[0] or next(t[0] for l in lines for k, t in zip(ids[l[0]], l[4]) if k == i and t[0]), round(x - v * 5, 1), round(z + u * 5, 1), 0, round(math.degrees(math.atan2(u, -v)) % 360), 0])   # to the right of the way
        stops.append(near[i])
    T = [0, 0]
    for a, b in zip(metres, metres[1:]): T += [round((b - a) / SPEED) + STAND, 0]   # as in a real one, a timetable names only the moment a bus leaves; ready() in src/transit/timetable.js has it there a little before
    line = len(net['lines']); net['lines'].append(dict(id=name, op='urba', kind='bus', name='Autobús urbà de Vilafranca', color=color, text='#ffffff', limit=50, stock='bus', length=12))
    paths.append([second([round(q[c] * 2) for q in Q]) for c in (0, 1)]); patterns.append([line, 0, n, 0, delta(stops), delta([round(v) for v in metres])]); profiles.append([n, T])
    trips += [[n, k, delta(list(range(START + late, END, e)))] for k, e in ((0, EVERY), (1, SUNDAY))]; print(name, round(metres[-1]), 'm', sum(T) // 60, 'minutes; its way in our streets', ways[name]['on'])
net['feeds'].append(dict(op='urba', name='Autobús urbà', text='Línies i parades: © OpenStreetMap. Horari inventat: un bus cada 20 minuts', date='2026-12-30', url='https://www.openstreetmap.org/copyright', licence='ODbL'))
write = lambda f, o: (OUT / f).write_text(json.dumps(o, ensure_ascii=False, separators=(',', ':'))); write('net.json', net); write('buspath.json', paths)
write('bus.json', dict(days=dict(urba=dict(first='20261201', day=[1 if (d + 2) % 7 == 0 else 0 for d in range(60)], sets=[[0], [1]])), heads=[HEAD], patterns=patterns, profiles=profiles, trips=trips))   # the first of December 2026 is a Tuesday
print(len(near), 'stops')
