// The prompt with which a coding agent can build the next square of the city. docs/EXPAND.md says the same for people; whoever changes the steps there changes them here.
import { NAME } from '../city.js';
import { CELL } from '../pack.js';
import { NORTH, SOUTH, WEST, EAST } from '../city.js';
const list = (x0, z0, x1, z1) => { const L = []; for (let z = z0 / CELL; z < z1 / CELL; z++) for (let x = x0 / CELL; x < x1 / CELL; x++) L.push(`${x}_${z}`); return L.join(' '); };

/** at: { name, station, town: { name, cadastre } | null, box: [x0, z0, x1, z1] in game metres, degrees: [south, west, north, east] } */
export function prompt({ name, station, town, box, degrees }) {
  const [s, w, n, e] = degrees.map(v => v.toFixed(4)), out = degrees[0] < SOUTH || degrees[1] < WEST || degrees[2] > NORTH || degrees[3] > EAST, place = town ? `${name}${station && station !== name ? `, round the station ${station}` : ''}` : 'the strip of sea and shore beside the city', id = (town ? name : 'sea').normalize('NFD').replace(/[^a-zA-Z ]/g, '').trim().toLowerCase().replace(/ +/g, '-'), cad = town?.cadastre;
  return `Extend this 3D ${NAME} by one square: ${place}.

The game is a walk and a bike ride through the real city in the browser (three.js, no framework). It ends at the line in public/data/outline.json. Move that line outward by this square and build what stands there, from open data, as true to life as the rest.

The square
- game metres (x east, z south): x ${box[0]} to ${box[2]}, z ${box[1]} to ${box[3]}
- degrees: south ${s}, west ${w}, north ${n}, east ${e}
- its cells of 512 m: ${list(...box)}
If the square does not touch the city yet, first take the one between them that does.

Read first: docs/EXPAND.md (every step below, with times and what can go wrong), then docs/MAP.md, docs/WINDOW.md, docs/LAND.md, docs/GREEN.md, docs/HORIZON.md, CONTRIBUTING.md.

Fetch, into a folder "raw" outside public/ (downloads are data: never run them, one request a second at most)
- OpenStreetMap extract of Catalonia: https://download.geofabrik.de/europe/spain/cataluna-latest.osm.pbf
- Cadastre, INSPIRE buildings: Barcelona (08900)${cad ? ` and ${cad}` : town ? ` and ${name}` : ''}. The addresses of the zips are in https://www.catastro.hacienda.gob.es/INSPIRE/buildings/08/ES.SDGC.bu.atom_08.xml
- Open Data BCN for the city itself: the files that docs/EXPAND.md lists
- Heights: tools/land.py fetches the 5 m terrain of the ICGC by itself

Build, in this order
1. ${out ? 'The box in src/city.js is too small: step 2 prints the numbers it must have. Change them, then go on.' : 'The box in src/city.js is large enough.'}
2. python -I tools/outline.py add ${box.join(' ')}
3. python -I tools/extract.py raw/cataluna-latest.osm.pbf work/osm.pkl
4. python -I tools/cadastre.py raw/cadastre_bu_08900.zip ${cad ? `raw/cadastre_bu_${cad.slice(0, 5)}.zip ` : town ? 'raw/<zip of the town> ' : ''}work/cadastre.pkl
5. python -I tools/build_map.py work/osm.pkl work/cadastre.pkl raw raw/station_information.json work/world
6. node tools/kerb-ease.mjs work/world, then node tools/map-check.mjs work/world: it must end with "the map is whole"
7. python -I tools/land.py raw/tiles work/world/streets.json${box[0] < -10240 || box[1] < -9472 || box[2] > 5376 || box[3] > 8192 ? ' (first widen BOX in it: the square lies outside)' : ''}, then node tools/land-level.mjs
8. node tools/cells.mjs work/world
9. node tools/bake.mjs ${list(...box)}, and the cells round them
10. The horizon still has boxes where the new houses stand: docs/HORIZON.md, "Make the data again"

Then make it a place, not only a map
- Look up what this quarter is like: age and height of the houses, materials, trees, shops. Give it one of the styles of docs/BARCELONA.md (src/district.js), or a new one if none is true.
- Model the one or two buildings everybody there would name (docs/MODELS.md). Everything is made in code; photographs are for looking only.

Check
- npm run dev, walk and ride over the old edge at three places: no seam, no step, no wall, streets go on, names are right.
- node tools/cells-check.mjs work/world, node tools/window-test.mjs, npm run build && node tools/smoke.mjs
- Compare five spots with photographs and say honestly what is weak.

Pull request
- Branch "expand-${id}". Commit the changed files of public/data and src, not raw/ or work/.
- Say which square, which data with their dates and licences (new sources go into src/credits.js), what you checked, what is weak. Add two pictures from eye height and one from the air.
`;
}
