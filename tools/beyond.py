"""The towns round the city, for the card at its edge -> public/data/beyond.json: names, codes and coarse outlines.
uv run --no-project --with osmium,shapely python -I tools/beyond.py cataluna-latest.osm.pbf ES.SDGC.bu.atom_08.xml public/data/beyond.json
The second file is the Cadastre's list of its building files (https://www.catastro.hacienda.gob.es/INSPIRE/buildings/08/ES.SDGC.bu.atom_08.xml): it counts the towns in its own way, not as INE does."""
import json, os, re, sys, unicodedata
import osmium, shapely, shapely.wkb
from shapely.geometry import box

pbf, atom, out = sys.argv[1:4]
plain = lambda s: ' '.join(sorted(re.sub(r'[^a-z ]', ' ', unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower()).split()))
CADASTRE = {plain(n): '%s-%s' % (c, n) for c, n in re.findall(r'/Buildings/08/(\d+)-([^/"]+)/', open(atom, encoding='utf-8', errors='replace').read())}
C = {k: float(v) for k, v in re.findall(r'export const (\w+) = ([-\d.]+);', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../src/cities', (os.environ.get('CITY') or 'barcelona') + '.js')).read())}
near = box(C['WEST'] - .32, C['SOUTH'] - .1, C['EAST'] + .2, C['NORTH'] + .28)
towns = []
make = osmium.geom.WKBFactory()
for a in osmium.FileProcessor(pbf).with_areas(osmium.filter.TagFilter(('boundary', 'administrative'))).with_filter(osmium.filter.TagFilter(('admin_level', '8'))):
    if not a.is_area() or a.tags.get('admin_level') != '8': continue
    g = shapely.wkb.loads(make.create_multipolygon(a), hex=True)
    if not g.intersects(near): continue
    m = shapely.transform(g, lambda p: (p - [C['LON0'], C['LAT0']]) * [C['KX'], -C['KZ']]).simplify(80)
    parts = [p for p in getattr(m, 'geoms', [m]) if p.area > 2e5]
    towns.append({'name': a.tags.get('name:ca') or a.tags['name'], 'cadastre': CADASTRE.get(plain(a.tags.get('name:ca') or a.tags['name']), ''), 'rings': [[round(v / 10) for q in p.exterior.coords[:-1] for v in q] for p in parts]})
towns.sort(key=lambda t: t['name'])
json.dump({'unit': 10, 'source': 'OpenStreetMap contributors, ODbL', 'towns': towns}, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(towns), 'towns', os.path.getsize(out), 'bytes', [t['name'] for t in towns if not t['cadastre']])
