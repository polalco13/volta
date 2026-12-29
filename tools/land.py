"""The height of the ground of the whole municipality, for src/land.js: public/data/land.json.
   python land.py tiles/ streets.json [public/data/land.json]
   tiles/: an empty folder at first; the ICGC's pictures are kept there, some 40 MB, and not asked for twice. streets.json: the streets of the whole municipality, from tools/build_map.py.
Source: Model d'elevacions del terreny 5 m of the Institut Cartografic i Geologic de Catalunya, CC BY 4.0: bare ground without houses, trees or bridges.
Every street gets the profile of the real one, level from kerb to kerb; the ground between the streets follows. tools/land_check.py proves it street by street.
The file: { x0, z0, step, nx, nz, h }; h is the base64 of a deflated row of uint16, west to east and then north to south, each less its western neighbour (the first of a row less the one north of it).
Height in metres = value / 64 - 20. Each square is two flat triangles, cut from its north-western to its south-eastern corner."""
import sys, os, io, gzip, json, math, zlib, base64, struct, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy import sparse
from scipy.sparse.linalg import cg
from scipy.ndimage import map_coordinates, gaussian_filter, grey_closing, grey_opening, distance_transform_edt, label
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city import LAT0, LON0, KX, KZ, DATA, CITY

STEP = int(os.environ.get('LAND_STEP', 8))
BOX = dict(barcelona=(-10240, -9472, 5376, 8192), vilafranca=(-3584, -3584, 4096, 3328))[CITY]      # x0, z0, x1, z1: the municipality and a few hundred metres more, whole steps
CELL = 4                               # the raster of the terrain
PAD = 512                              # so that nothing happens at the rim
URL = 'https://geoserveis.icgc.cat/servei/catalunya/contextmaps-terreny-5m-rgb/wmts/%d/%d/%d.png'
Z = 14                                 # 3.6 m a pixel, a little finer than the model itself
EVERY = 8                              # metres between two soundings along a street
LEVEL, KEEP, STIFF, MIDDLE, EASE = [float(v) for v in os.environ.get('LAND_W', '3,.05,.3,4,12').split(',')]   # how much it matters that a street is level across, that the ground between streets is that of the terrain, that it does not bend, and that the middle of a street has its real height; metres over which the terrain between streets is evened out
smooth = lambda t: (lambda q: q * q * (3 - 2 * q))(np.clip(t, 0, 1))


def terrain(folder):
    """The ICGC's heights as they are, every 4 m; 0 at sea."""
    os.makedirs(folder, exist_ok=True)
    X = np.arange(BOX[0] - PAD, BOX[2] + PAD + 1, CELL); Y = np.arange(BOX[1] - PAD, BOX[3] + PAD + 1, CELL); n = 2 ** Z * 512
    u = (LON0 + X / KX + 180) / 360 * n - .5; la = np.radians(LAT0 - Y / KZ); v = (1 - np.arcsinh(np.tan(la)) / math.pi) / 2 * n - .5
    x0, x1, y0, y1 = [int(q // 512) for q in (u.min(), u.max() + 1, v.min(), v.max() + 1)]

    def one(xy):
        f = os.path.join(folder, '%d_%d_%d.png' % (Z, *xy))
        if not os.path.exists(f):
            try: b = urllib.request.urlopen(urllib.request.Request(URL % (Z, *xy), headers={'User-Agent': 'land.py'}), timeout=60).read()
            except urllib.error.HTTPError as e:
                if e.code != 404: raise
                b = b''
            open(f, 'wb').write(gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b)
        return xy, open(f, 'rb').read()
    H = np.zeros(((y1 - y0 + 1) * 512, (x1 - x0 + 1) * 512), np.float32)
    with ThreadPoolExecutor(6) as pool:
        for (x, y), b in pool.map(one, [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]):
            if not b: continue
            a = np.asarray(Image.open(io.BytesIO(b)).convert('RGBA')).astype(np.int64); h = (a[..., 0] * 65536 + a[..., 1] * 256 + a[..., 2]) * .1 - 10000
            H[(y - y0) * 512:(y - y0 + 1) * 512, (x - x0) * 512:(x - x0 + 1) * 512] = np.where((a[..., 3] > 0) & (h > -50) & (h < 4000), h, 0)
    V, U = np.meshgrid(v - y0 * 512, u - x0 * 512, indexing='ij'); return map_coordinates(H, [V, U], order=1)


def read(F, x, z): return map_coordinates(F, [(np.asarray(z) - BOX[1] + PAD) / CELL, (np.asarray(x) - BOX[0] + PAD) / CELL], order=1, mode='nearest')


def even(h):
    """The terrain with the cuttings of ring roads and railways filled and dams, walls and ramps taken off (nothing narrower than 50 m stays). Hillsides are left as they are: a slope passes through both filters unchanged. High up there are only gullies to keep."""
    k = int(52 / CELL) | 1; town = 1 - smooth((gaussian_filter(h, 60) - 190) / 70); f = gaussian_filter(h, 1); f = grey_closing(f, (k, k)); f = grey_opening(f, (k, k)); return h + (f - h) * town


def shore(raw):
    """How far to let the ground down: the game's quays and beaches stand at nought, the real ones 1 to 4 m over the sea. By no more than a quay is high, so that Montjuic keeps its cliff, and over the last 450 m only. -> metres to the sea, share of the way down"""
    part, _ = label(raw < .3); size = np.bincount(part.ravel()); size[0] = 0; sea = (size > 40000 / CELL ** 2)[part]     # docks and the open sea; not a hollow in a garden
    d = distance_transform_edt(~sea) * CELL; return d, 1 - smooth((d - 50) / 450)


def pack(path):
    """A world file of tools/build_map.py -> head, get(section), lines(section)"""
    b = b''.join(base64.b64decode(s) for s in json.load(open(path))); n = struct.unpack('<I', b[4:8])[0]; head = json.loads(b[8:8 + n]); T = dict(float32='<f4', uint32='<u4', int32='<i4', uint16='<u2', int16='<i2', uint8='u1')
    get = lambda k: np.frombuffer(b, T[head['sections'][k][0]], head['sections'][k][2], 8 + n + head['sections'][k][1]); return head, get


class Streets:
    """edges: node a, node b, name, rank, one way, width x 10 ...; bare: neither a bridge nor a motorway"""
    def __init__(s, path):
        head, get = pack(path); s.names = head['names']; s.E = get('edges').reshape(-1, 8); s.at = get('edge.at'); s.xy = get('edge.xy').reshape(-1, 2).astype(float); n = len(s.E); has = head['sections']
        s.nobike = get('nobike').astype(bool) if 'nobike' in has else np.zeros(n, bool); s.layer = get('layer') if 'layer' in has else np.zeros(n, int); s.width = s.E[:, 5] / 10; s.rank = s.E[:, 3]

    def line(s, e, every):
        """Points along street e, about `every` metres apart, both ends included: x, z, metres from the start, direction x, z"""
        p = s.xy[s.at[e]:s.at[e + 1]]; d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; L = d[-1]
        if L < 1: return None
        t = np.linspace(0, L, max(1, int(round(L / every))) + 1); x = np.interp(t, d, p[:, 0]); z = np.interp(t, d, p[:, 1]); q = np.clip([t - 1.5, t + 1.5], 0, L); dx = np.interp(q[1], d, p[:, 0]) - np.interp(q[0], d, p[:, 0]); dz = np.interp(q[1], d, p[:, 1]) - np.interp(q[0], d, p[:, 1]); l = np.hypot(dx, dz) + 1e-9
        return x, z, t, dx / l, dz / l


def profile(S, raw, ground):
    """Soundings along every street: x, z, height, across x, z, half width, edge. The height is the middle one of five across the road, so that a wall or a parked terrace beside it does not count; where the road dives under another or the terrain shows a cutting it is that of the ground above."""
    P = []; ends = {}
    for e in range(len(S.E)):
        q = S.line(e, EVERY)
        if q is None: continue
        x, z, t, dx, dz = q; hw = max(1.5, S.width[e] / 2); w = min(hw * .7, 5); a = np.median([read(raw, x - dz * o, z + dx * o) for o in (-w, -w / 2, 0, w / 2, w)], 0); g = read(ground, x, z)
        dive = np.abs(g - a) > 2.2 if not S.nobike[e] and not S.layer[e] else np.ones(len(a), bool); a = np.where(dive, g, a); n = len(a)
        if n > 3: # a straight line through the soundings 16 m to either side: keeps every slope, loses the grain of the model
            b = np.pad(a, 2, mode='reflect', reflect_type='odd'); b = np.convolve(b, [.12, .23, .3, .23, .12], 'valid'); a = b
        P.append((e, x, z, a, -dz, dx, hw, S.nobike[e] or S.layer[e] != 0)); ends.setdefault(S.E[e][0], []).append((len(P) - 1, 0)); ends.setdefault(S.E[e][1], []).append((len(P) - 1, -1))
    shift = {}
    for L in ends.values(): # the streets of a junction meet at one height
        h = np.median([P[i][3][k] for i, k in L])
        for i, k in L: shift[i, k] = h - P[i][3][k]
    out = []
    for i, (e, x, z, a, nx, nz, hw, off) in enumerate(P):
        t = np.arange(len(a)) * EVERY; a = a + shift[i, 0] * np.clip(1 - t / 40, 0, 1) + shift[i, -1] * np.clip(1 - t[::-1] / 40, 0, 1) if len(a) > 1 else a; out.append(np.column_stack([x, z, a, nx, nz, np.full(len(a), hw), np.full(len(a), e), np.full(len(a), off)]))
    return np.concatenate(out)


def corners(x, z, nx, nz):
    """The three corners of the grid that carry a point, and how much each: exactly heightOf() of src/land-grid.js"""
    u = np.clip((x - BOX[0]) / STEP, 0, nx - 1.001); v = np.clip((z - BOX[1]) / STEP, 0, nz - 1.001); i = u.astype(int); j = v.astype(int); f = u - i; g = v - j; k = j * nx + i; return np.stack([k, np.where(f > g, k + 1, k + nx), k + nx + 1], 1), np.stack([1 - np.maximum(f, g), np.maximum(f, g) - np.minimum(f, g), np.minimum(f, g)], 1)


def heights(g, x, z):
    k, w = corners(np.asarray(x, float), np.asarray(z, float), g.shape[1], g.shape[0]); return (g.ravel()[k] * w).sum(1)


def fit(base, P):
    """The grid that puts every sounding of every street, and both its kerbs, on the street's own height, and otherwise bends as little as it can away from the terrain."""
    nz, nx = base.shape; N = nz * nx; use = P[P[:, 7] == 0]; rows = []; b = []
    for o, w in ((0, MIDDLE), (-1, .8), (1, .8)):
        x = use[:, 0] + use[:, 3] * o * (use[:, 5] + 1); z = use[:, 1] + use[:, 4] * o * (use[:, 5] + 1); k, c = corners(x, z, nx, nz); M = sparse.csr_matrix((c.ravel() * w, (np.repeat(np.arange(len(use)), 3), k.ravel())), (len(use), N)); rows.append(M); b.append(use[:, 2] * w)
    e = use[:, 5] + .5; side = [corners(use[:, 0] + use[:, 3] * o * e, use[:, 1] + use[:, 4] * o * e, nx, nz) for o in (-1, 1)]; i = np.repeat(np.arange(len(use)), 3); rows.append(LEVEL * (sparse.csr_matrix((side[0][1].ravel(), (i, side[0][0].ravel())), (len(use), N)) - sparse.csr_matrix((side[1][1].ravel(), (i, side[1][0].ravel())), (len(use), N)))); b.append(np.zeros(len(use)))
    A = sparse.vstack(rows).tocsr(); b = np.concatenate(b); D = lambda n: sparse.diags([1., -2., 1.], [0, 1, 2], (n - 2, n), dtype=float); L = sparse.vstack([sparse.kron(sparse.eye(nz), D(nx)), sparse.kron(D(nz), sparse.eye(nx))]).tocsr()
    K = A.T @ A + KEEP ** 2 * sparse.eye(N) + STIFF ** 2 * (L.T @ L); f = base.ravel(); r = A.T @ b + KEEP ** 2 * f + STIFF ** 2 * (L.T @ (L @ f)); M = sparse.diags(1 / K.diagonal()); g, bad = cg(K, r, x0=f, rtol=1e-6, maxiter=600, M=M); return g.reshape(base.shape)


def main(folder, streets, out):
    raw = terrain(folder); ground = even(raw); d, down = shore(raw); let = lambda h, x, z: np.maximum(h - np.clip(h, 0, 4.5) * read(down, x, z), 0) * (read(d, x, z) > 24)
    x = np.arange(BOX[0], BOX[2] + 1, STEP); z = np.arange(BOX[1], BOX[3] + 1, STEP); X, Y = np.meshgrid(x, z); base = read(gaussian_filter(ground, EASE / CELL), X, Y); base = let(base, X, Y)
    S = Streets(streets); P = profile(S, raw, ground); P[:, 2] = let(P[:, 2], P[:, 0], P[:, 1]); g = np.maximum(fit(base, P), 0) * (read(d, X, Y) > 24); save(g, out); return g


def save(g, out):
    q = np.round((g + 20) * 64).astype(np.uint16); d = q.copy(); d[:, 1:] = q[:, 1:] - q[:, :-1]; d[1:, 0] = q[1:, 0] - q[:-1, 0]
    json.dump(dict(x0=BOX[0], z0=BOX[1], step=STEP, nx=g.shape[1], nz=g.shape[0], h=base64.b64encode(zlib.compress(d.astype('<u2').tobytes(), 9)).decode()), open(out, 'w'), separators=(',', ':')); print('land', g.shape[1], 'x', g.shape[0], 'highest %.1f' % g.max(), 'file', os.path.getsize(out))


def load(path):
    L = json.load(open(path)); d = np.frombuffer(zlib.decompress(base64.b64decode(L['h'])), '<u2').reshape(L['nz'], L['nx']).astype(np.int64).copy(); d[:, 0] = np.cumsum(d[:, 0]); return np.cumsum(d, 1) % 65536 / 64 - 20


if __name__ == '__main__': main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else str(DATA / 'land.json'))
