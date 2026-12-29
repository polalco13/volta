"""The small files that say what a town looks like beyond its map: quarters, woods, and an empty table for everything that is surveyed in Barcelona alone. After tools/cells.mjs. See docs/CITIES.md.
usage: CITY=vilafranca town_rest.py work/osm.pkl work/cadastre.pkl
Writes into the city's data: districts.json (src/district.js), woods.json (src/green/woods.js), and buslines, signs, zones, racks, map-places, companies, plaques, extras, ghosts, fronts and the others.
A table that were missing would be taken from public/data, that is, from Barcelona: hence the empty ones.
ESTIMATED: the trees of the woods, one about every 6 m inside what OpenStreetMap calls forest; and the quarters, drawn from the density of houses and from land use.
"""
import base64, json, pickle, sys, zlib
from pathlib import Path
import numpy as np, shapely
from scipy.ndimage import gaussian_filter, zoom
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union
sys.path.insert(0, str(Path(__file__).resolve().parent))
import city, cadastre
from town import TOWN, polygon, world
from build_map import way_width, ROADW

BOX = dict(vilafranca=(-3584, -3584, 4096, 3328))[city.CITY]   # as in tools/land.py
QUARTERS = ['gracia', 'santandreu', 'noubarris', 'zonafranca', 'collserola']   # whose crowds, shops and ways of building fit: old town, the streets round it, the blocks and rows of the edge, factories, fields. See src/facade/place.js


def raster(geoms, step, x0, z0, nx, nz):
    g = unary_union([q for q in geoms if not q.is_empty]); shapely.prepare(g); X, Z = np.meshgrid(x0 + (np.arange(nx) + .5) * step, z0 + (np.arange(nz) + .5) * step); return shapely.contains_xy(g, X, Z)


def save(name, o): (city.DATA / (name + '.json')).write_text(json.dumps(o, separators=(',', ':'), ensure_ascii=False)); print(name, (city.DATA / (name + '.json')).stat().st_size)


def main(osm, cad):
    d = pickle.load(open(osm, 'rb')); blds = pickle.load(open(cad, 'rb')); land = lambda *k: [polygon(a) for a in d['areas'] if a[3] and (a[2].get('landuse') in k or a[2].get('natural') in k)]
    x0, z0, x1, z1 = BOX
    # ---- quarters, on a grid of 16 m
    C = 16; w, h = (x1 - x0) // C, (z1 - z0) // C; built = np.zeros((h, w))
    for v in blds.values():
        for f, r in v['parts']:
            if f < 1: continue
            p = cadastre.polygon(r)
            if p.is_empty: continue
            c = p.representative_point(); i, j = int((c.x - x0) // C), int((c.y - z0) // C)
            if 0 <= i < w and 0 <= j < h: built[j, i] += p.area * min(f, 5)
    dense = gaussian_filter(built / C ** 2, 4); q = np.full((h, w), 4); q[dense > .06] = 2; works = raster(land('industrial', 'retail', 'commercial', 'quarry', 'railway'), C, x0, z0, w, h); q[works] = 3
    X, Z = np.meshgrid(x0 + (np.arange(w) + .5) * C, z0 + (np.arange(h) + .5) * C); q[(np.hypot(X - 60, Z - 60) < 720) & (dense > .3) & ~works] = 1; q[raster([Polygon([city.project(*p) for p in TOWN['old']])], C, x0, z0, w, h)] = 0
    f = q.ravel(); cut = np.flatnonzero(np.diff(f, prepend=-1)); size = np.diff([*cut, len(f)]); save('districts', dict(cell=C, x0=x0, z0=z0, w=w, h=h, names=QUARTERS, runs=''.join(chr(65 + f[k]) + (str(s) if s > 1 else '') for k, s in zip(cut, size)), source='OpenStreetMap contributors, ODbL, and Dirección General del Catastro. Estimated: drawn from density and land use'))
    print({n: int((q == i).sum() * C * C / 1e4) for i, n in enumerate(QUARTERS)}, 'hectares')
    # ---- woods and fields, on a grid of 5 m: height of the tree, kind and place, ground, undergrowth
    S = 5; nx, nz = (x1 - x0) // S, (z1 - z0) // S; rng = np.random.default_rng(1217); R = lambda *k: raster(land(*k), S, x0, z0, nx, nz)   # the first Corts met here in 1217
    wood, scrub, vine, field, grass = R('forest', 'wood'), R('scrub', 'heath'), R('vineyard'), R('farmland', 'orchard', 'allotments', 'farmyard', 'greenfield', 'brownfield'), R('meadow', 'grassland')
    open_ = np.kron(q == 4, np.ones((4, 4), bool)); open_ = open_[np.minimum((np.arange(nz) * S) // 4, open_.shape[0] - 1)][:, np.minimum((np.arange(nx) * S) // 4, open_.shape[1] - 1)]   # what the map leaves blank between the fields is field and rough grass, not lawn
    ground = np.zeros((nz, nx), np.uint8); ground[open_] = 8; ground[field] = 8; ground[grass] = 3; ground[vine] = 7; ground[scrub] = 2; ground[wood] = 1
    lumps = zoom(rng.random((nz // 12 + 2, nx // 12 + 2)), 12, order=1)[:nz, :nx]; pick = rng.random((nz, nx)); tree = (wood & (pick < .42 + .4 * lumps)) | (scrub & (pick < .06))
    lines = [LineString(world(v[2])).buffer(way_width(v[1]) / 2 + 2 if v[1]['highway'] in ROADW else 2.4) for v in d['ways'] if v[1].get('highway') and len(v[2]) > 1]; street = raster(lines, S, x0, z0, nx, nz); tree &= ~street
    kind = np.where(rng.random((nz, nx)) < .7, 1, 2); tall = np.where(kind == 1, 7 + 5 * lumps, 5 + 3 * lumps) + rng.random((nz, nx)) * 2.4; height = np.where(tree, np.clip(tall * 8, 1, 255), 0).astype(np.uint8)   # Aleppo pine, and holm oak between
    place = np.where(tree, kind | rng.integers(0, 4, (nz, nx)) << 3 | rng.integers(0, 4, (nz, nx)) << 5, 0).astype(np.uint8); under = np.where((wood | scrub) & ~street, rng.integers(2, 6, (nz, nx)) | (np.clip(lumps * 9 + 2, 0, 11).astype(int) << 4), 0).astype(np.uint8)
    for f in json.load(open(city.DATA / 'vines.json'))['fields']:   # a vineyard keeps the way its rows run in the byte of the undergrowth: 256ths of half a turn
        g = Polygon(np.reshape(f['rings'][0], (-1, 2)), [np.reshape(r, (-1, 2)) for r in f['rings'][1:]]).buffer(3); shapely.prepare(g); a, b, c, e = g.bounds; i0, j0, i1, j1 = [max(0, int(v)) for v in ((a - x0) // S, (b - z0) // S, (c - x0) // S + 1, (e - z0) // S + 1)]; i1, j1 = min(i1, nx), min(j1, nz)
        if i1 <= i0 or j1 <= j0: continue
        X, Z = np.meshgrid(x0 + (np.arange(i0, i1) + .5) * S, z0 + (np.arange(j0, j1) + .5) * S); on = shapely.contains_xy(g, X, Z) & (ground[j0:j1, i0:i1] == 7); under[j0:j1, i0:i1][on] = round(f['yaw'] / np.pi * 256) % 256
    save('woods', dict(x0=x0, z0=z0, step=S, nx=nx, nz=nz, data=base64.b64encode(zlib.compress(np.stack([height, place, ground, under]).tobytes(), 9)).decode())); print('trees in the woods', int(tree.sum()), 'hectares of vines', int(vine.sum() * 25 / 1e4))
    # ---- what nobody has surveyed here
    n = pack_streets(); fronts = json.load(open(city.ROOT / 'public/data/fronts.json')); extras = json.load(open(city.ROOT / 'public/data/extras.json')); cafes = {'bar', 'cafe', 'pub', 'restaurant', 'ice_cream'}
    out = [(a[2], a[1], a[3]) for a in d['nodes']]; at = lambda f: [[round(la, 6), round(lo, 6)] for la, lo, t in out if f(t)]
    terraces = [[*p, 3 + i % 4] for i, p in enumerate(at(lambda t: t.get('amenity') in cafes))]; fonts = at(lambda t: t.get('amenity') == 'drinking_water'); post = at(lambda t: t.get('amenity') == 'post_box'); bikes = [[round(la, 6), round(lo, 6), 6, 1] for la, lo, t in out if t.get('amenity') == 'bicycle_parking']; bins = [[*p, [0, 1, 2, 3, 4]] for p in at(lambda t: t.get('amenity') == 'recycling')]
    save('extras', {**{k: [] for k in extras}, 'terrassa': terraces, 'font_ferro': fonts, 'bustia': post, 'aparcabicis': bikes, 'contenidors': bins})
    spots = lambda L, k: [v for q in L for v in (*map(round, city.project(q[0], q[1])), k(q))]
    save('map-places', dict(water=spots(fonts, lambda q: 1), rack=spots(bikes, lambda q: q[2]), terrace=spots(terraces, lambda q: q[2]), kiosk=[], bins=spots(bins, lambda q: 5)))
    save('fronts', {k: [] if isinstance(v, list) and k != 'styles' else v for k, v in fronts.items()})
    save('zones', dict(n=n, blue=[], green=[], dum=[])); save('buslines', dict(n=n, ways=[])); save('racks', dict(n=0, at='')); save('signs', {**json.load(open(city.ROOT / 'public/data/signs.json')), 'cells': {}})
    for k in ('companies', 'plaques', 'map-marks'): save(k, [])
    save('ghosts', {})
    # no metro and no timetable: the town has trains and buses, but nobody has read them in yet
    (city.DATA / 'transit').mkdir(exist_ok=True); service = dict(days={}, heads=[], patterns=[], profiles=[], trips=[])
    for k, o in dict(net=dict(lines=[], stops=[], stations=[], entrances=[], feeds=[]), track=dict(kinds=['tube', 'box', 'open', 'viaduct', 'cutting'], tracks=[], pieces=[]), rail=service, bus=service, buspath=[], doors=[], ways=dict(n=n, ways=[])).items(): save('transit/' + k, o)
    save('roof-scan', dict(x0=x0, z0=z0, nx=1, nz=1, step=4, data=base64.b64encode(zlib.compress(bytes(4))).decode()))


def pack_streets():
    b = b''.join(base64.b64decode(s) for s in json.load(open(city.DATA / 'streets.json'))); hl = int.from_bytes(b[4:8], 'little'); return json.loads(b[8:8 + hl])['sections']['edges'][2] // 8


if __name__ == '__main__': main(*sys.argv[1:3])
