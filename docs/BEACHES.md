# The nine sandy beaches

Start at Sant Sebastià and follow the promenade north to Llevant. Choose **Midday** and **Dry** for the busiest sand. Fewer people come in the morning and at golden hour. When it rains or gets dark, the people and their belongings go home. The beach bars, showers and lifeguard towers stay.

![Daytime views of Sant Sebastià, Sant Miquel, Barceloneta, Somorrostro, Nova Icària, Bogatell, Mar Bella, Nova Mar Bella and Llevant](beach-look.webp)

## At the water’s edge

Look back after walking or cycling on the sand. Waves wash away the marks they reach. Watch a bather stand still and let the foam run over their feet, or follow a swimmer’s wake beyond the breakers. The rider can [swim and dive](SWIMMING.md) too. The Fòrum bathing area is not a sand beach.

![Breakers, wet sand, wading, swimming, footprints and a bicycle track](beach-shore.webp)

The numbered blue signs mark the ways down to the sand. Look for the wooden paths, paired waste bins, volleyball nets and the rows of rental loungers outside the beach bars. People bring their own umbrellas, striped towels, bags and coolers closer to the water.

![A guingueta beside L’Estel Ferit, lifeguard tower, sign, boardwalk, shower, court, towels and loungers](beach-life.webp)

## Buy from a vendor

Vendors walk up and down the sand all day, from the waterline to the back rows, and halt at each group of bathers. When you come near, on foot or on the bike, one waves and calls out in Catalan, Spanish or English. The street allows one voice at a time, so they take turns.

![A sandwich seller waving and calling out, and the beer seller, sandwich seller and masseuse close up](beach-calls.webp)

Press **Z** to walk. Approach a vendor and press **E**. They wait seven seconds for you, then move on. Choose **1** to buy or **2** to decline. Beer costs €2, a sandwich €5 and a shoulder massage €12. Declining costs nothing. The rider gets €25 of pocket money per Barcelona service day, which starts at 04:00, and shares it between the beach and the [shops](SUPERMARKETS.md). This money is separate from bike hire and races.

![The three offers and the rider drinking a beer, eating a sandwich and getting a seated shoulder massage](beach-vendors.webp)

## Rebuild the beach

The game reads [beach.json](../public/data/beach.json). Run `node tools/beach/layout.mjs` from the project root to rebuild it from the map cells and the saved facility positions. To refresh those positions, run [the Overpass query](../tools/beach/overpass.txt) and pass its JSON result as the last argument. The towers, showers and courts use [OpenStreetMap](https://www.openstreetmap.org/copyright) data where available. Positions are adjusted for clearance. The tool also plans the vendors’ walks, around the towels, parasols and loungers. The other objects follow local beach layouts, not a survey.

The [shoreline](../src/beach/waves.js) uses the same wave timing for the foam, wet sand, swimmers and tracks. The beach crowd loads separately from the [street crowd](PEOPLE.md). To rebuild a bather or vendor, follow the MakeHuman setup there and put the diffuse PNGs from the [CC0 skin pack](../src/credits/tx-beach-skins.json) in `work/skins/` or set `SKINS` to their folder. Use the `skin.photo` name from the cast file, for example `work/skins/young_african_male.png` for `node tools/people/build.mjs bath_malik`.

The vendors’ calls are the `beer`, `food` and `masseuse` lines in [lines.js](../src/play/lines.js). `ELEVENLABS_API_KEY=... node tools/voices.mjs beer food masseuse` has them spoken. A line without a sound file is shown over the vendor’s head only.
