# The crowd

About 60 to 220 people are out around the rider. The street has 29 people and the beach has 14 more. Each has five outfits, separate from the colours and things they can carry. All of them are drawn by one mesh with one shader (one draw call for the picture and one for the shadow, whatever the crowd).

| File | What it does |
|---|---|
| `tools/people/cast/<id>.mjs` | **One person**: shape of the body, face, skin, and what they wear. Read only by the build tool |
| `public/data/people/<id>.json` | The finished person: one set of points, three lists of triangles (about 24,000, 3,500 and 360), 1024px colour and four 1024px relief and mask channels |
| `tools/people/collection.mjs` | Four more combinations of tops, bottoms, shoes and prints for each person |
| `src/people/wardrobe.js` | Chooses which nearby outfits to keep in memory |
| `src/people/cast.js` | Who can appear, how fast they walk, what they may carry, and their colours |
| `src/people/things.js` | Things to hold: umbrella, coffee, phone, bags, stick, camera, pushchair |
| `src/people/pose.js` | Walking, running, standing, sitting and arm positions (`HOLD`) |
| `src/people/crowd.js` | Loads the files; draws everyone |
| `src/people.js` | Where people go: pavements, crossings, bus stops, terraces, benches, friends, the bell |
| `src/people/statue.js` | One person as an ordinary still model, for the album or for your own model |

The [beach crowd](BEACHES.md) loads separately. Its adult bathers, lifeguard and vendors share the street skeleton but have their own clothes, colours and poses.

## GNM source

Only the offline bakers need [Google GNM Body 4.0](https://github.com/google/GNM/blob/main/gnm/shape/README_BODY.md). The game loads the baked meshes and textures, not the model. Use Python 3.12+ with NumPy (the Python in Blender 5.3 works). Set `GNM_PYTHON` if that is not `python3`. Download the [Apache 2.0](../public/gnm-licence.txt) model from the repository root:

```sh
mkdir -p work/gnm
curl -fL https://huggingface.co/google/gnm-v4/resolve/8d61589a34a9d2edbaf29a36bf280421f3aab632/v4_0/gnm_body.npz -o work/gnm/gnm_body.npz
```

`tools/people/gnm.py` checks the model digest. Set `GNM_BODY` to use another local path. It samples each pedestrian’s identity from the cast seed, poses the body on the street skeleton, and aligns facial landmarks. `gnm.mjs` transfers the surface onto the denser game mesh. This keeps the MakeHuman texture layout, bone weights, existing outfits and props. The baker then recomputes occlusion, skin and hair coverage, normals and tint masks before it makes the three distance levels.

## Detailed portraits

![Commuter, Office worker, Student with headphones, Mum and Rolled cuffs, rendered at close range](people-portraits.webp)

`office_woman`, `office_man`, `student_m`, `mum` and `chore_man` share one 1024 × 1024 portrait page per identity across their five outfits. Rebuild the default with its alternatives, for example `node tools/people/build.mjs office_woman`. The default writes `public/data/people/faces/<id>.json`. Rebuild all five if the head, hair or packing changes. The standard body and outfit paths do not change.

The `portrait` selection in `tools/people/build.mjs` names [MakeHuman Community system skins](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip) (CC0). Put the PNGs in `work/skins/<name>.png` or set `SKINS` to their folder. The baker matches each photograph to the cast skin tone and fades it out at the neck. It packs the face, eyes and 16 tapered strand masks separately from clothing. The masks occupy the bottom 200 rows. The skin and eye triangle targets do not depend on clothing.

`tools/people/features.mjs` adjusts mouth corners and eyelids before thinning, then traces the close mesh to find each eye opening and the lip seam. The painter uses those contours for the iris position, lashes, tear lines and lips. It draws tapered brow hairs from the identity seed. On portrait skin only, the fourth auxiliary channel stores roughness instead of tint strength. The colour and relief stay on the same page.

Each portrait stores 33 samples of the lid heights at 1 mm intervals across each eye. `Crowd` packs these into one texture row per portrait layer (left upper, left lower, right upper, right lower; 128 is zero, 10 units per mm). The shader measures the rotated eye against the eyelids in head space. This keeps the soft shadow and tear line on the lids when the iris moves.

The 24-byte vertex record uses offsets 7 and 15 for portrait data. Skin uses 1 for the face and 2 for the eyes at offset 7. On the face, offset 15 weights how far the lid follows vertical gaze. Hair stores the strand direction in two bytes using octahedral encoding. The high bit of the first byte selects a loose strip. Other vertices leave both bytes zero. `Crowd` keeps one layer per portrait, even when it replaces an outfit. It applies the same coverage test to colour and shadow, and shades hair along the strands at close range. The album and film stack the same two pages vertically.

## Wardrobe

Run `python3 tools/people/packs.py` from the project root first. It checks the source archives against pinned hashes, extracts the selected garments to `work/wardrobe/`, and writes [the clothing credits](../public/wardrobe-credits.txt). Keep this source folder for future builds. No Blender extension is needed at runtime.

`mhclo.mjs` fits each imported garment from its MakeHuman vertex map, transfers skin weights, and samples the original material’s diffuse map. `patterns.mjs` defines reusable cuts for tops and bottoms. The names after the slash select shape, hem and sleeve length for a top, or leg shape, rise and extra length (crop for trousers) for a bottom. `collection.mjs` selects cuts and imported garments by name; it does not combine them at random. The cast supplies hair, accessories and occupational equipment. Cloth is fitted against the refined skin and the layers below it. The baker adds bindings, surface detail and prints before making the distance levels.

On Auto and Low, the street crowd loads colour and relief at 512 × 512 instead of 1024 × 1024. This saves 536 MiB across the two 67-layer textures with mipmaps. The size is set at startup so new outfits always fit the same layers. To see the full detail, select Medium or higher and reload.

![Street crowd on Auto at Plaça de Catalunya](street-crowd-auto.webp)

The default outfit stays at `public/data/people/<id>.json`. Each alternative has its own mesh and texture maps in `public/data/people/outfits/<id>-<1..4>.json`. The street and beach crowds request nearby outfits first and reuse space for 32 and 20 alternatives respectively. The default outfit works while another is loading or if a download fails. The album and films can still load a single body without the other outfits.

`node tools/people/build.mjs $(find tools/people/cast -name '*.mjs' ! -name 'film-*' -exec basename {} .mjs \;)` rebuilds the street and beach crowds. The [beach](BEACHES.md) needs the CC0 skin pictures too. See [Rosie](HERO.md) for the rider.

## Add a person

1. Write `tools/people/cast/<id>.mjs`. Copy the one closest to what you want. It needs `as` (which of `ped_man`, `ped_woman`, `ped_city`, `ped_young` the photo album should count), `seed`, `body`, `skin`, `hairC`, `eyes`, and `wear(p, k)`, which returns the pieces from the skin outwards.
2. Add one entry with the same id to `CAST` in `src/people/cast.js`.
3. Select four alternatives in `tools/people/collection.mjs`. `node tools/people/build.mjs <id>` makes all five outfits. Use `<id>:2` to rebuild only the second alternative. `DEBUG=1` also writes the two pictures to `work/people/`.
4. `node tools/people.mjs <id>` photographs the default. In `tools/people/stage.html`, `await STAGE.load(['office_man'], [0,1,2,3,4])` loads all five. Pass `style: 2` in a `STAGE.put` entry to pose the second alternative.

The build needs the MakeHuman data (CC0, not shipped): clone `https://github.com/makehumancommunity/mpfb2` into `work/`, or anywhere else and set `MH` to its `src/mpfb/data`.

`body`: `male` 0 or 1, `age` in years, `muscle` and `weight` 0 to 1 (.5 is average), `height` -1 to 1, `race` shares, `face` any MakeHuman face target by name with an amount.

`skin`: `tone` (colour as seen), `red` blood in the cheeks, `age` 0 to 1 lines, `stubble`, `freckles`, `lips`, `lash`, `brow`, `shadow`, `tired`.

`k` has the tailor's tools. Put things on in order: every piece lies on what is already there.

| Maker | Gives |
|---|---|
| `k.shoes(p, { kind })` | `shoe`, `trainer` or `boot` (`high`: metres above the ankle) |
| `k.trousers(p, o)` | `fit` (.14 is tights, .45 skinny, 1 straight), `wide`, `crop`, `short`, `crease`, `jeans`, `cargo`, `stripe` |
| `k.top(p, o)` | shirts, jumpers, jackets and coats: `fit`, `layer` (metres over what is under it), `open`, `buttons` (heights that are done up), `long` (height of the hem, for coats), `hemAt`, `flare`, `lapel` and `vfront`, `zip`, `puff`, `ribhem`, `belt`, `double`, `pockets`, `hivis`, `sleeveless`, `fab` (`wool`, `tweed`, `denim`, `knit`, `chunky`, `rib`, `leather`), `pat` (`hoops`, `check`, `stripe`, `flower`, `spots`) |
| `k.skirt(p, o)` | `long`, `flare` |
| `k.collar(p, top, o)`, `k.hood(p, top, o)`, `k.tie(p)`, `k.scarf(p, o)` | `stand`, `fall`, and `gap` (how far it is open at the front, radians) |
| `k.cap`, `k.long`, `k.tail`, `k.bun`, `k.beard` | hair: `thick`, `side`, `quiff`, `part`, `curl`, `clump`, `recede`, `to` (length below the eyes) |
| `k.hat(p, kind)`, `k.hijab(p)`, `k.glasses`, `k.headphones` | `beanie`, `cap`, `flat`, `hard` |
| `k.backpack`, `k.bag`, `k.hung` | bags with straps; a camera round the neck |

Every piece has a `slot` (`top`, `jacket`, `bottom`, `shoes`, `hair`, `acc`, `acc2`, `fix`). Cloth is painted pale and the game multiplies it by the colour of its slot, so one file gives many people. `fix` is never tinted.

New sets of colours need no build: add them to `pal` in `src/people/cast.js`. A new pattern or fabric goes in `tools/people/paint.mjs`.

`tools/people/finish.mjs` is the last step of the build (it needs only the finished file and MakeHuman's finger weights, 3 seconds a person): it gives each hand two finger bones (`fing` in the file; bones 24 to 27 in `pose.js`; the build itself ties the eyeballs to bones 28 and 29), takes away the shirt inside a coat, and ties the skirt of a coat to the legs. Run it alone on everyone after changing it, and raise `DONE` in it.

## How they are made to look real

- **Folds** (`tools/people/folds.mjs`): `foldAt()` creases every garment along its normals after it has been sewn and hung: rings on sleeves and shins, a fan inside the elbow, pulls from the armpit, long falls in a coat. Keep creases wider than 2 cm: finer ones break up in a 1024 pixel picture and look drawn. `hollow()` gives the shade that sits in them.
- **Loose locks**: `tools/people/locks.mjs` builds overlapping locks, fine hairline strands and flyaways for the detailed heads. The other heads use `wisps.mjs`. The middle distance keeps one strip in three. The far mesh uses only the hair underneath.
- **Faces**: `features()` in `garments.mjs` draws head, nose, jaw and lips from the seed. Nobody is modelled on a real person. The detailed heads keep these landmarks and taper the GNM fit to zero under the chin. The beard grows from the final skin, the hairline also sets the painted roots, and the gaze pivots come from the intact eye helpers.
- **Weave, skin, hair** (`crowd.js`): one small tiling picture adds yarn to cloth and unevenness to skin; light wraps softly round skin and hair. A roughness above 2 in a palette means woven cloth; `SMOOTH` in `cast.js` names what is not woven. `palette()` greys most colours and leaves about one person in ten bright.
- **Walk** (`pose.js`): the arm goes with the leg of the other side, the hip goes forward with its own leg, the shoulders answer, the body is lowest just after a foot lands. `seed` changes swing, sway, toes and bounce a little for each person. Bones 28 and 29 are the eyes (`eye`, `eyeUp`); `gest` lets free hands talk, `up` lowers a phone.
- **Look at them in the street**: `node tools/people/street.mjs work/s/x morning night --set two,five,far,side,face,back` puts the same people 2, 5 and 15 m away in the real light (`--of ../other` does it in another copy).

## Who is seen where

`AREAS` in `src/people/cast.js` lists places (City, sights, students, shops, homes, parks) and `MIX` how much likelier each person is there. `who()` in `src/people.js` adds two rules: nobody like anyone within 16 m if it can be helped, and `look()` takes the colours worn furthest away. Builders exist only beside `road_works`, `skip` and `scaffold`; there is at most one sweeper within 60 m.

## Use our bodies elsewhere

```js
import { statue } from '../people/statue.js';
export async function build(k, detail) { return { extra: await statue('suit_man', { detail, pal: 2, pose: { go: 0, L: 'pocket' }, hide: slot => slot === 2 }) }; }
```

`hide(2)` drops the hair so that you can put a helmet on. `pose` takes everything `solve()` in `src/people/pose.js` takes.

## Photograph

`node tools/people.mjs` writes to `work/people/`: `line.png` (everyone, at 3 to 5 m, front and back), `faces.png`, and `walk.png` (eight steps of the walk). With ids it does only those. `--colours`, `--thin` (the three levels) and `--hold` (every arm position) give more.

## Rules that keep it honest

- Feet must not slide. `draw()` measures how far and which way a body really moved, and the steps go that way (`skew` in `solve()`), so people can step sideways or back. The step cycle advances by distance walked divided by `stride(speed)`, and the foot on the ground moves back at exactly the walking speed. Never change `ph` by time.
- `this.crowd.place` moves people every frame; bones are worked out every frame up close and every second or fourth frame far off.
- The bell (`bell()`) makes people within 22 m look round and those in the way step aside, 7 m ahead and more at speed. Where people wait at a crossing is chosen in `kerbside()`.
- How far the fingers close for each arm position is `GRIP` in `pose.js`.
- Nothing here uses `Math.random`. Use `hash` or `this.rnd()`.
- Keep the four `walkers` of `src/people.js`: the photo album finds people through them.
- Cars brake for `people.walkingOver`. A zebra closes for 11 seconds after 6 seconds of people, so that traffic keeps moving.

## Second pass (review of the night work)
- **Walls and pavements.** `room()` ends the pavement at the first wall, also a wall right on the kerb; behind it is a yard nobody gets out of. The point a walker steers to always stays ahead along the street. `blocked()`/`aside()` remember a wall that crosses the pavement, and people change sides or turn round before it. The two directions keep mostly to the kerb and to the walls (`lane(w, way)`); friends fall in behind one another when somebody comes the other way (`p.fold`).
- **Contact shade.** `Crowd.under` is one instanced draw of soft dark ovals; `stand()` puts one under each foot, fading as the foot lifts. Anything that poses people after `draw0` must call it again (see `street.mjs`).
- **Walk.** The foot lands a little nearer to the body (`reachZ`), so the knee is nearly straight when it carries the weight.
- **Tailoring.** The points of a shirt collar stand apart, a tie has a knot, a buttoned coat has a strip behind its edges (`underlap()`, carried as `m.extra`), a rucksack strap stays by the ribs. Long hair is painted with little contrast (`soft`), or it looks like ropes.
- **Detail.** At most 10 people within 9 m have the finest mesh at high quality; whoever has it keeps it a little longer.
