# Driving

Races have a page of their own: [RACES](RACES.md). So have damage, theft and the police: [CHASE](CHASE.md).

A fourth way to be in the city, beside bike, walk and pigeon: a petrol or electric car. `N`, the car button at the bottom right, or `E` beside a charging point. The car comes to the nearest street; whoever gets out leaves it standing there and can get in again.

While one drives, `bike.pos` is where the car is, as it is where she is on foot. So maps, cells, light and traffic follow it without knowing of cars. The bike and the person are sunk 80 m below the street, not hidden: the lamp of the bike is one of the scene's lights, and it is lent to the car as its headlamps.

| File in `src/drive/` | What |
|---|---|
| `index.js` | `Drive`: in and out, keys, one step of the world, what the rest of the game is told. Wraps `bike.update`, `bike.camera`, `bike.place`, `foot.key`, `traffic.update` |
| `body.js` | Four wheels with their own speed, grip and springs. Motor, brakes, handbrake and blows. No three.js. `OWN` holds the measures: 201 km/h maximum, 0 to 100 km/h in 4.4 s. `GROUND`: what each surface holds |
| `under.js`, `rough.js` | Height and surface under each wheel, including kerbs, dropped kerbs and setts |
| `touch.js` | Where the outline of a car touches a wall, a post, another vehicle. No three.js |
| `obstacles.js` | The player's car breaks lamps, bollards, parked bikes and other light street furniture. Each impact costs 4% of speed, with no dents or wear. Trees and buildings stay solid. A vehicle hit at more than 6 km/h, or a parked one at more than 3 km/h, leaves its place and slides (`traffic.loose`) until it stands; it is towed away when nobody looks. Riders on scooters and cargo bikes move aside |
| `damage.js`, `dents.js`, `steal.js`, `boost.js`, `chase/` | See [CHASE](CHASE.md) |
| `gearbox.js`, `engine.js`, `dash.js`, `exhaust.js` | Automatic gear selection and clutch, engine speed, instruments and petrol engine sound. They use the same gear, shift time and RPM for the player's car and for borrowed cars. |
| `leap.js` | Nobody is run over: walkers in the way leap aside in time. If a wall stops them the car brakes |
| `look.js` | The drawn car: kerbs, slopes, body roll, wheels, headlamps |
| `view.js`, `room.js`, `spring.js`, `jolts.js` | `V` cycles through chase, seat, bonnet and wheel views. The game remembers the choice. With little room next to the wheel, the bonnet view takes over. |
| `shots.js` | Skippable shots on the grid and after the finish. A key or tap returns control to the player. Reduced motion skips the shots. |
| `extras.js`, `trail.js`, `smoke.js`, `tracks.js`, `bits.js` | Load and slip at each wheel drive smoke, spray, dust and tracks. A scrape throws sparks and paint flakes. |
| `car.js`, `paint.js`, `finishes.js`, `reflect.js` | The packed body and wheels, paint and glass, lamps and reflected streets |
| `cabin.js`, `screen.js` | Live mirrors, steering wheel, centre display with speed, limit, power, map and next turn |
| `others.js` | The cars of the other players |
| `hud.js` | The speed limit beside the speed, buttons for fingers |
| `motor.js`, `gauge.js`, `synth.js`, `speaker.js`, `worklet.js` | `gauge.js` reads the wheels, springs and pedals. `speaker.js` runs the same `synth.js` on the audio thread or, on plain HTTP without AudioWorklet, in a worker. `motor.js` connects it to the mixer and holds `CHARACTER`: `calm`, `sport` or `race` |

**The player's car.** Choose **Car** on the start screen. Use the arrows or open the model list to pick one of 17 cars. Three of them come from [Saló Motors](SHOWROOM.md), where one can also see them and drive them away. The Model 3 is the default. The game remembers the selected model, paint and Drift setting. The detailed bodies, wheels and cabins come from `tools/cars/own/`. The simpler `car_own` stands in while they load and for other players. Rebuild that version with `node tools/cars/bake.mjs car_own`.

**Drift.** Turn this on beside the paint colours for a looser rear axle when accelerating through a bend. Ease off to regain grip. It is off by default. Gears always change automatically, including on cars with a manual gearbox in real life. The driver holds the gear in a slide unless the engine reaches its limit.

**Doors.** The four Teslas have opening doors. The ten imported models and the three of Saló Motors have fixed doors. In the Tesla preview, use the four door buttons. In the city, stop your own car or stand beside it on foot. Select Doors or press U, then select a door or press 1–4 (front left, front right, rear left, rear right). A drive or reverse command closes the doors before the car moves. Borrowed cars and races do not have door controls.

**Self-drive.** In your own car, open the map with M, choose a point or place and select **Self-drive**. **Drive there** keeps you in control. J opens the map without a goal. With a goal, J or the button below the small map starts Self-drive or gives you back control. Steering, accelerating, braking, using the handbrake or boosting also gives you back control. G clears the goal. The car stops on the nearest reachable street, not inside a building. If the car cannot find a route, face along a wider road and try again. If a street stays blocked, take over, drive past the obstruction and press J again. Races, chases and borrowed cars use manual driving.

`self-drive.js` sends steering and pedal input to the same car physics as manual driving. `lane-path.js` rounds turns, checks space for the car and sets a speed profile from the [map route](GPS.md). `yield.js` checks the lane ahead for vehicles and pedestrians. The controller checks signals, crosswalks and level crossings before it chooses a stopping point.

**Radio.** Select Radio or press Y. Switch on the set, pick a station or choose a track under Songs. Use [ and ] to tune, or Scan to sample each station for five seconds. Stop Scan or close the panel to stay on the current station. Use the power button to stop playback. The radio remembers frequency, volume and power. It uses the game mixer and stops when you leave the car or pause.

| FM | Station | Programme |
| --- | --- | --- |
| 88.5 | Ràdio Brisa | Disco and boogie with Loyalty Freak Music and John Bartmann |
| 91.3 | Ràdio Ciutat | Six Catalan reports on neighbourhoods, traffic and weather |
| 93.8 | Palau Clàssic | Kimiko Ishizaka plays Bach’s Goldberg Variations 4–6 |
| 96.2 | Nit Elèctrica | Late-night synth pop by HoliznaCC0 |
| 98.4 | Itnig Podcast | La Tertulia in Spanish with Bernat Farrero and Jordi Romero |
| 100.8 | Gol 90 | Barça–Madrid in Catalan, from kick-off to the final whistle |
| 104.7 | Moll Vell | Jazz guitar and bossa with HoliznaCC0 and John Bartmann |
| 107.1 | Garatge | Punk and grunge by HoliznaCC0 |

The clock covers the whole programme, including presenters and adverts. Each station starts on first tune and keeps running while you tune away. Previous and Next track skip presenter links and adverts. Gol 90 takes one break at half-time. Palau Clàssic plays all three variations without a break.

Itnig Podcast loops a five-minute edit of [the 12 March 2026 episode](https://itnig.net/podcast/c-mo-factorial-construye-sus-agentes-cloudflare-y-las--41fde51527/). The greeting leads into the discussion of Factorial’s funding and valuation. The edit removes the ad break and shortens pauses. `public/data/radio/itnig.mp3` is separate from the generated talk tracks and the shorter recording in the garage.

[The running order](../src/drive/radio-catalog.js) uses local MP3s in `public/data/radio/`. The artists released the music recordings under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). [Music sources](../tools/drive/radio/music.json) lists the individual Free Music Archive pages, audio URLs and checksums. See also [Open Goldberg Variations](https://opengoldbergvariations.org/). Run `python3 tools/drive/radio/music.py` with curl and FFmpeg to verify, level and encode the tracks. See [talk radio](../tools/drive/radio/speech.md) for scripts, voices, crowd recordings and rebuild instructions.

**Calibration.** [models.js](../src/drive/models.js) combines ten sports cars with [teslas.js](../src/drive/teslas.js). The models use dimensions in metres, mass in kilograms, torque in Nm and time in seconds. Engine curves, shift points, effective ratios, weight distribution, tyre grip and sound are estimates for play, not measured telemetry. `frontLoad` is the fraction of weight on the front axle at rest. The Teslas and Carmen have continuous electric drive. The [Taycan](https://newsroom.porsche.com/en/products/taycan/powertrain-18555.html) has a two-speed rear axle and coasts more freely. See [TESLAS](TESLAS.md) for sources, performance checks and estimates. `OWN` is the older Long Range baseline, not the player’s specification. The force opposing travel is `½ × 1.225 kg/m³ × Cd × area × speed²`. `push` (m/s²) and `power` (W/kg at the wheels) fit the elapsed time from rest on a dry level road. The front/rear split, grip and lift-off regeneration are game tuning, not Tesla controller data.

**Rebuild the ten sports cars.** Run `node tools/cars/own/sport.mjs` from the repository root with Node 22.12 or newer. Add one or more folder names such as `ferrari_f40` to rebuild only those cars. For an offline build, point `OPEN_CITY_CARS` at `coches/listos` from the [pinned Open City revision](https://github.com/NicoRuedaA/open-city/tree/3e0fd90aedc0e51634fac0debcb42d4fcadb03a6/coches/listos). The converter checks each licence, maps materials to Volta finishes, sets up wheels, lights and steering, omits image decals and writes the three packs to `public/data/m/sport/<id>/`. The ten models are by Cdevida, [Vehículos 3D de España](https://github.com/Cdevida/vehiculos-3D-espa-a), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), adapted by Open City and Volta. See the in-game credits for the list.

**Build the detailed Model 3** with Blender 5.3 from the repository root. The packer writes three files under `public/data/m/`. No external model or image is needed.

```sh
mkdir -p work/car
blender -b --factory-startup --python-exit-code 1 -P tools/cars/own/body.py -- work/car/body.glb
blender -b --factory-startup --python-exit-code 1 -P tools/cars/own/body.py -- work/car/mid.glb --mid
blender -b --factory-startup --python-exit-code 1 -P tools/cars/own/cabin.py -- work/car/cabin.glb
node tools/cars/own/pack.mjs work/car/body.glb work/car/mid.glb work/car/cabin.glb
```

**Build another model.** Use `plaid_s.py` for `s`, `performance_y.py` for `y` or `cyberbeast.py` for `cyberbeast`. For example:

```sh
mkdir -p work/car/s
blender -b --factory-startup --python-exit-code 1 -P tools/cars/own/plaid_s.py -- work/car/s
node tools/cars/own/pack.mjs work/car/s/body.glb work/car/s/mid.glb work/car/s/cabin.glb public/data/m/tesla/s
```

The 4.5 MB limit applies to the three packed files together, per model. The garage loads the body and cabin only. The street also uses the middle-distance shell. `door_fl`, `door_fr`, `door_rl` and `door_rr` are local to the hinges. The game and preview share `car-mesh.js` and `doors.js`.

**A corner that only just catches** (45 cm, or 80 cm at a thin post) slips past and scrapes; everything else stops the car.

**The city keeps up.** `Drive.road()` measures how far the finished city reaches ahead; below about 194 m the car may not go at full speed. Check this with the streaming tool (`tools/drive/speed.mjs`).

**Traffic.** `traffic.riders[0]` is the car's outline while one drives, `traffic.bike` otherwise. Vehicles then start only where the driver cannot see them (`Traffic.shows`).

**The way.** `ways.js` knows the mode `car`: one-way streets count, ring roads are liked, streets for walkers are left out.

**Other players** see the car (`others.js`): where it is and points, its front wheels, brake lamps and a flash of the headlamps, the name above it and a point on both maps. `car_own` is fetched when the first of them drives near; until it is there, the electric car of the traffic stands in (`traffic.guests`). One drives through other players and their cars, because the net tells too late where they are to bump into them; they fade while that happens. The traffic brakes for them (`traffic.riders`).

## Driving film

Keep the original cut with its synced motor and tyre track. Mix in street noise, a horn, the countdown and rain with `node tools/drive/dub.mjs work/motor.mp4 work/film.mp4 4.333333 21.433333 26.783333`. The three times in seconds are the green light, the first wet shot and the switch to the rainy cabin in the Model 3 cut. The tool uses FFmpeg and ffprobe. It copies the picture unchanged and writes a stereo AAC track. Always start from the original, not an earlier mix.

## Checks

    node --test tools/drive/body.test.mjs                   # how it drives and what it touches, without the game
    node tools/drive/camera.mjs <url> <new folder> [slide,hit|all]   # drive with the camera at 8 pictures a second
    node tools/drive/smoke.mjs <url> <folder>                       # effects with controlled wheel slip
    node tools/drive/listen.mjs work/car-sound              # how it sounds: drives as WAV files with a page to compare the three characters
    node tools/drive/tour.mjs <url> [minutes] [wild|calm]   # drives by itself from goal to goal; ends with 1 if anybody was under the car or anything was driven through
    node tools/drive/others.mjs <folder> [9]                # two browsers in one street, one drives; then robots in cars all round
    node tools/drive/speed.mjs <url> diagonal 201 time      # does the city keep up at a given speed
