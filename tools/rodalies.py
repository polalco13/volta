"""The R4 through Vilafranca, for a town that has no metro: the two real tracks of OpenStreetMap from els Monjos to la Granada, their heights, three stations and a timetable, in the files docs/TIMETABLE.md describes.
usage: python -I tools/rodalies.py work/v/rail-osm.json cities/vilafranca/data
Where the tracks, platforms and stations lie, and what is tunnel or bridge, is MEASURED (OpenStreetMap). Heights are ESTIMATED: level with the ground in the open, under the streets in town (sunk in 2006), eased as a railway is. The timetable is INVENTED: a train each way every 30 minutes.
"""
import base64, heapq, json, math, sys, zlib
from pathlib import Path
import numpy as np

RAILS, DATA = Path(sys.argv[1]), Path(sys.argv[2]); OUT = DATA / 'transit'
LONG = 98.05                                    # a Civia 465 of five cars
RIM = 1.05                                      # the platform over the rail
STATIONS = [                                    # from the south-west: id, name, the middle of the platforms, half their length, metres from the street down to the platform
    ('els-monjos', 'Els Monjos', (-3146.0, 3557.0), 62, 0), ('vilafranca', 'Vilafranca del Penedès', (484.2, 219.5), 62, 9.4), ('la-granada', 'La Granada', (2285.0, -2652.0), 62, 0)]
DOORS = [['vilafranca', 460.5, 245.5, 32, 0, 'r4.square', "Plaça de l'Estació"]]
KINDS = ['tube', 'box', 'open', 'viaduct', 'cutting']
EVERY, FIRST, LAST = 30 * 60, 5.5 * 3600, 23.5 * 3600
RUN = {('els-monjos', 'vilafranca'): 255, ('vilafranca', 'la-granada'): 210}; STAND = 45

land = json.load(open(DATA / 'land.json')); NX, NZ, X0, Z0, ST = (land[k] for k in ('nx', 'nz', 'x0', 'z0', 'step'))
q = np.frombuffer(zlib.decompress(base64.b64decode(land['h'])), '<u2').reshape(NZ, NX).astype(np.int64)
q = q.copy(); q[1:, 0] = np.cumsum(q[:, 0])[1:]; H = (np.cumsum(q, axis=1) % 65536) / 64 - 20    # each number is the step from its neighbour to the west, the first of a row from the row before
def ground(x, z):
    u = min(max((x - X0) / ST, 0), NX - 1.001); v = min(max((z - Z0) / ST, 0), NZ - 1.001); i, j = int(u), int(v); p, r = u - i, v - j
    return float((H[j, i] * (1 - p) + H[j, i + 1] * p) * (1 - r) + (H[j + 1, i] * (1 - p) + H[j + 1, i + 1] * p) * r)

# ---- the tracks
rail = [w for w in json.load(open(RAILS))['rail'] if w[1].get('usage') == 'main' and w[1].get('gauge') != '1435' and not w[1].get('highspeed')]
def kind(t):
    if t.get('tunnel'): return 1
    return 3 if t.get('bridge') else 2
G = {}
for i, w in enumerate(rail):
    P = [tuple(round(c, 1) for c in p[:2]) for p in w[2]]
    for a, b in zip(P, P[1:]): d = math.dist(a, b); G.setdefault(a, []).append((b, d, kind(w[1]))); G.setdefault(b, []).append((a, d, kind(w[1])))
def way(a, b):
    a, b = (min(G, key=lambda n: math.dist(n, p)) for p in (a, b)); Q, D, B = [(0, a)], {a: 0}, {}
    while Q:
        d, n = heapq.heappop(Q)
        if n == b: break
        if d > D[n]: continue
        for m, l, k in G[n]:
            if d + l < D.get(m, 1e18): D[m] = d + l; B[m] = (n, k); heapq.heappush(Q, (d + l, m))
    P, K = [b], []
    while P[-1] != a: n, k = B[P[-1]]; P.append(n); K.append(k)
    return P[::-1], K[::-1]
def even(P, K, step=8.):
    """A point every eight metres, corners eased over some thirty."""
    at = np.r_[0, np.cumsum([math.dist(a, b) for a, b in zip(P, P[1:])])]; m = np.arange(0, at[-1], step); xz = np.column_stack([np.interp(m, at, [p[c] for p in P]) for c in (0, 1)])
    w = np.exp(-.5 * (np.arange(-6, 7) / 2.4) ** 2); w /= w.sum(); pad = np.concatenate([2 * xz[0] - xz[6:0:-1], xz, 2 * xz[-1] - xz[-2:-8:-1]]); xz = np.column_stack([np.convolve(pad[:, c], w, 'valid') for c in (0, 1)])
    return xz, np.array([K[min(len(K) - 1, max(0, int(np.searchsorted(at, v, 'right')) - 1))] for v in m])
lines = [even(*way(a, b)) for a, b in (((-5889.5, 5667.7), (3605.1, -4228.5)), ((3603.6, -4234.5), (-5890.8, 5662.8)))]   # trains keep to the right, so each way has its own

# ---- heights, once for both tracks
xz, sort = lines[0]; n = len(xz); g = np.array([ground(*p) for p in xz]); near = lambda P, p: int(np.argmin(np.hypot(*(P - np.array(p)).T)))
sort = sort.copy(); mid = {s[0]: near(xz, s[2]) for s in STATIONS}
town = [i for i in range(n) if sort[i] == 1 and math.dist(xz[i], STATIONS[1][2]) < 1200]; sort[min(town):max(town) + 1] = 1   # the short gap at the station is covered here
A = np.zeros((n, n)); b = np.zeros(n)
for i in range(n):                              # what each point would like, and how much
    want, w = (g[i] - 9, .02) if sort[i] == 1 else (g[i] + 7, .02) if sort[i] == 3 else (g[i] + .4, .03); A[i, i] += w; b[i] += w * want
for s in STATIONS:
    i = mid[s[0]]; r = range(i - 13, i + 14); y = np.mean([g[k] for k in r]) - s[4] - RIM + (0 if s[4] else .25)
    for k in r: A[k, k] += 900; b[k] += 900 * y
for i in range(1, n - 1):                       # a railway hates to bend
    for p, u in ((i - 1, 1), (i, -2), (i + 1, 1)):
        for o, v in ((i - 1, 1), (i, -2), (i + 1, 1)): A[p, o] += 4000 * u * v
y = np.linalg.solve(A, b); steep = np.abs(np.diff(y)) / 8
sort = np.where((sort == 2) & (g - y > 2.2), 4, sort); sort = np.where((sort == 2) & (y - g > 6), 3, sort)
print('steepest %.1f %%' % (steep.max() * 100), 'in the open', round(float((g - y)[sort == 2].min()), 1), 'to', round(float((g - y)[sort == 2].max()), 1), 'm under the ground; in the tunnel', round(float((g - y)[sort == 1].min()), 1), 'to', round(float((g - y)[sort == 1].max()), 1))

# ---- packing
delta = lambda v: [v[0]] + [b - a for a, b in zip(v, v[1:])]; second = lambda v: delta(delta(v))
pieces, tracks, stops, patterns, profiles, trips = [], [], [], [], [], []
def pack(P, Y, K):
    at = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; ab = []
    for m, k in zip(at, K):
        if not ab or ab[-1][1] != k: ab.append([round(m), int(k)])
    pieces.append([*(second([round(float(v) * 100) for v in q]) for q in (P[:, 0], P[:, 1], Y)), [v for q in ab for v in q]]); return len(pieces) - 1, float(at[-1])
for d, (P, _) in enumerate(lines):
    near0 = np.array([near(xz, p) for p in P]); Y, K = np.convolve(np.pad(y[near0], 2, 'edge'), np.ones(5) / 5, 'valid'), sort[near0]; order = STATIONS if d == 0 else STATIONS[::-1]; at = [near(P, s[2]) for s in order]; far = 60
    ids, m = [], []; t0, l0 = pack(P[at[0] - far:at[0] + 1][::-1], Y[at[0] - far:at[0] + 1][::-1], K[at[0] - far:at[0] + 1][::-1]); run = l0; m.append(run)
    for a, c in zip(at, at[1:]): i, l = pack(P[a:c + 1], Y[a:c + 1], K[a:c + 1]); ids.append(i); run += l; m.append(run)
    h0, _ = pack(P[at[-1]:at[-1] + far + 1], Y[at[-1]:at[-1] + far + 1], K[at[-1]:at[-1] + far + 1]); front = [round(v + LONG / 2, 1) for v in m]; mine = []
    for s, i in zip(order, at): t = P[i + 1] - P[i - 1]; mine.append(len(stops)); stops.append([f'renfe:{s[0]}.{d + 1}', s[1], round(float(P[i][0]), 1), round(float(P[i][1]), 1), round(float(Y[i]) + RIM, 2), round(math.degrees(math.atan2(t[0], -t[1])) % 360), s[0]])
    tracks.append(dict(lines=['R4'], dir=d, length=LONG, pieces=ids, tail=t0, head=h0, stops=[[a, b] for a, b in zip(mine, front)])); patterns.append([0, d, d, d, delta(mine), delta([round(v * 10) for v in front])])
    T = [0, 0]
    for i, (a, c) in enumerate(zip(order, order[1:])): T += [RUN.get((a[0], c[0])) or RUN[c[0], a[0]], STAND if i < len(order) - 2 else 0]
    profiles.append([d, T]); trips.append([d, 0, delta([int(v) for v in np.arange(FIRST + d * 14 * 60, LAST, EVERY)])])
write = lambda f, o: (OUT / f).write_text(json.dumps(o, ensure_ascii=False, separators=(',', ':')))
credit = dict(op='renfe', name='Rodalies', text='Vies: © OpenStreetMap. Horari inventat: un tren cada 30 minuts', date='2026-12-29', url='https://www.openstreetmap.org/copyright', licence='ODbL')
write('net.json', dict(lines=[dict(id='R4', op='renfe', kind='rail', name='R4', color='#f6a30d', text='#16181a', limit=120, stock='renfe465', length=LONG)], stops=stops,
    stations=[dict(id=s[0], name=s[1], lines=['R4'], x=s[2][0], z=s[2][1], inside=s[0] == 'vilafranca', gtfs=[]) for s in STATIONS], entrances=[dict(id=q[5], station=q[0], x=q[1], z=q[2], yaw=0, street=q[6], kind='stairs') for q in DOORS], feeds=[credit]))
write('track.json', dict(kinds=KINDS, tracks=tracks, pieces=pieces)); write('doors.json', DOORS)
write('rail.json', dict(days=dict(renfe=dict(first='20261201', day=[0] * 60, sets=[[0]])), heads=['Manresa', 'Sant Vicenç de Calders'], patterns=patterns, profiles=profiles, trips=trips))

# ---- the stations: what is not known of them is of the kind that stands on this line
stone = dict(kind='tile', color='#8f8b84', size=[4, 4], joint='#66625c', gloss=.4, note='grey paving, a pale ribbed strip along the rim'); plinth = {'from': 0, 'to': .14, 'kind': 'stone', 'color': '#4d5358', 'size': None, 'joint': None, 'gloss': .3}
blue, orange = '#17386b', '#f6a30d'; (OUT / 'stations').mkdir(exist_ok=True)
wall = [plinth, {'from': .14, 'to': 2.9, 'kind': 'panel', 'color': '#e4e1d8', 'size': [120, 90], 'joint': '#b9b5aa', 'gloss': .45}, {'from': 2.9, 'to': 3.05, 'kind': 'paint', 'color': orange, 'size': None, 'joint': None, 'gloss': .4}]; roof = dict(kind='paint', color='#d9d7cf', size=None, joint=None, gloss=.2)
for id_, name, _, half, deep in STATIONS:
    part = dict(line='R4', op='renfe', seen=None, layout='side', length=half * 2, platform=[4.6, 4.6], columns=None, floor=stone, band=dict(at=2.1, color=orange, style='the name on a long pale panel with an orange line'), bench=dict(kind='steel mesh seats with backs', color='#a9acae'), doors=False, sure=dict(depth=.3, layout=.9, finish=.2))
    part.update(dict(shape='box', depth=deep, wall=wall, ceiling=roof, high=5.2, lights='continuous LED line over each platform') if deep else dict(shape='open', depth=0, wall=[], ceiling=None, lights='lamps on posts', canopy=dict(length=34, kind='steel canopy with one row of posts', height=3.2, color='#5d6c74')))
    halls = [dict(id='hall', at='middle', depth=4.6, gates=5, entrances=['r4.square'], wall=wall, ceiling=roof, floor=stone, note='under the square: the way in of the real one is through the building of 1911')] if deep else []
    write(f'stations/{id_}.json', dict(id=id_, name=name, parts=[part], halls=halls, entrances=[dict(id=q[5], lat=round(41.3466 - q[2] / 111061, 6), lon=round(1.6976 + q[1] / 83693, 6), street=q[6], kind='stairs', direction=q[3]) for q in DOORS if q[0] == id_], links=[], own=['ESTIMATED: tracks and place are measured, finishes and depth are not.'], pole=dict(color=orange, seen=None)))
print(len(pieces), 'pieces', [(s[1], s[2:6]) for s in stops], 'trips', len(trips[0][2]) * 2)
