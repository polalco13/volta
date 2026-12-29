# Another city

Volta is Barcelona. `CITY=<name>` in front of a command makes it another place:

```sh
npm run dev:vilafranca      # the same as CITY=vilafranca npx vite, http://localhost:5199
npm run build:vilafranca    # writes dist-vilafranca/
CITY=vilafranca node tools/map-check.mjs work/v/world   # every tool listens to it, too
```

Without `CITY` everything is Barcelona, as before.

There is one other city so far: **Vilafranca del Penedès**, the capital of a wine region 40 km west of Barcelona, with its whole municipality (19.6 km²) and the vineyards around it.

## How a city is put together

| | |
|---|---|
| `src/cities/<name>.js` | its name, its origin on the globe, its box, and how much of the horizon is drawn in detail |
| `src/cities/<name>-places.js` | where one can start, sights, houses, errands, races, hideouts, pigeons and cats |
| `src/cities/<name>-dispatches.js` | the secret missions of the pigeon |
| `cities/<name>/data/` | its map, laid over `public/data/`: a file that is missing there comes from Barcelona, so whatever only Barcelona has needs an empty file |
| `cities/<name>/cover/` | its pictures for the first screen, laid over `public/cover/`; `tools/city-cover.mjs` draws them |
| `tools/city-page.mjs` | the title and the lines of the first screen; the plug-in for Vite |
| `src/models/*.js` with `city: '<name>'` in `meta` | its landmarks. One without `city` is Barcelona's |

`src/city.js` says which city it is. `BCN` is true in Barcelona only, and stands before what was made for its streets alone: the harbour, the beaches, the metro and buses, the company interviews, the inside of the Sagrada Família, the 3D topic maps and the recorded voices of the pigeon's missions.

## How the map of Vilafranca was made

Downloads go to `raw/`, results between the steps to `work/v/`; neither is in the repository. The tools need the Python packages listed in [the map guide](MAP.md). All with `CITY=vilafranca`:

1. `tools/extract.py` cuts the region out of the OpenStreetMap file of Catalonia, `tools/cadastre.py` reads the building files of the Cadastre (municipality 08306).
2. `tools/town.py` writes the outline, the vineyards and what Barcelona's open data portal has and a small town has not: trees, benches, shops.
3. `tools/build_map.py`, `tools/kerb-ease.mjs`, `tools/map-check.mjs`: streets, buildings and roofs.
4. `tools/land.py`: the ground, from the 5 m grid of the ICGC.
5. `tools/cells.mjs`, `tools/town_rest.py`: the cells, woods, fields and the empty files.
6. `tools/horizon_extract.py`, `tools/horizon.py`, `tools/gps-map.mjs`: hills, towns far off, and the map in the hand.
7. `tools/land-level.mjs` once, `tools/bake.mjs`, `tools/racks.mjs`, `tools/cells-check.mjs`.

## What is measured and what is not

| | |
|---|---|
| Streets, their names, vineyards, woods, sights | OpenStreetMap contributors, ODbL, December 2026 |
| Buildings, their floors and years | Dirección General del Catastro, INSPIRE |
| Ground and hills | Institut Cartogràfic i Geològic de Catalunya (ICGC), CC BY 4.0 |
| Basilica, town hall, monument to the castellers: place, plan and heights | laser scan of the ICGC, LiDAR Territorial 2021 to 2023, CC BY 4.0 |
| What the carving of the basilica and of the town hall looks like, and the five figures of the monument | **estimated** from written descriptions |
| Direction of the rows of vines | **estimated**: along the longer side of each field. The distance between rows is 2.8 m everywhere |
| Pitched roofs of tiles in the old town | **estimated** by rule; the Cadastre does not draw roofs |
| Most street trees, benches, lamps, and the trees in the woods | **estimated** by rule; 723 trees and 11 benches are on the map |
| Fronts of the 35 houses of Carrer de la Cort | read by eye from the Cadastre's photographs, floor by floor: `cities/vilafranca/fronts`. Two had no photograph and were read from the edge of the one next door. The photographs are some ten years old |
| Brick and granite underfoot in Carrer de la Cort | seen on the same photographs; the widths are **estimated** |
| What the shops there sell, where the map has no name | **invented**, and they carry no sign |
| Fronts of all other houses | **estimated**, from the styles made for Barcelona |
| Hire stations | **invented**: the town has no public bikes |
| The human tower on Plaça de la Vila | a real custom on 30 August, here every day; its people are **invented** |
| People and story of the pigeon's missions | **invented** |

Dates and facts in the texts come from the [heritage map of the Diputació de Barcelona](https://patrimonicultural.diba.cat/), the [Gran Enciclopèdia Catalana](https://www.enciclopedia.cat/) and the Catalan Wikipedia.

## Real fronts, street by street

1. Look at the Cadastre's photograph of each house (`RecuperarFotoFachadaGet?ReferenciaCatastral=` and the 14 letters). Keep the pictures out of the repository.
2. Write one line for each house in `cities/vilafranca/fronts/read-<street>.jsonl`. The letters are explained at the top of `tools/fronts.mjs`.
3. `CITY=vilafranca node tools/fronts.mjs cities/vilafranca/fronts raw/cadastre_bu_08306.zip work/v/world` finds the houses on the map and writes `fronts.json`; `src/facade/styles/vf_read.js` draws them.

## Still missing

Buses and the R4 railway do not run, nothing can be entered, and only Carrer de la Cort has the real fronts of its houses. Its porches can be looked into, not walked through.
