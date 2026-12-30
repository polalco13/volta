"""The way every bus line really takes, as a chain of our own streets: lanes, one-way streets and lights then follow by themselves. Run it again whenever public/data/streets.json or the timetable is made anew: a way names streets by their number.
usage: python3 -I tools/ways.py <tmb.zip> <amb.zip> [--osm bus-ways.json] [--report report.json]     GTFS files; --op: whose they are, if not by their names (tools/town_bus.py); --osm: ways where OpenStreetMap lets buses go against a one-way street or through a walking street
writes public/data/transit/ways.json: { n: streets in the map, ways: [way] }
  way = { l: line, op: 'tmb' | 'amb', d: 0 | 1, k: hash of its stop ids, n: number of stops, on: share of its length inside the city that lies on streets a bus may use,
          p: pieces, each [first street * 2 + (1 along it), 'turns'] or [x, z, x, z, ...] where there is no street of ours (a yard, the land beyond the edge),
          s: metres from the start of the way to each stop, in decimetres, each less the one before }
  turns: at each corner which of the streets that can be entered there, counted in the order of the graph (base 36), so that a way of 200 streets takes 200 letters.
A hidden Markov model does the matching: every 12 m of the shape of the timetable is on one of the streets close by or on none; streets must join and be as long as the shape.
"""
import base64, collections, csv, heapq, io, json, math, re, struct, sys, zipfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))   # python -I leaves it out
import city
ROOT, DATA, C = city.ROOT, city.DATA, vars(city)
argv = sys.argv[1:]; opt = lambda k: argv[argv.index(k) + 1] if k in argv else None
OSM, REPORT = opt('--osm'), opt('--report'); FILES = [a for i, a in enumerate(argv) if a.endswith('.zip')]
xz = lambda lon, lat: ((float(lon) - C['LON0']) * C['KX'], -(float(lat) - C['LAT0']) * C['KZ'])

# ---- the street graph; a directed street is e * 2 + 1 along it, + 0 against it
raw = b''.join(base64.b64decode(s) for s in json.loads((DATA / 'streets.json').read_text())); hl = struct.unpack_from('<I', raw, 4)[0]; head = json.loads(raw[8:8 + hl])
def get(k):
    t, o, n = head['sections'][k]; return struct.unpack_from('<%d%s' % (n, {'float32': 'f', 'uint32': 'I', 'int32': 'i', 'uint8': 'B', 'int16': 'h'}[t]), raw, 8 + hl + o)
E, at, xy = get('edges'), get('edge.at'), get('edge.xy'); n = len(E) // 8
A, B, RANK, ONE = E[0::8], E[1::8], E[3::8], E[4::8]
MAXR = 8 # trunk to walking street; a walking street costs extra unless OpenStreetMap lets buses in
length = [0.0] * n; segs = [[] for _ in range(n)]; G = 40; grid = collections.defaultdict(list); adj = collections.defaultdict(list)
for e in range(n):
    s = 0
    for i in range(at[e], at[e + 1] - 1):
        x1, z1, x2, z2 = xy[i * 2:i * 2 + 4]; L = math.hypot(x2 - x1, z2 - z1)
        if L > 1e-3: segs[e].append((x1, z1, (x2 - x1) / L, (z2 - z1) / L, L, s))
        s += L
    length[e] = s; adj[A[e]].append(e)
    adj[B[e]].append(e)
    if RANK[e] > MAXR: continue
    for x, z, u, v, L, s0 in segs[e]:
        for a in range(int((min(x, x + u * L) - 30) // G), int((max(x, x + u * L) + 30) // G) + 1):
            for b in range(int((min(z, z + v * L) - 30) // G), int((max(z, z + v * L) + 30) // G) + 1): grid[a, b].append((e, x, z, u, v, L, s0))
def near(x, z, r):
    out = {}
    for e, a, b, u, v, L, s0 in grid.get((int(x // G), int(z // G)), ()):
        t = min(L, max(0.0, (x - a) * u + (z - b) * v)); d = math.hypot(a + u * t - x, b + v * t - z)
        if d < r and (e not in out or d < out[e][0]): out[e] = (d, s0 + t, u, v)
    return out
FREE = set() # directed streets a bus may take although a car may not
if OSM:
    for _, tags, line in json.loads(Path(OSM).read_text()):
        P = [xz(*p) for p in line]; back = tags.get('oneway:bus') == 'no' or tags.get('oneway:psv') == 'no' or any(str(tags.get(k, '')).startswith('opposite') for k in ('busway', 'busway:left', 'busway:right')) or tags.get('oneway') != 'yes'; hits = collections.Counter()
        for (x1, z1), (x2, z2) in zip(P, P[1:]):
            L = math.hypot(x2 - x1, z2 - z1); m = max(1, round(L / 5))
            for i in range(m):
                t = (i + .5) / m
                for e, (d, s, u, v) in near(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, 4).items():
                    c = (u * (x2 - x1) + v * (z2 - z1)) / (L or 1)
                    if abs(c) > .9: hits[e * 2 + (c > 0)] += L / m
        for w, m in hits.items():
            if m > .6 * length[w // 2]:
                FREE.add(w)
                if back: FREE.add(w ^ 1)
def lanes(): # Carrer de Tarragona and a few more have a lane for buses the other way that OpenStreetMap does not tell of: where three lines and more go against a street, there is one
    return {w for w, L in AGAINST.items() if len(L) > 2}
AGAINST = collections.defaultdict(set)
legal = lambda w: (RANK[w >> 1] <= 7 and (w & 1 or not ONE[w >> 1])) or w in FREE
def toll(w): # metres of detour a driver would make rather than take it
    return 1.0 if legal(w) and (RANK[w >> 1] < 7 or w in FREE) else 1.12 if legal(w) else 2.2 if RANK[w >> 1] == 8 and (w & 1 or not ONE[w >> 1]) else 3.0
end = lambda w: B[w >> 1] if w & 1 else A[w >> 1]
exits = lambda node: [e * 2 + d for e in adj[node] for d in (1, 0) if (A[e] if d else B[e]) == node and RANK[e] <= MAXR]
def heading(w, out): # direction of travel at its end (out) or its start
    S = segs[w >> 1]
    if not S: return 1, 0
    q = S[-1] if bool(w & 1) == out else S[0]; k = 1 if w & 1 else -1; return q[2] * k, q[3] * k
turncost = {}
def turn(a, b):
    k = a, b
    if k not in turncost:
        u, v = heading(a, True), heading(b, False); c = u[0] * v[0] + u[1] * v[1]; turncost[k] = 90 if a ^ 1 == b else 45 if c < -.8 else 8 if c < -.3 else 0
    return turncost[k]
reach_ = {}
def reach(w, far=170): # streets that can be entered soon after w: {w2: (metres between, cost, the street before it)}
    if w in reach_: return reach_[w]
    out = {}; H = [(0, 0, w, -1)]; seen = set()
    while H:
        c, m, q, by = heapq.heappop(H)
        if q in seen: continue
        if by >= 0: seen.add(q); out[q] = (m, c, by)
        m2 = m + (length[q >> 1] if by >= 0 else 0); c2 = c + (length[q >> 1] * toll(q) if by >= 0 else 0)
        if m2 > far: continue
        for r in exits(end(q)):
            if r not in seen: heapq.heappush(H, (c2 + turn(q, r), m2, r, q))
    reach_[w] = out; return out
def between(a, b):
    R = reach(a); L = [b]
    while True:
        by = R[L[-1]][2]
        if by == a and len(L) and True: return L[::-1]
        L.append(by)

STEP = 12.0
def match(P):
    """P: the shape. Returns [(metres along the shape, directed street or -1, metres along it)] at every step."""
    pts = []; m = 0; nxt = 0
    for (x1, z1), (x2, z2) in zip(P, P[1:]):
        L = math.hypot(x2 - x1, z2 - z1)
        if L < 1e-6: continue
        while nxt <= m + L: t = (nxt - m) / L; pts.append((x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, (x2 - x1) / L, (z2 - z1) / L, nxt)); nxt += STEP
        m += L
    OFF = 9.0; layers = []; prev = {}
    for i, (x, z, u, v, m) in enumerate(pts):
        a = pts[max(0, i - 1)]; b = pts[min(len(pts) - 1, i + 1)]; du, dv = b[0] - a[0], b[1] - a[1]; l = math.hypot(du, dv) or 1; du /= l; dv /= l; cand = {-1: (OFF, 0.0)}
        for e, (d, s, su, sv) in near(x, z, 28).items():
            c = su * du + sv * dv
            for w, k in ((e * 2 + 1, c), (e * 2, -c)):
                if k < .1: continue
                cost = (d / 7) ** 2 * .5 + (1 - k) * 4 + (toll(w) - 1) * 2.2
                if cost < 14: cand[w] = (cost, s if w & 1 else length[e] - s)
        now = {}
        for w, (cost, s) in cand.items():
            best = None
            if i == 0: best = (cost, None)
            for p, (c0, s0, _) in prev.items():
                if w == -1 or p == -1: t = 0 if w == p else 12
                elif w == p: t = abs(s - s0 - STEP) * .12 if s >= s0 - 6 else None
                else:
                    r = reach(p).get(w)
                    if r is None: continue
                    m = length[p >> 1] - s0 + r[0] + s; t = abs(m - STEP) * .12 + (r[1] - r[0]) * .06
                if t is not None and (best is None or c0 + t + cost < best[0]): best = (c0 + t + cost, p)
            if best: now[w] = (best[0], s, best[1])
        layers.append(now); prev = now
    w = min(prev, key=lambda q: prev[q][0]); out = []
    for i in range(len(pts) - 1, -1, -1): c, s, p = layers[i][w]; out.append((pts[i], w, s)); w = p
    return out[::-1]

def thin(P, tol):
    if len(P) < 3: return P
    (x1, z1), (x2, z2) = P[0], P[-1]; dx, dz = x2 - x1, z2 - z1; q = dx * dx + dz * dz or 1e-9; k, bd = 0, tol
    for i in range(1, len(P) - 1):
        t = min(1, max(0, ((P[i][0] - x1) * dx + (P[i][1] - z1) * dz) / q)); d = math.hypot(x1 + dx * t - P[i][0], z1 + dz * t - P[i][1])
        if d > bd: k, bd = i, d
    return [P[0], P[-1]] if not k else thin(P[:k + 1], tol)[:-1] + thin(P[k:], tol)
ABC = '0123456789abcdefghijklmnopqrstuvwxyz'
area = head['area']
def inside(x, z):
    c = False; j = len(area) - 1
    for i in range(len(area)):
        ax, az = area[i]; bx, bz = area[j]
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax: c = not c
        j = i
    return c
def point(w, s):
    e = w >> 1; s = s if w & 1 else length[e] - s
    for q in segs[e]:
        if s <= q[4] + q[5] or q is segs[e][-1]: t = min(q[4], max(0, s - q[5])); return q[0] + q[2] * t, q[1] + q[3] * t
    return 0, 0

def chain(M):
    """The steps as pieces: lists of joined streets, and lines of points where there are none."""
    pieces = []; i = 0
    while i < len(M):
        w = M[i][1]
        if w < 0:
            j = i
            while j < len(M) and M[j][1] < 0: j += 1
            P = [M[k][0][:2] for k in range(i, j)]; pieces.append(('line', [(round(x, 1), round(z, 1)) for x, z in thin(P, 2 if any(inside(*q) for q in P) else 12)])); i = j; continue
        L = [w]; i += 1
        while i < len(M) and M[i][1] >= 0:
            if M[i][1] != L[-1]: L += between(L[-1], M[i][1])
            i += 1
        # a spur driven in and out again at once is noise at a corner, not a way
        k = 1
        while k < len(L):
            if L[k] == L[k - 1] ^ 1 and length[L[k] >> 1] < 25 and 1 < k < len(L) - 1 and L[k + 1] in exits(end(L[k - 2])): del L[k - 1:k + 1]; k = max(1, k - 1)
            else: k += 1
        pieces.append(('road', L))
    return pieces
def walk(pieces):
    """Points of the whole way every few metres: (x, z, metres)."""
    out = []; m = 0; last = None
    for kind, L in pieces:
        P = L if kind == 'line' else []
        if kind == 'road':
            for w in L:
                S = segs[w >> 1]; Q = [(q[0], q[1]) for q in S] + [(S[-1][0] + S[-1][2] * S[-1][4], S[-1][1] + S[-1][3] * S[-1][4])] if S else []; P += Q if w & 1 else Q[::-1]
        for p in P:
            if last: m += math.hypot(p[0] - last[0], p[1] - last[1])
            out.append((p[0], p[1], m)); last = p
    return out
def along(W, stops):
    """Metres along the way of each stop, in order: the best increasing choice."""
    best = [(0.0, None, 0.0)]; rows = []
    for x, z in stops:
        cand = []
        for (x1, z1, m1), (x2, z2, m2) in zip(W, W[1:]):
            L = m2 - m1
            if L < 1e-6: continue
            dx, dz = (x2 - x1) / L, (z2 - z1) / L; t = min(L, max(0, (x - x1) * dx + (z - z1) * dz)); d = math.hypot(x1 + dx * t - x, z1 + dz * t - z); side = (x - x1) * -dz + (z - z1) * dx
            if d < 60: cand.append((d + (7 if side < -1 else 0), m1 + t)) # stops stand on the right
        if not cand: cand = [(60 + min(math.hypot(q[0] - x, q[1] - z) for q in W), min(W, key=lambda q: math.hypot(q[0] - x, q[1] - z))[2])]
        cand = sorted(cand)[:14]; row = []
        for d, m in cand:
            b = min(((c + d + (0 if m >= m0 + 5 else 500 + (m0 - m)), i) for i, (c, _, m0) in enumerate(best)), default=(d, None)); row.append((b[0], b[1], m))
        rows.append(row); best = row
    i = min(range(len(best)), key=lambda q: best[q][0]); out = []
    for row in rows[::-1]: out.append(row[i][2]); i = row[i][1]
    out = out[::-1]
    for i in range(1, len(out)): out[i] = max(out[i], out[i - 1] + 1)
    return out
def fnv(s):
    h = 2166136261
    for c in s.encode(): h = (h ^ c) * 16777619 & 0xffffffff
    return h
def b36(v): s = ''; v = int(v); return '0' if not v else ''.join(reversed([ABC[(v // 36 ** i) % 36] for i in range(math.ceil(math.log(v + 1, 36)))]))

def rows(z, name): return csv.DictReader(io.TextIOWrapper(z.open(name), 'utf-8-sig'))
ways, report = [], []; bounds = head['bounds']
for f in FILES:
    op = opt('--op') or ('amb' if 'amb' in Path(f).name else 'tmb')
    with zipfile.ZipFile(f) as z:
        routes = {r['route_id']: r for r in rows(z, 'routes.txt') if r['route_type'] in ('3', '700', '702', '704')}; live = {r['service_id'] for r in rows(z, 'calendar_dates.txt') if r['exception_type'] == '1' and r['date'] >= '20261123'}
        cal = {r['service_id'] for r in rows(z, 'calendar.txt') if r.get('end_date', '') >= '20261123' and '1' in (r.get(d) for d in ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'))} if 'calendar.txt' in z.namelist() else set()
        trips = {t['trip_id']: t for t in rows(z, 'trips.txt') if t['route_id'] in routes and t['service_id'] in live | cal}
        stops = {s['stop_id']: xz(s['stop_lon'], s['stop_lat']) for s in rows(z, 'stops.txt')}; seq = collections.defaultdict(list)
        for r in rows(z, 'stop_times.txt'):
            if r['trip_id'] in trips: seq[r['trip_id']].append((int(r['stop_sequence']), r['stop_id']))
        pats = {}
        for t, q in seq.items():
            q.sort(); T = trips[t]; k = (T['route_id'], T['direction_id'], tuple(s for _, s in q)); pats.setdefault(k, collections.Counter())[T['shape_id']] += 1
        want = {c.most_common(1)[0][0] for c in pats.values()}; shapes = collections.defaultdict(list)
        for r in rows(z, 'shapes.txt'):
            if r['shape_id'] in want: shapes[r['shape_id']].append((int(r['shape_pt_sequence']), *xz(r['shape_pt_lon'], r['shape_pt_lat'])))
    done = {}
    for (rid, d, S), c in sorted(pats.items(), key=lambda q: (q[0][0], q[0][1], -sum(q[1].values()))):
        sh = c.most_common(1)[0][0]; P = [p[1:] for p in sorted(shapes[sh])] or [stops[s] for s in S]
        if sh not in done:
            if not any(inside(*p) for p in P[::3]): done[sh] = None
            else:
                M = match(P); pieces = chain(M); inner = [q for q in M if inside(q[0][0], q[0][1])]; ok = sum(q[1] >= 0 and legal(q[1]) for q in inner); off = collections.Counter()
                for q in inner:
                    if q[1] < 0 or not legal(q[1]): off[(round(q[0][0] / 60) * 60, round(q[0][1] / 60) * 60, 'none' if q[1] < 0 else 'against' if ONE[q[1] >> 1] and not q[1] & 1 else 'walking street')] += 1
                for q in inner:
                    if q[1] >= 0 and not legal(q[1]) and RANK[q[1] >> 1] < 7: AGAINST[q[1]].add(routes[rid]['route_short_name'])
                W = walk(pieces); true = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(P, P[1:])); done[sh] = (pieces, W, ok / max(1, len(inner)), off, true, sum(math.hypot(point(q[1], q[2])[0] - q[0][0], point(q[1], q[2])[1] - q[0][1]) for q in inner if q[1] >= 0) / max(1, sum(q[1] >= 0 for q in inner)))
        if not done[sh]: continue
        pieces, W, on, off, true, dist = done[sh]; m = along(W, [stops[s] for s in S]); p = []
        for kind, L in pieces:
            if kind == 'line': p.append([v for q in L for v in q]); continue
            p.append([L[0], ''.join(ABC[exits(end(a)).index(b)] for a, b in zip(L, L[1:]))])
        q = [round(v * 10) for v in m]; line = routes[rid]['route_short_name']; ways.append({'l': line, 'op': op, 'd': int(d or 0), 'k': b36(fnv(','.join(S))), 'n': len(S), 'on': round(on, 3), 'p': p, 's': [q[0]] + [b - a for a, b in zip(q, q[1:])]})
        gap = [min(math.hypot(w[0] - stops[s][0], w[1] - stops[s][1]) for w in W) for s in S]
        report.append({'line': line, 'op': op, 'dir': d, 'stops': len(S), 'trips': sum(c.values()), 'on': round(on, 4), 'off': [[*k, v * STEP] for k, v in off.most_common(6)], 'm': round(W[-1][2]), 'true': round(true), 'dist': round(dist, 1), 'pieces': len(pieces), 'shape': sh})
    print(op, len(pats), 'patterns', flush=True)
against = lanes()
(DATA / 'transit').mkdir(exist_ok=True); out = json.dumps({'n': n, 'ways': ways}, separators=(',', ':')); (DATA / 'transit/ways.json').write_text(out)
if REPORT: Path(REPORT).write_text(json.dumps(report))
import gzip; T = sum(r['trips'] * r['m'] for r in report); print(f"{len({(w['op'], w['l']) for w in ways})} lines, {len(ways)} ways, {len(out) // 1000} kB, {len(gzip.compress(out.encode())) // 1000} kB packed")
print(f"on streets a bus may use: {100 * sum(r['on'] * r['trips'] * r['m'] for r in report) / T:.2f} % of all metres driven inside the city; {sum(r['on'] > .97 for r in report)} of {len(report)} ways over 97 %; worst " + ', '.join(f"{r['line']}/{r['dir']} {r['on']:.2f}" for r in sorted(report, key=lambda r: r['on'])[:10]))
names = head['names']; print('against a one-way street, three lines or more, so a bus lane: ' + ', '.join(sorted({names[E[(w >> 1) * 8 + 2] - 1] for w in against if E[(w >> 1) * 8 + 2]})))
