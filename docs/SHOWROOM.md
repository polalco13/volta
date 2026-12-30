# Saló Motors

A car showroom at Passeig de la Zona Franca, on a plot that is empty in the real city. The building, its name and three of its cars are invented. Ported from my own game, Barcelona Open City.

![Saló Motors](car-showroom-look.webp)

**In the game.** Find `Saló Motors` on the map, or ride down Passeig de la Zona Franca to Carrer dels Motors. The door is open, for cars too. Beside a car, `E` shows its figures: take it for a drive, or go through the paints first. The car then stands before the door with its nose to the street and you sit in it. It costs nothing and there is no clock: it is your car from now on, as if you had chosen it on the start screen, and it is selected there next time.

| Car | What | Drive | Top speed | 0–60 mph |
|---|---|---|---:|---:|
| Follet V12 | hypercar | petrol, mostly rear | 345 km/h | 2.6 s |
| Llampec E | electric crossover | electric, all four | 216 km/h | 3.4 s |
| Garbí 70 | classic coupé | petrol, rear | 252 km/h | 5.3 s |

The fourth stand has the Ferrari F40 that Volta already had. The three new cars are in `MODELS` like all others, so the start screen lists them too, and they use the same gearbox, sound and Drift mode. They have no cabin: `V` knows only the views from behind and over the bonnet, and their doors do not open. Other players see the standard car.

**Files.** `src/showroom/index.js` is all that the rest of the game knows; it is stepped with the other extras of driving (`src/drive/extras.js`) and loads the hall within 260 m. `site.js` has the measures, `stands.js` what stands where, `building.js` the hall, `display.js` the cars on their stands, `hall.js` collisions, hints and cards, `trade.js` the change of car. Beyond 340 m everything is taken down again. The floor lies on the land, which rises 40 cm from front to back; the walls and the roof stand on the height of the middle.

Inside, metal and glass do not use the light of the street but a small picture of the hall, drawn once (`roomLight` in `kit.js`). It has the distance in its alpha channel, so the cars mirror the lamps with the same `carSee()` as the car one drives.

**Another car.** Any `id` of `MODELS` can stand on a stand. For a new model, give it an entry in `src/drive/salo-cars.js` and in `CARS` of `tools/cars/own/salo.mjs`, then

```
node tools/cars/own/salo.mjs garbi garbi.glb work/salo/garbi
node tools/cars/own/pack.mjs work/salo/garbi/body.glb work/salo/garbi/mid.glb work/salo/garbi/cabin.glb public/data/m/sport/garbi
```

The first step expects a GLB in metres with the nodes `body`, `wheel` and, if there are any, `brake` and `reverse`. It gives every triangle one of Volta's finishes, by its material or by the colour of the picture under it. The three models are CC BY 4.0; their authors are in the credits and in `public/licences.txt`.
