"""Roofs, true heights and trees of a town from the laser scan of the ICGC (LiDAR Territorial, 2021 to 2023, CC BY 4.0). See docs/CITIES.md.
usage: CITY=vilafranca python tools/town_scan.py cut <work folder> <folder with .laz tiles> ...     reads the tiles once and keeps what lies on houses, streets and trees (a minute)
                                                 fit <work folder>     cuts each roof into planes (three minutes)
                                                 roofs <work folder>   writes <data>/roofs.json, which src/roofs.js reads
                                                 trees <work folder> <osm.pkl>   writes <data>/trees.json, which src/green/measured.js reads. Again after benches, lamps or rooms have moved
                                                 kerbs         thick trunks step back from the kerb on the strips of the avenue; `trees` does it at its end
"""
import json, os, pickle, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, str(Path(__file__).resolve().parent))   # python -I leaves it out
import city, land

X0, Z0, STEP = -3584, -3584, .5   # the raster that says which house a point lies on
SIDE = 14336


class Town:
    """The houses of the cells: number, rings, columns, and the cell each one belongs to."""
    def __init__(s):
        s.gid, s.rings, s.col, s.cell, s.local = [], [], {k: [] for k in ('h', 'mh', 'rh', 'roof', 'plot', 'year', 'lm', 'mat', 'use')}, [], []
        for f in sorted((city.DATA / 'cells').glob('*_*.json')):
            if f.name.endswith('.street.json'): continue
            head, get = land.pack(f); at, xy, rings = get('ring.at'), get('ring.xy').reshape(-1, 2).astype(float), get('rings')
            for i in range(head['own']):
                s.gid.append(int(get('gid')[i])); s.rings.append([xy[at[j]:at[j + 1]] for j in range(rings[i], rings[i + 1])]); s.cell.append(f.stem); s.local.append(i)
                for k in s.col: s.col[k].append(get(k)[i])
        s.col = {k: np.array(v) for k, v in s.col.items()}; s.n = len(s.gid); s.mid = np.array([r[0].mean(0) for r in s.rings]); s.gid = np.array(s.gid)

    def raster(s, only=None):
        """Which house (index + 1) stands on each half metre."""
        im = Image.new('I', (SIDE, SIDE)); d = ImageDraw.Draw(im); ink = lambda r: [tuple(p) for p in (r - [X0, Z0]) / STEP - .5]
        for i, R in enumerate(s.rings):
            if only is not None and not only[i]: continue
            d.polygon(ink(R[0]), fill=i + 1)
            for r in R[1:]: d.polygon(ink(r), fill=0)
        return np.asarray(im, np.int32)


def cut(out, folders):
    import laspy
    from pyproj import Transformer
    to_map = Transformer.from_crs(25831, 4326, always_xy=True); out = Path(out); out.mkdir(parents=True, exist_ok=True)
    town = Town(); R = town.raster(); L = land.load(city.DATA / 'land.json'); near = np.asarray(Image.fromarray((R > 0).astype(np.uint8) * 255).resize((SIDE // 16, SIDE // 16), Image.Resampling.BOX)) > 0
    near = np.asarray(Image.fromarray(near.astype(np.uint8)).resize((SIDE // 16, SIDE // 16))); from scipy.ndimage import binary_dilation; near = binary_dilation(near, iterations=6)   # within 50 m of a house
    for f in sorted(q for d in folders for q in Path(d).glob('*.laz')):
        roof, soil, leaf = [], [], []
        with laspy.open(f) as s:
            for c in s.chunk_iterator(4_000_000):
                c = c[np.asarray(c.return_number) == 1]; k = np.asarray(c.classification); lon, lat = to_map.transform(np.asarray(c.x), np.asarray(c.y)); x, z = city.project(lat, lon); y = np.asarray(c.z); up = np.asarray(c.Distance) / 1000
                i, j = ((x - X0) / STEP).astype(int), ((z - Z0) / STEP).astype(int); ok = (i >= 0) & (j >= 0) & (i < SIDE) & (j < SIDE); b = np.zeros(len(x), int); b[ok] = R[j[ok], i[ok]]; close = np.zeros(len(x), bool); close[ok] = near[j[ok] // 16, i[ok] // 16]
                r, g, bl, n = (np.asarray(getattr(c, q)).astype(float) / 257 for q in ('red', 'green', 'blue', 'nir')); lush = (n - r) / (n + r + 1)
                m = (b > 0) & np.isin(k, (1, 6, 12, 76, 77)) & (up > 1.8); roof.append(np.column_stack([b, x, y, z, k, r, g, bl, n])[m].astype(np.float64))
                m = close & np.isin(k, (2, 8)) & (b == 0); m &= np.arange(len(m)) % 3 == 0; soil.append(np.column_stack([x, y, z])[m])
                m = close & (b == 0) & (up > 1.2) & (np.isin(k, (3, 4, 5)) | (k == 12) & (lush > .16)); leaf.append(np.column_stack([x, y, z, up, k, lush, r, g, bl])[m])
        roof, soil, leaf = (np.concatenate(q) for q in (roof, soil, leaf)); np.savez(out / f'cut-{f.stem}.npz', roof=roof.astype(np.float32), soil=soil.astype(np.float32), leaf=leaf.astype(np.float32)); print(f.stem, 'on roofs', len(roof), 'ground', len(soil), 'leaves', len(leaf), flush=True)


# ---------- a roof as planes: the plan is halved by straight lines, again and again, and every piece is one plane
CAP, WORTH, LEAST, LEAVES = .5, 2.2, 5., 7   # metres from which a miss counts the same; what a cut has to be worth, in m2 of roof no longer missed by CAP; smallest piece, m2; most pieces


def flat(q, r=.12):
    """The level at which most of the points lie."""
    n, e = np.histogram(q, np.arange(q.min() - .2, q.max() + .4, .1)); n = np.convolve(n, np.ones(3), 'same'); m = e[n.argmax()] + .05; k = abs(q - m) < .2
    return np.median(q[k]) if k.any() else m


def plane(P, q):
    A = np.column_stack([P, np.ones(len(q))]); return np.linalg.lstsq(A, q, rcond=None)[0]


def sheets(P, q, rng, most=8):
    """The planes that hold most points, the biggest first: RANSAC, each time without the points already taken."""
    out, left = [], np.arange(len(q))
    while len(out) < most and len(left) > max(12, .04 * len(q)):
        p, h = P[left], q[left]; tries = []
        for i in rng.integers(len(h), size=120):
            near = np.flatnonzero((abs(p - p[i]).max(1) < 2) & (abs(h - h[i]) < 1.6))
            if len(near) < 6: continue
            m = plane(p[j := np.r_[i, rng.choice(near, 6)]], h[j])
            if np.hypot(m[0], m[1]) < 1: tries.append(m)
        if not tries: break
        T = np.array(tries); m = T[(abs(h[:, None] - p @ T[:, :2].T - T[:, 2]) < .12).sum(0).argmax()]
        for _ in range(3):
            k = abs(h - p @ m[:2] - m[2]) < .15
            if k.sum() < 6: break
            m = plane(p[k], h[k])
        k = abs(h - p @ m[:2] - m[2]) < .2
        if k.sum() < max(8, .03 * len(q)) or np.hypot(m[0], m[1]) > 1.1: break
        out.append(m); left = left[~k]
    return out


def axes(R):
    """The directions of the walls, the longest first, and those across them."""
    e = np.roll(R, -1, 0) - R; l = np.hypot(*e.T); a = np.degrees(np.arctan2(e[:, 1], e[:, 0])) % 90; out = []
    while l.sum() > 0 and len(out) < 3:
        k = l.argmax(); near = abs((a - a[k] + 45) % 90 - 45) < 8
        if l[near].sum() < 2 or out and l[near].sum() < 3: break
        out.append(a[k] + np.average((a[near] - a[k] + 45) % 90 - 45, weights=l[near])); l[near] = 0
    return [np.radians(v + t) for v in out for t in (0, 90)]


def carve(P, q, R, rng, per):
    """P: x, z of the points, q: their heights, per: m2 a point stands for. -> tree of cuts [nx, nz, d, left, right] (left: nx x + nz z > d) with planes [a, b, c] at its ends"""
    S = sheets(P, q, rng); lines = [(np.cos(a), np.sin(a)) for a in axes(R)]; ridge = []
    for i in range(len(S)):
        for j in range(i):
            n = S[i][:2] - S[j][:2]; l = np.hypot(*n)
            if l > .12: ridge.append((*(n / l), (S[j][2] - S[i][2]) / l))
    def best(k):
        """The one plane that suits these points best, and what it costs."""
        h = q[k]; o = [np.array([0, 0, flat(h)])] + S; c = [np.minimum(abs(h - P[k] @ m[:2] - m[2]), CAP).sum() for m in o]; c[0] -= .03 * len(h); i = int(np.argmin(c)); return o[i], c[i]
    def halve(k):
        o = [np.array([0, 0, flat(q[k])])] + S; levels = {round(float(flat(q[k][w])), 1) for w in np.array_split(np.argsort(P[k] @ np.array(lines[0]) if lines else P[k][:, 0]), 5) if len(w) > 8}; o += [np.array([0, 0, v]) for v in levels]
        C = np.stack([np.minimum(abs(q[k] - P[k] @ m[:2] - m[2]), CAP) for m in o], 1); C[:, 0] -= .03; low = (0, None); all_, one = C.sum(0), C.sum(0).min(); least = max(6, LEAST / per)
        def look(v, n, at=None):
            nonlocal low
            i = np.argsort(v); s = v[i]; D = np.cumsum(C[i], 0); cuts = np.arange(1, len(i)) if at is None else np.array([np.searchsorted(s, at)]); cuts = cuts[(cuts >= least) & (cuts <= len(i) - least)]
            if not len(cuts): return
            g = one - (D[cuts - 1].min(1) + (all_ - D[cuts - 1]).min(1)); b = g.argmax()
            if g[b] > low[0]: low = (g[b], (*n, (s[cuts[b] - 1] + s[cuts[b]]) / 2 if at is None else at))
        for n in lines: look(P[k] @ np.array(n), n)
        for r in ridge: look(P[k] @ np.array(r[:2]), r[:2], r[2])
        return low
    tree = dict(k=np.arange(len(q))); ends = [tree]
    while len(ends) < LEAVES + min(6, int(len(q) * per / 120)):
        for t in ends:
            if 'cut' not in t: t['gain'], t['cut'] = halve(t['k']) if len(t['k']) * per > 2 * LEAST else (0, None)
        t = max(ends, key=lambda t: t['gain'])
        if t['gain'] * per < WORTH * CAP: break
        n = t['cut']; side = P[t['k']] @ np.array(n[:2]) > n[2]; t['kids'] = [dict(k=t['k'][side]), dict(k=t['k'][~side])]; ends = [e for e in ends if e is not t] + t['kids']
    for t in ends:   # each plane again, from its own points only
        k = t['k']; m, _ = best(k)
        for _ in range(3):
            w = abs(q[k] - P[k] @ m[:2] - m[2]) < .2
            if w.sum() < 8: break
            m = np.array([0, 0, np.median(q[k][w])]) if np.hypot(m[0], m[1]) < .055 else plane(P[k][w], q[k][w])
        t['m'] = m
    def meet(t):   # a ridge, hip or valley lies where its two planes meet
        if 'kids' not in t: return
        a, b = t['kids']; meet(a); meet(b)
        if 'm' in a and 'm' in b:
            n = a['m'][:2] - b['m'][:2]; l = np.hypot(*n); c = np.array(t['cut'])
            if l > .1:
                n = np.r_[n, b['m'][2] - a['m'][2]] / l; n = n if n[:2] @ c[:2] > 0 else -n; on = P[t['k']]; on = on[abs(on @ c[:2] - c[2]) < 1]
                if len(on) and n[:2] @ c[:2] > .97 and np.percentile(abs(on @ n[:2] - n[2] - (on @ c[:2] - c[2])), 80) < .7: t['cut'] = tuple(n)
    meet(tree); return tree


def reach(t, P):
    """Heights of the roof at P."""
    if 'm' in t: return P @ t['m'][:2] + t['m'][2]
    n = t['cut']; s = P @ np.array(n[:2]) > n[2]; y = np.empty(len(P)); y[s] = reach(t['kids'][0], P[s]); y[~s] = reach(t['kids'][1], P[~s]); return y


def one(job):
    import shapely
    from shapely.geometry import Polygon
    i, R, p = job; out = dict(i=i, n=len(p)); g = Polygon(R[0], [r for r in R[1:] if len(r) > 2]); g = g if g.is_valid else g.buffer(0); out['area'] = g.area
    if g.area < 6 or len(p) < 24: return out
    inn = g.buffer(-.4); inn = inn if inn.area > .4 * g.area else g.buffer(-.15); p = p[shapely.contains_xy(inn, p[:, 0], p[:, 2])]; rng = np.random.default_rng(i)
    if len(p) < 24: return out
    out['cover'] = len(np.unique(np.floor(p[:, [0, 2]] / .7).astype(int) @ [1, 100003])) * .49 / inn.area
    if len(p) > 2500: p = p[rng.permutation(len(p))[:2500]]
    c = R[0].mean(0); P = p[:, [0, 2]].astype(float) - c; y0 = float(np.median(p[:, 1])); q = p[:, 1].astype(float) - y0; t = carve(P, q, R[0] - c, rng, inn.area / len(p)); r = q - reach(t, P)
    def slim(t):
        if 'kids' in t: return [*map(float, t['cut']), slim(t['kids'][0]), slim(t['kids'][1])]
        v = p[t['k'], 4:]; return [*map(float, t['m']), v[:, :3][np.argsort(v[:, :3].sum(1))[len(v) // 3:]].mean(0) if len(v) else np.zeros(3), len(v)]   # its colour, without the third that lies in shade
    out.update(y0=y0, tree=slim(t), median=float(np.median(abs(r))), good=float((abs(r) < .3).mean())); return out


def fit(out):
    from multiprocessing import Pool
    town = Town(); p = np.concatenate([np.load(f)['roof'] for f in sorted(Path(out).glob('cut-*.npz'))]); p = p[np.argsort(p[:, 0], kind='stable')]; at = np.searchsorted(p[:, 0], np.arange(1, town.n + 2))
    with Pool(4) as pool: R = list(pool.imap(one, ((i, town.rings[i], p[at[i]:at[i + 1], 1:]) for i in range(town.n)), chunksize=30))
    pickle.dump(R, open(Path(out) / 'fit.pkl', 'wb')); ok = [r for r in R if 'tree' in r]; print(town.n, 'houses, measured', len(ok), '| off by, median', round(float(np.median([r['median'] for r in ok])), 3), 'm | share of points within 30 cm, quartiles', np.percentile([r['good'] for r in ok], [10, 25, 50, 75]).round(2))


# ---------- what the game reads
KNOWN = """globalThis.self ??= globalThis; globalThis.document ??= { createElement: () => ({ getContext: () => ({}) }) }; const fs = await import('node:fs'), out = { covers: [], spots: [] }, { project, CITY } = await import('./src/city.js');
for (const f of fs.readdirSync('src/models')) { if (f[0] === '_' || !fs.readFileSync('src/models/' + f, 'utf8').includes(CITY) && !/_vila.js/.test(fs.readFileSync('src/models/' + f, 'utf8'))) continue; const { meta } = await import('./src/models/' + f); if (meta?.city !== CITY || !meta.at) continue; const [x, z] = project(...meta.at); out.covers.push(...(meta.covers || []).map(L => L.map(q => [q[0] + x, q[1] + z]))); }
const seen = new Set(), look = (o, k) => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); const put = (x, z, r, yaw) => out.spots.push([x, z, r, yaw ?? null, k]); if (typeof o.x === 'number' && typeof o.z === 'number') put(o.x, o.z, 2.5, o.yaw); if (Array.isArray(o) && o.length > 2 && typeof o[0] === 'string' && o[2] > 1 && o[2] < 2 && Math.abs(o[1] - 41.3) < .3) put(...project(o[1], o[2]), 2.5); if (Array.isArray(o) && typeof o[1] === 'number' && Math.abs(o[0] - 41.3) < .3 && o[1] > 1 && o[1] < 2) put(...project(o[0], o[1]), 3); for (const v of Object.values(o)) look(v, k); };
for (const f of ['missions', 'places']) for (const [k, v] of Object.entries(await import(`./src/cities/${CITY}-${f}.js`))) if (!['SIGHTS', 'HOUSES', 'FLOCKS'].includes(k)) look(v, k); { const M = (await import(`./src/cities/${CITY}-missions.js`)).MARKET, l = Math.hypot(M.to[0] - M.from[0], M.to[1] - M.from[1]), u = (M.to[0] - M.from[0]) / l, v = (M.to[1] - M.from[1]) / l; for (const [a] of M.rows) for (let t = 0; t < l; t++) out.spots.push([M.from[0] + u * t - v * a, M.from[1] + v * t + u * a, 1.35, null, 'MARKET']); } if (fs.existsSync('src/vila/shops-list.js')) look((await import('./src/vila/shops-list.js')).SHOPS, 'SHOPS');
for (const [k, v] of Object.entries(await import(`./src/cities/${CITY}-missions.js`))) if (v?.keep) { const [x, z] = project(...v.at), q = v.yaw * Math.PI / 180, [a0, a1, b0, b1] = v.keep; for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) out.spots.push([x + Math.cos(q) * a - Math.sin(q) * b, z + Math.sin(q) * a + Math.cos(q) * b, 1.1, null, k]); } /* a terrace: metres along the front and out from it */ process.stdout.write(JSON.stringify(out));"""


def known():
    """What stands or happens where: the outlines of the landmarks, which have roofs of their own, and the places of doors, ramps and missions."""
    import subprocess
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', KNOWN], cwd=city.ROOT, env={**os.environ}, check=True, capture_output=True, text=True, timeout=120).stdout)


def ends(t): return ends(t[3]) + ends(t[4]) if isinstance(t[-1], list) else [t]
def height(t, P):
    if not isinstance(t[-1], list): return P @ np.array(t[:2]) + t[2]
    s = P @ np.array(t[:2]) > t[2]; y = np.empty(len(P)); y[s] = height(t[3], P[s]); y[~s] = height(t[4], P[~s]); return y


def shape(t):
    """What one would call such a roof."""
    e = ends(t); n = sum(q[4] for q in e) or 1; up = [(np.degrees(np.arctan2(q[1], q[0])), q[4] / n) for q in e if np.hypot(q[0], q[1]) >= .055]; tilt = sum(w for _, w in up)
    if tilt < .15: return 'flat' if len(e) == 1 else 'flat, on several levels'
    if tilt < .8: return 'part tiled slope, part terrace'
    ways = []   # slopes that fall the same way, give or take 30 degrees, are one
    for a, w in sorted(up, key=lambda q: -q[1]):
        k = next((k for k in ways if abs((k[0] - a + 180) % 360 - 180) < 30), None)
        if k: k[1] += w
        elif w > .08: ways.append([a, w])
    return ('one slope', 'one slope', 'two slopes', 'hipped')[len(ways)] if len(ways) < 4 else 'hipped'


def paint(c, tiled):
    """The colour of a roof as the plane saw it, without the haze of the air: three digits, red green blue. A warm slope is tiled, and tiles are redder than they look from up there."""
    import colorsys
    h, s, v = colorsys.rgb_to_hsv(*(np.asarray(c) / 255)); warm = s > .085 and (h < .14 or h > .93)
    if tiled and warm: h, s, v = min(h if h < .5 else 0, .075), min(.52, .24 + 1.15 * s), v * 1.16
    else: s, v = (min(.5, s * 1.9) if s > .07 else s), v * 1.2
    return int(sum(round(15 * q) << k for q, k in zip(colorsys.hsv_to_rgb(h, s, min(.84, v)), (8, 4, 0))))


def axes_of(S):
    """Gives, for points, the metres to the axis of the nearest street, `far` at most."""
    from scipy.spatial import cKDTree
    L = [S.line(e, 1.5) for e in range(len(S.E)) if S.rank[e] < 9]; t = cKDTree(np.concatenate([np.column_stack(l[:2]) for l in L if l])); return lambda P, far=16: np.minimum(t.query(P, distance_upper_bound=far)[0], far)


def roofs(out):
    from collections import Counter
    from scipy.spatial import cKDTree
    out = Path(out); town = Town(); K = known(); R = pickle.load(open(out / 'fit.pkl', 'rb')); L = land.load(city.DATA / 'land.json'); street = axes_of(land.Streets(city.DATA / 'streets.json')); why, kinds = Counter(), Counter(); H, C = [], town.col
    soil = np.concatenate([np.load(f)['soil'] for f in sorted(out.glob('cut-*.npz'))]).astype(float); lift = soil[:, 1] - land.heights(L, soil[:, 0], soil[:, 2]); road = street(soil[:, [0, 2]], 12) < 12; tree = cKDTree(soil[:, [0, 2]]); raster = town.raster()
    edge = np.concatenate([np.load(f)['roof'][:, :4] for f in sorted(out.glob('cut-*.npz'))]); edge = edge[np.argsort(edge[:, 0], kind='stable')]; at = np.searchsorted(edge[:, 0], np.arange(1, town.n + 2))
    import shapely
    mark = [shapely.Polygon(q) for q in K['covers']]; mark = shapely.union_all([q if q.is_valid else q.buffer(0) for q in mark]); hidden = shapely.contains_xy(mark, town.mid[:, 0], town.mid[:, 1]); stats = []
    def free(R0):
        """Pieces of the outline that no other house touches: a point every half metre, a hand inside, with the way out."""
        q = np.roll(R0, -1, 0); d = q - R0; l = np.hypot(*d.T); o = 1 if (R0[:, 0] * q[:, 1] - q[:, 0] * R0[:, 1]).sum() > 0 else -1; P, N = [], []
        for a, v, m in zip(R0, d, l):
            if m < .6: continue
            t = (np.arange(int(m / .5) or 1) + .5) / (int(m / .5) or 1); n = np.array([v[1], -v[0]]) / m * o; P.append(a + t[:, None] * v); N.append(np.tile(n, (len(t), 1)))
        if not P: return np.zeros((0, 2)), np.zeros((0, 2))
        P, N = np.concatenate(P), np.concatenate(N); g = ((P + N * 1.2 - [X0, Z0]) / STEP).astype(int); ok = raster[np.clip(g[:, 1], 0, SIDE - 1), np.clip(g[:, 0], 0, SIDE - 1)] == 0; return P[ok], N[ok]
    for r in R:
        i = r['i']
        if hidden[i] or C['lm'][i] or C['mat'][i] > 5 or C['mh'][i] > .5: why['a landmark, a canopy or an upper part'] += 1; continue
        if r['n'] < 24 or r['area'] < 6: why['outside the scan or hardly any points'] += 1; continue
        if C['year'][i] >= 2021: why['built since'] += 1; continue
        if 'tree' not in r or r['good'] < .5 or r['cover'] < .5: why['poor fit'] += 1; continue
        c = town.mid[i]; R0 = town.rings[i][0]; F, N = free(R0); near = tree.query_ball_point(F + N * 2, 3) if len(F) else []; near = np.unique(np.concatenate([np.array(q, int) for q in near])) if len(near) else np.zeros(0, int)
        if road[near].sum() > 8: near = near[road[near]]
        if len(near) < 8: near = np.array(tree.query_ball_point(c, 25), int)
        if len(near) < 8: why['no ground beside it'] += 1; continue
        base = float(np.median(lift[near])) + float(land.heights(L, c[:1], c[1:])[0]); T = r['tree']; up = r['y0'] - base; f = street(F + N) < 15.9 if len(F) else np.zeros(0, bool); eave = float(np.median(height(T, F[f] - N[f] * .5 - c))) + up if f.any() else None; top = max(height(T, R0 * .9 + c * .1 - c).max(), 0) + up
        if (eave if eave is not None else top) < 1.9 or top > 45: why['nothing stands there, or a crane'] += 1; continue
        lip = 0   # does the front stand above the roof behind it, and how far?
        if f.sum() > 4:
            p = edge[at[i]:at[i + 1], 1:].astype(float); d, _ = cKDTree(F[f]).query(p[:, [0, 2]], distance_upper_bound=.4); p = p[d < .4]
            if len(p) > 12: v = p[:, 1] - r['y0'] - height(T, p[:, [0, 2]] - c); v = v[v > -.3]; w = v[(v > .3) & (v < 1.7)]; lip = float(np.median(w)) if len(w) > .3 * len(v) and len(w) > 6 else 0
        def tidy(t):
            if isinstance(t[-1], list): return [round(np.degrees(np.arctan2(t[1], t[0])) % 360, 1), round(t[2] * 100), tidy(t[3]), tidy(t[4])]
            level = np.hypot(t[0], t[1]) < .055; return [round((t[2] + up) * 100), paint(t[3], False)] if level else [round(t[0] * 1000), round(t[1] * 1000), round((t[2] + up) * 100), paint(t[3], True)]
        kinds[shape(T)] += 1; H.append([int(town.gid[i]), round(c[0] * 10), round(c[1] * 10), round(lip * 100), tidy(T)]); stats.append((i, eave if eave is not None else np.nan, top, lip, r['median'], r['good'], r['area'], len(ends(T)), max(np.hypot(q[0], q[1]) for q in ends(T)), float(np.median(lift[near]))))
    (city.DATA / 'roofs.json').write_text(json.dumps(dict(about='Roofs from the laser scan: LiDAR Territorial 2021-2023, Institut Cartogràfic i Geològic de Catalunya, CC BY 4.0. Made by tools/town_scan.py; src/roofs.js explains the numbers.', houses=H), ensure_ascii=False, separators=(',', ':'))); np.save(out / 'stats.npy', np.array(stats))
    s = np.array(stats); print('measured', len(H), 'of', town.n, 'left by rule', dict(why)); print('kinds', dict(kinds.most_common())); print('off by, median', round(float(np.median(s[:, 4])), 3), 'm; within 30 cm', round(100 * float(np.average(s[:, 5], weights=s[:, 6]))), '% of the roof area')
    print('size', (city.DATA / 'roofs.json').stat().st_size // 1024, 'KB')


# ---------- trees
GROUND = [6, 10, 14, 22, 2]   # where a tile keeps its pavement, grass, gravel, sand and carriageway, as in src/cells-worker.js
KEEP = 1.45, .72, .95   # metres a trunk keeps from walls, the carriageway and street furniture
ALONG = {'platanus': 1, 'celtis': 2, 'tipuana': 3, 'styphnolobium': 4, 'sophora': 4, 'tilia': 5, 'phoenix': 6, 'washingtonia': 6, 'pinus': 7, 'cupressus': 8, 'jacaranda': 9, 'citrus': 10, 'olea': 10, 'prunus': 12, 'populus': 13, 'quercus': 14}   # the groups of src/green/place.js
STREET, PARK, YARD = (2, 3, 5, 4), (7, 7, 14, 1, 2), (10, 14, 7, 12, 2)   # ESTIMATED: what stands along a street, in a park, in a garden, where the map does not say


def rnd(*k):
    import hashlib
    return int(hashlib.md5(':'.join(map(str, k)).encode()).hexdigest()[:8], 16) / 0xffffffff


def shapes():
    """Height and crown of every kind of tree the game can grow, and which kinds make up a group: read from src/green/place.js."""
    import re
    t = (city.ROOT / 'src/green/place.js').read_text(); size = {k: (float(a), float(b)) for k, a, b in re.findall(r"'([a-z_]+/\d)': \[([\d.]+), ([\d.]+)\]", t[t.index('export const SIZE'):t.index('/** The species groups')])}
    return list(size), size, [None] + [re.findall(r"'([a-z_]+/\d)'", k) for k in re.findall(r"\{ k: (\[[^\]]*\])", t[t.index('export const GROUPS'):])]


def crowns(top):
    """Trees in a picture of the canopy, half a metre a dot: [row, column, height, radius of the crown], each from the highest dot around it, and every dot of a crown goes to the nearest tree."""
    from scipy import ndimage as nd
    a = np.where(top > 0, top, 0); b = nd.gaussian_filter(nd.grey_closing(a, 3), 1.3); ok = nd.binary_opening(nd.binary_closing(a > 2.2, iterations=1), iterations=1); j, i = np.nonzero((b == nd.maximum_filter(b, 5)) & ok & (b > 2)); o = np.argsort(-b[j, i]); used = np.zeros(b.shape, bool); peaks = []
    yy, xx = np.ogrid[-12:13, -12:13]
    for v, u in zip(j[o], i[o]):
        if used[v, u]: continue
        r = min(12, (.8 + .22 * b[v, u]) / STEP); v0, u0 = max(0, v - 12), max(0, u - 12); c = (yy ** 2 + xx ** 2 <= r * r)[v0 - v + 12:, u0 - u + 12:]; w = used[v0:v + 13, u0:u + 13]; w |= c[:w.shape[0], :w.shape[1]]; peaks.append((v, u))
    if not peaks: return [], None
    from scipy.spatial import cKDTree
    p = np.array(peaks); at = np.column_stack(np.nonzero(ok)); d, w = cKDTree(p).query(at); far = d * STEP < 1.6 + .3 * b[p[w, 0], p[w, 1]]; L = np.zeros(b.shape, np.int32); L[at[far, 0], at[far, 1]] = w[far] + 1; n = np.arange(1, len(p) + 1); A = nd.sum(L > 0, L, n) * STEP ** 2; H = np.minimum(nd.maximum(a, L, n), b[p[:, 0], p[:, 1]] + 1.2); C = np.array(nd.center_of_mass(L > 0, L, n)).reshape(-1, 2)
    return [((p[k, 0] + C[k, 0]) / 2, (p[k, 1] + C[k, 1]) / 2, float(H[k]), float((A[k] / np.pi) ** .5)) for k in range(len(p)) if A[k] > 2.4 and H[k] > 2.7], L


def trees(out, osm):
    import base64, math
    from collections import Counter
    from scipy import ndimage as nd
    from shapely.geometry import LineString
    out = Path(out); K = known(); S = land.Streets(city.DATA / 'streets.json'); head = land.pack(city.DATA / 'streets.json')[0]; KIND = head['kinds'].index('tree'); names, size, group = shapes(); raster = Town().raster()
    files = sorted(out.glob('cut-*.npz')); leaf = np.concatenate([np.load(f)['leaf'] for f in files]); leaf = leaf[leaf[:, 3] > 2]; from pyproj import Transformer; utm = Transformer.from_crs(4326, 25831, always_xy=True); tiles = {f.stem[4:] for f in files}
    near = nd.binary_dilation(raster[::16, ::16] > 0, iterations=5)   # a little less than what `cut` kept
    def seen(x, z):
        e, n = utm.transform(city.LON0 + x / city.KX, city.LAT0 - z / city.KZ); i, j = ((x - X0) / 8).astype(int), ((z - Z0) / 8).astype(int); m = SIDE // 16; return np.array(['%d%03d' % (a // 1000, b // 1000 - 4000) in tiles for a, b in zip(e, n)], bool) & near[np.clip(j, 0, m - 1), np.clip(i, 0, m - 1)]
    d = pickle.load(open(osm, 'rb')); mapped = [(*city.project(n[2], n[1]), n[3].get('species') or n[3].get('genus') or '', 1) for n in d['nodes'] if n[3].get('natural') == 'tree']
    for w in d['ways']:
        if w[1].get('natural') == 'tree_row':
            l = LineString(np.column_stack(city.project(np.asarray(w[2])[:, 1], np.asarray(w[2])[:, 0]))); mapped += [(*l.interpolate(s).coords[0], w[1].get('species') or w[1].get('genus') or '', 0) for s in np.arange(0, l.length + .1, 7.5)]
    M = np.array([m[:2] for m in mapped]); Mseen = seen(M[:, 0], M[:, 1]); ax = [(*S.line(e, 2)[:2], e) for e in range(len(S.E)) if S.rank[e] < 9 and S.line(e, 2)]; from scipy.spatial import cKDTree; at = cKDTree(np.concatenate([np.column_stack(a[:2]) for a in ax])); edge = np.concatenate([np.full(len(a[0]), a[2]) for a in ax])
    street = lambda e: S.names[S.E[e][2] - 1] if S.E[e][2] else ''; grand = ('Rambla', 'Passeig', 'Avinguda'); cells, tally, N = {}, Counter(), 1184; far = 40
    for f in sorted((city.DATA / 'cells').glob('*_*.json')):
        if f.name.endswith('.street.json'): continue
        cx, cz = map(int, f.stem.split('_')); x0, z0 = cx * 512 - far, cz * 512 - far; head, get = land.pack(f); P = get('pts').reshape(-1, 6); P = P[P[:, 0] == KIND]; s = json.loads(f.with_suffix('.street.json').read_text()); G = np.frombuffer(base64.b64decode(s['green']['trees']), np.uint8).reshape(-1, 5); assert len(G) == len(P)
        i0, j0 = int((x0 - X0) / STEP), int((z0 - Z0) / STEP); house = np.zeros((N, N), bool); a, b, u, v = max(0, j0), max(0, i0), min(SIDE, j0 + N), min(SIDE, i0 + N)
        if a < u and b < v: house[a - j0:u - j0, b - i0:v - i0] = raster[a:u, b:v] > 0
        keep = [] if not len(P) else [(*P[k, 1:3], *G[k]) for k in np.flatnonzero(~seen(P[:, 1], P[:, 2]))]; q = leaf[(leaf[:, 0] > x0) & (leaf[:, 0] < x0 + N * STEP) & (leaf[:, 2] > z0) & (leaf[:, 2] < z0 + N * STEP)]
        if not len(q): tally['as before'] += len(P); continue
        top = np.zeros((N, N), np.float32); np.maximum.at(top, (((q[:, 2] - z0) / STEP).astype(int), ((q[:, 0] - x0) / STEP).astype(int)), q[:, 3]); found, L = crowns(top)
        im = Image.new('L', (N, N)); V, I = get('v').astype(float), get('i')   # what lies underfoot; the cells next door are looked up for the rim only by their houses
        for t in head['tiles']:   # a tile's shapes may reach over its rim, where the next one counts
            w = [round((t[0] * head['tile'] - x0) / STEP), round((t[1] * head['tile'] - z0) / STEP)]; full = im; m = round(head['tile'] / STEP); im = Image.new('L', (m, m)); ink = ImageDraw.Draw(im)
            for k, o in enumerate(GROUND):
                if o + 3 >= len(t) or not t[o + 3]: continue
                c = np.column_stack([V[0::2] / 100 - 20, V[1::2] / 100 - 20]) / STEP - .5
                for tri in I[t[o + 2]:t[o + 2] + t[o + 3]].reshape(-1, 3) + t[o]: ink.polygon([tuple(c[v]) for v in tri], fill=k + 1)
            full.paste(im, w); im = full
        under = np.asarray(im); grid = np.indices((N, N)) * STEP + STEP / 2; zz, xx = grid[0] + z0, grid[1] + x0; bad = (nd.distance_transform_edt(~house) * STEP < KEEP[0]) | (nd.distance_transform_edt(under != 5) * STEP < KEEP[1])
        def disc(x, z, r):
            a, b = int((z - z0 - r) / STEP), int((x - x0 - r) / STEP); c = slice(max(0, a), max(0, a + int(2 * r / STEP) + 3)), slice(max(0, b), max(0, b + int(2 * r / STEP) + 3)); bad[c] |= (xx[c] - x) ** 2 + (zz[c] - z) ** 2 < r * r
        things = s['layout']; boxes = [v for k, v in things.items() if k not in ('docks', 'rows', 'things')] + list(things.get('things', {}).values())
        for v in boxes:
            w = np.frombuffer(base64.b64decode(v[0] if isinstance(v, list) else v), np.uint8).reshape(-1, 8).astype(int); X = (w[:, 0] | w[:, 1] << 8 | w[:, 2] << 16) / 100 - 2000 + cx * 512; Z = (w[:, 3] | w[:, 4] << 8 | w[:, 5] << 16) / 100 - 2000 + cz * 512
            for x, z in zip(X, Z): disc(x, z, KEEP[2])
        for b in things.get('docks', []):
            for p in b.get('slots', []) if isinstance(b, dict) else []: disc(p[0], p[1], 1.3)
        for x, z, r, yaw, kind in K['spots']:
            if not (x0 - 20 < x < x0 + N * STEP + 20 and z0 - 20 < z < z0 + N * STEP + 20): continue
            disc(x, z, r)
            if kind == 'SETS':
                for m in np.arange(-14, 14.1, 1): disc(x + math.sin(yaw) * m, z - math.cos(yaw) * m, 1.7)
        lane = at.query_ball_point([cx * 512 + 256, cz * 512 + 256], 420)
        for k in lane: disc(*at.data[k], 1.7)   # where streets have no kerb, one rides down the middle
        away, (jj, ii) = nd.distance_transform_edt(bad, return_indices=True); wall = nd.distance_transform_edt(~house) * STEP; here = lambda x, z: cx * 512 <= x < (cx + 1) * 512 and cz * 512 <= z < (cz + 1) * 512; row = []; used = np.zeros(len(found), bool); kind = {}; beside = []; F = np.array([(x0 + u * STEP + .25, z0 + v * STEP + .25) for v, u, _, _ in found]).reshape(-1, 2)
        def stand(x, z, h, r, g, how):
            i, j = int((x - x0) / STEP), int((z - z0) / STEP)
            if not (0 <= i < N and 0 <= j < N): return
            if wall[j, i] < 1.4 and r < 2.3 and how == 'only in the scan': return   # flower pots and creepers on a front
            if away[j, i] * STEP > 2.6: tally['no room: in a carriageway, a doorway, on a ramp or by a wall'] += 1; return
            if away[j, i] > 0: j, i = jj[j, i], ii[j, i]; x, z = x0 + i * STEP + .25, z0 + j * STEP + .25
            if not here(x, z) or any((x - q[0]) ** 2 + (z - q[1]) ** 2 < 2.2 ** 2 for q in row): return
            e = edge[at.query([x, z])[1]]; dist = at.query([x, z])[0]; way = np.linspace([x, z], at.data[at.query([x, z])[1]], 24); inside = house[np.clip(((way[:, 1] - z0) / STEP).astype(int), 0, N - 1), np.clip(((way[:, 0] - x0) / STEP).astype(int), 0, N - 1)].any(); nm = street(e) if dist < 30 and not inside else ''; walk = h > 4.5 and nm and any(street(edge[q]).startswith(grand) for q in at.query_ball_point([x, z], 26)); k = under[j, i]; h = float(h); r = float(r)
            if not nm and k != 2 and (h < 3.6 or r < 1.2): return   # bushes in yards
            if not g:
                g = 1 if walk else next((q[2] for q in beside if math.hypot(q[0] - x, q[1] - z) < 13), 1 if h > 13 else STREET[int(rnd(nm) * 3.99)]) if nm and k in (1, 3) else (8 if h / max(r, .5) > 5.5 else 13 if h > 15 else PARK[int(rnd(cx, cz, len(row)) * 4.99)]) if k in (2, 3) else 8 if h / max(r, .5) > 5.5 else YARD[int(rnd(cx, cz, len(row), 1) * 4.99)]
                if h < 4.2 and g in (1, 7, 13): g = 10 if g == 7 else 2
            if nm and k in (1, 3): beside.append((x, z, g))   # a square or a row is of one kind
            n = min(group[g], key=lambda n: abs(math.log(size[n][0] / size[n][1] / (h / max(r, .4))))); R = size[n]; room = wall[j, i] + .9; r = min(r, room) if room < 9 else r; sy = min(2.05, max(.3, h / R[0])); sx = min(2.05, max(.3, sy * .62, min(sy * 1.45, r / R[1])))
            if room < 9: sx = max(min(sx, room / R[1]), .25)
            w = rnd(cx, cz, len(row), 2); pit = (1 if w < .3 else 2) if k == 1 else 3 if k == 2 else 0; row.append((x, z, names.index(n), int(sx * 120), int(sy * 120), pit, int(255 * (.25 + .6 * rnd(cx, cz, len(row), 3))))); tally[how] += 1; tally['of these ' + ('on grass' if k == 2 else 'in streets and squares' if nm else 'in yards')] += 1
        for k in np.flatnonzero(Mseen & (M[:, 0] >= cx * 512) & (M[:, 0] < cx * 512 + 512) & (M[:, 1] >= cz * 512) & (M[:, 1] < cz * 512 + 512)):
            x, z = M[k]; g = ALONG.get(mapped[k][2].lower().split(' ')[0]); dd = np.hypot(*(F - [x, z]).T) if len(F) else np.array([99.]); o = int(np.argmin(np.where(used, 99, dd))) if len(F) else 0
            if not mapped[k][3] and len(F) and dd.min() < 4.5:   # of a row the map knows the line and the kind, not each tree
                kind[int(dd.argmin())] = g or 1; continue
            if len(F) and not used[o] and dd[o] < 4.2: used[o] = True; stand(x, z, *found[o][2:], g, 'on the map and in the scan'); continue
            i, j = int((x - x0) / STEP), int((z - z0) / STEP); h = float(top[j - 3:j + 4, i - 3:i + 4].max())
            if h > 2.5: stand(x, z, h, 1.2 + .16 * h, g, 'on the map, under a crown shared with the next')
            else: tally['on the map, but nothing grows there in the scan'] += 1
        for k, (v, u, h, r) in enumerate(found):
            if not used[k] and here(*F[k]): stand(*F[k], h, r, kind.get(k), 'in a row on the map, each tree from the scan' if k in kind else 'only in the scan')
        row = keep + row; tally['as before'] += len(keep); a = np.zeros((len(row), 2), '<u2'); t = np.zeros((len(row), 5), np.uint8)
        for n, q in enumerate(row): a[n] = min(65535, round((q[0] - cx * 512) * 100)), min(65535, round((q[1] - cz * 512) * 100)); t[n] = q[2:]
        cells[f.stem] = [base64.b64encode(a.tobytes()).decode(), base64.b64encode(t.tobytes()).decode()]
    (city.DATA / 'trees.json').write_text(json.dumps(dict(about='Trees from the laser scan: LiDAR Territorial 2021-2023, Institut Cartogràfic i Geològic de Catalunya, CC BY 4.0, and OpenStreetMap contributors, ODbL. Made by tools/town_scan.py; src/green/measured.js explains the numbers.', cells=cells), ensure_ascii=False, separators=(',', ':'))); print(sum(len(c[0]) * 3 // 16 for c in cells.values()), 'trees in', len(cells), 'cells;', dict(tally)); print('mapped', len(M), 'within the scan', int(Mseen.sum()), '| size', (city.DATA / 'trees.json').stat().st_size // 1024, 'KB')
    kerbs()


THICK, CLEAR, STRIP = .9, 1.25, 'Avinguda de Tarragona'   # the breadth of a plane tree whose foot is a metre wide; what its middle then wants to the carriageway; where strips are narrow and trees big


def kerbs():
    """KEEP is for a common trunk: the big planes of the avenue would stand with their foot on the kerb. Moves them up to .7 m, as far from the carriageways on both sides as the strip allows."""
    import base64, math
    S = land.Streets(city.DATA / 'streets.json'); axis = np.concatenate([np.column_stack(l[:2]) for e in range(len(S.E)) if S.E[e][2] and S.names[S.E[e][2] - 1] == STRIP and (l := S.line(e, 2))]); f = city.DATA / 'trees.json'; D = json.loads(f.read_text()); moved = []
    for key, c in D['cells'].items():
        cx, cz = map(int, key.split('_')); a = np.frombuffer(base64.b64decode(c[0]), '<u2').reshape(-1, 2).copy(); t = np.frombuffer(base64.b64decode(c[1]), np.uint8).reshape(-1, 5); P = a / 100 + [cx * 512, cz * 512]; near = [k for k in np.flatnonzero((t[:, 1] >= THICK * 120) & (t[:, 3] > 0)) if np.hypot(*(axis - P[k]).T).min() < 14]
        if not near: continue
        head, get = land.pack(city.DATA / 'cells' / (key + '.json')); V, I = get('v').astype(float).reshape(-1, 2) / 100 - 20, get('i'); o = GROUND[-1]; road = np.concatenate([V[I[q[o + 2]:q[o + 2] + q[o + 3]].reshape(-1, 3) + q[o]] + [q[0] * head['tile'], q[1] * head['tile']] for q in head['tiles'] if q[o + 3]])
        things = json.loads((city.DATA / 'cells' / (key + '.street.json')).read_text())['layout']; B = [np.frombuffer(base64.b64decode(v[0] if isinstance(v, list) else v), np.uint8).reshape(-1, 8).astype(int) for v in [v for k, v in things.items() if k not in ('docks', 'rows', 'things')] + list(things.get('things', {}).values())]
        B = np.concatenate([np.column_stack([(w[:, i] | w[:, i + 1] << 8 | w[:, i + 2] << 16) / 100 - 2000 + c * 512 for i, c in ((0, cx), (3, cz))]) for w in B] or [np.zeros((0, 2))]); clear = lambda q: np.hypot(*(B - q).T).min(initial=9) > KEEP[2]   # benches, lamps, bins
        def off(p):   # metres from p to the nearest triangle of carriageway, 0 on it
            A, d = road, np.roll(road, -1, 1) - road; u = np.clip(((p - A) * d).sum(2) / np.maximum((d * d).sum(2), 1e-9), 0, 1); w = np.hypot(*np.moveaxis(A + d * u[..., None] - p, 2, 0)).min(); x = d[..., 0] * (p[1] - A[..., 1]) - d[..., 1] * (p[0] - A[..., 0]); return 0 if ((x >= 0).all(1) | (x <= 0).all(1)).any() else w
        for k in near:
            was = off(P[k])
            if was >= CLEAR - .1: continue
            best = max(((min(CLEAR, off(q)) - r * .15, r, q) for r in (0, .2, .35, .5, .7) for q in [P[k] + r * np.array([math.cos(g), math.sin(g)]) for g in np.arange(0, 6.28, .393)[:1 if not r else None]] if not r or clear(q)), key=lambda v: v[0])
            if best[1]: a[k] = np.round((best[2] - [cx * 512, cz * 512]) * 100); moved.append((round(float(P[k][0])), round(float(P[k][1])), round(float(was), 2), round(float(off(best[2])), 2)))
        c[0] = base64.b64encode(a.tobytes()).decode()
    f.write_text(json.dumps(D, ensure_ascii=False, separators=(',', ':'))); print('stepped back from the kerb:', moved)


if __name__ == '__main__':
    if sys.argv[1] == 'cut': cut(sys.argv[2], sys.argv[3:])
    if sys.argv[1] == 'fit': fit(sys.argv[2])
    if sys.argv[1] == 'roofs': roofs(sys.argv[2])
    if sys.argv[1] == 'trees': trees(sys.argv[2], sys.argv[3])
    if sys.argv[1] == 'kerbs': kerbs()
