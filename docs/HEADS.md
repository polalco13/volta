# Real people

The people of `src/people/head/` come from the Microsoft Rocketbox avatar library (Copyright Microsoft Corporation, MIT licence). [Rosie](HERO.md) also uses Google GNM for the face. The other heads keep the library shapes, skin pictures, clothes, 80 bones and 67 movements. Ours: rounder outlines, the eyes, fine pores, folds that come with the expression, how skin, eyes and hair take the light, and the packing: one file of about 1 MB a person in `public/data/heads/`.

```js
const h = head('berta', { renderer });   // src/people/head/mesh.js
scene.add(h.root); await h.ready;        // root: between the feet, metres, y up, faces -z, the person's left at -x
h.set({ jawOpen: .3, mouthSmile: .5 });  // ARKit names (jawOpen, mouthSmileLeft ...) or viseme_aa, viseme_PP ...; without a side both sides; set(null) = at rest
h.look(point);                           // both eyes on one point of the world; look(left, right) for each; look(null) = straight on. The lids follow
h.turn(yaw, pitch, roll);                // the head, radians: yaw to its left, pitch up; the neck takes its share
h.bend('L Forearm', yaw, pitch, roll);   // any bone, from its rest, about the person's own axes. h.bones has them all; h.stand() lets the arms hang
h.detail(1);                             // 0 near, 1 from about 2.5 m on
h.tick();                                // once a frame, after the others
h.middle();                              // the point between the eyes, in the world: for cameras
h.dispose();
```

**Holding on to the face** (hair, beard, brows, glasses). Put things into `h.skull`: it rides on the head bone, and its origin is the middle between the eyeballs, again metres and -z to the front. What moves with the skin: `h.after(fn)` calls `fn(h)` after every change. `h.now` (Float32Array x, y, z) has the points now, `h.rest` at rest, `h.normal` the normals, all in the space of `h.skull`. `h.S.near` are the triangles of the skin, `h.S.uv` its sheet, `h.S.c` the counts (skin points are `0 .. c.skin`). `h.S.canon` has the same points on an average head (metres, eyes at y .035, chin -.076): zones are the same numbers there for everybody. `h.pic.mask` (green) and the skin picture `h.pic.color` say where hair is painted. `h.d.meta.landmarks`: nose, lips, brow, chin.

**Hair** is the library's own: painted on the head and hanging over it in cards. Both are lit alike (`strandLight` in `skin.js`), along the way the photographed hairs run, which the build tool reads out of the picture (`tools/people/scan/strands.mjs`). `dye` in `looks.js` makes dark hair as light as a room shows it.

**Parts** (`h.parts`): skin, mouth, body, hair (the cards), eyeLeft, eyeRight, lashes.

**Who there is.** `src/people/head/looks.js`: sex, years, clothes, eyes, glasses, and from whom in the library. `likeness: true` reserves a portrait for one person. Automatic casting never picks it. `tools/open.mjs` lists the public portraits for Remotely, Melso, Didit and the [Itnig Podcast](POBLENOU.md#live-pitch-on-the-itnig-podcast). `tools/open-check.mjs` checks for the approved names and portraits and rejects private ones. The podcast uses `madue.bin` (Berta Madueño), `bernat.bin` and `jordi.bin`, fitted to supplied photos. Berta’s curls move with the head and spine bones. The separate `berta.bin` is a stock character. The stock head builder does not reproduce those edits. The public Factorial interview still uses stand-ins.

**Hair on the mouth's corner.** Some people have hair at the back of the head, or a necklace, on the same corner of the picture as the mouth. `sorted` in `mesh.js` gives it back to the skin when a file is read, and `without` in `looks.js` leaves a piece out, such as a hairpin.

**In other clothes.** `trains: true` marks somebody who is there a second time, dressed for the gym (`f07t`, `m20t`). Interviews never cast them.

**Making them.** `bash work/faces-lab/src/rbx/adult/get.sh Adults/Female_Adult_05` fetches a person, one line in `looks.js` says who it is, `node tools/people/scan/build.mjs berta` makes the file, `node tools/people/scan/check.mjs berta` checks it (at most 1.5 MB for the `.bin`; Rosie’s four large textures load separately). These things can be changed without a new person, in `tools/people/scan/dress.mjs`: the clothes of another one (`body`; all men share one skeleton, all women another), their colour or pattern (`paint`), and a photographed beard (`beard: [from whom, how much]`). For one person alone (Rosie) also the lines of the face, the skin, the roots of the hair cards (`tools/people/scan/groom.mjs`) and the hairline (`bareSkin`). The library's smile hardly smiles: `tools/people/scan/muscles.mjs` makes a better one with the bones of the mouth and cheeks.

**In the interviews' own light.** `node tools/people/scan/room.mjs` keeps a browser open that photographs anybody in the rooms, lamps and lens of the interviews; what to send it stands in its first lines. Judge there first, at .6 m, front and three quarters, then in the built game with `tools/play/interview-film.mjs`.

**The bench.** `node tools/people/scan/bench.mjs name '[{"id":"berta","az":0,"d":0.6,"light":"office","set":{"mouthSmile":0.3}}]'` photographs into `work/faces-lab/new/name.png`. Lights: `office`, `evening`, `street`. Other keys: `el`, `fov`, `up`, `side`, `turn`, `look`, `level`, `film` (the interviews' own film). `--cost` measures. For many rounds: `tools/people/scan/live.mjs`.

Two things a scene must do: give `renderer` to `head` (or call `h.paint(renderer)` once), and let the lamp that lights the face throw a shadow: without it a face is flat.
