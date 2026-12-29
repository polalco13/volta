"""OpenStreetMap + Cadastre + open data of the city + Bicing stations -> compact binary world for the browser.
usage: build_map.py osm.pkl cadastre.pkl opendata_dir station_information.json outdir
  the ride area is public/data/outline.json from tools/outline.py. osm.pkl from tools/extract.py, cadastre.pkl from tools/cadastre.py; opendata_dir holds trees/, objects/, shops/ and admin/ from
  Open Data BCN (CC BY 4.0); station_information.json is the GBFS feed of Bicing.
World axes: x = metres east, z = metres south of the origin in src/city.js. y is up, streets sit at y=0. Traffic keeps right.
"""
import base64
import sys, csv, json, math, pickle, time, re, os, hashlib, difflib, unicodedata
from collections import defaultdict, Counter
from multiprocessing import Pool
from pathlib import Path
import numpy as np, shapely
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, box, MultiLineString, shape
from shapely.ops import unary_union, linemerge, polygonize
from shapely.strtree import STRtree
import mapbox_earcut as earcut
sys.path.insert(0, str(Path(__file__).resolve().parent))   # python -I leaves it out
import city, cadastre
from outline import ride_area, sea_faces

TILE = 256.0
T0 = time.time()
def log(*a): print('%5.1fs' % (time.time() - T0), *a, flush=True)
def P(lon, lat): return city.project(lat, lon)
def PL(pts): return [P(a, b) for a, b in pts]
X0, Z0 = P(city.WEST, city.NORTH); X1, Z1 = P(city.EAST, city.SOUTH)   # the box round the ride area
AREA = ride_area(); shapely.prepare(AREA)
EDGE = AREA.buffer(100, quad_segs=2)   # the detailed ground stops here; beyond it lies the ground of tools/horizon.py

def num(v, d=None):
    if v is None: return d
    m = re.match(r'\s*(-?\d+(\.\d+)?)', str(v))
    if not m: return d
    f = float(m.group(1))
    if "'" in str(v) or 'ft' in str(v): f *= 0.3048
    return f
def yard(t):
    """ground that is paved although the map says no more than whose it is"""
    return t.get('landuse') in ('industrial', 'commercial', 'retail', 'harbour', 'port', 'depot', 'garages', 'military', 'cemetery', 'education', 'religious') or t.get('leisure') in ('sports_centre', 'stadium', 'track', 'marina', 'pitch', 'playground', 'swimming_pool', 'water_park') or t.get('amenity') in ('parking', 'school', 'university', 'college', 'hospital', 'grave_yard', 'monastery', 'fuel') or t.get('tourism') in ('zoo', 'theme_park', 'museum') or t.get('man_made') in ('pier', 'breakwater', 'quay', 'wastewater_plant', 'works')
def rnd(i, k=0):
    return int(hashlib.md5(f'{i}:{k}'.encode()).hexdigest()[:8], 16) / 0xffffffff

def area_poly(a):
    out = []
    for o, inn in a[3]:
        if len(o) < 4: continue
        p = Polygon(PL(o), [PL(i) for i in inn if len(i) >= 4])
        if not p.is_valid: p = p.buffer(0)
        if not p.is_empty: out.append(p)
    return unary_union(out) if len(out) != 1 else out[0]
def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def split(g, size=512):
    """polygons cut in halves until none is wider than `size`: a wood of many square kilometres is slow to cut a tile from"""
    out, todo = [], polys(g)
    while todo:
        p = todo.pop(); x0, z0, x1, z1 = p.bounds
        if max(x1 - x0, z1 - z0) <= size: out.append(p); continue
        if not p.is_valid: p = p.buffer(0)
        m, a = ((x0 + x1) / 2, (z0 + z1) / 2), x1 - x0 > z1 - z0
        for b in ((x0, z0, m[0], z1), (m[0], z0, x1, z1)) if a else ((x0, z0, x1, m[1]), (x0, m[1], x1, z1)): todo += polys(p.intersection(box(*b)))
    return out
def lines(g):
    if g.is_empty: return []
    if g.geom_type in ('LineString', 'LinearRing'): return [g]
    return [p for q in getattr(g, 'geoms', []) for p in lines(q)]

LANE = 3.1
ROADW = dict(motorway=(9, 16), motorway_link=(5.5, 9), trunk=(7, 13), primary=(7, 12), secondary=(6.6, 10.5), tertiary=(6.2, 9), unclassified=(5.2, 7.6), residential=(5, 7.2),
             living_street=(4.4, 5.5), service=(3.6, 4.2), trunk_link=(5, 8), primary_link=(5, 8), secondary_link=(5, 7), tertiary_link=(5, 7), road=(5, 7), pedestrian=(4, 4))
RANK = {k: i for i, k in enumerate(['trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'pedestrian', 'cycleway', 'footway', 'path'])}
RANK.update(motorway=0, track=11, bridleway=11)
TRACKS = ('track', 'path', 'bridleway', 'cycleway', 'footway')   # ways through the woods: in the graph, but without kerbs, lamps or cars
MINOR = ('service', 'living_street', 'pedestrian')
def oneway(t): return t.get('oneway') in ('yes', '1', '-1', 'true') or t.get('junction') == 'roundabout'
def way_width(t):
    """carriageway of a street whose house fronts say nothing: from its lanes, or typical for its class"""
    a, b = ROADW[t['highway']]
    w = a if oneway(t) else b
    ln = num(t.get('lanes'))
    if ln: w = max(w * .8, min(ln * LANE + .5, 17))
    ww = num(t.get('width'))
    if ww and 3 < ww < 22: w = ww
    return w
def nobike(t):
    """motorways and ring roads: drawn and driven on, never ridden"""
    k = t['highway'].replace('_link', ''); return k == 'motorway' or t.get('motorroad') == 'yes' or k == 'trunk' and t.get('bicycle') == 'no'
def fast_width(t):
    """a ring road from edge to edge, hard shoulders included"""
    return min(22, (num(t.get('lanes')) or (1 if t['highway'].endswith('_link') else 3)) * 3.5 + 2)
def parked(t):
    """metres that parked cars take beside the lanes"""
    k = sum(1 for s in ('left', 'right') if (t.get('parking:' + s) or t.get('parking:both')) in ('lane', 'parallel', 'street_side', 'yes', 'half_on_kerb'))
    return 2.1 * k
def carriageway(t, W):
    """kerb to kerb between fronts W metres apart: a quarter of the street for each pavement, so an Eixample street of 20 m gets 10"""
    ln = num(t.get('lanes'))
    if W < 24: w = W * .5
    else: w = min(W - 8, (ln or (2 if oneway(t) else 3)) * LANE + .5 + (parked(t) or 2.1))
    if ln and W < 24: w = max(w, min(ln * 2.75 + .3, W - 2.4))
    return max(2.6, min(w, W - 1.8))
def tunnel(t): return t.get('tunnel') in ('yes', 'culvert') or (num(t.get('layer'), 0) or 0) < 0 or t.get('indoor') == 'yes' or t.get('level', '0').startswith('-')

def buried(t):
    """a street one cannot see from above; one below ground level without a roof is a cutting, like most of the Ronda de Dalt"""
    return tunnel(t) and (t.get('tunnel', 'no') != 'no' or t.get('covered') == 'yes' or t.get('indoor') == 'yes' or t['highway'] in ('service', 'pedestrian', *TRACKS))

# ---------------------------------------------------------------- walls: numbers of the game's materials
STUCCO, STONE, BRICK, GLASS, CONCRETE, PLAIN, METAL = 2, 3, 1, 4, 5, 6, 7
HUES = {STUCCO: (0xc9a56b, 0xdccdaa, 0xdccdaa, 0xc58f72, 0x9aa08a, 0xa8644a, 0xd3bf98), STONE: (0xb7a184, 0xb7a184, 0xc4b295, 0x8d7c66), BRICK: (0x9c5a3e, 0xa4654a, 0x8f5239),
        CONCRETE: (0xa5a198, 0x99958c, 0xb4aea2), GLASS: (0x6f8894, 0x7d9096, 0x5e7884), PLAIN: (0xcbbd9f, 0xb9ad98), METAL: (0xaeb4b8, 0x9aa3a8)}
TERRACOTTA = 0xb0694a
COLN = dict(white='#e8e6df', black='#2a2a2c', brown='#6d5039', red='#8e3b2e', yellow='#c9a869', grey='#8d8f91', gray='#8d8f91', beige='#d6c7a5', green='#5d7a63', blue='#5c7f9c',
            silver='#b4b9bd', cream='#e9dfc6', orange='#b9683e', gold='#c9a13a', lightgrey='#b9bbbb', darkgrey='#55585a', lightgray='#b9bbbb', darkgray='#55585a', sandstone='#cbb488', tan='#c8ad80')
def colour(v):
    if not v: return None
    v = v.strip().lower().split(';')[0]
    v = COLN.get(v, v)
    if re.match(r'^#[0-9a-f]{6}$', v): return int(v[1:], 16)
    if re.match(r'^#[0-9a-f]{3}$', v): return int(''.join(c * 2 for c in v[1:]), 16)
    return None
ROOFS = {'flat': 0, 'gabled': 1, 'hipped': 2, 'pyramidal': 3, 'dome': 4, 'skillion': 5, 'round': 6, 'mansard': 7, 'gambrel': 7, 'onion': 8, 'cone': 3, 'half-hipped': 2, 'conical': 3, 'saltbox': 1}
SHED = 600   # square metres from which a one-storey workshop is a big shed
def wall_of(year, use, h, r, shed=False):
    """what a Barcelona house of that year is made of; r is a steady number for the plot"""
    if shed and year > 1955: return METAL if r < .45 else CONCRETE if r < .75 else STUCCO if r < .92 else BRICK
    if year > 1960 and (use == '1_office' or h > 45): return GLASS if r < .55 else CONCRETE if r < .85 else STONE
    if use == 'industrial': return BRICK if r < .45 else STUCCO if r < .85 else CONCRETE
    for until, brick, stone, concrete in ((1860, 0, .22, 0), (1939, .02, .36, 0), (1954, .18, .12, 0), (1980, .52, .08, .05), (9999, .27, .2, .1)):
        if year <= until: break
    return BRICK if r < brick else STONE if r < brick + stone else CONCRETE if r < brick + stone + concrete else STUCCO
def hue(mat, r, s):
    """one colour of the material, a touch lighter or darker for each plot"""
    c = HUES[mat][int(r * .999 * len(HUES[mat]))]; k = .94 + .12 * s
    return sum(min(255, round(((c >> b) & 255) * k)) << b for b in (16, 8, 0))
def shed_height(area, r): return (8 if area < 3000 else 10.5) + r * 3
def storeys(floors, year, old):
    """height of a house with that many floors above ground, parapet included"""
    if floors <= 1: return 4.5
    up = 3.35 if year < 1940 else 2.95 if year > 1950 else 3.35 - .04 * (year - 1940)
    return (3.8 if old else 4.6) + (floors - 1) * up + 1

# ---------------------------------------------------------------- names in normal capitals
SMALL = set("a al als amb and by d da de del dels des di do dos du e el els en i la las les lo los of per y".split())
def bare(s): return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if c.isalnum())
def flat(s): return ''.join(c for c in unicodedata.normalize('NFD', s.upper()) if not unicodedata.combining(c))
class Spelling:
    """Learns from OpenStreetMap how each word is written, then gives names that are all capitals their accents and small letters back."""
    def __init__(s, texts):
        n = defaultdict(Counter)
        for t in texts:
            for w in re.findall(r"[^\W\d_]+", t):
                if len(w) < 2 or w.isupper() and len(w) > 4: continue
                n[flat(w)][w] += 1
        s.known = {k: max(c.items(), key=lambda q: (q[1], q[0]))[0] for k, c in n.items()}
    def word(s, w, first):
        if not first and w.lower() in SMALL: return w.lower()
        k = s.known.get(flat(w)); up = w[0].upper() + w[1:].lower()
        if any(unicodedata.combining(c) for c in unicodedata.normalize('NFD', w)): return up      # it has its accent already
        if k: return k if k.isupper() or any(c.isupper() for c in k[1:]) else k[0].upper() + k[1:]
        return w.upper() if len(w) < 4 and not re.search('[AEIOUÀÈÉÍÒÓÚ]', w.upper()) else up
    def __call__(s, name):
        name = re.sub(r'\s+', ' ', name.replace('´', "'").replace('`', "'").replace('’', "'")).strip(' .,-')
        if sum(c.islower() for c in name) > 1: return name
        out, last = [], 0
        for m in re.finditer(r"[^\W\d_]+", name):
            w, prev, nxt = m.group(), name[:m.start()].rstrip(), name[m.end():m.end() + 1]
            out.append(name[last:m.start()]); last = m.end()
            if nxt == "'" and w.upper() in ('L', 'D'): out.append(w.upper() if not prev or prev[-1] in '-/(' else w.lower())
            elif name[m.start() - 1:m.start()] == "'" and len(w) == 1: out.append(w.lower())
            else: out.append(s.word(w, not prev or prev[-1] in '-/(.:|"'))
        return ''.join(out) + name[last:]

# ---------------------------------------------------------------- tile worker
G = {}
def init(d): G.update(d)
def tri(poly, ox, oz):
    vs, ix = [], []
    base = 0
    for p in polys(poly):
        if p.area < .02: continue
        rings = [np.asarray(p.exterior.coords)[:-1, :2]] + [np.asarray(i.coords)[:-1, :2] for i in p.interiors]
        v = np.concatenate(rings); ends = np.cumsum([len(r) for r in rings]).astype(np.uint32)
        t = earcut.triangulate_float64(v, ends)
        if not len(t): continue
        t = np.asarray(t, np.uint32).reshape(-1, 3)
        a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
        cr = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
        t[cr > 0] = t[cr > 0][:, ::-1]     # face up in a y-up, z-south frame
        vs.append(np.round((v - [ox, oz]) * 100 + 2000).clip(0, 65535).astype(np.uint16)); ix.append(t + base); base += len(v)
    if not vs: return np.zeros((0, 2), np.uint16), np.zeros(0, np.uint32)
    return np.concatenate(vs), np.concatenate(ix).ravel().astype(np.uint32)
def near(key, b):
    tr, gs = G[key]
    return [gs[i] for i in tr.query(b)]
GRID = [.01]
def clean(g):
    """snap to a 1 cm grid: keeps GEOS away from near-degenerate slivers"""
    g = shapely.set_precision(g if g.is_valid else shapely.make_valid(g), GRID[0]); p = polys(g)
    return Polygon() if not p else p[0] if len(p) == 1 else g if g.geom_type == 'MultiPolygon' else unary_union(p)
def buf(g, d, **k):
    """buffer, falling back to round joins when GEOS cannot close a mitred ring"""
    for kw in (k, dict(join_style=1, quad_segs=2), dict(join_style=3)):
        try: return g.buffer(d, **kw)
        except shapely.errors.GEOSException: g = shapely.set_precision(g, .02)
    return unary_union([p.buffer(d, quad_segs=1) for p in polys(g)])
def tile(job):
    tx, tz = job
    b = box(tx * TILE, tz * TILE, (tx + 1) * TILE, (tz + 1) * TILE); big = b.buffer(12, join_style=2); b = b.intersection(EDGE)
    U = lambda k: clean(unary_union([g.intersection(big) for g in near(k, big)])) if G[k][1] else Polygon()
    bld = U('bld'); water = U('water'); bridge = U('bridge')
    solid = clean(big.difference(water).union(bridge))
    road = clean(U('roads').difference(bld.buffer(1.5, join_style=2)).union(U('passages')).intersection(solid))
    road = clean(buf(buf(buf(road, -.5, quad_segs=3), 1.1, quad_segs=3), -.6, quad_segs=3).simplify(.06))
    # fill slivers of pavement that would be too thin to read as kerb
    pav = clean(solid.difference(road))
    pav = clean(buf(buf(pav, -.45, join_style=2), .45, join_style=2)).intersection(solid)
    road = solid.difference(pav)
    paths = U('paths'); wild = U('wild')
    road = clean(road); grass = U('grass').difference(U('hard')).difference(clean(road.buffer(.9))).difference(paths).intersection(solid).difference(bridge); grass = clean(grass.simplify(.08))
    gravel = clean(paths.intersection(U('grass')).union(wild.difference(grass).difference(U('hard'))).difference(road.buffer(.9)).intersection(solid).difference(bridge))
    sand = clean(U('sand').difference(paths).difference(U('hard')).difference(road.buffer(.9)).difference(bld).intersection(solid).difference(bridge))
    grass = clean(grass.difference(sand)); gravel = clean(gravel.difference(sand))
    pave = pav.difference(grass).difference(gravel).difference(sand)
    ox, oz = tx * TILE, tz * TILE
    out = {}
    for k, g in dict(road=road, pave=pave, grass=grass, gravel=gravel, sand=sand).items():
        out[k] = tri(g.intersection(b), ox, oz)
    kerb = [np.asarray(l.coords, np.float32) for l in lines(LineString() if road.is_empty else road.boundary.intersection(b) if water.is_empty else road.boundary.intersection(b).difference(water.boundary.buffer(.3))) if l.length > .4]
    yel = clean(buf(clean(road.difference(U('nomark'))), -.32, join_style=2))
    yl = LineString() if yel.is_empty else yel.boundary.difference(clean(U('nomark').buffer(.6))).difference(big.boundary.buffer(1.2)).intersection(b)
    yl = [l for l in lines(yl) if len(l.coords) > 1]; yl = linemerge(MultiLineString(yl)) if len(yl) > 1 else MultiLineString(yl)
    yellow = [np.asarray(l.simplify(.05).coords, np.float32) for l in lines(yl) if l.length > 5]
    pts = []; rb = road.boundary if not road.is_empty else None
    pr = shapely.prepared.prep(road); pb = shapely.prepared.prep(bld.buffer(.3)); ps = shapely.prepared.prep(solid)
    for i, (x, z), far in G['pts'].get((tx, tz), []):
        q = Point(x, z); on = pr.contains(q)
        if on:   # slide to the kerb
            c = rb.interpolate(rb.project(q)); d = c.distance(q)
            if d < far and d > 1e-6: x, z = c.x + (c.x - x) / d * .55, c.y + (c.y - z) / d * .55
        q = Point(x, z)
        if ps.contains(q) and not pb.contains(q) and not pr.contains(q): pts.append((i, x, z))
    return job, out, kerb, yellow, pts

def safe_tile(job):
    import traceback
    for grid in (.01, .02, .03, .05):       # a coarser snap settles the rare tile GEOS cannot close
        GRID[0] = grid
        try: return tile(job)
        except Exception: bad = traceback.format_exc()
        finally: GRID[0] = .01
    return job, bad
# ---------------------------------------------------------------- output packing
class Pack:
    def __init__(s): s.head, s.data, s.off = {}, [], 0
    def add(s, name, arr):
        arr = np.ascontiguousarray(arr); b = arr.tobytes(); pad = -len(b) % 8
        s.head[name] = [arr.dtype.name, s.off, int(arr.size)]; s.data.append(b + b'\0' * pad); s.off += len(b) + pad
    def polylines(s, name, ls, dtype=np.float32):
        s.add(name + '.at', np.cumsum([0] + [len(l) for l in ls]).astype(np.uint32))
        s.add(name + '.xy', (np.concatenate(ls) if ls else np.zeros((0, 2))).astype(dtype).ravel())
    def save(s, path, extra=None):
        h = json.dumps(dict(sections=s.head, **(extra or {})), ensure_ascii=False, separators=(',', ':')).encode()
        h += b' ' * (-(len(h) + 8) % 8)
        raw = b'LDN1' + len(h).to_bytes(4, 'little') + h + b''.join(s.data); n = 786432; open(path, 'w').write('[\n' + ',\n'.join('"' + base64.b64encode(raw[i:i + n]).decode() + '"' for i in range(0, len(raw), n)) + '\n]\n'); log(path, os.path.getsize(path) // 1024, 'KB')

def read(path, sep=','):
    with open(path, encoding='utf-8-sig', newline='') as f: yield from csv.DictReader(f, delimiter=sep)
def spots(path, lat='latitud', lon='longitud'):
    """rows of a city table that lie in the ride area, with their place: (x, z, row)"""
    for r in read(path):
        if not r[lat] or not r[lon]: continue
        x, z = P(float(r[lon]), float(r[lat]))
        if AREA.contains(Point(x, z)): yield x, z, r

TREE = (('platanus', 1), ('celtis', 2), ('tipuana', 3), ('styphnolobium', 4), ('sophora', 4), ('tilia', 5), ('pinus', 7), ('cedrus', 7), ('cupressus', 8), ('hesperocyparis', 8), ('platycladus', 8), ('jacaranda', 9),
        ('citrus', 10), ('prunus', 10), ('pyrus', 10), ('malus', 10), ('eriobotrya', 10), ('punica', 10), ('olea', 10), ('robinia', 11), ('gleditsia', 11), ('melia', 12), ('koelreuteria', 12), ('populus', 13), ('quercus', 14), ('ulmus', 15), ('zelkova', 15))
PALMS = ('washingtonia', 'phoenix', 'trachycarpus', 'livistona', 'archontophoenix', 'syagrus', 'butia', 'chamaerops', 'brahea', 'howea', 'sabal', 'roystonea', 'jubaea')
SIZE = dict(PRIMERA=1, SEGONA=2, TERCERA=3, EXEMPLAR=3)   # the city's classes go by girth
def tree_value(species, size):
    g = species.lower().split(' ')[0]
    return (6 if g in PALMS else dict(TREE).get(g, 0)) * 10 + size

KINDS = ['bar', 'restaurant', 'bakery', 'pharmacy', 'clothes', 'supermarket', 'hairdresser', 'bank', 'hotel', 'bookshop', 'optician', 'phone', 'office', 'other']
CENSUS_KIND = (('Bars', 'bar'), ('Restaurants', 'restaurant'), ('Serveis de menjar', 'restaurant'), ('serveis de menjar', 'restaurant'), ('Plats preparats', 'restaurant'), ('Pa, pastisseria', 'bakery'), ('Xocolateries', 'bakery'),
               ('Farmàcies', 'pharmacy'), ('Vestir', 'clothes'), ('Calçat', 'clothes'), ('Autoservei', 'supermarket'), ('Fruites', 'supermarket'), ('Grans magatzems', 'supermarket'), ('Perruqueries', 'hairdresser'), ("Centres d'estètica", 'hairdresser'),
               ('Finances', 'bank'), ("serveis d'allotjament", 'hotel'), ('Llibres', 'bookshop'), ('Òptiques', 'optician'), ('Serveis de telecomunicacions', 'phone'), ('Locutoris', 'phone'), ('Informàtica', 'phone'),
               ('Serveis a les empreses', 'office'), ('Activitats immobiliàries', 'office'), ('Agències de viatge', 'office'), ('Administració', 'office'), ('Associacions', 'office'))
OSM_KIND = dict(bar='bar', pub='bar', cafe='bar', restaurant='restaurant', fast_food='restaurant', bakery='bakery', pastry='bakery', confectionery='bakery', chocolate='bakery', ice_cream='bakery', pharmacy='pharmacy', clothes='clothes', shoes='clothes',
                boutique='clothes', fashion_accessories='clothes', bag='clothes', supermarket='supermarket', convenience='supermarket', greengrocer='supermarket', department_store='supermarket', hairdresser='hairdresser', beauty='hairdresser', cosmetics='hairdresser',
                bank='bank', hotel='hotel', hostel='hotel', guest_house='hotel', books='bookshop', newsagent='bookshop', stationery='bookshop', optician='optician', mobile_phone='phone', computer='phone', electronics='phone', estate_agent='office', travel_agency='office', insurance='office', coworking='office')
NOT_A_SHOP = {'vacant', 'no', 'yes', 'marketplace', 'mall', 'kiosk', 'ticket'}
def alike(a, b):
    a, b = bare(a), bare(b)
    return bool(a and b) and (len(min(a, b, key=len)) > 2 and (a in b or b in a) or difflib.SequenceMatcher(None, a, b).ratio() > .62)
def premises(d, census, spell):
    """Every named business on a ground floor: the city's census, brought up to date with OpenStreetMap, which is newer. The same name nearby confirms a
    unit and gives its spelling; a stranger on the map takes the place of the nearest unit nobody confirmed, or is new. -> [(x, z, name, kind)]"""
    units = []
    for x, z, r in census:
        act = r['Nom_Activitat'].strip(); name = r['Nom_Local'].strip()
        if act.startswith('Locals buits') or 'emmagatzematge' in act or len(bare(name)) < 2 or bare(name) in ('sn', 'sensenom', 'sinnombre', 'buit'): continue
        units.append([x, z, spell(name), next((k for a, k in CENSUS_KIND if act.startswith(a)), 'other'), False])
    seen = []
    for t, lon, lat in [(n[3], n[1], n[2]) for n in d['nodes']] + [(a[2], *np.mean(a[3][0][0][:-1], 0)) for a in d['areas'] if a[3]]:
        k = t.get('shop') or (t.get('amenity') if t.get('amenity') in OSM_KIND else None) or (t.get('tourism') if t.get('tourism') in OSM_KIND else None) or (t.get('office') if t.get('office') in OSM_KIND else None)
        name = t.get('name'); x, z = P(lon, lat)
        if not k or k in NOT_A_SHOP or not name or not bare(name) or not AREA.contains(Point(x, z)) or (num(t.get('level'), 0) or 0) > 0: continue
        seen.append((x, z, name.strip(), OSM_KIND.get(k, 'other')))
    tree = STRtree([Point(u[0], u[1]) for u in units]); new = []; strangers = []
    for q in seen:
        near = sorted(tree.query(Point(q[0], q[1]), 'dwithin', 45), key=lambda i: math.hypot(units[i][0] - q[0], units[i][1] - q[1]))
        hit = next((i for i in near if not units[i][4] and alike(units[i][2], q[2])), None)
        if hit is None: strangers.append((q, near)); continue
        units[hit][2:] = [q[2], q[3] if q[3] != 'other' else units[hit][3], True]
    for q, near in strangers:
        if any(alike(units[i][2], q[2]) for i in near if units[i][4]): continue
        free = next((i for i in near if not units[i][4] and math.hypot(units[i][0] - q[0], units[i][1] - q[1]) < 12), None)
        if free is None: new.append(q)
        else: units[free][2:] = [q[2], q[3], True]
    return [tuple(u[:4]) for u in units] + new, Counter(confirmed=sum(u[4] for u in units), census_only=sum(not u[4] for u in units), only_on_the_map=len(new))

HILLS = ('Parc del Carmel', 'Parc del Guinardó', 'Parc de la Creueta del Coll', 'Parc de Guinardó', 'Parc del Turó de la Peira', 'Parc del Putxet', 'Parc Central de Nou Barris', 'Parc de Can Mora')
HOLY = ('cathedral', 'church', 'chapel', 'basilica', 'monastery', 'convent', 'castle', 'tower', 'triumphal_arch')
def main(osm, cad, open_data, stations, outdir):
    d = pickle.load(open(osm, 'rb')); blds = pickle.load(open(cad, 'rb')); log('loaded')
    zone = AREA.buffer(450, quad_segs=1); shapely.prepare(zone)
    def span(p): c = np.array(p); return *c.min(0), *c.max(0)
    def keep_near(L, ring):
        b = np.array([span(ring(q)) for q in L]); (a0, z1), (a1, z0) = P(b[:, 0], b[:, 1]), P(b[:, 2], b[:, 3]); return [q for q, ok in zip(L, shapely.intersects(zone, shapely.box(a0, z0, a1, z1))) if ok]
    coastal = [w for w in d['ways'] if w[1].get('natural') == 'coastline']; d['areas'] = keep_near([a for a in d['areas'] if a[3]], lambda a: [q for o, _ in a[3] for q in o]); d['ways'] = keep_near([w for w in d['ways'] if w[1].get('natural') != 'coastline'], lambda w: w[2])
    c = np.array([n[1:3] for n in d['nodes']]); d['nodes'] = [n for n, ok in zip(d['nodes'], shapely.contains_xy(AREA, *P(c[:, 0], c[:, 1]))) if ok]; log('near the ride area: nodes', len(d['nodes']), 'ways', len(d['ways']), 'areas', len(d['areas']))
    names = []; nameix = {}
    def nm(s):
        if not s: return 0
        if s not in nameix: nameix[s] = len(names) + 1; names.append(s)
        return nameix[s]
    spell = Spelling([t[k] for _, _, _, t in d['nodes'] for k in ('name', 'name:ca') if k in t] + [w[1]['name'] for w in d['ways'] if 'name' in w[1]] + [a[2]['name'] for a in d['areas'] if 'name' in a[2]])
    units = json.load(open(open_data + '/admin/0301100100_UNITATS_ADM_POLIGONS.json', encoding='utf-8'))['features']
    old = next(shape(f['geometry']) for f in units if f['properties'].get('TIPUS_UA') == 'DISTRICTE' and f['properties'].get('DISTRICTE') == '01')   # Ciutat Vella
    old = shapely.transform(old, lambda c: np.column_stack(cadastre.world(c[:, 0], c[:, 1]))); oldp = shapely.prepared.prep(old)
    # ---- buildings: the Cadastre's, but churches, towers and whatever has a measured height on the map come from OpenStreetMap
    REACH = AREA.buffer(100, quad_segs=2); shapely.prepare(REACH)   # no house stands further out: there the horizon begins
    outline, parts = [], []
    for a in d['areas']:
        t = a[2]; isb, isp = t.get('building', 'no') not in ('no', 'construction', 'air_shaft', 'ruins'), t.get('building:part', 'no') != 'no'
        if t.get('man_made') in ('storage_tank', 'silo', 'gasometer') and not isp: t = {**t, 'building': 'storage_tank'}; isb = True
        if not (isb or isp) or t.get('location') == 'underground' or (num(t.get('layer'), 0) or 0) < 0: continue
        g = area_poly(a)
        if not g.is_empty and REACH.covers(g) and g.area > 1.2: (outline if isb else parts).append((a[0], t, g))
    log('on the map: buildings', len(outline), 'parts', len(parts))
    refs = [r for r in sorted(blds)]; cadp = [(ref, unary_union([cadastre.polygon(r) for f, r in blds[ref]['parts'] if f > 0])) for ref in refs]; cadp = [(k, p) for k, p in cadp if not p.is_empty]
    ctree = STRtree([p for _, p in cadp])
    prep = [p[2].representative_point() for p in parts]; ptree = STRtree(prep)
    marks, roofs, taller, named = {}, [], [], []
    for oid, t, g in outline:
        inside = [parts[i] for i in ptree.query(g, 'covers')]; tall = [p for p in inside if num(p[1].get('height'))]
        holy = t['building'] in HOLY or t.get('amenity') == 'place_of_worship' and t['building'] not in ('apartments', 'residential') and g.area > 120
        near = [(g.intersection(cadp[i][1]).area, cadp[i][0]) for i in ctree.query(g, 'intersects')]; best = max(near, default=(0, None))
        if t['building'] in ('roof', 'carport'): roofs.append((oid, t, g)); continue
        carved = sum(p[2].area for p in tall) > .3 * g.area
        if holy or carved or sum(a for a, _ in near) < .12 * g.area and g.area > 12: marks[f'o{oid}'] = (t, g, inside if carved or holy else [], best[1] if best[0] > .3 * g.area else None, holy or carved)
        else:
            if t.get('name') and best[1]: named.append((best[1], t['name']))
            if num(t.get('height')) and best[1]: taller.append((best[1], num(t['height'])))
    taller = dict(taller); named = dict(named)
    pieces = sorted(cadastre.shells(blds, [(k, m[1]) for k, m in marks.items()]), key=lambda q: (q[0], -q[1], q[2].bounds)); pieces = [q for q in pieces if REACH.covers(q[2])]
    log('pieces', len(pieces), 'own shapes', len(marks))
    census = list(spots(open_data + '/shops/cens_2024.csv', 'Latitud', 'Longitud')); shops = {r['Referencia_Cadastral'][:14] for _, _, r in census if not any(k in r['Nom_Activitat'] for k in ('emmagatzematge', 'industrials', 'Pàrquings'))}
    recs, foot, plots = [], [], {}
    def plot(key): return plots.setdefault(key, len(plots) + 1)
    def emit(key, g, h, mh, mat, col, roof=0, rh=0, rdir=None, use=0, name=None, rcol=None, lm=0, year=0):
        for p in polys(g):
            p = shapely.geometry.polygon.orient(p, 1)
            if p.area < 1: continue
            recs.append((h, mh, rh, rdir if rdir is not None else -1, mat, -1 if col is None else col, -1 if rcol is None else rcol, roof, use, nm(name), int(rnd(key, 9) * 65535), lm, year, plot(key)))
            foot.append([np.asarray(p.exterior.coords)[:-1]] + [np.asarray(i.coords)[:-1] for i in p.interiors if Polygon(i).area > 2])
    def unit(kind, code): return shapely.transform(next(shape(f['geometry']) for f in units if f['properties'].get('TIPUS_UA') == kind and f['properties'].get(kind) == code), lambda c: np.column_stack(cadastre.world(c[:, 0], c[:, 1])))
    leafy = unit('DISTRICTE', '05').union(unit('BARRI', '21')).intersection(AREA); shapely.prepare(leafy)   # Sarrià-Sant Gervasi and Pedralbes: the ground between houses that stand apart is garden, whoever owns it
    reserve = unary_union([area_poly(a) for a in d['areas'] if a[2].get('leisure') == 'nature_reserve']); shapely.prepare(reserve)   # Collserola
    def in_park(p): return reserve.contains(Point(p))
    # streets that run through a building, for archways
    drive, passages = [], []
    for w in d['ways']:
        t = w[1]; k = t.get('highway')
        if k in TRACKS and len(w[2]) > 1 and not tunnel(t) and t.get('access') not in ('no', 'private') and t.get('bicycle') != 'no' and t.get('area') != 'yes' and (k in ('track', 'path', 'bridleway') or in_park(P(*w[2][len(w[2]) // 2])) and (k == 'cycleway' or t.get('bicycle') in ('yes', 'designated', 'permissive'))):
            drive.append(w); continue
        if k not in ROADW or len(w[2]) < 2 or buried(t) and t.get('tunnel') != 'building_passage' or t.get('area') == 'yes': continue
        if k == 'service' and (t.get('service') in ('parking_aisle', 'driveway', 'drive-through', 'emergency_access', 'alley_private') or t.get('access') in ('no', 'private')): continue
        if k == 'pedestrian' and t.get('bicycle') == 'no' and 'name' not in t: continue
        drive.append(w)
        if t.get('tunnel') == 'building_passage' or t.get('covered') == 'yes': passages.append(LineString(PL(w[2])).buffer(2.6, cap_style=2))
    ptr = STRtree(passages); collide = []
    def solidify(key, g, h, mh, mat, col, **k):
        """cut an archway through a building where a street runs under it"""
        cut = [passages[i] for i in ptr.query(g, 'intersects')] if mh < 3 and h > 6.5 else []
        if not cut:
            emit(key, g, h, mh, mat, col, **k)
            if mh < 2.4 and h > .9: collide.append(g)
            return
        lo = g.difference(unary_union(cut).buffer(.4)); emit(key, g, h, 5.2, mat, col, **k); k.update(roof=0, rh=0); emit(key, lo, 5.2, mh, mat, col, **k); collide.append(lo)
    around = STRtree([g.representative_point() for *_, g in pieces]); sizes = np.array([g.area for *_, g in pieces])
    def crowded(points, r=40):
        """the share of the ground within r metres that houses cover"""
        i, j = around.query(points, 'dwithin', r); out = np.zeros(len(points)); np.add.at(out, i, sizes[j]); return out / (math.pi * r * r)
    full = crowded([g.representative_point() for *_, g in pieces]); villas = []
    top = {}
    for key, fl, _ in pieces: top[key] = max(top.get(key, 0), fl)
    whole = Counter(k for k, *_ in pieces); church = defaultdict(list)
    for (key, fl, g), dense in zip(pieces, full):
        if key in marks: church[key].append(g); continue
        b = blds[key]; year = b['year']; c = g.representative_point(); inold = oldp.contains(c); r, s = rnd(key, 1), rnd(key, 2)
        h = storeys(fl, year or 1920, inold)
        if key in taller and fl == top[key] and .5 * h - 4 < taller[key] < 1.6 * h + 12: h = taller[key]   # the map has slips of a digit
        shed = b['use'] == 'industrial' and top[key] <= 2 and g.area > SHED
        if shed: h = max(h, shed_height(g.area, s))
        mat = wall_of(year or 1920, b['use'], storeys(top[key], year or 1920, inold), r, shed); roof = rh = 0; rcol = None
        col = hue(mat, rnd(key, 3), s)
        if inold and year < 1900 and whole[key] == 1 and g.area < 90 and 2 < fl and not g.interiors and g.area / g.minimum_rotated_rectangle.area > .85 and rnd(key, 4) < .45: roof, rh, rcol = 1, 1.5, TERRACOTTA
        if b['use'] == 'residential' and top[key] <= 3 and not inold:   # outside the old town: villas in their gardens, and the small houses of the villages Barcelona swallowed
            square = not g.interiors and g.area / g.minimum_rotated_rectangle.area > .85
            if dense < .3 and g.area < 700 and (not leafy.contains(c) or reserve.contains(c)):
                villas.append(g)
                if square and g.area > 45 and fl > 1 and rnd(key, 4) < .6: roof, rh, rcol = 2, min(2.4, g.area ** .5 * .18), TERRACOTTA
            elif square and (year or 1920) < 1930 and whole[key] <= 2 and g.area < 110 and fl > 1 and rnd(key, 4) < .4: roof, rh, rcol = 1, 1.4, TERRACOTTA
        if not roof and city.CITY != 'barcelona' and b['use'] == 'residential' and not g.interiors and 24 < g.area < 420 and fl > 1 and g.area / g.minimum_rotated_rectangle.area > .72:   # ESTIMATED: a town of the Penedes is tiled where Barcelona has flat roofs, the older the more
            if rnd(key, 4) < (.86 if (year or 1920) < 1940 else .62 if year < 1980 else .5): roof, rh, rcol = 1, min(2.6, .7 + g.area ** .5 * .13), TERRACOTTA
        solidify(key, g, h, 0, mat, col, roof=roof, rh=rh, rcol=rcol, use=int(key in shops), name=named.get(key), year=year)
    # ---- shapes from OpenStreetMap
    for key, gs in church.items():
        t, _, inside, ref, lm = marks[key]; g = unary_union(gs); year = int(num(t.get('start_date'), 0) or 0) or (blds[ref]['year'] if ref else 0); year = year if 1000 < year < 2100 else 0
        lm = int(lm or 'historic' in t or t.get('tourism') == 'attraction'); theatre = t.get('amenity') == 'theatre'; use = 3 if theatre else int(ref in shops)
        made = dict(glass=GLASS, mirror=GLASS, metal=METAL, steel=METAL, brick=BRICK, concrete=CONCRETE, plaster=STUCCO, stucco=STUCCO, stone=STONE, sandstone=STONE, limestone=STONE)
        big = t['building'] in ('warehouse', 'industrial', 'hangar') and g.area > SHED; lv = num(t.get('building:levels')); mr = g.minimum_rotated_rectangle.area
        said = num(t.get('height')); said = said if said and (t['building'] in HOLY or inside or said < (1.6 * storeys(lv, year or 1950, False) + 12 if lv else 60)) else None   # the map has slips of a digit
        h = said or (lv and storeys(lv, year or 1950, False)) or (min(26, 8 + g.area ** .5 * .5) if t['building'] in HOLY or t.get('amenity') == 'place_of_worship' else min(18, g.area ** .5 * .6) if t['building'] == 'storage_tank' else shed_height(g.area, rnd(key, 2)) if big else 3.2 if g.area < 40 else 5 + min(7, g.area ** .5 * .12))
        def walls(T, h):
            m = made.get(T.get('building:material', '').split(';')[0]) or (PLAIN if t['building'] in HOLY else METAL if t['building'] == 'storage_tank' else wall_of(year or 1990, blds[ref]['use'] if ref else '', h, rnd(key, 1), big))
            c = colour(T.get('building:colour') or T.get('building:facade:colour')); return m, c if c is not None else 0xb7a184 if t['building'] in HOLY else hue(m, rnd(key, 3), rnd(key, 2))
        cover = unary_union([p[2] for p in inside]).area / g.area if inside else 0
        if cover < .9:
            m, c = walls(t, h); rs = ROOFS.get(t.get('roof:shape'), None); rest = g if cover < .45 else g.difference(unary_union([p[2] for p in inside]).buffer(.05))
            if rs is None: rs = 1 if t['building'] in ('church', 'chapel') and mr and g.area / mr > .72 else 0
            rh = num(t.get('roof:height')) or (min(h * .3, 4) if rs else 0)
            solidify(key, rest, h, num(t.get('min_height')) or 0, m, c, roof=rs, rh=rh, rdir=num(t.get('roof:direction')), use=use, name=t.get('name'), rcol=colour(t.get('roof:colour')) or (TERRACOTTA if rs else None), lm=lm, year=year)
        for oid, T, q in inside if cover >= .45 else []:
            lv = num(T.get('building:levels')); ph = num(T.get('height')) or (lv and storeys(lv, year or 1950, False)) or h; mh = num(T.get('min_height')) or (num(T.get('building:min_level')) or 0) * 3.35
            if mh >= ph: continue
            rs = ROOFS.get(T.get('roof:shape', 'flat'), 0); rh = num(T.get('roof:height')) or ((ph - mh) * (1 if rs in (3, 4, 8) and ph - mh < 14 else .3) if rs else 0)
            m, c = walls({**t, **T}, ph)
            if m in (STUCCO, STONE, BRICK, CONCRETE) and (q.area < 26 or ph - mh < 3): m = PLAIN
            solidify(key, q.simplify(.12), ph, mh, m, c, roof=rs, rh=rh, rdir=num(T.get('roof:direction')), name=t.get('name'), rcol=colour(T.get('roof:colour')), lm=lm, year=year)
    solid_tree = STRtree(collide)
    for oid, t, g in roofs:   # canopies: a slab one can ride under
        g = g.difference(unary_union([collide[i] for i in solid_tree.query(g, 'intersects')]).buffer(.05)); h = num(t.get('height')) or 4.6; h = h if h > 3 else 4.6
        if not g.is_empty and REACH.covers(g): emit(f'o{oid}', g.simplify(.12), h, max(2.8, num(t.get('min_height')) or h - .5), METAL, 0xb4aea2, name=t.get('name'))
    log('buildings', len(recs), 'plots', len(plots), 'materials', Counter(r[4] for r in recs), 'roofs', Counter(r[7] for r in recs))
    # ---- sea and harbour, ponds, bridges. The coast has land on its left
    frame = AREA.buffer(300, quad_segs=2)   # tools/extract.py keeps the coast whole this far out
    sea = sea_faces(coastal, frame); brim = unary_union(sea).boundary.intersection(frame.boundary) if sea else LineString()   # a town inland has none
    sea += [q.buffer(600, cap_style=2, join_style=2).difference(frame) for q in lines(linemerge(MultiLineString(lines(brim))) if len(lines(brim)) > 1 else brim)]   # and on out to the open sea
    ponds, piers = [], []
    for a in d['areas']:
        t = a[2]
        if t.get('natural') == 'water' or t.get('waterway') == 'dock':
            g = area_poly(a)
            if not g.is_empty and g.intersects(EDGE) and not tunnel(t): (sea if t.get('water') == 'harbour' or t.get('salt') == 'yes' and g.area > 20000 else ponds).append(g.intersection(frame))
        elif t.get('man_made') in ('pier', 'breakwater', 'quay'): piers.append(area_poly(a))
    land = unary_union(piers); sea = clean(unary_union(sea).difference(land)); pond = clean(unary_union([p for p in ponds if p.area > 6]).difference(sea))
    log('sea %.0f m2 ponds %.0f m2' % (sea.area, pond.area))
    bridges = []
    for w in d['ways']:
        t = w[1]; k = t.get('highway')
        if k and k not in ('proposed', 'construction', 'corridor', 'steps') and len(w[2]) > 1 and not tunnel(t):
            l = LineString(PL(w[2]))
            if t.get('bridge', 'no') != 'no' and l.intersects(sea): bridges.append(l.buffer(((fast_width(t) if k in ROADW and nobike(t) else way_width(t)) / 2 + 2.6) if k in ROADW else max(2.4, (num(t.get('width')) or 0) / 2), cap_style=2).intersection(sea.buffer(12)))
            elif t.get('bridge', 'no') != 'no' and l.intersects(pond): bridges.append(l.buffer(2.2, cap_style=2))
    for a in d['areas']:
        if a[2].get('man_made') == 'bridge':
            g = area_poly(a)
            if g.intersects(sea): bridges.append(g.intersection(sea.buffer(12)))
    bridge = unary_union(bridges).buffer(.6, join_style=2).buffer(-.6, join_style=2)
    rail = [LineString(PL(w[2])).buffer(2.5, cap_style=2) for w in d['ways'] if w[1].get('railway') == 'rail' and not tunnel(w[1]) and w[1].get('bridge', 'no') != 'no' and (num(w[1].get('layer'), 0) or 0) >= 1 and len(w[2]) > 1]
    rail = unary_union(rail).buffer(1).buffer(-1).difference(unary_union(collide)).simplify(.3); log('rail viaduct m2 %.0f' % rail.area)
    # ---- how far apart the house fronts stand, and where the middle between them is
    fronts = [p for g in collide for p in polys(g) if p.area > 30]; ftree = STRtree(fronts); front_of = np.array(fronts, object)
    lines_of = [LineString(PL(w[2])) for w in drive]; dtree = STRtree(lines_of)
    def reach(origin, tip):
        """metres from each origin to the first house on the way to its tip"""
        out = np.full(len(origin), 99.); rays = shapely.linestrings(np.stack([origin, tip], 1)); i, j = ftree.query(rays, 'intersects')
        np.minimum.at(out, i, shapely.distance(shapely.points(origin[i]), shapely.intersection(rays[i], front_of[j]))); return out
    def section(l, me, minor):
        """(metres between fronts, how much further right than left the middle lies), or None where that means nothing"""
        L = l.length; cut = min(16, L * .3); s = np.arange(cut, L - cut + .1, 6.) if L > 40 else np.array([L * .35, L * .5, L * .65])
        a, b = shapely.get_coordinates(shapely.line_interpolate_point(l, s)), shapely.get_coordinates(shapely.line_interpolate_point(l, np.minimum(s + .5, L))); u = b - a; u /= np.maximum(np.hypot(*u.T), 1e-6)[:, None]; n = np.column_stack([-u[:, 1], u[:, 0]])   # to the right
        right, left = reach(a, a + n * 45), reach(a, a - n * 45); ok = (right < 90) & (left < 90)
        if ok.sum() < .5 * len(s): return None
        k = len(s) // 2
        for i in dtree.query(LineString([a[k] - n[k] * left[k], a[k] + n[k] * right[k]]), 'intersects') if ok[k] else []:   # a second carriageway between the same fronts
            if i == me or drive[i][1]['highway'] in MINOR and not minor: continue
            q = lines_of[i]; m = q.project(Point(a[k])); c, e = q.interpolate(max(0, m - 1)), q.interpolate(min(q.length, m + 1)); v = np.array([e.x - c.x, e.y - c.y])
            if abs(v @ u[k]) > .8 * max(np.hypot(*v), 1e-6) and q.distance(Point(a[k])) > 2: return None
        return float(np.median((right + left)[ok])), float(np.median((right - left)[ok])) / 2
    # ---- graph: split ways at shared nodes
    uses = Counter()
    for w in drive:
        for i in w[3]: uses[i] += 1
        uses[w[3][0]] += 1; uses[w[3][-1]] += 1
    raw = []
    for n, w in enumerate(drive):
        pts, ids, s = PL(w[2]), w[3], 0
        if w[1].get('oneway') == '-1': pts, ids = pts[::-1], ids[::-1]
        for j in range(1, len(ids)):
            if uses[ids[j]] > 1 or j == len(ids) - 1:
                seg = pts[s:j + 1]
                if LineString(seg).length > .3 and any(EDGE.contains(Point(p)) for p in seg): raw.append([w, n, ids[s], ids[j], np.array(seg, float)])
                s = j
    log('stretches', len(raw)); sect = []
    for w, n, _, _, p in raw: sect.append(None if w[1]['highway'] in TRACKS or nobike(w[1]) else section(LineString(p), n, w[1]['highway'] in MINOR) if len(p) > 1 else None)
    # the middle of the street moves to the middle between the fronts: every node takes the shift that suits its streets best
    push = defaultdict(list); shift = []
    for (w, _, a, b, p), q in zip(raw, sect):
        off = q[1] if q and 3 < q[0] < 27 and abs(q[1]) < min(4.5, q[0] * .3) else 0; shift.append(off); u = p[-1] - p[0]; l = np.hypot(*u)
        if q and l > 1: v = np.array([-u[1], u[0]]) / l; [push[i].append((v, off, min(l, 60))) for i in (a, b)]
    move = {}
    for i, L in push.items():
        A = sum(k * np.outer(v, v) for v, _, k in L) + np.eye(2) * 1.5; move[i] = np.linalg.solve(A, sum(k * o * v for v, o, k in L))
    by_street = defaultdict(list)
    gid, gxy, edges, epts, tags, flush, front_gap, fast, level = {}, [], [], [], [], [], [], [], []
    def gn(i, p):
        if i not in gid: gid[i] = len(gxy); gxy.append(tuple(p))
        return gid[i]
    for (w, _, a, b, p), q, off in zip(raw, sect, shift):
        t = w[1]; wood = t['highway'] in TRACKS
        walled = t['highway'] == 'pedestrian' or (t['highway'] == 'living_street' and t.get('surface') != 'asphalt')
        m = len(p); r = p.copy(); r[0] += move.get(a, 0); r[-1] += move.get(b, 0)
        if off and m > 2:
            u = p[2:] - p[:-2]; u /= np.maximum(np.hypot(*u.T), 1e-6)[:, None]; r[1:-1] += np.column_stack([-u[:, 1], u[:, 0]]) * off
        if wood: ww = min(5, num(t.get('width')) or (2.8 if t['highway'] == 'track' else 1.4 if t['highway'] == 'path' else 2.4))
        elif nobike(t): ww = fast_width(t)
        elif walled: ww = max(2.2, min(q[0], 14)) if q else num(t.get('width')) or 5
        else: ww = carriageway(t, q[0]) if q and t['highway'] != 'service' else min(3.6, q[0] - 1.8) if q and q[0] > 4.4 else way_width(t) + (parked(t) if not num(t.get('width')) else 0)
        if not any(AREA.contains(Point(z)) for z in r): continue
        by_street[(t.get('name') or w[0], t['highway'], oneway(t), num(t.get('lanes')), walled)].append((len(edges), ww, LineString(r).length))
        edges.append([gn(a, r[0]), gn(b, r[-1]), nm(t.get('name')), RANK.get(t['highway'].replace('_link', ''), 5), int(oneway(t)), ww, 0, int(num(t.get('maxspeed'), 10 if wood else 80 if nobike(t) else 30))])
        epts.append(r.astype(np.float32)); tags.append(t); flush.append(int(walled or wood)); fast.append(int(nobike(t))); level.append(int(num(t.get('layer')) or t.get('bridge', 'no') != 'no')); front_gap.append(q[0] if q else 0)
    for L in by_street.values():   # a street keeps one width where its fronts only wobble
        wd = sorted((w, l) for _, w, l in L); half = sum(l for _, l in wd) / 2; mid = next(w for w, c in zip([w for w, _ in wd], np.cumsum([l for _, l in wd])) if c >= half)
        for i, w, _ in L: edges[i][5] = mid if abs(w - mid) < 1.3 else w
    BUS = lambda t, s: any('designated' in str(t.get(k, '')) for k in ('psv:lanes' + s, 'bus:lanes' + s, 'lanes:psv' + s, 'lanes:bus' + s))
    for e, t in zip(edges, tags):   # bus lanes: 1 on the right of the edge's own direction, 2 on the left, 3 both
        ls = next((t[k].split('|') for k in ('psv:lanes', 'bus:lanes', 'psv:lanes:forward', 'bus:lanes:forward') if k in t), []); right = 'designated' in ls[-1:] or t.get('busway:right') == 'lane' or t.get('busway') == 'lane' or not ls and bool(num(t.get('lanes:psv')) or num(t.get('lanes:bus')))
        left = e[4] and 'designated' in ls[:1] and len(ls) > 1 or t.get('busway:left') in ('lane', 'opposite_lane') or not e[4] and BUS(t, ':backward'); e[6] = int(right) + 2 * int(left); e[5] = int(round(e[5] * 10))
    dl = [LineString(p) for p in epts]; dtree = STRtree(dl); deg = Counter(v for e in edges if e[3] <= 8 for v in e[:2])   # a path that joins a street makes no crossroads
    streets_named = set(t.get('name') for t in tags)   # pavements and bike lanes that only repeat their street's name are left out
    riding = {w[0] for w in drive}; walkw = [w for w in d['ways'] if w[0] not in riding and w[1].get('highway') in ('pedestrian', 'cycleway', 'footway', 'path') and w[1].get('name') and not tunnel(w[1]) and len(w[2]) > 1 and w[1].get('footway') not in ('sidewalk', 'crossing', 'traffic_island') and (w[1]['name'] not in streets_named)]
    eix = [i for i in range(len(edges)) if 19 <= front_gap[i] <= 21 and edges[i][3] <= 5]
    log('graph nodes', len(gxy), 'edges', len(edges), 'wall to wall', sum(flush), 'not for bikes', sum(fast), 'layers', Counter(level), 'through the woods', sum(e[3] > 8 for e in edges), 'bus', Counter(e[6] for e in edges), 'Eixample streets', len(eix), 'carriageway there', Counter(edges[i][5] / 10 for i in eix).most_common(5), 'named paths', len(walkw))
    # ---- carriageways, and the open octagons where the corners of the blocks are cut off
    roads = [l.buffer(e[5] / 20, cap_style=1, quad_segs=4) for e, l, f in zip(edges, dl, flush) if not f]
    arms = defaultdict(list)
    for i, (e, l) in enumerate(zip(edges, dl)):
        for v, back in ((e[0], False), (e[1], True)):
            L = l.length; q = l.interpolate(max(0, L - 14) if back else min(14, L)); o = np.array(gxy[v]); u = np.array([q.x, q.y]) - o; n = np.hypot(*u)
            if e[3] <= 6 and L > 10 and n > 1: arms[v].append((math.atan2(u[1], u[0]), i))
    octagons = 0
    for v, L in arms.items():
        if len(L) < 3: continue
        L.sort(); o = np.array(gxy[v])
        for (a, i), (b, j) in zip(L, L[1:] + L[:1]):
            gap = (b - a) % (2 * math.pi)
            if not 1.05 < gap < 2.1 or flush[i] or flush[j]: continue
            m = a + gap / 2; u = np.array([math.cos(m), math.sin(m)]); n = np.array([-u[1], u[0]]); o3 = np.array([o - n * 4, o, o + n * 4]); D = reach(o3, o3 + u * 62)
            corner = (edges[i][5] + edges[j][5]) / 20 / math.sin(gap / 2) * .5 + 5 / math.sin(gap / 2)   # where the two pavements' fronts would meet
            if D.max() > 60 or np.ptp(D) > 1.6 or D[1] < corner + 4: continue
            far = (D[1] - 5) / math.cos(gap / 2); tri3 = Polygon([o, o + far * np.array([math.cos(a), math.sin(a)]), o + far * np.array([math.cos(b), math.sin(b)])]); near5 = [fronts[k].buffer(5, join_style=2) for k in ftree.query(tri3.buffer(6), 'intersects')]
            g = max(polys(tri3.difference(unary_union(near5))), key=lambda p: p.area, default=None)
            if g is not None and g.area > 20: roads.append(g); octagons += 1
    log('roads', len(roads), 'cut corners', octagons)
    # ---- bike lanes of the city: a line each, [street it follows, side of that street (1 right, -1 left, 0 on its own), 1 one-way or 2 both ways, decimetres wide, kind (0 on the carriageway, 1 on the pavement or a path)]
    bike, bikeinfo = [], []
    def beside(l):
        best = None
        for i in dtree.query(l.interpolate(.5, normalized=True).buffer(22)):
            q = l.interpolate(.5, normalized=True); s = dl[i].project(q); a, b = dl[i].interpolate(max(0, s - 1)), dl[i].interpolate(min(dl[i].length, s + 1)); c, e = l.coords[0], l.coords[-1]; ux, uz = b.x - a.x, b.y - a.y; vx, vz = e[0] - c[0], e[1] - c[1]
            if edges[i][3] > 6 or abs(ux * vx + uz * vz) < .85 * math.hypot(ux, uz) * math.hypot(vx, vz): continue
            r = dl[i].distance(q)
            if best is None or r < best[0]: best = (r, i, 1 if ux * (q.y - a.y) - uz * (q.x - a.x) > 0 else -1)
        return best
    for w in d['ways']:
        t = w[1]
        if t.get('highway') != 'cycleway' or tunnel(t) or len(w[2]) < 2 or t.get('cycleway') == 'crossing' and False: continue
        p = PL(w[2]); l = LineString(p[::-1] if t.get('oneway') == '-1' else p)
        if not l.intersects(AREA) or l.length < 1: continue
        q = beside(l); both = t.get('oneway') not in ('yes', '-1'); on = q is not None and q[0] < edges[q[1]][5] / 20 + .3 and not flush[q[1]] and t.get('surface') != 'paving_stones'
        bike.append(np.asarray(l.coords, np.float32)); bikeinfo.append((q[1] if q else -1, q[2] if q else 0, 2 if both else 1, int(10 * (num(t.get('width')) or num(t.get('est_width')) or (2.5 if both else 1.6))), 0 if on else 1))
    for i, (e, t) in enumerate(zip(edges, tags)):
        for side, sd in (('right', 1), ('left', -1)):
            if (t.get('cycleway:' + side) or t.get('cycleway:both') or (t.get('cycleway') if sd > 0 or not e[4] else None)) in ('lane', 'track'):
                l = dl[i].parallel_offset(e[5] / 20 - .9, 'left' if sd > 0 else 'right'); l = max(lines(l), key=lambda q: q.length, default=None)   # z points south, so shapely's left is the rider's right
                if l is not None and l.length > 2: bike.append(np.asarray(l.coords if sd > 0 or e[4] else l.coords[::-1], np.float32)); bikeinfo.append((i, sd, 1, 15, 0))
    log('bike lanes', len(bike), 'km %.1f' % (sum(LineString(b).length for b in bike) / 1000), Counter(b[2:3] + b[4:] for b in bikeinfo))
    # ---- crossings, signals and centre lines
    def road_at(x, z, r=6, maxrank=7, curb=False):
        """nearest street: (edge, direction, x, z of the place on it, distance, metres along it)"""
        q = Point(x, z); best, bd = None, r
        for i in dtree.query(q.buffer(r)):
            if edges[i][3] > maxrank or curb and flush[i]: continue
            dd = dl[i].distance(q)
            if dd < bd: best, bd = i, dd
        if best is None: return None
        l = dl[best]; s = l.project(q); a, b = l.interpolate(max(0, s - 1.5)), l.interpolate(min(l.length, s + 1.5)); c = l.interpolate(s)
        return best, math.atan2(b.y - a.y, b.x - a.x), c.x, c.y, bd, s
    # the city's table lists painted bars ("Pastilla") and dotted edges ("Taco") by their middle
    bars = [(x, z) for x, z, r in spots(open_data + '/objects/infraestructures-inventari-pas-vianants.csv', 'Latitud', 'Longitud') if 'Ciclista' not in r['Codi_Pas'] and not r['Data_Baixa']]; bartree = STRtree([Point(b) for b in bars])
    lights = [(x, z) for x, z, r in spots(open_data + '/objects/semafors.csv', 'Latitud', 'Longitud') if re.match(r'1[23]-200 RA', r['Codi_Semafor'])]; lighttree = STRtree([Point(b) for b in lights])
    cross, nomark, on_edge = [], [], defaultdict(list)
    def crossing(x, z, kind, r):
        r = road_at(x, z, r, 6, True)
        if not r or any(abs(s - r[5]) < 5 for s, _ in on_edge[r[0]]) or any(math.hypot(c[0] - r[2], c[1] - r[3]) < 3 for c in cross[-60:]): return
        e = r[0]; L = dl[e].length
        if deg[edges[e][0]] >= 3 and r[5] < min(5, L * .4) or deg[edges[e][1]] >= 3 and L - r[5] < min(5, L * .4): return   # a path through the middle of a junction
        on_edge[e].append((r[5], kind)); cross.append((r[2], r[3], r[1], edges[e][5] / 10, kind)); nomark.append(Point(r[2], r[3]).buffer(edges[e][5] / 20 + 3))
    for n in d['nodes']:
        t = n[3]
        if t.get('highway') != 'crossing' or t.get('crossing') in ('unmarked', 'no') or t.get('crossing:markings') == 'no' and 'signals' not in t.get('crossing', ''): continue
        x, z = P(n[1], n[2]); lit = 'signals' in t.get('crossing', '') or t.get('crossing:signals') == 'yes'
        painted = t.get('crossing') in ('zebra', 'marked', 'uncontrolled') or t.get('crossing:markings', 'no') != 'no' or len(bartree.query(Point(x, z), 'dwithin', 7))
        if lit or painted: crossing(x, z, 2 if lit else 1, 5)
    of_map = len(cross); ctree = STRtree([Point(c[0], c[1]) for c in cross])
    for x, z in bars:
        if not len(ctree.query(Point(x, z), 'dwithin', 12)): crossing(x, z, 2 if len(lighttree.query(Point(x, z), 'dwithin', 14)) else 1, 4)
    log('crossings', len(cross), 'of them only in the city table', len(cross) - of_map, Counter(c[4] for c in cross))
    for i, p in enumerate(gxy):
        if deg[i] >= 3: nomark.append(Point(p).buffer(7.5))
    def before(i, end):
        """metres before the end of an edge (in the direction of travel) where the stop line lies: ahead of the last crossing, or of the corner"""
        L = dl[i].length; c = [(L - s if end else s) for s, _ in on_edge[i]]; c = [q for q in c if q < 45]
        return (max(c) if c else edges[i][5] / 20 + 3) + 3.3
    centre, ckind = [], []
    for i, (e, l) in enumerate(zip(edges, dl)):
        if e[4] or e[3] > 5 or e[5] < 62 or flush[i]: continue
        a = 7.5 if deg[e[0]] >= 3 else 0; b = 7.5 if deg[e[1]] >= 3 else 0
        if l.length - a - b < 5: continue
        centre.append(np.asarray(shapely.ops.substring(l, a, l.length - b).coords, np.float32)); ckind.append(1 if e[3] < 3 else 0)
    # stop lines and signals stand on the right of whoever comes: yaw is the way they travel
    ends = {}
    for i, (e, l) in enumerate(zip(edges, dl)):
        for end in (1, 0):
            if deg[e[end]] >= 3 and e[3] <= 6 and not flush[i] and (end or not e[4]) and l.length > 14:
                s = min(before(i, end), l.length - 2); s = l.length - s if end else s; a = l.interpolate(s); b = l.interpolate(s + (.5 if end else -.5)); y = math.atan2(b.y - a.y, b.x - a.x); ends[i, end] = (s, a.x, a.y, y)
    def beside_kerb(x, z, y, off): return x - math.sin(y) * off * city.SIDE, z + math.cos(y) * off * city.SIDE
    stops = []
    for (i, end), (s, x, z, y) in ends.items():
        if edges[i][3] > 5: continue
        w = edges[i][5] / 10; half = w if edges[i][4] else w / 2; stops.append((*(beside_kerb(x, z, y, w / 4) if half < w else (x, z)), y, half, edges[i][4]))
    # which arms have lights: the city's own poles stand at the kerb just before the corner; the map knows some more
    lit = {}
    for (i, end), (s, x, z, y) in ends.items():
        w = edges[i][5] / 20; k = [lights[q] for q in lighttree.query(Point(x, z), 'dwithin', w + 9)]
        k = [q for q in k if abs((q[0] - x) * math.cos(y) + (q[1] - z) * math.sin(y)) < 9 and abs(-(q[0] - x) * math.sin(y) + (q[1] - z) * math.cos(y)) < w + 3.5]
        if k: lit[i, end] = s
    known = len(lit)
    for n in d['nodes']:
        if n[3].get('highway') != 'traffic_signals': continue
        x, z = P(n[1], n[2]); r = road_at(x, z, 5, 6, True)
        if not r: continue
        way = n[3].get('traffic_signals:direction'); L = dl[r[0]].length
        for end in (1, 0):
            if way == 'forward' and not end or way == 'backward' and end or (r[5] < L / 2) == bool(end) and way not in ('forward', 'backward'): continue
            if (r[0], end) in ends: lit.setdefault((r[0], end), ends[r[0], end][0])
    for c in list(on_edge.items()):   # a crossing with lights in the middle of a street stops the traffic too
        for s, kind in c[1]:
            i = c[0]; L = dl[i].length
            if kind == 2 and not flush[i]:
                for end in (1, 0):
                    if (end or not edges[i][4]) and (i, end) not in lit and 20 < (L - s if end else s) and 5 < (s if end else L - s): lit[i, end] = s - 3.3 if end else s + 3.3
    sig = []
    # ---- points: furniture, trees, docks
    KIND = {k: i for i, k in enumerate(['tree', 'lamp', 'bollard', 'busstop', 'bench', 'tube', 'signal', 'dock', 'bin', 'cabinet'])}
    pts = []
    def add(k, x, z, yaw=None, s=None, v=0):
        if not AREA.contains(Point(x, z)): return
        if yaw is None:
            r = road_at(x, z, 25, 8); yaw = math.atan2(r[3] - z, r[2] - x) if r else rnd(x) * 6.28
        pts.append((KIND[k], x, z, yaw, nm(s), v))
    for (i, end), s in lit.items():
        a = dl[i].interpolate(s); b = dl[i].interpolate(s + (.5 if end else -.5)); y = math.atan2(b.y - a.y, b.x - a.x); sig.append((a.x, a.y, y, i)); add('signal', *beside_kerb(a.x, a.y, y, edges[i][5] / 20 + .6), y)
    log('arms with lights', len(lit), 'known from the city table', known)
    # trees of the city inventory, each with its species group and size; woods the inventory leaves out are filled from the map
    treepts, species = [], Counter()
    for f in ('viari', 'zona', 'parcs'):
        for x, z, r in spots(f'{open_data}/trees/arbrat-{f}.csv'):
            v = tree_value(r['cat_nom_cientific'] or 'x', SIZE.get(r['categoria_arbrat'], 2)); treepts.append((x, z)); species[v // 10] += 1; add('tree', round(x, 2), round(z, 2), round(rnd(r['codi']) * 6.28, 2), None, v)
    ttree = STRtree([Point(p) for p in treepts]); wild_trees = garden_trees = 0
    ridden = STRtree([l for l, e in zip(dl, edges) if e[3] <= 8 or in_park(l.interpolate(.5, normalized=True))])
    def scatter(gs, step):
        """places on a loose grid inside the polygons, each with its own steady number"""
        for g in split(unary_union(gs).intersection(AREA)):
            x0, z0, x1, z1 = g.bounds; i, j = np.meshgrid(np.arange(math.floor(x0 / step), x1 / step), np.arange(math.floor(z0 / step), z1 / step)); x, z = i.ravel() * step, j.ravel() * step
            k = [f'{a:.0f},{b:.0f}' for a, b in zip(x, z)]; x = x + [rnd(q, 1) * step * .8 for q in k]; z = z + [rnd(q, 2) * step * .8 for q in k]
            for a, b, q, ok in zip(x, z, k, shapely.contains_xy(g, x, z)):
                if ok: yield a, b, q
    trodden = [(l, e[5] / 20 + (1 if e[3] > 8 else 2.5)) for l, e in zip(dl, edges)] + [(LineString(PL(w[2])), 2) for w in d['ways'] if w[1].get('highway') in ('footway', 'path', 'track', 'steps', 'cycleway', 'pedestrian', 'service') and not tunnel(w[1]) and len(w[2]) > 1]
    ways_tree = STRtree([l for l, _ in trodden]); free = lambda q: all(trodden[i][0].distance(q) > trodden[i][1] for i in ways_tree.query(q, 'dwithin', 14))   # no trunk on a path or against a kerb
    is_wood = lambda t: t.get('natural') in ('wood', 'forest') or t.get('landuse') == 'forest'
    for x, z, k in scatter([g for a in d['areas'] if is_wood(a[2]) for g in [area_poly(a)] if g.area > 400], 12):   # dense where one rides past, half as dense deep in the wood
        q = Point(x, z)
        if rnd(k, 5) > .45 and not len(ridden.query(q, 'dwithin', 25)) or len(ttree.query(q, 'dwithin', 8)) or not free(q): continue
        add('tree', round(x, 2), round(z, 2), round(rnd(k) * 6.28, 2), None, (7 if rnd(k, 3) < .7 else 14) * 10 + 2); wild_trees += 1
    # scrub on the slopes has a pine here and there, and so have the parks on the hills the inventory knows little about
    bushy = [area_poly(a) for a in d['areas'] if a[2].get('natural') in ('scrub', 'heath') or a[2].get('leisure') == 'park' and a[2].get('name') in HILLS]
    for x, z, k in scatter([g for g in bushy if g.area > 1000], 11):
        if rnd(k, 6) > .5 or len(ttree.query(Point(x, z), 'dwithin', 14)) or not free(Point(x, z)): continue
        add('tree', round(x, 2), round(z, 2), round(rnd(k) * 6.28, 2), None, (7 if rnd(k, 3) < .8 else 14) * 10 + 1 + (rnd(k, 4) < .5)); wild_trees += 1
    # the gardens of the villas: the ground round each house up to the pavement. Pines, cypresses, olives, fruit trees and palms
    kerbside = STRtree([l.buffer(e[5] / 20 + (.4 if f or e[3] > 6 else 2.6), cap_style=2) for l, e, f in zip(dl, edges, flush)])
    plots_of = [p for p in polys(unary_union([g.buffer(16, join_style=2) for g in villas]).buffer(6, join_style=2).buffer(-6, join_style=2))]; gardens = []
    estate = STRtree([g.buffer(9, quad_segs=1) for (*_, g), dense in zip(pieces, full) if dense > .38]); yards = unary_union([area_poly(a) for a in d['areas'] if yard(a[2])]); shapely.prepare(yards)
    nature = unary_union([area_poly(a) for a in d['areas'] if is_wood(a[2]) or a[2].get('natural') in ('scrub', 'heath', 'grassland') or a[2].get('leisure') in ('park', 'nature_reserve')])
    for g in split(leafy.difference(nature), 128):
        g = g.difference(unary_union([estate.geometries[i] for i in estate.query(g, 'intersects')])).difference(yards.intersection(g)).difference(unary_union([collide[i].buffer(1.2, join_style=2) for i in solid_tree.query(g, 'dwithin', 2)])); plots_of += polys(g)
    for g in [q for p in plots_of for q in split(p, 256)]:
        g = g.difference(unary_union([kerbside.geometries[i] for i in kerbside.query(g, 'intersects')])).buffer(-1).buffer(1); gardens += [p for p in polys(g) if p.area > 25]
    for x, z, k in scatter(gardens, 8):
        if rnd(k, 5) > .3 or len(ttree.query(Point(x, z), 'dwithin', 4)) or len(solid_tree.query(Point(x, z), 'dwithin', 2)): continue
        t = rnd(k, 3); add('tree', round(x, 2), round(z, 2), round(rnd(k) * 6.28, 2), None, (7 if t < .35 else 8 if t < .55 else 10 if t < .85 else 6) * 10 + 1 + (rnd(k, 4) < .4)); garden_trees += 1
    log('trees', len(treepts), 'in woods', wild_trees, 'in gardens', garden_trees, 'of villas', len(villas), 'by group', sorted(species.items()))
    for x, z, r in spots(open_data + '/objects/bancs.csv'): add('bench', x, z)
    stations_of = [(Point(P(n[1], n[2])), n[3]['name']) for n in d['nodes'] if 'name' in n[3] and (n[3].get('railway') in ('station', 'halt', 'stop') and n[3].get('station', 'subway') == 'subway' or n[3].get('station') == 'subway')]; stree = STRtree([q for q, _ in stations_of])
    lamps = [P(n[1], n[2]) for n in d['nodes'] if n[3].get('highway') == 'street_lamp']; lamptree = STRtree([Point(p) for p in lamps])
    for x, z in lamps: add('lamp', x, z)
    for n in d['nodes']:
        t = n[3]; x, z = P(n[1], n[2]); a, hw = t.get('amenity'), t.get('highway')
        if t.get('barrier') == 'bollard': add('bollard', x, z)
        elif hw == 'bus_stop': add('busstop', x, z, None, t.get('name'))
        elif t.get('railway') == 'subway_entrance':
            near = sorted(stree.query(Point(x, z), 'dwithin', 320), key=lambda i: stations_of[i][0].distance(Point(x, z))); add('tube', x, z, None, re.sub(r'^Barcelona\s*-\s*', '', stations_of[near[0]][1]) if near else t.get('name'))
        elif a == 'waste_basket': add('bin', x, z)
        elif t.get('man_made') == 'street_cabinet': add('cabinet', x, z)
    for i, e in enumerate(edges):   # the map knows few lamps: elsewhere they alternate along the kerbs, or along the walls of a street without kerbs
        if e[3] > 8 or e[3] > 6 and not (flush[i] and e[5] >= 30): continue
        if in_park(dl[i].interpolate(.5, normalized=True)) and not len(ftree.query(dl[i].interpolate(.5, normalized=True), 'dwithin', 45)): continue   # the roads over the hill are dark
        l = dl[i]; side = 1 if i % 2 else -1; s = 9.0
        while s < l.length - 5:
            a = l.interpolate(s); b = l.interpolate(s + .5); dx, dz = (b.x - a.x) * 2, (b.y - a.y) * 2; off = (e[5] / 20 + (-.45 if flush[i] else .75)) * side; x, z = a.x - dz * off, a.y + dx * off
            if not len(lamptree.query(Point(x, z), 'dwithin', 14)): add('lamp', x, z, math.atan2(-dx * off, dz * off))
            side = -side; s += 24
    # the feed of Bicing gives the address of a station, often inside the house; where its docks really stand is on the map, under the same number
    mapped = {int(n[3]['ref']): P(n[1], n[2]) for n in d['nodes'] if n[3].get('amenity') == 'bicycle_rental' and n[3].get('network', '').lower() == 'bicing' and n[3].get('ref', '').isdigit()}; on_map = to_kerb = 0
    for b in json.load(open(stations))['data']['stations']:
        x, z = P(b['lon'], b['lat']); q = mapped.get(int(b['station_id']))
        if q and math.hypot(q[0] - x, q[1] - z) < 150: x, z = q; on_map += 1
        r = road_at(x, z, 60, 8); here = Point(x, z)
        if r and any(collide[i].distance(here) < 1 for i in solid_tree.query(here, 'dwithin', 1)): o = edges[r[0]][5] / 20 + 1.4; l = math.hypot(x - r[2], z - r[3]) or 1; x, z = r[2] + (x - r[2]) / l * o, r[3] + (z - r[3]) / l * o; to_kerb += 1
        add('dock', x, z, r[1] if r else 0, re.sub(r'\s+,', ',', spell(b['name'])), int(b.get('capacity') or 20))
    log('stations placed from the map', on_map, 'moved from a house to the kerb', to_kerb)
    log('points', {k: n for k, i in KIND.items() for n in [sum(p[0] == i for p in pts)]})
    # ---- lawns, sandy walks (sauló), beaches and hard squares
    grass, hard, paths, wild, sand, parks = list(gardens), [], [], [], [], []
    built = []   # what keeps its paving although the map draws nothing on it
    for a in d['areas']:
        t = a[2]; lei, use, nat, sf = t.get('leisure'), t.get('landuse'), t.get('natural'), t.get('surface', '')
        if t.get('garden:type') == 'roof_garden' or (num(t.get('layer'), 0) or 0) > 0 or (num(t.get('level'), 0) or 0) > 0 or t.get('indoor') == 'yes': continue
        to = sand if nat in ('beach', 'sand') else hard if sf in ('paved', 'asphalt', 'concrete', 'paving_stones', 'tartan', 'rubber') and (lei or use) else grass if lei == 'garden' or use in ('grass', 'flowerbed', 'village_green') or nat in ('wood', 'forest', 'scrub', 'grassland', 'heath', 'fell', 'shrubbery') or use in ('forest', 'meadow', 'farmland', 'orchard', 'vineyard', 'greenfield', 'plant_nursery') or lei == 'golf_course' or lei == 'pitch' and sf in ('grass', 'artificial_turf') \
            else parks if lei == 'park' else wild if use in ('railway', 'brownfield', 'construction', 'quarry', 'allotments') or nat in ('bare_rock', 'scree') or lei in ('playground', 'pitch') and sf in ('sand', 'dirt', 'ground', 'clay', 'compacted', 'fine_gravel', '') or sf in ('compacted', 'fine_gravel', 'gravel', 'ground') and (t.get('highway') or t.get('place')) else hard if t.get('highway') == 'pedestrian' or t.get('area:highway') or t.get('place') == 'square' else None
        if to is None and (use in ('industrial', 'commercial', 'retail', 'harbour', 'port', 'depot', 'garages', 'military', 'cemetery', 'education', 'religious') or lei in ('sports_centre', 'stadium', 'track', 'marina', 'pitch', 'playground', 'swimming_pool', 'water_park') or t.get('amenity') in ('parking', 'school', 'university', 'college', 'hospital', 'grave_yard', 'monastery', 'fuel') or t.get('tourism') in ('zoo', 'theme_park', 'museum') or t.get('man_made') in ('pier', 'breakwater', 'quay', 'wastewater_plant', 'works')): to = built
        if to is None: continue
        g = area_poly(a)
        if not g.is_empty and g.intersects(EDGE): to.append(g)
    gtree = STRtree(grass)
    for g in parks:   # a park whose lawns are drawn one by one is sandy between them; the others are green
        inner = unary_union([grass[i].intersection(g) for i in gtree.query(g, 'intersects')]).area; (wild if inner > .12 * g.area else grass).append(g)
    if sand:   # the map stops the sand short of the water
        beach = unary_union([g for g in sand if g.distance(sea) < 40]); sand.append(beach.buffer(30).intersection(sea.buffer(30)).difference(sea).difference(unary_union(piers)))
    for w in d['ways']:
        t = w[1]; k = t.get('highway')
        if w[0] in riding and k in TRACKS: continue   # these follow their line in the graph
        if k in ('footway', 'path', 'pedestrian', 'cycleway', 'steps', 'bridleway', 'track') and not tunnel(t) and len(w[2]) > 1:
            g = LineString(PL(w[2])).buffer({'pedestrian': 3, 'cycleway': 1.4, 'path': .8, 'track': 1.6}.get(k, 1.35), cap_style=1, quad_segs=2); paths.append(g)
            if t.get('surface') in ('paved', 'asphalt', 'concrete', 'paving_stones', 'sett', 'wood') or k == 'cycleway': hard.append(g)
    for l, e, f in zip(dl, edges, flush):
        if e[3] > 8: g = l.buffer(e[5] / 20, cap_style=1, quad_segs=2); paths.append(g); wild.append(g)
        elif f: hard.append(l.buffer(e[5] / 20, cap_style=2))
    # open country: what lies away from houses, streets and yards is green even where the map draws nothing. Roads over the hill and ring roads have verges, not pavements
    lonely = [not fast[i] and e[3] <= 8 and in_park(l.interpolate(.5, normalized=True)) and not len(ftree.query(l.interpolate(.5, normalized=True), 'dwithin', 30)) for i, (e, l) in enumerate(zip(edges, dl))]
    busy = crowded([l.interpolate(.5, normalized=True) for l in dl])
    town = unary_union([*built, *hard, *wild, *sand, *[g.buffer(22 if q > .3 else 5, quad_segs=1) for g, q in zip(collide, crowded([g.representative_point() for g in collide])) if g.area > 12], *[l.buffer(e[5] / 20 + (9 if busy[i] > .2 else 2.6), quad_segs=1) for i, (l, e) in enumerate(zip(dl, edges)) if e[3] <= 8 and not fast[i] and not lonely[i]]])
    fields = [p for p in polys(EDGE.difference(town).difference(sea).difference(pond).buffer(-7, quad_segs=1).buffer(7, quad_segs=1)) if p.area > 2500]
    verges = unary_union([l.buffer(e[5] / 20 + 9, cap_style=2) for l, e, f in zip(dl, edges, fast) if f]); keepoff = unary_union([g.buffer(3, quad_segs=1) for g in collide if g.distance(verges) < 3] + [l.buffer(e[5] / 20 + 3.2) for i, (l, e) in enumerate(zip(dl, edges)) if e[3] <= 8 and not fast[i]] + built[:0] + hard)
    fields += polys(verges.difference(keepoff).buffer(-.6).buffer(.6)); log('open country, hectares %.0f' % (sum(p.area for p in fields) / 1e4), 'gardens %.0f' % (sum(p.area for p in gardens) / 1e4)); grass += fields
    log('roads', len(roads), 'grass', len(grass), 'sandy', len(wild), 'beach and sand', len(sand))
    # ---- tiles
    def T(gs):
        gs = [p for g in gs for p in split(g)]; return (STRtree(gs), gs)
    water = sea.union(pond)
    bypt = defaultdict(list)
    for i, p in enumerate(pts): bypt[(math.floor(p[1] / TILE), math.floor(p[2] / TILE))].append((i, (p[1], p[2]), 2.5 if p[0] == KIND['signal'] else 9))   # a signal pushed further would end up on the wrong side of its street
    # streets that run under a building keep their carriageway: the game opens an archway there
    ctree = STRtree(collide); under = 0
    for k, (e, l) in enumerate(zip(edges, dl)):
        for i in ctree.query(l):
            for q in lines(l.intersection(collide[i])):
                if q.length > .3 and e[3] <= 7 and not flush[k]: under += 1; passages.append(l.intersection(q.buffer(2.6)).buffer(e[5] / 20, cap_style=2, join_style=2))
    log('streets under buildings', under)
    share = dict(bld=T(collide), water=T([water]), bridge=T([bridge]), roads=T(roads), passages=T(passages), grass=T(grass), wild=T(wild), sand=T(sand), hard=T(hard), paths=T(paths), nomark=T(nomark), pts=dict(bypt))
    jobs = [(tx, tz) for tx in range(math.floor(X0 / TILE) - 1, math.ceil(X1 / TILE) + 1) for tz in range(math.floor(Z0 / TILE) - 1, math.ceil(Z1 / TILE) + 1) if EDGE.intersects(box(tx * TILE, tz * TILE, (tx + 1) * TILE, (tz + 1) * TILE))]
    log('tiles', len(jobs))
    if os.environ.get('CACHE'): pickle.dump((share, jobs), open(os.environ['CACHE'], 'wb'))
    with Pool(12, init, (share,)) as pool: res = pool.map(safe_tile, jobs, chunksize=2)
    bad = [r for r in res if len(r) == 2]
    if bad:
        log(len(bad), 'tiles failed'); [print(j, t[-700:]) for j, t in bad[:4]]; sys.exit(1)
    log('tiles done')
    g = Pack(); idx = []; vo = io = 0; V, I = [], []; kerbs, yellows = [], []; keep = {}
    for job, out, kb, yl, pp in sorted(res, key=lambda r: r[0]):
        row = [*job]
        def layer(k): nonlocal vo, io; v, i = out[k]; V.append(v); I.append(i); vo += len(v); io += len(i); return [vo - len(v), len(v), io - len(i), len(i)]
        for k in ('road', 'pave', 'grass', 'gravel'): row += layer(k)
        ks = len(kerbs); ys = len(yellows); kerbs += kb; yellows += yl; idx.append(row + [ks, len(kb), ys, len(yl), *layer('sand')])   # sand came last, so the older numbers keep their places
        for i, x, z in pp: keep[i] = (x, z)
    g.add('v', np.concatenate(V).ravel()); g.add('i', np.concatenate(I)); g.polylines('kerb', kerbs); g.polylines('yellow', yellows)
    g.polylines('centre', centre); g.add('ckind', np.array(ckind, np.uint8)); g.add('cross', np.array(cross, np.float32).ravel()); g.add('stops', np.array(stops, np.float32).ravel())
    def mesh(gm):
        v, t = [], []; n = 0
        for p in polys(gm):
            r = [np.asarray(p.exterior.coords)[:-1]] + [np.asarray(q.coords)[:-1] for q in p.interiors]; vv = np.concatenate(r)
            ii = np.asarray(earcut.triangulate_float64(vv, np.cumsum([len(q) for q in r]).astype(np.uint32)), np.uint32).reshape(-1, 3)
            a, b, c = vv[ii[:, 0]], vv[ii[:, 1]], vv[ii[:, 2]]; cr = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]); ii[cr > 0] = ii[cr > 0][:, ::-1]
            v.append(vv); t.append(ii.ravel() + n); n += len(vv)
        return (np.concatenate(v).astype(np.float32).ravel(), np.concatenate(t).astype(np.uint32)) if v else (np.zeros(0, np.float32), np.zeros(0, np.uint32))
    for k, gm in dict(river=sea.simplify(.3), pond=pond.simplify(.2), bridge=bridge.simplify(.15), rail=rail).items():
        a, b = mesh(gm); g.add(k + '.v', a); g.add(k + '.i', b)
    inb = AREA.buffer(-1); shore = unary_union([p.buffer(6) for p in polys(clean(unary_union(sand))) if p.distance(sea) < 1])
    bank, bankkind = [], []   # 0 quay, 1 beach; the water lies on the right of every line, on its (-dz, dx) side
    rim = sea.simplify(.3).boundary.intersection(inb).difference(bridge.buffer(.05)); at_sea = shapely.prepared.prep(sea)
    for kind, edge in ((0, rim.difference(shore)), (1, rim.intersection(shore))):
        for l in lines(linemerge(MultiLineString(lines(edge))) if len(lines(edge)) > 1 else edge):
            if l.length < 1: continue
            m = l.length / 2; a, b = l.interpolate(max(0, m - .2)), l.interpolate(m + .2); k = 1.2 / max(math.hypot(b.x - a.x, b.y - a.y), 1e-6)
            c = np.asarray(l.simplify(.15).coords, np.float32); bank.append(c if at_sea.contains(Point((a.x + b.x) / 2 - (b.y - a.y) * k, (a.y + b.y) / 2 + (b.x - a.x) * k)) else c[::-1]); bankkind.append(kind)
    para = [np.asarray(l.simplify(.15).coords, np.float32) for l in lines(bridge.boundary.intersection(water.buffer(-.05))) if l.length > 1]
    pb = [np.asarray(l.simplify(.2).coords, np.float32) for l in lines(pond.boundary.intersection(inb).difference(bridge.buffer(.05))) if l.length > 1]
    rl = [np.asarray(l.coords, np.float32) for p in polys(rail) for l in [p.exterior, *p.interiors]]
    g.polylines('bank', bank); g.add('bankkind', np.array(bankkind, np.uint8)); g.polylines('parapet', para); g.polylines('pondedge', pb); g.polylines('railedge', rl)
    g.save(outdir + '/ground.json', dict(tile=TILE, tiles=idx, bounds=[X0, Z0, X1, Z1], area=[[round(a, 2), round(b, 2)] for a, b in AREA.exterior.coords[:-1]]))
    # ---- buildings
    b = Pack(); R = recs
    rings = [r for f in foot for r in f]; b.polylines('ring', rings); b.add('rings', np.cumsum([0] + [len(f) for f in foot]).astype(np.uint32))
    for k, i, dt in (('h', 0, 'float32'), ('mh', 1, 'float32'), ('rh', 2, 'float32'), ('rdir', 3, 'float32'), ('mat', 4, 'uint8'), ('col', 5, 'int32'), ('rcol', 6, 'int32'), ('roof', 7, 'uint8'), ('use', 8, 'uint8'), ('name', 9, 'uint32'), ('seed', 10, 'uint16'), ('lm', 11, 'uint8'), ('year', 12, 'uint16'), ('plot', 13, 'uint32')):
        b.add(k, np.array([r[i] for r in R]).astype(dt))
    b.save(outdir + '/buildings.json')
    # ---- streets and points
    s = Pack(); s.add('nodes', np.array(gxy, np.float32).ravel()); s.add('edges', np.array(edges, np.int32).ravel()); s.polylines('edge', epts)
    s.polylines('walk', [np.asarray(PL(w[2]), np.float32) for w in walkw]); s.add('walkname', np.array([nm(w[1]['name']) for w in walkw], np.uint32))
    q = [(p[0], *keep[i], *p[3:]) for i, p in enumerate(pts) if i in keep]
    s.add('pts', np.array([(a, x, z, y, n, v) for a, x, z, y, n, v in q], np.float32).ravel()); log('kept points', Counter(p[0] for p in q))
    s.add('signals', np.array(sig, np.float32).ravel())
    s.add('flush', np.array(flush, np.uint8))   # 1: paved from wall to wall, no kerbs; its surface is the pavement's
    s.add('nobike', np.array(fast, np.uint8))   # 1: a motorway or ring road, for cars only
    s.add('layer', np.array(level, np.int16))   # 0 on the ground, 1 and more on a bridge, below 0 in a cutting
    steps = [(w[1].get('incline', ''), np.asarray(PL(w[2]), np.float32)) for w in d['ways'] if w[1].get('highway') == 'steps' and len(w[2]) > 1 and not tunnel(w[1])]; steps = [(i, l) for i, l in steps if AREA.contains(Point(l[0]))]
    s.polylines('steps', [l[::-1] if i == 'down' or i.startswith('-') else l for i, l in steps]); log('flights of steps', len(steps), 'with a known way up', sum(bool(i) for i, _ in steps))   # each line climbs, where the map knows
    s.polylines('bike', bike); s.add('bikeinfo', np.array(bikeinfo, np.int32).ravel())
    hoods = [[round(x), round(z), n[3]['name']] for n in d['nodes'] if n[3].get('place') in ('neighbourhood', 'quarter') and 'name' in n[3] for x, z in [P(n[1], n[2])] if AREA.contains(Point(x, z))]
    s.save(outdir + '/streets.json', dict(names=names, hoods=hoods, kinds=list(KIND)))
    # ---- the names over the shops
    sold, how = premises(d, census, spell); sold = [q for q in sold if road_at(q[0], q[1], 45, 8)]
    f = dict(kinds=KINDS, x=[round(q[0] * 10) for q in sold], z=[round(q[1] * 10) for q in sold], kind=[KINDS.index(q[3]) for q in sold], name=[q[2] for q in sold])
    open(outdir + '/shopnames.json', 'w').write(json.dumps(f, ensure_ascii=False, separators=(',', ':'))); log('businesses', len(sold), dict(how), Counter(q[3] for q in sold), os.path.getsize(outdir + '/shopnames.json') // 1024, 'KB')
if __name__ == '__main__': main(*sys.argv[1:6])
