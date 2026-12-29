# Barcelona to the horizon

The whole city as boxes, its surroundings to about 13 km, then bare land and hills to 60 km. Seen from the air, from the map view (M), and at the ends of streets near the rim.

**Files.** `src/horizon.js` draws. `src/horizon-worker.js` lays everything out beside the game. `src/hills.js` draws the land in two shapes, cut by `src/hill-mesh.js`; `src/far-town.js` gathers roofs and trees for the street; `src/far-ground.js` lets far cells do without their own ground. `src/horizon-marks.js` holds landmarks that boxes cannot say (Battersea, the dome, Wembley, stadiums, masts, suspension bridges) and the red lights on towers. Data: `public/data/hz-near.json` (buildings and trees to 3 km, and east to Greenwich), `hz-far.json` (buildings beyond), `hz-map.json` (roads, railways, parks, water, hills).

**Make the data again** (needs the OpenStreetMap extract of Catalonia, the Cadastre and the city's lists of trees; the first step takes three minutes, the last one twenty seconds):

    python -I tools/horizon_extract.py heights heights.npz
    python -I tools/horizon_extract.py cataluna-latest.osm.pbf cache.pkl
    python -I tools/horizon_extract.py extras cadastre_bu_08900.zip trees/ extras.pkl
    python -I tools/horizon.py cache.pkl public/data heights.npz extras.pkl <folder of the map's packs>        # add: map | boxes | trees, for one part only; flat for a game without slopes

**The city itself is in it too.** The game builds cells round the rider (`docs/WINDOW.md`) and hides what the horizon has there. Two small pictures say where: `tReady` (one dot a cell, `inTown()` in the shaders) for boxes, trees, lamps and cars, and `tGround` (one dot every 32 m, `onGround()`) for the ground, because a cell at the edge of the city is not full. `horizon.py` looks up the map's own house for every box and stores which cell that house goes with, so a box leaves in the very frame in which its house appears. Run it again after a new map.

**Night lamps.** The local lamp map repeats every five cells (2,560 m) during play. The horizon reads it only where `inTown()` says the cell is ready. Elsewhere it keeps its own lights. The ground shader already uses all 16 texture units, so it reads the same 64 × 64 ready mask from four extra rows at the end of `tGround`. To check at night, look down the Llobregat with `LDN.shot(41.3156, 2.1175, 150, 139, -.32, 62)`: the streets should be lit, not the fields across the river.

Buildings become turned boxes with a height and a kind; rows of like houses join. Missing heights are guessed from neighbours and kind. Hill heights are set by hand (SPOTS in horizon.py) on a 400 m grid. Side streets in suburbs with no mapped houses get invented rows in the worker.

**Look at it.** `node tools/aerial.mjs <tag> [view ...] [--time day|golden|night] [--cam "lat,lon,height,bearing,pitch,fov"]` takes 8 fixed views at 3 hours into `work/aerial/<tag>/`.

**Using it in a film.** `const H = LDN.scene.userData.horizon`

- `H.hurry = true; await H.loaded` before the first frame: loads at once instead of in 4 ms slices.
- `H.clouds` 0 to 1: strength of cloud shadows by day (.62). `H.spill`: lamplight on the fronts of streets at night from the air (.25).
- `H.lift`: exposure factor for the air, already used by `src/main.js`.
- `H.update(camera)` runs once a frame after `sky.follow`. All is driven by the camera's height: under 20 m only tall towers and landmarks, plus nearby pieces within 700 m of the rim; from 25 to 140 m the haze, sun balance and lamps blend in.

**Landmarks that have a model of their own** (`spare` in `horizon-marks.js`, by the model's id) are drawn here only while the city does not draw the model: `marks.leave(id, gone)`, asked each frame by `main.js`.

No plain box stands where a landmark does: `main.js` hands over `footprints()` of `src/world.js`, the outlines of all their `covers`.

**Things on the roofs of the ride area.** `furnish()` in `src/buildings.js` sets out parapet copings, chimney pots, plant screens, air handlers, stair heads, tanks, rooflights, terraces, panels, green roofs, set-back storeys and dormers as plain numbers (`scene.userData.roofs`, 512 m tiles, biggest first). Here they become instanced boxes, kinds 9 to 20 of the roof material, uploaded with the other tiles and drawn only above 20 m: they cost nothing on the street. What a flat roof is covered with is drawn by the roof part of `src/facade/shader.js`.

**The woods on the hills** are not here: `src/green/woods.js` draws one canopy over them, inside the cells and beyond (`docs/GREEN.md`). `horizon-worker.js` plants no tree where `woods.json` has ground of its own, the ground shader takes its colours from `groundOf()`, and `update()` passes the camera on to the canopy.

**From the street** (eye under 20 m) the horizon is about 35 shapes in the picture, not 40 to 170:

- *Land.* All pieces lie in two `BatchedMesh`. Each piece has its full cut and up to four coarser ones, with a known error in metres. `Hills.choose()` takes the coarsest whose error is under half a dot at that distance (a dot for the hills beyond the city). The light comes from a map of slopes (`tSlope`, `tSlopeB`), so a coarser cut does not change the shading. From the air the error stays under 60 cm in the city, or trees would sink into the ground. Every piece has a hem hanging from its rim, so no gap opens between two cuts.
- *Roofs and trees.* `FarTown` lays them out once for each place of the window, in ten wedges of the compass, and swaps the shapes when the window moves. What stands in the window's own cells is kept apart and drawn only while a cell is missing. Of a box only the walls turned to the eye are drawn (`side` in `mRoof`), and a flat roof above the eye not at all; of a far tree only its near half.
- *Ground of far cells.* From 350 m on, and where one looks down on it by less than one in 22, a square of 256 m hides its road, paving, kerbs and earth. `COVER` then says that the horizon's own ground shows there. From a hill or from the air nothing changes.

On Direct3D 11, ANGLE draws each piece of land separately even with `WEBGL_multi_draw`. Here `hills.js` keeps the worker's 16-bit indices instead of sending all cuts to the graphics card. In three.js r188, `BatchedMesh.setCustomSort` receives the visible pieces before the renderer binds the index buffer. All pieces have the identity transform, so the callback can join their indices in draw order and replace the list with one range per mesh. Each camera keeps its own index buffer so the water mirror does not invalidate the main view. Only changed ranges need another upload. Other renderers keep the static cuts to avoid uploads during turns.

The tiles (`H.tiles`) are still what is drawn from the air.

**Sea.** The worker joins 50 m squares into long rectangles. `ground.sea` stays at sea level (`aloof`): lifting even one inland corner with the terrain floods the beach. The rectangles draw first. Once the coarse map is ready the distant sea blends over them and writes depth over open water. Otherwise the sky exposure changes abruptly at the last rectangle. The blend ends at the east and south edges of the rectangles even when the camera is outside the ride area. The coarse water mask keeps the distant sheet out of low ground in the delta. Its last rows are padding, not land. At the fine map edge, take the texture gradients before the branch or a dotted line crosses the river.

`SKY_WATER` selects the sky instead of the repeating 5 × 5 cell light map on the sea and the horizon's rivers. Cell water still receives local shadows. The harbour and park ponds keep local lighting. Both sea shaders use `ESTUARY` in `src/road/water.js` to blend into the rivers. Its endpoints are the shared shoreline and river vertices in `hz-map.json` (local metres). Outside the last shadow map, `WATER_SURFACE` skips the wall-height estimate because zero means no wall, not shade below street level.

To check in High at noon, call `LDN.go(41.3805, 2.192, 130)` then `LDN.shot(41.3805, 2.192, 60, 130, -.12, 62)`. The sand and the left breakwater must be whole. Check for streets on the sea with `LDN.go(41.39, 2.175, 150)` then `LDN.shot(41.39, 2.175, 420, 150, -.42, 62)`. At the Llobregat mouth, `LDN.go(41.29999, 2.1358, 135)` then `LDN.shot(41.29999, 2.1358, 420, 135, -.74, 62)` looks across the last rectangle.

**How it stays cheap.** One worker builds; the game only uploads, 4 ms a frame, and shows each piece once with nothing in it so that it is on the graphics card before it is needed. Roofs are instanced boxes in tiles, biggest first, so far tiles draw only the start of their list. Ground colour comes from two maps: 3 m a dot near by (`road`, the distance to the edge of the road, kept exact; `fine`, what grows and flows where, packed), 9 m beyond. One 4096 shadow picture serves the whole ring and is taken again only when the sun moves.

**Shared parts it touches.** Three's shader pieces for fog and lights get cloud shadows, blue haze and night spill (all off at street level). Changing that text makes every shader in the game compile afresh: about a minute, once. Above 60 m `reach()` widens the game's directional sun shadow; it leaves any other kind of sun alone. `balance()` moves some light from sky to sun by day, `dusk()` tints the haze at night; both start from whatever the sky last set.

**When a landmark moves or grows,** change its place in `horizon-marks.js` and the list of cut boxes near the top of `run()` in the worker.
