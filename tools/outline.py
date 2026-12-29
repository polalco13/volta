"""The edge of the ride area -> public/data/outline.json {"ring": [[x, z], ...]} in world metres, not closed: the last corner is not the first again.
usage: outline.py work/osm.pkl opendata_dir
       outline.py add x0 z0 x1 z1        a square in game metres that somebody builds beyond the city: it is joined to the edge that is there (docs/EXPAND.md)
It is the municipality of Barcelona (Open Data BCN, CC BY 4.0) with its harbour and 300 m of open sea, made simple to 10 m. Santa Creu d'Olorda, which
belongs to the city but does not touch it, hangs on it by the 900 m of the road BV-1468 that lead there and the land beside them. tools/build_map.py, the horizon and the game all cut along this one line.
"""
import json, pickle, sys
from collections import Counter
from pathlib import Path
import numpy as np, shapely
from shapely.geometry import LineString, Polygon, shape
from shapely.ops import polygonize, unary_union
from shapely.strtree import STRtree
sys.path.insert(0, str(Path(__file__).resolve().parent))   # python -I leaves it out
import city

FILE = city.DATA / 'outline.json'
SEA, HARBOUR, NECK, SIMPLE = 300, 600, 150, 8   # metres: open sea kept, half the widest harbour mouth, land on each side of the road between the two parts, how far the line may stray


def ride_area(): return Polygon(json.loads(FILE.read_text())['ring'])


def sea_faces(ways, frame):
    """The parts of `frame` that are sea. The coast has land on its left; every stretch votes for the water on its right and against the land on its left."""
    coast = [LineString([city.project(b, a) for a, b in w[2]]) for w in ways if w[1].get('natural') == 'coastline']
    wide = frame.buffer(20)   # the coast runs on a little beyond: cut at the frame itself, its ends may miss it by a hair, and then all the land is sea
    faces = list(polygonize(unary_union([*[l.intersection(wide) for l in coast], frame.boundary]))); tips = STRtree(faces); wet = Counter()
    for l in coast:
        c = np.asarray(l.coords); u = c[1:] - c[:-1]; L = np.maximum(np.hypot(*u.T), 1e-6); n = np.column_stack([-u[:, 1], u[:, 0]]) / L[:, None] * .3; m = (c[1:] + c[:-1]) / 2
        for sign in (1, -1):
            for k, f in tips.query(shapely.points(m + n * sign), 'within').T: wet[f] += sign * L[k]
    return [f for i, f in enumerate(faces) if wet[i] > 0]


def municipality(open_data):
    from pyproj import Transformer
    to_map = Transformer.from_crs(25831, 4326, always_xy=True)
    units = json.load(open(open_data + '/admin/0301100100_UNITATS_ADM_POLIGONS.json', encoding='latin-1'))['features']
    def world(c): lon, lat = to_map.transform(c[:, 0], c[:, 1]); return np.column_stack(city.project(lat, lon))
    return shapely.transform(next(shape(f['geometry']) for f in units if f['properties'].get('TIPUS_UA') == 'TERME'), world)


def add(x0, z0, x1, z1):
    old = ride_area(); more = shapely.box(x0, z0, x1, z1); assert old.buffer(1).intersects(more), 'this square does not touch the city: build the one between them first'
    area = max(shapely.get_parts(old.union(more).buffer(12).buffer(-12)), key=lambda q: q.area); area = Polygon(area.exterior).simplify(2); ring = [[round(x), round(z)] for x, z in area.exterior.coords[:-1]]; assert Polygon(ring).is_valid
    FILE.write_text(json.dumps(dict(ring=ring), separators=(',', ':')) + '\n'); b = area.bounds; box = city.project(city.NORTH, city.WEST) + city.project(city.SOUTH, city.EAST)
    print('km2 %.2f, %.2f more' % (area.area / 1e6, (area.area - old.area) / 1e6))
    if b[0] < box[0] or b[1] < box[1] or b[2] > box[2] or b[3] > box[3]: print('the box in src/city.js is too small. It must reach', dict(NORTH=round(city.LAT0 - min(b[1], box[1]) / city.KZ, 4), WEST=round(city.LON0 + min(b[0], box[0]) / city.KX, 4), SOUTH=round(city.LAT0 - max(b[3], box[3]) / city.KZ, 4), EAST=round(city.LON0 + max(b[2], box[2]) / city.KX, 4)))


def main(osm, open_data):
    ways = pickle.load(open(osm, 'rb'))['ways']; town = municipality(open_data); parts = sorted(town.geoms, key=lambda p: -p.area)
    sea = unary_union(sea_faces(ways, town.buffer(SEA + 60)))
    area = unary_union([town, town.buffer(HARBOUR).buffer(-HARBOUR).intersection(sea), town.buffer(SEA).intersection(sea)])
    road = unary_union([LineString([city.project(b, a) for a, b in w[2]]) for w in ways if w[1].get('ref') == 'BV-1468' and len(w[2]) > 1]).difference(town)
    road = [l for l in shapely.get_parts(shapely.line_merge(road)) if sum(l.distance(p) < 1 for p in parts) == 2]; assert road, 'the road to Santa Creu d\'Olorda is missing'
    area = area.union(unary_union(road).buffer(NECK))
    area = max(shapely.get_parts(area.buffer(12).buffer(-12)), key=lambda q: q.area); area = Polygon(area.exterior).simplify(SIMPLE)
    ring = [[round(x), round(z)] for x, z in area.exterior.coords[:-1]]; area = Polygon(ring); assert area.is_valid
    FILE.write_text(json.dumps(dict(ring=ring), separators=(',', ':')) + '\n')
    box = city.project(city.NORTH, city.WEST) + city.project(city.SOUTH, city.EAST); b = area.bounds
    print('corners', len(ring), 'km2 %.1f' % (area.area / 1e6), 'of the town %.2f %%' % (area.intersection(town).area / town.area * 100), 'bounds', b, 'box of src/city.js', [round(v) for v in box])
    assert box[0] <= b[0] and box[1] <= b[1] and box[2] >= b[2] and box[3] >= b[3], 'the box in src/city.js is too small'


if __name__ == '__main__': add(*map(float, sys.argv[2:6])) if sys.argv[1] == 'add' else main(*sys.argv[1:3])
