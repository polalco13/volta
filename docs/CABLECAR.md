# The harbour cable car

The Telefèric del Port (Carles Buïgas, 1931) goes from the Torre de Sant Sebastià on the beach over the Torre de Jaume I to Miramar on Montjuïc: 1.3 km in two spans. One sees its cables and its two red cabins from the streets round the harbour, and can ride it.

![The cable car from outside, from a landing and from inside](port-cable-car-look.webp)

**To ride.** Walk to a red portal: on Passeig de Joan de Borbó below the first tower, on the side of the city at the foot of the second, behind the station in the gardens of Miramar. `E` takes the lift up. On the landing wait at a yellow gate until a cabin stands there, and walk in. On board one walks about and looks round as anywhere on foot, `V` changes the view. At each tower the doors open: walk out, or stay. At the door of the lift `E` leads back to the street. `T` brings the next cabin near, and on board the next tower, by moving the city's clock (`docs/TRANSIT.md`). As the pigeon, `E` over a portal lands there to go in.

| File in `src/cablecar/` | What |
|---|---|
| `index.js` | Keys, hints, lift, stepping in and out, sound. All of the rest is loaded within 1.3 km of the line and let go beyond 1.7 km |
| `rules.js` | The timetable: where each cabin is at a second of the day, and the next one at a landing. No three.js |
| `line.js` | The three places, the heights, how the cables hang, the saddle over the middle tower |
| `cabin.js`, `stations.js` | The models: cabin, landings, portals, the station of Miramar |
| `stage.js` | Builds and places them, and the floors one walks on |

Cabins and landings are carriers (`foot.board`) in true height with `outside: true`, so that the street is drawn round them; `nearest` tells `src/main.js` how close to the eye the picture begins, since from high up it otherwise begins at some metres. Two carriers cannot be walked between by themselves: `cross()` takes her over. The two towers are `torre_sant_sebastia` and `torre_jaume_i` in `src/models/`; the hall of the second is open at both ends for the cabins.

**True.** The line and the feet of the towers (OpenStreetMap), the heights of the towers, a cabin on each of two tracks, both leaving the ends at the same time, 3 m/s: about eight minutes from end to end.

**Invented.** Hours of 10:30 to 20:00 all year (the real ones change with the season), standing times, the stop at the Torre de Jaume I (closed to passengers for years), the landings between the tracks, the portals, the inside of the cabin, a sag of 3 % of each span, and the house at Miramar. It stands 4 m south of the real one, or the cabins would graze the roof next door. It is free, like the metro here.

`node tools/cablecar.mjs`: does a cabin ever jump, does every "next cabin" really come, and are the landings level with the cabins?
