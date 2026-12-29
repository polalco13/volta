"""All of Barcelona as boxes, out to about 13 km, and the land to 60 km, as three small files for src/horizon-worker.js. The game hides what stands in the cells it has built itself (src/cells.js).
   python horizon_extract.py heights heights.npz                (once: the ICGC's heights)
   python horizon_extract.py cataluna.osm.pbf cache.pkl         (once, some minutes)
   python horizon_extract.py extras cadastre.zip trees/ extras.pkl   (once: storeys from the Cadastre, the city's list of trees)
   python horizon.py cache.pkl public/data heights.npz extras.pkl <folder of the map's packs>    (about two minutes; add map | boxes | trees for one part only)
<folder of the map's packs> holds buildings.json and, for the whole city, outline.json: every box is told which cell the map's own house stands in, so that it goes in the same frame in which that house comes.
The heights are the true ones; inside the city horizon-worker.js lays the game's own land over them. With the word flat at the end the ride area lies flat at 0, for a game without slopes.
Every building becomes one or more turned boxes (centre, bearing, length, width, base, height, kind); rows of like houses join into one long box.
Files: hz-near (boxes within 3 km, trees), hz-far (boxes beyond), hz-map (roads, rails, parks, sea, heights). Each is JSON: a header and base64 of a deflated binary."""
import sys, os, json, math, pickle, time, zlib, base64
from collections import defaultdict
from multiprocessing import Pool
import numpy as np, shapely
from shapely.geometry import Polygon, LineString, MultiPolygon, box
from shapely.ops import unary_union, linemerge, polygonize
from shapely.strtree import STRtree
T0 = time.time()
def log(*a): print('%5.0fs' % (time.time() - T0), *a, flush=True)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city import LAT0, LON0, KX, KZ, SOUTH, WEST, NORTH, EAST, CITY, project as P
RIDE = (*P(NORTH, WEST), *P(SOUTH, EAST))           # the ride area of src/city.js
SHARED = 100                                         # the map builder's ground and buildings reach this far past it, flat
FINE = dict(barcelona=(-10400, -9700, 7000, 8300), vilafranca=(-7200, -7200, 7800, 7200))[CITY]                   # the detailed part: the whole municipality, Tibidabo, the chimneys of the Besos. The same numbers stand in src/cities/
CELL, NONE = 512, -9999                              # metres of a cell; the cell of a house that the map does not have
BOX = (-14000, -13000, 12000, 11000)                 # everything built
FAR = (-64000, -64000, 64000, 64000)                 # bare land
def out_of(r, x, z): return np.maximum(np.maximum(np.maximum(r[0] - x, x - r[2]), np.maximum(r[1] - z, z - r[3])), 0)
def pack(name): # the game's own map files
    b = b''.join(base64.b64decode(s) for s in json.load(open(name))); hl = int.from_bytes(b[4:8], 'little'); head = json.loads(b[8:8 + hl]); T = dict(float32='f4', uint32='u4', int32='i4', uint16='u2', int16='i2', uint8='u1')
    def get(k): t, o, n = head['sections'][k]; return np.frombuffer(b, '<' + T[t], n, 8 + hl + o)
    return head, get
# ---- the lie of the land. The ride area is flat at 0, so the real ground is let down to 0 at its rim: first by the height of the rim itself, which fades out with distance, then by an ease over the last few hundred metres
PADS = [(41.36440, 2.15250, 215, 30), (41.36340, 2.16600, 95, None), (41.42215, 2.11880, 60, 505), (41.41710, 2.11420, 30, None), (41.36370, 2.15080, 25, 30)]   # level ground for the stadium, the castle, the church and the towers: place, radius, height
CELLS = (25, 100, 500)
smooth = lambda t: (lambda k: k * k * (3 - 2 * k))(np.clip(t, 0, 1))
class Land:
    def __init__(s, f, table):                       # table: the ride area lies flat at 0, as in a game without slopes
        s.table = table
        from scipy.ndimage import map_coordinates, gaussian_filter
        D = np.load(f); s.near, s.nb, s.nc = D['near'], D['near_box'], float(D['near_cell']); s.far, s.fb, s.fc = D['far'], D['far_box'], float(D['far_cell']); s.near = np.maximum(s.near, 0); s.far = np.maximum(s.far, 0); s.soft = gaussian_filter(s.near, 9); s.mc = map_coordinates
        s.pads = []
        for la, lo, r, h in PADS: x, z = P(la, lo); s.pads.append((x, z, r, None)); q = float(s.true(np.array([x]), np.array([z]))[0]); s.pads[-1] = (x, z, r, q if h is None else h)
    def read(s, G, b, c, x, z): return s.mc(G, [(z - b[1]) / c, (x - b[0]) / c], order=1, mode='nearest')
    def true(s, x, z):
        h = s.read(s.near, s.nb, s.nc, x, z); rx, rz = np.clip(x, RIDE[0], RIDE[2]), np.clip(z, RIDE[1], RIDE[3]); base = s.read(s.soft, s.nb, s.nc, rx, rz); d = out_of(RIDE, x, z)
        m = smooth((z - RIDE[3] + 200) / 200) * smooth((x + 2700) / 500) * smooth((900 - x) / 400)      # Montjuic starts at the very rim: it must gain its height at once, or the castle would sink into it
        return np.maximum(h - base * (1 - smooth(d / (1100 * (1 - m) + 360 * m))), 0) * smooth((d - SHARED) / (320 * (1 - m) + 235 * m))
    def flat(s, x, z):
        if not s.table: return np.maximum(s.read(s.near, s.nb, s.nc, x, z), 0) # inside the city the worker lays the game's own land over it
        h = s.true(x, z)
        for px, pz, r, q in s.pads: h = h + (q - h) * (1 - smooth((np.hypot(x - px, z - pz) - r) / (r * .5 + 25)))
        return h * smooth((out_of(RIDE, x, z) - 10) / 110)
    def grids(s):
        def mesh(b, c): return np.meshgrid(np.arange(b[0], b[2] + 1, c, dtype=float), np.arange(b[1], b[3] + 1, c, dtype=float))
        X, Z = mesh(FAR, CELLS[2]); far = s.read(s.far, s.fb, s.fc, X, Z); far = np.where(far > 1.5, np.maximum(far - out_of(BOX, X, Z) ** 2 / 14.8e6, 0), -14)      # the earth is round: 40 km away 100 m of a hill are below the horizon
        X, Z = mesh(BOX, CELLS[1]); mid = s.flat(X, Z); k = smooth(np.minimum(np.minimum(X - BOX[0], BOX[2] - X), np.minimum(Z - BOX[1], BOX[3] - Z)) / 1200); mid = mid * k + s.read(np.maximum(far, 0), FAR, CELLS[2], X, Z) * (1 - k)
        X, Z = mesh(FINE, CELLS[0]); fine = s.flat(X, Z); k = smooth(np.minimum(np.minimum(X - FINE[0], FINE[2] - X), np.minimum(Z - FINE[1], FINE[3] - Z)) / 500); fine = fine * k + s.read(mid, BOX, CELLS[1], X, Z) * (1 - k); s.G = (fine, mid, far); return s.G
def sea(D): # the side of the coast that holds a point far out
    if CITY != 'barcelona': return Polygon()   # no coast within BOX; what is seen from high up is in the far heights
    L = [LineString(c) for c in D['coast'] if len(c) > 1]; b = box(*BOX).buffer(400, join_style=2); g = unary_union([linemerge(L), b.exterior]); out = [p for p in polygonize(g) if p.contains(shapely.Point(8000, 8000)) or p.contains(shapely.Point(3500, 2000))]; return unary_union(out)
# ---- buildings
SMALL = {'garage', 'garages', 'shed', 'outbuilding', 'service', 'hut', 'greenhouse', 'carport'}
HOUSE = {'house', 'semidetached_house', 'detached', 'terrace', 'bungalow', 'maisonette'}
SHEDS = {'industrial', 'warehouse', 'retail', 'supermarket', 'hangar', 'depot', 'sports_centre', 'train_station', 'stadium', 'grandstand', 'roof'}
# kinds: 0 low town house 1 villa with a tiled roof 2 flats, flat roof 3 office, pale flat roof 4 glass tower 5 shed 6 church 7 residential tower
def cut(job): # a crooked footprint as a few boxes along its main wall
    co, ang, tol = job; c, s = math.cos(ang), math.sin(ang); p = co @ np.array([[c, -s], [s, c]]); lo, hi = p.min(0), p.max(0); st = max(1.5, min(6, max(hi - lo) / 40)); nx, ny = [max(1, int(math.ceil(v / st))) for v in hi - lo]
    gx = lo[0] + (np.arange(nx) + .5) * st; gy = lo[1] + (np.arange(ny) + .5) * st; X, Y = np.meshgrid(gx, gy); g = shapely.contains_xy(Polygon(p).buffer(0), X, Y); tot = g.sum(); out = []; g = g.copy()
    while tot and g.sum() > tol * tot and len(out) < 7:
        best = (0,); H = np.zeros(nx, int)
        for y in range(ny): # largest rectangle under a histogram
            H = np.where(g[y], H + 1, 0); stk = []
            for x in range(nx + 1):
                h = H[x] if x < nx else 0; s0 = x
                while stk and stk[-1][1] >= h:
                    s0, hh = stk.pop(); a = hh * (x - s0)
                    if a > best[0]: best = (a, s0, x, y - hh + 1, y + 1)
                stk.append((s0, h))
        a, x0, x1, y0, y1 = best
        if a * st * st < 18: break
        g[y0:y1, x0:x1] = False; u, v = lo[0] + (x0 + x1) / 2 * st, lo[1] + (y0 + y1) / 2 * st; out.append((u * c - v * s, u * s + v * c, ang, (x1 - x0) * st, (y1 - y0) * st))
    return out
def houses_of(folder): # the map's own houses: outlines, and the cell of each one's middle
    h, get = pack(os.path.join(folder, 'buildings.json')); at, xy, rings = get('ring.at'), get('ring.xy').reshape(-1, 2).astype(float), get('rings'); first = rings[:-1]; a, b = at[first].astype(int), at[first + 1].astype(int); n = b - a; ix = np.repeat(np.arange(len(a)), n + 1); co = np.concatenate([np.vstack([xy[i:j], xy[i:i + 1]]) for i, j in zip(a, b)]); P = shapely.polygons(shapely.linearrings(co, indices=ix)); mid = np.column_stack([np.add.reduceat(xy[:, 0], at[:-1].astype(int))[first] / n, np.add.reduceat(xy[:, 1], at[:-1].astype(int))[first] / n]); return P, np.floor(mid / CELL).astype(int)
def cells_of(C, ok, folder): # which cell of the game each building goes with: that of the map's house in the same place, or its own cell inside the city, or none
    P, cell = houses_of(folder); own = np.full((len(C), 2), NONE); i = np.where(ok)[0]; pt = shapely.points(C[i]); t = STRtree(P); a, b = t.query(pt, predicate='dwithin', distance=4.0); own[i[a]] = cell[b]; f = os.path.join(folder, 'outline.json'); town = Polygon(json.load(open(f))['ring']).buffer(0) if os.path.exists(f) else box(*RIDE); bare = own[i, 0] == NONE; inn = shapely.contains_xy(town, C[i, 0], C[i, 1]); q = i[bare & inn]; own[q] = np.floor(C[q] / CELL).astype(int); log('in the map', len(np.unique(a)), 'only here, inside the city', len(q), 'outside', (bare & ~inn).sum()); return own
def boxes(D, X, folder):
    B = D['b'] + [(*p[:3], 'part', p[4], p[5], p[6], p[7]) for p in D['parts']]; n0 = len(D['b']); poly = shapely.polygons([shapely.linearrings(b[6]) for b in B]); poly = np.where(shapely.is_valid(poly), poly, shapely.buffer(poly, 0)); A = shapely.area(poly); C = shapely.get_coordinates(shapely.centroid(poly)) if not shapely.is_empty(poly).any() else np.array([shapely.get_coordinates(shapely.centroid(p))[0] if not p.is_empty else (1e6, 1e6) for p in poly])
    ok = (A > 30) & (out_of(BOX, *C.T) == 0); cen = shapely.points(C); log('buildings', len(B)); df = out_of(FINE, *C.T); ok &= ~((df > 0) & (A < 45))
    kind = [b[3] for b in B]; ok &= ~np.array([k in SMALL for k in kind]); hh = np.array([b[0] or (b[1] or 0) * 3.15 + (1.5 if b[1] else 0) for b in B], float); base = np.array([b[2] or 0 for b in B], float)
    # where parts are drawn, the whole outline is left out
    isp = np.arange(len(B)) >= n0; ok &= ~(isp & (hh < 12)); pi = np.where(isp & ok)[0]; oi = np.where(~isp & ok & (A > 150))[0]; to = STRtree(poly[oi]); a, b = to.query(cen[pi], predicate='within'); cov = np.zeros(len(oi)); np.add.at(cov, b, A[pi][a]); mh = np.zeros(len(oi)); np.maximum.at(mh, b, hh[pi][a]); gone = (cov > .55 * A[oi]); ok[oi[gone]] = False; keep = np.zeros(len(pi), bool); keep[a[gone[b]]] = True; ok[pi[~keep]] = False; log('outlines replaced by parts', gone.sum())
    # storeys from the Cadastre, inside the city: the mean over the parts that stand in the outline, by area
    F = X['floors']; pt = shapely.points(F[:, 2], F[:, 3]); a, b = STRtree(pt).query(poly, predicate='contains'); w = np.zeros(len(B)); v = np.zeros(len(B)); m = F[b, 0] > 0; np.add.at(w, a[m], F[b[m], 1]); np.add.at(v, a[m], F[b[m], 1] * F[b[m], 0]); got = (w > .3 * A) & (hh < 2.5); hh = np.where(got, v / np.maximum(w, 1e-6) * 3.15 + .8, hh); log('heights from the Cadastre', (got & ok).sum(), 'still without', (ok & (hh < 2.5)).sum())
    # unknown heights: like the neighbours of the same sort, else by age of the district
    sort = np.array([0 if k in HOUSE else 1 if k in SHEDS else 2 for k in kind]); known = ok & (hh > 2.5) & (hh < 45) & ~isp; cell = lambda s: (np.floor(C[:, 0] / s).astype(int) + 200) * 1000 + np.floor(C[:, 1] / s).astype(int) + 300; est = np.zeros(len(B))
    for s in (900, 260):
        k = cell(s) * 4 + sort; o = np.where(known)[0]; o = o[np.argsort(k[o], kind='stable')]; u, i, c = np.unique(k[o], return_index=True, return_counts=True); med = {a: np.median(hh[o[j:j + m]]) for a, j, m in zip(u, i, c) if m >= 4}; est = np.array([med.get(a, e) for a, e in zip(k, est)])
    dc = np.hypot(C[:, 0], C[:, 1] + 600); rng = np.random.default_rng(7); jit = rng.random(len(B)); inner = np.clip(1.4 - dc / 9000, 0, 1); dflt = np.where(sort == 0, 6.5 + 2 * inner, np.where(sort == 1, 8, np.where(A > 900, 9 + 9 * inner, np.where(A > 160, 9 + 9 * inner, 6.4 + 4.4 * inner)))); est = np.where(est > 0, est, dflt); hh = np.where(hh > 2.5, hh, est * (.9 + .2 * jit)); hh = np.minimum(hh, 250)
    ix = np.where(ok)[0]; env = shapely.oriented_envelope(poly[ix]); good = shapely.get_type_id(env) == 3; ix, env = ix[good], env[good]; q = shapely.get_coordinates(env).reshape(-1, 5, 2); e1, e2 = q[:, 1] - q[:, 0], q[:, 2] - q[:, 1]; l1, l2 = np.hypot(*e1.T), np.hypot(*e2.T); sw = l2 > l1; L = np.where(sw, l2, l1); Wd = np.where(sw, l1, l2); e = np.where(sw[:, None], e2, e1); ang = np.arctan2(e[:, 1], e[:, 0]) % math.pi; mid = (q[:, 0] + q[:, 2]) / 2; fill = A[ix] / np.maximum(L * Wd, 1)
    near = df[ix] == 0; crook = (fill < .78) & (A[ix] > np.where(near, 130, 420)) & (L > 11); R = np.column_stack([mid, ang, L * np.where(crook, 1, np.sqrt(np.clip(fill, .5, 1))), Wd * np.where(crook, 1, np.sqrt(np.clip(fill, .5, 1)))]); log('crooked', crook.sum())
    jobs = []
    for i in np.where(crook)[0]: # along the longest wall
        co = B[ix[i]][6][:-1].astype(float); dd = np.roll(co, -1, 0) - co; a = np.arctan2(dd[:, 1], dd[:, 0]) % (math.pi / 2); w = np.hypot(*dd.T); h, _ = np.histogram(a, 45, (0, math.pi / 2), weights=w); m = h.argmax(); s = (a >= m * math.pi / 90) & (a <= (m + 1) * math.pi / 90); jobs.append((co, float((a[s] * w[s]).sum() / max(w[s].sum(), 1e-6)), .1 if near[i] else .2))
    with Pool() as p: cuts = p.map(cut, jobs, 200)
    rows = [np.column_stack([R[~crook], ix[~crook]])]; extra = [(*(r if r[3] >= r[4] else (r[0], r[1], (r[2] + math.pi / 2) % math.pi, r[4], r[3])), ix[i]) for i, c in zip(np.where(crook)[0], cuts) for r in c]; rows.append(np.array(extra)); R = np.vstack(rows); src = R[:, 5].astype(int); R = R[:, :5]; log('boxes', len(R))
    def kd(i, w):
        k, h, a = kind[i], hh[i], A[i]
        if k in ('church', 'cathedral', 'chapel') and h < 45: return 6
        if h > 40: return 4 if (k in ('office', 'commercial', 'part', 'hotel') and dc[i] < 9500 and (i * 7919 % 10 < 7)) else 7
        if k in SHEDS or (k in ('yes', 'part') and a > 1500 and h < 12): return 5
        if k in ('office', 'commercial', 'hospital', 'university', 'hotel', 'school', 'college') or a > 1500: return 3
        if k == 'apartments' or h > 11 or a > 500: return 2      # flats with a flat roof of red tiles
        return 1 if k in ('house', 'detached', 'semidetached_house') and a > 90 else 0
    K = np.array([kd(i, w) for i, w in zip(src, R[:, 4])]); own = cells_of(C, ok, folder); return R, hh[src], base[src], K, A[src], own[src]
def rows_of(R, h, b, K, A, own, slack): # like houses side by side, of the same cell, become one long box
    lowish = (K < 2) & (R[:, 3] < 40); i0 = np.where(lowish)[0]; g = np.arange(len(R))
    def find(a):
        while g[a] != a: g[a] = g[g[a]]; a = g[a]
        return a
    pts = shapely.points(R[i0, 0], R[i0, 1]); t = STRtree(pts); a, c = t.query(pts, predicate='dwithin', distance=17.0); m = a < c; a, c = i0[a[m]], i0[c[m]]
    # houses are deeper than wide as often as not: try both ways of lying side by side
    da = np.abs((R[a, 2] - R[c, 2] + math.pi / 4) % (math.pi / 2) - math.pi / 4); v = R[c, :2] - R[a, :2]; ca, sa = np.cos(R[a, 2]), np.sin(R[a, 2]); u, w = np.abs(v[:, 0] * ca + v[:, 1] * sa), np.abs(-v[:, 0] * sa + v[:, 1] * ca); turn = np.abs((R[a, 2] - R[c, 2] + math.pi / 2) % math.pi - math.pi / 2) > math.pi / 4; Lc, Wc = np.where(turn, R[c, 4], R[c, 3]), np.where(turn, R[c, 3], R[c, 4])
    side = (np.abs(w - (R[a, 4] + Wc) / 2) < slack) & (u < 2 + slack) & (np.abs(R[a, 3] - Lc) < 2.5 + slack); end = (np.abs(u - (R[a, 3] + Lc) / 2) < slack) & (w < 1.5 + slack) & (np.abs(R[a, 4] - Wc) < 2.5 + slack); good = (da < .14) & (np.abs(h[a] - h[c]) < 2.6) & (side | end) & (K[a] == K[c]) & (own[a] == own[c]).all(1)
    for x, y in zip(a[good], c[good]): x, y = find(x), find(y); g[y] = x
    root = np.array([find(i) for i in range(len(g))]); o = np.argsort(root, kind='stable'); _, st, n = np.unique(root[o], return_index=True, return_counts=True); out = []
    co = lambda r: np.array([(r[0] + sx * r[3] / 2 * math.cos(r[2]) - sy * r[4] / 2 * math.sin(r[2]), r[1] + sx * r[3] / 2 * math.sin(r[2]) + sy * r[4] / 2 * math.cos(r[2])) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for s, m in zip(st, n):
        I = o[s:s + m]
        if m == 1: out.append((*R[I[0]], h[I[0]], b[I[0]], K[I[0]], *own[I[0]])); continue
        # split where the row bends
        def join(I, depth=0):
            p = np.vstack([co(R[i]) for i in I]); a0 = R[I[0], 2]; best = None
            for t in (a0, a0 + math.pi / 2):
                c, s = math.cos(t), math.sin(t); x = p[:, 0] * c + p[:, 1] * s; y = -p[:, 0] * s + p[:, 1] * c; L, W = np.ptp(x), np.ptp(y)
                if best is None or L * W < best[0]: best = (L * W, t, (x.min() + x.max()) / 2, (y.min() + y.max()) / 2, L, W)
            ar, t, x, y, L, W = best; full = (R[I, 3] * R[I, 4]).sum()
            if full < (.86 if slack < 1 else .74) * ar and len(I) > 1 or L > 130:
                c, s = math.cos(t), math.sin(t); q = R[I, 0] * c + R[I, 1] * s; k = np.argsort(q); I = np.array(I)[k]; h2 = len(I) // 2; join(I[:h2], depth + 1); join(I[h2:], depth + 1); return
            if W > L: t, x, y, L, W = t + math.pi / 2, y, -x, W, L
            c, s = math.cos(t), math.sin(t); out.append((x * c - y * s, x * s + y * c, t % math.pi, L, W, h[I].mean(), 0, K[I[0]], *own[I[0]]))
        join(I)
    return np.array(out)
# ---- writing
class Out:
    def __init__(s): s.head = {}; s.parts = []; s.n = 0
    def put(s, k, a): a = np.ascontiguousarray(a); s.head[k] = [a.dtype.name, s.n, int(a.size)]; b = a.tobytes(); b += b'\0' * (-len(b) % 4); s.parts.append(b); s.n += len(b)
    def save(s, name, **more):
        c = zlib.compressobj(9, zlib.DEFLATED, -15, 9); z = c.compress(b''.join(s.parts)) + c.flush(); f = os.path.join(OUT, name + '.json'); json.dump(dict(sections=s.head, **more, data=base64.b64encode(z).decode()), open(f, 'w'), separators=(',', ':')); log(name, 'raw %.2f MB, file %.2f MB' % (s.n / 1e6, os.path.getsize(f) / 1e6))
split = lambda a: np.concatenate([(a & 255).astype(np.uint8), (a >> 8).astype(np.uint8)])
def put_boxes(O, Q, tile, unit, extent): # tile by tile, sorted by x so that steps are small; big ones are found by the worker
    tx, tz = np.floor((Q[:, 0] - BOX[0]) / tile).astype(int), np.floor((Q[:, 1] - BOX[1]) / tile).astype(int); x = np.round((Q[:, 0] - BOX[0] - tx * tile) / unit).astype(int); z = np.round((Q[:, 1] - BOX[1] - tz * tile) / unit).astype(int); key = tz * 1000 + tx; o = np.lexsort((x, key)); Q, x, z, key = Q[o], x[o], z[o], key[o]; u, st, n = np.unique(key, return_index=True, return_counts=True); dx = np.diff(x, prepend=0); dx[st] = x[st]
    O.put('tile', np.column_stack([u % 1000, u // 1000, n]).astype(np.uint16)); O.put('x', split(dx) if unit < 1 else np.minimum(dx, 255).astype(np.uint8)); O.put('z', split(z)); O.put('a', (np.round(Q[:, 2] / math.pi * 180).astype(int) % 180).astype(np.uint8)); lu = .5 if unit < 1 else 1
    O.put('l', np.clip(np.round(Q[:, 3] / lu), 1, 65535).astype(np.uint16).view(np.uint8).reshape(-1, 2).T.copy()); O.put('w', np.clip(np.round(Q[:, 4] / lu), 1, 65535).astype(np.uint16).view(np.uint8).reshape(-1, 2).T.copy()); O.put('h', np.clip(np.where(Q[:, 5] < 40, np.round(Q[:, 5] * 2), 80 + np.round((Q[:, 5] - 40) / 1.25)), 4, 255).astype(np.uint8)); O.put('b', np.clip(np.round(Q[:, 6] / 2), 0, 255).astype(np.uint8)); px, pz = BOX[0] + (key % 1000) * tile + x * unit, BOX[1] + (key // 1000) * tile + z * unit; dc, dr = Q[:, 8] - np.floor(px / CELL), Q[:, 9] - np.floor(pz / CELL); near1 = (np.abs(dc) < 1.5) & (np.abs(dr) < 1.5); log('boxes too far from their cell', ((Q[:, 8] != NONE) & ~near1).sum()); code = np.where(near1, dc + 1 + 3 * (dr + 1), np.where(Q[:, 8] == NONE, 9, 4)); O.put('k', (Q[:, 7].astype(int) | code.astype(int) << 4).astype(np.uint8)); # the kind, and above it which of the nine cells round the box its house belongs to; 9: none
    return dict(tile=tile, unit=unit, lu=lu, n=len(Q))
def zig(L): # polylines in whole metres: first point in 16 bits, then steps as 7 bit groups
    s, f, n = bytearray(), [], []
    for l in L:
        q = np.round(l - np.array(BOX[:2]) + 0).astype(int); k = np.concatenate([[True], (np.diff(q, axis=0) != 0).any(1)]); q = q[k]
        if len(q) < 2: q = np.vstack([q, q + 1])
        f.append(np.clip(q[0], 0, 65535)); n.append(len(q))
        for v in np.diff(q, axis=0).reshape(-1):
            v = int(v); v = v * 2 if v >= 0 else -v * 2 - 1
            while v > 127: s.append(v & 127 | 128); v >>= 7
            s.append(v)
    return np.array(f, np.uint16), np.array(n, np.uint16), np.frombuffer(bytes(s), np.uint8)
split32 = lambda a: np.concatenate([((a >> s) & 255).astype(np.uint8) for s in (0, 8)])
def put_hills(O, G): # quarter metres, each as the step from its western neighbour
    for k, g in zip(('hill.fine', 'hill.mid', 'hill.far'), G): q = np.round((g + 20) * 4).astype(int); d = np.diff(q, axis=1, prepend=0); O.put(k, split32((np.where(d >= 0, d * 2, -d * 2 - 1)).ravel()))
def put_lines(O, k, L, cls): f, n, s = zig(L); O.put(k + '.first', f.T.copy()); O.put(k + '.n', n); O.put(k + '.step', s); O.put(k + '.c', np.array(cls, np.uint8)); log(k, len(L), 'lines', int(n.sum()), 'points')
def polys(g): return [] if g.is_empty else [g] if g.geom_type == 'Polygon' else [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def lines(g): return [] if g.is_empty else [g] if g.geom_type == 'LineString' else [p for q in getattr(g, 'geoms', []) for p in lines(q)]
near = lambda g: g.intersects(FB)
FB = box(*FINE); ALL = box(*BOX)
def the_map(D, G):
    O = Out(); put_hills(O, G); SEA = sea(D); log('sea km2', SEA.area / 1e6)
    # roads, joined end to end by class
    G = defaultdict(list)
    for c, lanes, one, br, name, p in D['r']:
        if c == 7 and (len(p) < 2 or np.hypot(*np.diff(p, axis=0).T).sum() < 70 or out_of(FINE, *p.mean(0)) > 0): continue
        G[(c, min(int(lanes), 6) if c < 4 else 0, one, br)].append(LineString(p))
    L, cls = [], []; TH = unary_union([SEA, *[LineString(p) for t, w, n, p in D['ww'] if t == 'river']])
    for (c, lanes, one, br), g in sorted(G.items()):
        for l in lines(linemerge(g)) if len(g) > 1 else g:
            for q in lines(l.intersection(ALL)):
                f = near(q); over = br and q.intersects(TH)
                if q.length < (12 if f else 45): continue
                q = q.simplify(.9 if f else 5); L.append(np.array(q.coords)); w = {0: 15, 1: 13, 2: 10.5, 3: 9.5, 4: 7.6, 5: 7.2, 6: 7, 7: 4.4}[c] * (.72 if one and c < 4 else 1); w = max(w, lanes * 3.2); cls.append(c | (8 if one else 0) | (16 if over else 0) | min(7, max(0, round((w - 4) / 2.4))) << 5)
    put_lines(O, 'road', L, cls)
    L = []; R = [LineString(p) for t, br, sv, p in D['rail'] if sv not in ('siding', 'yard') or out_of(FINE, *p.mean(0)) == 0]
    for l in lines(linemerge(R)):
        for q in lines(l.intersection(ALL)):
            if q.length > 60: L.append(np.array(q.simplify(1.5 if near(q) else 7).coords))
    put_lines(O, 'rail', L, [0] * len(L))
    # land and water: class numbers are used by the worker, later ones are painted over earlier ones
    CL = dict(industrial=1, commercial=1, retail=1, construction=1, brownfield=1, railway=1, parking=1, port=1, apron=1, runway=1, taxiway=1, quarry=10, bare_rock=10, beach=10, sand=10, farmland=2, meadow=2, vineyard=2, plant_nursery=2, greenhouse_horticulture=2, golf_course=3, park=3, recreation_ground=3, common=3, village_green=3, grass=3, garden=3, cemetery=3, grave_yard=3, grassland=5, allotments=4, orchard=4, heath=5, scrub=5, wetland=5, pitch=6, track=6, wood=7, forest=7, water=8, basin=8, dock=8, marina=8); S = defaultdict(list)
    for k, name, o, inn in D['a']:
        if k not in CL: continue
        p = Polygon(o, [i for i in inn if len(i) > 3]); p = p if p.is_valid else p.buffer(0); f = near(p)
        if p.area < (350 if f else 5000) or (k == 'garden' and p.area < 2500): continue
        c = CL[k]
        S[c].append(p)
    S[9] = [SEA]
    L, cls = [], []
    for c in sorted(S, key=lambda c: 6.5 if c == 10 else c):
        g = unary_union(S[c]).intersection(ALL)
        if c == 3: g = g.difference(unary_union(S[7]).buffer(-3))
        if c != 9: g = g.difference(SEA)
        for p in polys(g):
            f = near(p); q = p.simplify(1.3 if f and c != 9 else 2 if c == 9 else 7 if c < 8 else 5)
            for z, r in enumerate([q.exterior, *q.interiors]):
                a = Polygon(r).area
                if a > (300 if f else 4000): L.append(np.array(r.coords)[:-1]); cls.append(c | (16 if z else 0))
    put_lines(O, 'area', L, cls); O.save('hz-map', box=BOX, fine=FINE, ride=RIDE, far=FAR, cells=CELLS)
def put_trees(O, D, X): # on a 2 m grid, west to east, the ride area included: from the air the game's own trees end too soon
    from scipy.spatial import cKDTree; t, c = np.array(D['t']), X['trees']; t = np.vstack([c, t[cKDTree(c).query(t)[0] > 4]]);   # the city's list first, then what else is mapped
    t = t[out_of(FINE, *t.T) == 0]; q = np.round((t - np.array(FINE[:2])) / 2).astype(int); q = np.unique(q[:, 0] * 65536 + q[:, 1]); O.put('tree.d', split(np.minimum(np.diff(q // 65536, prepend=0), 65535))); O.put('tree.z', split(q % 65536)); log('trees', len(q))
if __name__ == '__main__':
    OUT = sys.argv[2]; D = pickle.load(open(sys.argv[1], 'rb')); X = pickle.load(open(sys.argv[4], 'rb')); log('loaded'); folder = sys.argv[5]; want = sys.argv[6:]; want += [] if set(want) - {'flat'} else ['map', 'boxes']
    if 'map' in want: the_map(D, Land(sys.argv[3], 'flat' in want).grids())
    if 'boxes' in want:
        R, h, b, K, A, own = boxes(D, X, folder); f = out_of(FINE, R[:, 0], R[:, 1]) == 0
        for name, m, sl, tile, unit in (('hz-near', f, .8, 1024, .5), ('hz-far', ~f, 2.5, 512, 2)):
            Q = rows_of(R[m], h[m], b[m], K[m], A[m], own[m], sl); log(name, m.sum(), '->', len(Q), 'boxes', 'kinds', np.bincount(Q[:, 7].astype(int)))
            if name == 'hz-far': Q = Q[Q[:, 3] * Q[:, 4] > 55]
            O = Out(); more = put_boxes(O, Q, tile, unit, BOX)
            if name == 'hz-near':
                put_trees(O, D, X)
            O.save(name, box=BOX, **more)
    elif 'trees' in want: # only the trees anew, the boxes as they are
        J = json.load(open(os.path.join(OUT, 'hz-near.json'))); B = zlib.decompress(base64.b64decode(J.pop('data')), -15); O = Out()
        for k, (t, o, n) in J.pop('sections').items():
            if not k.startswith('tree.'): O.put(k, np.frombuffer(B, {'B': np.uint8, 'H': np.uint16}.get(t, t), n, o))
        put_trees(O, D, X); O.save('hz-near', **J)
