# Hire bikes: Bicing, Cooltra, Lime and Bolt

One rides with one scheme at a time. It is chosen on the cover under "Ride a bike", in the menu under Ride, or with `?bike=lime` in the address, and it is kept (`volta-bike` in local storage). `src/hire/brands.js` holds the four, `src/hire/index.js` changes over. The picture of the cover shows the chosen bike at once, and the bike under the rider follows every change from the moment it is loaded (`Bike.load`), also while the rest of the game still loads.

`Bike.fine()` can change the model when the graphics level changes. The opening flight rehearses on High, so `warm()` prepares both models before the first ride. Otherwise the rider can have hands but no handlebars until the background queue reaches the second model.

![Bicing before and after preparing both models](opening-bike.webp)

| | Bicing | Cooltra, Lime, Bolt |
|---|---|---|
| Taken and left at | its own docks | the city's bike stands, never at a dock |
| Which bikes open | all Bicing bikes | only those of the scheme one rides with |
| Left in the street, meter running | stolen, sooner or later | stolen, sooner or later; once for each time, a fine of €100 of the Guardia Urbana |
| Hire ended in the street | not possible | the penalty of the company on top: Cooltra €50, Lime €15, Bolt €60 |
| The Walk button in the saddle | the bike finds its own way back | first it is to be said where the bike stays |
| Meter | half hours, with the fast clock of the city | single minutes, as long as ours |
| Changing over | any time | not while a bike stands in the street on the meter |

Prices: Bicing in `src/play/fare.js`. Cooltra €0.28 a minute (its own feed). Lime €0.50 and €0.25 a minute, Bolt €1 and €0.25 a minute: read in the press, for the two print no price for Barcelona outside their apps.

Penalties: `src/hire/penalty.js`, with their sources: Cooltra's own terms (Annex 1), Bolt's own terms (5.6.5), and El Nacional for Lime, which first gives two warnings. How often the Guardia Urbana passes by is **our guess** (`ticket` in `src/play/bikeloss.js`). A bike whose hire ended in the street stays there (`abandon` in `src/hire/racks.js`), stands on the maps, and opens for whoever rides with its scheme.

## Who stands at the stands

`aparcabicis` is steel only: three stands, six places (`PLACES` in `src/hire/racks.js`). Neighbours point opposite ways, so that their bars do not meet. Each place is drawn for once a day, by a hash of the place and the date, so that everybody has the same city:

1. A private bicycle, with the chance `OWN` of the quarter. **Our guess**: 20 to 58 %. Nobody counts them.
2. Else a shared bike, with the chance *licences × share of the quarter ÷ free places of the quarter*. Licences: 497 for each company (Gaseta Municipal, 23 December 2024). `SHARE`: 85 % by the 1,501 places where Donkey Republic wanted its bikes, 15 % by where Cooltra's 84 stood, both read on 26 December 2026.
3. Else the place is free.

What the player changes goes before what a company reports, and that before the draw.

## Bikes at their true places

Cooltra publishes where its bikes stand (GBFS 3.0, CC BY 4.0), but no page of another site may read it. `/live/cooltra.json` of the Cloudflare worker passes it on (`deploy/live.js`, at most one question to the company a minute); `tools/serve.mjs` answers the same way. `src/hire/live.js` asks once a minute, each bike goes to the nearest stand with room, and what changes within 60 m waits until nobody looks. Lime and Bolt publish nothing for Barcelona.

**The licences end on 31 December 2026, and the city does not renew them.** If Cooltra's list is then empty or gone, the draw takes over by itself.

## Models

`cooltra_bike` (Segway A300), `lime_bike` (Gen4), `bolt_bike` (Bolt's own of 2026), drawn after press photographs. `src/models/_hire.js` has the measures that all hire bikes share: grips, saddle, crank and steering axis stand in the same places, so that one rider fits every bike. Every bike wears its name on both flanks of the beam, upwards on the right and downwards on the left, and wherever else the real one has it (`_wordmarks.js`): "bicing" in its two inks, cooltra with its sign, Lime, and Bolt with the dot under its o. Bicing's, Bolt's and Cooltra's are the official outlines; the letters that Lime's bikes wear today are drawn after photographs. Cooltra, Lime and Bolt have given their permission. On the cover each scheme has a layer of its own (`public/cover/who/bike-<scheme>.webp`), which is laid over the street and the rider by depth: docs/TOGETHER.md. After a change to a bike's model draw its layer anew.

## After a bake

`node tools/racks.mjs` writes `public/data/racks.json`, the stands of the whole city for the maps and for the live bikes. Run it whenever stands have moved.
