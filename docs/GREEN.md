# Trees and plants

One file in `src/models/` is one species or one plant. It is found by `node tools/catalogue.mjs`, drawn by `src/green/`, and put in the town by `src/green/place.js`. Everything green shares one material, so each kind is one draw call near, one further off, and all trees beyond 84 m are one draw call together.

## Add a tree

Copy `src/models/jacaranda.js`. A tree is a recipe:

```js
import { tree, stand } from '../green/grow.js';
export const meta = { id: 'rowan_tree', name: 'Rowan', about: 'One true sentence a passer-by would enjoy.', kind: 'tree' };
const R = { seed: 91, tiles: ['cherry'], bark: 'smooth', h: 8, girth: .12, stem: [1.9, 3], limbs: 4, crown: { y: 5, r: 2.2, up: 3, down: 2.4 }, boughs: 14, clumps: 5, spread: 1.1, cards: 11, size: .7 };
export const green = { make: () => tree(R), pic: true };      // pic: gets far pictures, for anything over about 4 m
export const build = (k, detail) => stand(green, detail);     // always this line: the workshop and the album use it
```

Metres, foot at 0, 0, 0, y up. With several shapes: `green = { variants: 3, make: v => tree(KINDS[v]), pic: true }`.

| field | meaning |
|---|---|
| `h`, `girth` | height; trunk **radius** at chest height |
| `stem: [a, b]` | the first fork is at height a, the last at b. `pole: 1` runs the trunk to the top (lime, birch, holly) |
| `crown` | `y` middle, `r` radius, `up` and `down` from the middle, `shift: [x, z]` |
| `boughs`, `clumps`, `cards` | big leaf masses, clumps on each, cards on each clump. Triangles are about boughs x clumps x cards x 2 x (1 - gap) plus wood |
| `spread`, `size` | radius of a bough; length of one card (a spray of leaves, not a leaf) |
| `gap` | holes, 0 to 1. .3 lets the sky through. Below .15 it turns into a blob |
| `limbs` | this many main limbs leave the trunk steeply between `stem` a and b and carry the boughs. Use 4 to 6 for any broad tree (plane, chestnut, cherry, willow); without it every bough leaves the trunk sideways. Leave it out with `pole` |
| `droop`, `up`, `lean`, `knob`, `flare` | hanging sprays, steep limbs, crooked trunk, burrs, wide foot |
| `tiles` | leaf pictures: planeA planeB planeC lime chestnut cherry birch holly box willow ivy laurel holm mastic aleppo |
| `few` | the picture for those cards that are still there far away, each twice as large: the same branch painted at half the scale (`aleppoB`, `holmB`). Without it needles and small leaves grow into dinner plates beyond 12 m |
| `wood` | colour of the bark, multiplied |
| `bark`, `barkTile` | plane ridged cherry birch scaly smooth; metres of bark in one picture |
| `tint` | multiplies the leaf picture; keep between .7 and 1.2 |
| `low`, `clear` | how far down the crown boughs go (1 = half way, 1.8 = nearly all round); no leaves below this height |
| `hang` | curtains of this length (willow) |
| `lush`, `thick` | light inside the crown; how much each card shades those below |

Limits: 10,500 triangles near, about a third of that thinned. At most 26 shapes with `pic` in all (16 x 15 pictures of 256 px, nine each); there are 25 now. For more, raise `ROWS` in `forest.js`.

A leaf on the sheet is drawn at its true size for a card of about 1 m: with `size` over 1.3 the leaves look like dinner plates.

Then: 1. `node tools/catalogue.mjs`. 2. `node tools/shoot.mjs rowan_tree`. 3. In `src/green/place.js` add `'rowan_tree/0': [height, crown radius]` at the **end** of `SIZE` and choose it in `trees()`. 4. `node tools/bake.mjs` works everything out in the real game and writes it into the cells' `.street.json`.

## Add a plant, pot or bed

Copy `src/models/oleander.js`. Use a `Green` and its parts, then `done()`:

```js
import { Green, stand } from '../green/grow.js';
export const meta = { id: 'my_pot', name: 'My pot', about: 'One true sentence.', kind: 'street' };
const make = v => { const b = new Green(301 + v);
  b.box(w, h, d, x, y, z, colour).turn([[radius, height], ...], x, y, z, colour);    // painted solids: pots, soil, iron
  b.mass({ at, r, n, size, tiles, tint, box: 0 or 1, skin: 0 or .4 });               // leaves over a lump; skin for clipped shapes
  b.card(foot, direction, face, length, { tile, n, tint, sky, sway });               // one spray, blade or flower head
  b.tube(points, radii, { seg, bark }); b.litter(x, y, z, size, 0..5, tint);         // stems; a fallen leaf (6 is a daisy)
  return b.done({ h, girth }); };
export const green = { variants: 2, make, see: 60, max: 24, maxMid: 60, shadow: false };
export const build = (k, detail) => stand(green, detail);
```

`see`: it has faded out by this many metres. `max`, `maxMid`: most copies near and thinned. `shadow: false` for flat or tiny things. Flowers are painted pale: tint `flowerA` (round heads) or `flowerB` (open trumpets), up to 2. `sky` (0 to 1) darkens the inside. The solid heart of a hedge or ball takes `{ kind: 'leafy' }` as its last argument: it is painted with leaves, so gaps between the cards never show a bare box. `rank` (0 to 1): low ranks stay when the plant thins. Random numbers come only from `b.r(a, b)`.

Kinds that hang: the back of `ivy_wall` is at z = 0 and it faces -z. Add the name at the end of `PLANTS` in `place.js` and place it in `plants()` with `put(kind, x, z, yaw, size, height)`, then run `node tools/bake.mjs`.

## How it works

`grow.js` grows shapes. `mat.js` is the material and its light: wrapped round the crown, glowing with the sun behind, soft edges by alpha to coverage, wind as sines of `uTime`. `forest.js` draws: full to 36 m, thinned to 84 m (cards shrink away smoothly while the rest grow), then pictures baked at load from eight sides and from above, with their own normals so they are lit like the rest. Shadows use a third of the cards, a tenth beyond 84 m. `lawn.js` keeps grass tufts within 15 m, sets a longer fringe along the exact lawn edges, and paints stripes (they turn with the view), clover, dry patches, trodden tracks and worn earth. `index.js` starts it all.

Added in the night of 23 December:

- Pollards: `pollard(R)` in `grow.js` makes a street tree cut back to knuckles (`plane_tree/4`, `/5`). Whole streets are chosen for it in `place.js`.
- `mat.js`: `treeTint` gives every tree its own green, one in fifteen dry. `keep` makes crowns fuller or thinner. Gusts cross the town as waves. `FAR` holds all distances. `uFull` is 1 on high quality only; medium and low draw the shorter range `b2`.
- `leafSheet` in `mat.js` makes the small copies of the leaf sheet itself (about 0.1 s while loading): each keeps the gaps between the leaves. Left to the graphics card, crowns turn into cut paper at 30 m.
- `solid(..., { fray })` gives flat pieces such as worn earth a ragged edge.
- Fringe: `patch(4)` in `lawn.js` is a low ragged seam. Taller or denser and it reads as a little hedge. Grass sinks into the painted lawn before it ends (`transformed.y` in `mat.js`).
- `beyond` in `forest.js`: outside the map, `horizon.js` stands trees as round lumps. Within 500 m of them and from the street, the same trees are drawn with our pictures and the lumps are hidden; from the air nothing changes. None stands closer than 45 m to the edge, because flat pictures do not bear it.
- `packPlants` keeps ten bytes a plant. With nine, everything west of x = -2000 wrapped round and stood on roads and in houses 6.5 km further east.
- The tint of a tree is for its leaves: the far pictures leave trunks alone (`gLeafy`), or a trunk changes colour at 84 m.
- Bark: no closed cells. They read as crazy paving at 3 m.

The leaf and bark sheets are painted by `tools/green-paint.js`; `node tools/green-bake.mjs` writes them to `public/data/green-*.webp`. Only the fine height detail in the bark comes from a photograph, the CC0 one already in `tx-bark-h.webp`.

Run `node tools/bake.mjs` again whenever lamps, terraces, benches, docks or walls move.

## The woods on the hills

Collserola, Montjuïc and the parks on the hills are not planted by `place.js`. `public/data/woods.json` (5 MB) knows one tree for every square of 5 m, measured from the air by the ICGC's laser scan: place, height, kind, the ground under it and the undergrowth. `src/green/woods.js` reads the bytes and hands the same bytes to the shaders, so every distance shows the same tree:

| from the rider | what stands there |
|---|---|
| to 12 m | the whole tree; bushes (`scrub`) to 29 m |
| to 38 m (`WOOD` in `mat.js`) | the same tree with a quarter of its cards, each larger |
| to 640 m ahead and 200 m behind (`WOOD.c` and `ahead`), from the air 575 m round the spot looked at | its picture, placed by the vertex shader out of the texture (`woodTree()`): no work for the processor |
| everywhere beyond, to the rim of the file | the canopy: one skin over the crowns, in squares of 64 m to 1 km. Under the pictures it lies lower and is the dark between the trunks for a rider; whoever is more than 4 to 14 m up sees the ground there instead |

- On Low, each canopy square uses a 16 × 16 grid instead of 32 × 32 when the camera is below 25 m and the woods index finds nothing within 512 m. Both grids have skirts to hide gaps between squares. Views near woods, aerial views and higher settings keep the full grid.

  ![Low from Plaça de Catalunya: full grid above, distant grid below](canopy-distant.webp)

- `crown()` in the shader, `crownOf()` and `CROWN` in `woods.js`, and `CROWN` in `tools/woods.py` say how wide a crown is. Change all or none.
- `groundAt(x, z)` is 0 where the woods are not ours. Elsewhere the city's own trees are left out, except those in a pit in the pavement.
- `lawn.js` paints litter, scrub, lawn and bare earth by `groundOf()`, over the map's grass and gravel.
- `wild.js` covers wild ground within 46 m of the rider: straw in tufts, low shrubs (`garrigue`), stones, and one agave or prickly pear on every fourteenth square of 6 m. `trackAt` (where people walk) and `thickAt` (how thick the grass is) exist twice, for the processor and as `WILD_GROUND` for the shader, so grass stands where straw is painted and none on a trodden line. Change both or neither. Agaves and pears within 14 m of a road are solid (`thorn`). Small tufts and stones reach only `SMALL` (19 m), the rest `WILD_REACH`.
- Shape by height: a tree under `YOUNG` (6.2 m) takes the third shape of its kind (`shapeOf`, and the same rule in `forest.js`). Before, a pine of 4 m was a tall one pressed flat, like an acacia.
- `bush()` in `grow.js` makes shrubs that stand on the ground, with dark leaves inside. No solid heart: it shows as a smooth black egg.
- Colours are held against photographs of the Turó de la Rovira and Collserola: red and green about equal, blue at 60 to 80 % of them. `DRY` is for all trees of the woods; the skin has its own factor in `woods.js`. After changing one, look at `aiguesair` below: the line where pictures end must not show.
- By night `MOONLIT` gives leaves of the woods more and bluer moonlight, and `gWild` lets a quarter of it into the shade: without it whole trees are black paper.
- `WILD` before `LIGHT` leaves out the town's light maps, which wrap round and mean nothing beyond the window.

Make it again (needs 25 GB of scan; `tools/woods_scan.py` says where from), then check it:

    python tools/woods_scan.py laz/ scan/
    python tools/woods.py pictures wms/
    python tools/woods.py pack scan/ wms/
    python tools/woods.py check scan/        # crown cover and height against the scan, place by place
    node tools/woods-check.mjs               # is the file sound, does a trunk stand on a road
    node tools/woods_look.mjs <tag>          # the same twenty pictures every time; MS=1 times a frame
