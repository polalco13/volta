"""What Barcelona gets from its own open data, for a town that has none: made out of OpenStreetMap and the Cadastre, in the same tables, so that tools/build_map.py need not know. See docs/CITIES.md.
usage: CITY=vilafranca town.py cataluna-latest.osm.pbf work/osm.pkl work/cadastre.pkl <folder>
Writes <data>/outline.json (the municipality), <data>/vines.json (its vineyards and how their rows run) and into the folder admin/, trees/, objects/, shops/ and stations.json.
Trees and benches the map knows are taken as they are. It knows few, so trees along avenues, wide streets and in parks are ESTIMATED: a plausible row, not a survey.
"""
import csv, hashlib, json, math, pickle, sys
from pathlib import Path
import numpy as np, osmium, shapely
from shapely.geometry import LineString, MultiPoint, Point, Polygon, mapping
from shapely.ops import unary_union
from shapely.strtree import STRtree
from pyproj import Transformer
sys.path.insert(0, str(Path(__file__).resolve().parent))   # python -I leaves it out
import city, cadastre

UTM = Transformer.from_crs(4326, 25831, always_xy=True)
# what the open map does not say about a town: its name there, its old quarter (corners as lat, lon) and its walks under plane trees
TOWN = dict(vilafranca=dict(
    name='Vilafranca del Penedès',
    old=[(41.3491, 1.6951), (41.3491, 1.6985), (41.3482, 1.7003), (41.3464, 1.7004), (41.3449, 1.6989), (41.3443, 1.6971), (41.3452, 1.6951), (41.3470, 1.6941)],
    planes=('Rambla', 'Passeig', 'Avinguda')))[city.CITY]


def rnd(*k): return int(hashlib.md5(':'.join(map(str, k)).encode()).hexdigest()[:8], 16) / 0xffffffff
def world(p): return np.column_stack(city.project(np.asarray(p)[:, 1], np.asarray(p)[:, 0]))
def place(x, z): return city.LAT0 - z / city.KZ, city.LON0 + x / city.KX
def to_utm(g): return shapely.transform(g, lambda c: np.column_stack(UTM.transform(city.LON0 + c[:, 0] / city.KX, city.LAT0 - c[:, 1] / city.KZ)))
def polygon(a):
    g = unary_union([q if q.is_valid else q.buffer(0) for q in [Polygon(world(o), [world(i) for i in inn if len(i) > 3]) for o, inn in a[3] if len(o) > 3]]); return g


def municipality(pbf):
    make = osmium.geom.WKBFactory()
    for a in osmium.FileProcessor(pbf).with_areas(osmium.filter.TagFilter(('boundary', 'administrative'))).with_filter(osmium.filter.TagFilter(('admin_level', '8'))):
        if a.is_area() and a.tags.get('name') == TOWN['name']: return shapely.transform(shapely.from_wkb(make.create_multipolygon(a)), world)
    raise SystemExit('no such town on the map: ' + TOWN['name'])


def table(path, head, rows):
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, 'w', encoding='utf-8', newline='') as f: w = csv.writer(f); w.writerow(head); w.writerows(rows)


def main(pbf, osm, cad, out):
    out = Path(out); d = pickle.load(open(osm, 'rb')); blds = pickle.load(open(cad, 'rb')); town = municipality(pbf)
    area = max(shapely.get_parts(town.buffer(12).buffer(-12)), key=lambda q: q.area); area = Polygon(area.exterior).simplify(8); ring = [[round(x), round(z)] for x, z in area.exterior.coords[:-1]]; area = Polygon(ring); assert area.is_valid
    box = city.project(city.NORTH, city.WEST) + city.project(city.SOUTH, city.EAST); b = area.bounds; assert box[0] <= b[0] and box[1] <= b[1] and box[2] >= b[2] and box[3] >= b[3], ('the box in src/cities is too small', box, b)
    city.DATA.mkdir(parents=True, exist_ok=True); (city.DATA / 'outline.json').write_text(json.dumps(dict(ring=ring), separators=(',', ':')) + '\n'); print('corners', len(ring), 'km2 %.1f' % (area.area / 1e6), 'bounds', b)

    old = Polygon([city.project(*q) for q in TOWN['old']]); corner = shapely.box(b[0] - 40, b[1] - 40, b[0] - 30, b[1] - 30)   # no quarter of villas is known by name: gardens come from the houses themselves
    unit = lambda g, kind, **p: dict(type='Feature', geometry=mapping(to_utm(g)), properties=dict(TIPUS_UA=kind, **p))
    (out / 'admin').mkdir(parents=True, exist_ok=True); (out / 'admin/0301100100_UNITATS_ADM_POLIGONS.json').write_text(json.dumps(dict(type='FeatureCollection', features=[unit(area, 'TERME'), unit(old, 'DISTRICTE', DISTRICTE='01'), unit(corner, 'DISTRICTE', DISTRICTE='05'), unit(corner, 'BARRI', BARRI='21')])))
    # Hire stations. INVENTED: the town has no public bikes, but the game needs somewhere to take one and to give it back
    HIRE = [('Plaça de Jaume I', 41.34690, 1.69625), ('Plaça de la Vila', 41.34625, 1.69830), ('Rambla de Nostra Senyora', 41.34548, 1.70034), ('Rambla de Sant Francesc', 41.34505, 1.69870), ('Railway station', 41.34512, 1.70262), ('Mercat de Sant Salvador', 41.34212, 1.69305), ('La Girada', 41.33770, 1.70150), ('L’Espirall', 41.35345, 1.70280), ('Mastinell', 41.35322, 1.68560), ('Miravinya Sant Pau', 41.35880, 1.68262),
        ('Sant Julià', 41.35050, 1.69950), ('Poble Nou', 41.34140, 1.69780), ('Les Clotes', 41.34860, 1.69330), ('Avinguda de Tarragona', 41.34400, 1.69500), ('Parc de Sant Julià', 41.34806, 1.70558), ('Molí d’en Rovira', 41.34380, 1.70800)]
    (out / 'stations.json').write_text(json.dumps(dict(data=dict(stations=[dict(station_id=900000 + i, name=n, lat=a, lon=o, capacity=18) for i, (n, a, o) in enumerate(HIRE)]))))

    houses = [(ref, unary_union([cadastre.polygon(r) for f, r in v['parts'] if f > 0])) for ref, v in sorted(blds.items())]; houses = [(k, p) for k, p in houses if not p.is_empty]; ht = STRtree([p for _, p in houses])
    streets = [(w[1], LineString(world(w[2]))) for w in d['ways'] if w[1].get('highway') in ('primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'pedestrian') and len(w[2]) > 1 and w[1].get('area') != 'yes' and w[1].get('tunnel', 'no') == 'no']; st = STRtree([l for _, l in streets])
    # ---- trees
    trees = []
    def tree(x, z, name, size='SEGONA'): trees.append((x, z, name, size))
    for n in d['nodes']:
        if n[3].get('natural') == 'tree': tree(*city.project(n[2], n[1]), n[3].get('species') or n[3].get('genus') or 'Platanus')
    for w in d['ways']:
        if w[1].get('natural') == 'tree_row':
            l = LineString(world(w[2])); name = w[1].get('species') or w[1].get('genus') or 'Platanus'
            for s in np.arange(0, l.length + .1, 7.5): p = l.interpolate(s); tree(p.x, p.y, name)
    known = len(trees); have = STRtree([Point(t[0], t[1]) for t in trees])
    sys.path.insert(0, str(Path(__file__).resolve().parent)); from build_map import way_width
    placed = {}
    def room(x, z, gap):
        i, j = int(x // 8), int(z // 8)
        if any(math.hypot(a - x, c - z) < gap for u in (-1, 0, 1) for v in (-1, 0, 1) for a, c in placed.get((i + u, j + v), ())) or len(have.query(Point(x, z), 'dwithin', gap)): return False
        placed.setdefault((i, j), []).append((x, z)); return True
    for t, l in streets:
        name = t.get('name', ''); grand = name.startswith(TOWN['planes']); m = l.interpolate(.5, normalized=True)
        if old.contains(m) and not grand: continue   # the lanes of the old town have none
        near = ht.query(m, 'dwithin', 60)
        if len(near) < 3: continue   # country roads
        w = way_width(t) if t['highway'] != 'pedestrian' else 7
        for side in (-1, 1):
            if not grand and rnd(name, side) > .42: continue   # some streets have a row, on one side or on both
            s = 6.0
            while s < l.length - 6:
                a, c = l.interpolate(s), l.interpolate(s + .5); dx, dz = (c.x - a.x) * 2, (c.y - a.y) * 2; o = (w / 2 + 1.3) * side; x, z = a.x - dz * o, a.y + dx * o; p = Point(x, z); s += 8 if grand else 10
                front = min((ht.geometries[i].distance(p) for i in ht.query(p, 'dwithin', 6)), default=9)
                if front < (2.6 if grand else 2.2) or any(st.geometries[i].distance(p) < way_width(streets[i][0]) / 2 + .6 for i in st.query(p, 'dwithin', 9) if streets[i][1] is not l) or not room(x, z, 5): continue
                tree(x, z, 'Platanus x hispanica' if grand else ('Celtis australis', 'Tipuana tipu', 'Tilia', 'Styphnolobium japonicum')[int(rnd(name) * 3.99)], 'TERCERA' if grand else 'SEGONA' if rnd(name, 'size') < .5 else 'PRIMERA')
    rows = len(trees) - known
    for a in d['areas']:
        if a[2].get('leisure') not in ('park', 'garden'): continue
        g = polygon(a)
        if g.is_empty or not 250 < g.area < 2e5: continue
        x0, z0, x1, z1 = g.bounds
        for i in range(int((x1 - x0) / 10) + 1):
            for j in range(int((z1 - z0) / 10) + 1):
                x, z = x0 + (i + rnd(a[0], i, j) * .7) * 10, z0 + (j + rnd(a[0], j, i, 1) * .7) * 10; p = Point(x, z)
                if rnd(a[0], i, j, 2) > .55 or not g.contains(p) or len(ht.query(p, 'dwithin', 3)) or any(st.geometries[k].distance(p) < way_width(streets[k][0]) / 2 + 1 for k in st.query(p, 'dwithin', 9)) or not room(x, z, 6): continue
                tree(x, z, ('Pinus pinea', 'Platanus x hispanica', 'Celtis australis', 'Tilia', 'Cupressus sempervirens')[int(rnd(a[0], i, j, 3) * 4.99)])
    head = ['codi', 'latitud', 'longitud', 'cat_nom_cientific', 'categoria_arbrat']; table(out / 'trees/arbrat-viari.csv', head, [(i, *place(x, z), n, k) for i, (x, z, n, k) in enumerate(trees)])
    for f in ('zona', 'parcs'): table(out / f'trees/arbrat-{f}.csv', head, [])
    # ---- benches, and the tables that stay empty
    benches = [(n[2], n[1]) for n in d['nodes'] if n[3].get('amenity') == 'bench']; mapped = len(benches)
    if mapped < 200:   # under the trees of the walks
        for i, (x, z, n, k) in enumerate(trees):
            if k == 'TERCERA' and rnd(i, 'bench') < .3: benches.append(place(x + 1.4, z + 1.4))
    table(out / 'objects/bancs.csv', ['latitud', 'longitud'], benches)
    table(out / 'objects/semafors.csv', ['Latitud', 'Longitud', 'Codi_Semafor'], []); table(out / 'objects/infraestructures-inventari-pas-vianants.csv', ['Latitud', 'Longitud', 'Codi_Pas', 'Data_Baixa'], [])
    # ---- businesses: the map's, each with the house it stands in or before
    shops = []
    for t, lon, lat in [(n[3], n[1], n[2]) for n in d['nodes']] + [(a[2], *np.mean(a[3][0][0][:-1], 0)) for a in d['areas'] if a[3]]:
        if not t.get('name') or not (t.get('shop') or t.get('office') or t.get('craft') or t.get('tourism') in ('hotel', 'hostel', 'guest_house') or t.get('amenity') in ('bar', 'pub', 'cafe', 'restaurant', 'fast_food', 'ice_cream', 'pharmacy', 'bank')): continue
        p = Point(city.project(lat, lon)); near = sorted(ht.query(p, 'dwithin', 9), key=lambda i: ht.geometries[i].distance(p))
        if near: shops.append((houses[near[0]][0][:14], 'Altres', t['name'], lat, lon))
    table(out / 'shops/cens_2024.csv', ['Referencia_Cadastral', 'Nom_Activitat', 'Nom_Local', 'Latitud', 'Longitud'], shops)
    # ---- the vineyards. Rows run along the longer side of the field, as the tractor turns least that way
    reach = area.buffer(1500); vines = []
    for a in d['areas']:
        if a[2].get('landuse') != 'vineyard': continue
        for g in shapely.get_parts(polygon(a).intersection(reach)):
            if g.geom_type != 'Polygon' or g.area < 300: continue
            g = g.simplify(.8); c = np.asarray(g.minimum_rotated_rectangle.exterior.coords); e = c[1:3] - c[:2]; u = e[np.argmax(np.hypot(*e.T))]; vines.append(dict(yaw=round(math.atan2(u[1], u[0]) % math.pi, 3), rings=[[round(v, 1) for q in r.coords[:-1] for v in q] for r in (g.exterior, *g.interiors)]))
    (city.DATA / 'vines.json').write_text(json.dumps(dict(source='OpenStreetMap contributors, ODbL', fields=vines), separators=(',', ':')))
    print('trees on the map', known, 'estimated along streets', rows, 'in parks', len(trees) - known - rows, '| benches', mapped, '+', len(benches) - mapped, '| businesses', len(shops), '| vineyards', len(vines))


if __name__ == '__main__': main(*sys.argv[1:5])
