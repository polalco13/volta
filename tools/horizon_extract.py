"""Step 1 of tools/horizon.py: everything 13 km round out of the Geofabrik OSM extract, as one pickle in game metres, and the heights of the land.
   python horizon_extract.py cataluna.osm.pbf cache.pkl
   python horizon_extract.py heights heights.npz        (some 30 pictures from the ICGC)
   python horizon_extract.py extras cadastre_bu_08900.zip trees/ extras.pkl"""
import sys, os, pickle, time, math, io, gzip
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from city import LAT0, LON0, KX, KZ
BOX = (-14500, -13500, 12500, 11500)
FAR = (-64000, -64000, 64000, 64000)

def heights(out):
    """Model d'elevacions del terreny 5 m of the Institut Cartografic i Geologic de Catalunya, CC BY 4.0: bare ground without houses or trees. Outside Catalonia and at sea it holds 0."""
    import urllib.request
    from PIL import Image
    from scipy.ndimage import map_coordinates, uniform_filter
    URL = 'https://geoserveis.icgc.cat/servei/catalunya/contextmaps-terreny-5m-rgb/wmts/%d/%d/%d.png'
    def grid(z, box, cell):
        n = 2 ** z * 512; X = np.arange(box[0], box[2] + 1, cell); Z = np.arange(box[1], box[3] + 1, cell)
        u = (LON0 + X / KX + 180) / 360 * n - .5; la = np.radians(LAT0 - Z / KZ); v = (1 - np.arcsinh(np.tan(la)) / math.pi) / 2 * n - .5
        x0, x1, y0, y1 = [int(q // 512) for q in (u.min(), u.max() + 1, v.min(), v.max() + 1)]; H = np.zeros(((y1 - y0 + 1) * 512, (x1 - x0 + 1) * 512), np.float32)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                try: b = urllib.request.urlopen(urllib.request.Request(URL % (z, x, y), headers={'User-Agent': 'horizon.py'}), timeout=60).read()
                except urllib.error.HTTPError as e:
                    if e.code == 404: continue
                    raise
                if b[:2] == b'\x1f\x8b': b = gzip.decompress(b)
                a = np.asarray(Image.open(io.BytesIO(b)).convert('RGBA')).astype(np.int64); h = (a[..., 0] * 65536 + a[..., 1] * 256 + a[..., 2]) * .1 - 10000; H[(y - y0) * 512:(y - y0 + 1) * 512, (x - x0) * 512:(x - x0 + 1) * 512] = np.where((a[..., 3] > 0) & (h > -50) & (h < 4000), h, 0)
        k = max(1, int(round(cell / (40075016.7 * math.cos(math.radians(LAT0)) / n)))); H = uniform_filter(H, k); V, W = np.meshgrid(v - y0 * 512, u - x0 * 512, indexing='ij'); return map_coordinates(H, [V, W], order=1)
    np.savez_compressed(out, near=grid(12, BOX, 25), near_box=BOX, near_cell=25, far=grid(9, FAR, 500), far_box=FAR, far_cell=500)

def extras(cadastre, trees, out):
    """Storeys of every part of a building from the Cadastre (floors, area, centre), and the trees of Barcelona's open data (CC BY 4.0), in game metres."""
    import zipfile, re, csv, glob
    from pyproj import Transformer
    T = Transformer.from_crs(25831, 4326, always_xy=True); z = zipfile.ZipFile(cadastre); f = z.open(next(n for n in z.namelist() if n.endswith('.buildingpart.gml'))); F, buf = [], b''; n = re.compile(rb'numberOfFloorsAboveGround>(-?\d+)<'); p = re.compile(rb'<gml:posList[^>]*>([^<]+)<')
    while b := f.read(1 << 24):
        q = (buf + b).split(b'</bu-ext2d:BuildingPart>'); buf = q.pop()
        for s in q:
            m, l = n.search(s), p.search(s)
            if not (m and l): continue
            a = np.array(l[1].split(), float).reshape(-1, 2)[:-1]; o = a[0].copy(); x, y = (a - o).T; c = x * np.roll(y, -1) - np.roll(x, -1) * y; A = c.sum() / 2
            if abs(A) > 4: F.append((int(m[1]), abs(A), o[0] + ((x + np.roll(x, -1)) * c).sum() / 6 / A, o[1] + ((y + np.roll(y, -1)) * c).sum() / 6 / A))
    F = np.array(F); lo, la = T.transform(F[:, 2], F[:, 3]); F[:, 2], F[:, 3] = (lo - LON0) * KX, -(la - LAT0) * KZ
    t = [(float(r['longitud']), float(r['latitud'])) for g in sorted(glob.glob(os.path.join(trees, 'arbrat-*.csv'))) for r in csv.DictReader(open(g, encoding='utf-8-sig')) if r['longitud'] and r['latitud']]; t = np.array(t)
    pickle.dump(dict(floors=F, trees=np.column_stack([(t[:, 0] - LON0) * KX, -(t[:, 1] - LAT0) * KZ])), open(out, 'wb')); print('parts', len(F), 'trees', len(t))

if sys.argv[1] == 'extras': extras(*sys.argv[2:5]); sys.exit()
if sys.argv[1] == 'heights': heights(sys.argv[2]); sys.exit()
import osmium
W, E, S, N = LON0 + BOX[0] / KX, LON0 + BOX[2] / KX, LAT0 - BOX[3] / KZ, LAT0 - BOX[1] / KZ
ROAD = {'motorway': 0, 'motorway_link': 1, 'trunk': 0, 'trunk_link': 1, 'primary': 1, 'primary_link': 2, 'secondary': 2, 'secondary_link': 3, 'tertiary': 3, 'tertiary_link': 4, 'unclassified': 4, 'residential': 5, 'living_street': 5, 'pedestrian': 6, 'service': 7}
xy = lambda ns: np.array([((n.lon - LON0) * KX, -(n.lat - LAT0) * KZ) for n in ns], np.float32)
def num(s):
    try: return float(str(s).split(';')[0].replace('m', '').strip())
    except ValueError: return None
class H(osmium.SimpleHandler):
    def __init__(s): super().__init__(); s.b = []; s.parts = []; s.r = []; s.rail = []; s.ww = []; s.a = []; s.t = []; s.ele = []; s.mm = []; s.coast = []
    def node(s, n):
        T = n.tags
        if not T or not (W < n.location.lon < E and S < n.location.lat < N): return
        p = ((n.location.lon - LON0) * KX, -(n.location.lat - LAT0) * KZ)
        if T.get('natural') == 'tree': s.t.append(p)
        if 'ele' in T and num(T['ele']) is not None: s.ele.append((*p, num(T['ele']), T.get('natural') or T.get('man_made') or ''))
        if T.get('man_made') in ('mast', 'tower', 'chimney', 'communications_tower'): s.mm.append((*p, num(T.get('height', '')) or 0, T['man_made'], T.get('name', '')))
    def way(s, w):
        T = w.tags; k = T.get('highway'); rw = T.get('railway'); ww = T.get('waterway')
        if T.get('natural') == 'coastline':
            try: s.coast.append(xy(w.nodes).astype(float))
            except osmium.InvalidLocationError: pass
        if not (k in ROAD or rw in ('rail', 'light_rail', 'subway') or ww in ('river', 'canal')): return
        try: p = xy(w.nodes)
        except osmium.InvalidLocationError: return
        if len(p) < 2 or p[:, 0].max() < BOX[0] or p[:, 0].min() > BOX[2] or p[:, 1].max() < BOX[1] or p[:, 1].min() > BOX[3]: return
        if T.get('tunnel') in ('yes', 'building_passage', 'culvert') and k != 'service': return
        if k in ROAD:
            if k == 'service' and T.get('service') in ('driveway', 'parking_aisle', 'drive-through'): return
            s.r.append((ROAD[k], num(T.get('lanes', '')) or 0, T.get('oneway') == 'yes', 'bridge' in T, T.get('name', ''), p))
        elif rw: s.rail.append((rw, 'bridge' in T, T.get('service', ''), p))
        else: s.ww.append((ww, num(T.get('width', '')) or 0, T.get('name', ''), p))
    def area(s, a):
        T = a.tags; bd = T.get('building'); pt = T.get('building:part'); k = None
        if bd and bd != 'no' or pt and pt != 'no': k = 'b'
        else:
            for q in ('natural', 'waterway', 'leisure', 'landuse', 'man_made', 'amenity', 'aeroway'):
                v = T.get(q)
                if v in ('water', 'wood', 'scrub', 'heath', 'grassland', 'riverbank', 'dock', 'park', 'garden', 'golf_course', 'pitch', 'common', 'nature_reserve', 'recreation_ground', 'cemetery', 'forest', 'grass', 'allotments', 'meadow', 'farmland', 'village_green', 'reservoir', 'basin', 'railway', 'industrial', 'retail', 'commercial', 'residential', 'pier', 'bridge', 'wetland', 'mud', 'track', 'stadium', 'marina', 'flowerbed', 'grave_yard', 'construction', 'brownfield', 'orchard', 'parking', 'beach', 'sand', 'bare_rock', 'vineyard', 'quarry', 'greenhouse_horticulture', 'plant_nursery', 'port', 'harbour', 'breakwater', 'groyne', 'apron', 'runway', 'taxiway', 'aerodrome'): k = v; break
        if not k: return
        try:
            R = [(xy(o), [xy(i) for i in a.inner_rings(o)]) for o in a.outer_rings()]
        except osmium.InvalidLocationError: return
        R = [r for r in R if len(r[0]) > 3 and r[0][:, 0].max() > BOX[0] and r[0][:, 0].min() < BOX[2] and r[0][:, 1].max() > BOX[1] and r[0][:, 1].min() < BOX[3]]
        if not R: return
        if k == 'b':
            q = (num(T.get('height', '')), num(T.get('building:levels', '')), num(T.get('min_height', '')) or (num(T.get('building:min_level', '')) or 0) * 3.3, bd or pt, T.get('name', ''), T.get('roof:shape', ''))
            for o, i in R: (s.b if bd else s.parts).append((*q, o, i))
        else:
            for o, i in R: s.a.append((k, T.get('name', ''), o, i))
t = time.time(); h = H(); h.apply_file(sys.argv[1], locations=True, idx='flex_mem')
pickle.dump({k: getattr(h, k) for k in ('b', 'parts', 'r', 'rail', 'ww', 'a', 't', 'ele', 'mm', 'coast')}, open(sys.argv[2], 'wb'))
print({k: len(getattr(h, k)) for k in ('b', 'parts', 'r', 'rail', 'ww', 'a', 't', 'ele', 'mm', 'coast')}, '%.0fs' % (time.time() - t))
